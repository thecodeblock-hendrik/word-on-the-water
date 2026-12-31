"""Sending (spec R8 to R12, R14, R17, R19) against a fake push service. Needs local services."""

import json
import secrets
from collections.abc import AsyncIterator, Callable
from datetime import UTC, datetime, timedelta
from typing import Any

import http_ece
import httpx
import httpx2
import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient
from sqlalchemy import delete, select
from sqlalchemy.ext.asyncio import AsyncSession
from structlog.testing import capture_logs

from app.core.config import get_settings
from app.core.crypto import encrypt, load_key
from app.integrations.push import PushSender, get_push_sender
from app.jobs.drain_push import drain_push
from app.main import create_app
from app.models import PushBroadcast, PushSubscription
from app.models.push import BroadcastStatus
from app.routers.cron import optional_push_sender
from app.services.push_subscriptions import endpoint_hash

MASTER_KEY, KEY_ID = secrets.token_urlsafe(32), "test-1"
VAPID_KEY = secrets.token_urlsafe(32)
AUTH = {"Authorization": "Bearer test-service-token"}
CRON = {"Authorization": "Bearer test-cron-secret"}
MESSAGE = {"title": "Friday", "body": "A new devotion", "url": "/devotionals"}
RECEIVER = ec.generate_private_key(ec.SECP256R1())
POINT = RECEIVER.public_key().public_bytes(
    serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint
)
SECRET = secrets.token_bytes(16)


class FakePushService:
    """Answers per device name (the last part of the endpoint) and keeps every request."""

    def __init__(self) -> None:
        self.answers: dict[str, int] = {}
        self.requests: list[httpx.Request] = []
        self.addresses = ["142.250.74.10"]

    def handle(self, request: httpx.Request) -> httpx.Response:
        self.requests.append(request)
        status = self.answers.get(request.url.path.rsplit("/", 1)[-1], 201)
        headers = {"Location": "https://fcm.googleapis.com/elsewhere"} if status == 307 else {}
        return httpx.Response(status, headers=headers)

    async def resolve(self, host: str) -> list[str]:
        return self.addresses

    def devices(self) -> list[str]:
        return sorted(r.url.path.rsplit("/", 1)[-1] for r in self.requests)

    def sender(self) -> PushSender:
        client = httpx.AsyncClient(transport=httpx.MockTransport(self.handle))
        return PushSender(client, VAPID_KEY, self.resolve)


@pytest.fixture
def service() -> FakePushService:
    return FakePushService()


@pytest.fixture
async def db(session: AsyncSession, fresh_limits: None) -> AsyncIterator[AsyncSession]:
    async def clean() -> None:
        for model in (PushSubscription, PushBroadcast):
            await session.execute(delete(model))
        await session.commit()

    await clean()
    yield session
    await session.rollback()
    await clean()


@pytest.fixture(autouse=True)
def push_on(monkeypatch: pytest.MonkeyPatch, local_services: None) -> None:
    for name, value in {
        "WEB_PUSH_ENABLED": "1",
        "PUSH_ENCRYPTION_KEY": MASTER_KEY,
        "PUSH_ENCRYPTION_KEY_ID": KEY_ID,
        "VAPID_PRIVATE_KEY": VAPID_KEY,
    }.items():
        monkeypatch.setenv(name, value)
    get_settings.cache_clear()


async def subscribe(db: AsyncSession, *names: str, **fields: Any) -> None:
    for name in names:
        endpoint = f"https://fcm.googleapis.com/fcm/send/{name}"
        digest = endpoint_hash(endpoint)
        db.add(
            PushSubscription(
                endpoint_hash=digest,
                endpoint=fields.get("endpoint", endpoint),
                keys_ciphertext=encrypt(POINT + SECRET, load_key(MASTER_KEY), digest.encode()),
                key_id=KEY_ID,
                platform="android",
                consent_text_version="v1",
                consent_at=datetime.now(UTC),
                source="menu",
                **{k: v for k, v in fields.items() if k != "endpoint"},
            )
        )
    await db.commit()


async def broadcast(db: AsyncSession, **fields: Any) -> PushBroadcast:
    values = {"message_hash": secrets.token_hex(32), "created_at": datetime.now(UTC)}
    row = PushBroadcast(**values | MESSAGE | fields)
    db.add(row)
    await db.commit()
    return row


async def drain(db: AsyncSession, service: FakePushService, **options: Any) -> Any:
    return await drain_push(db, service.sender(), load_key(MASTER_KEY), KEY_ID, **options)


async def reload(db: AsyncSession) -> tuple[PushBroadcast, list[PushSubscription]]:
    db.expire_all()
    row = (await db.scalars(select(PushBroadcast).order_by(PushBroadcast.created_at))).first()
    return row, list(await db.scalars(select(PushSubscription)))  # type: ignore[return-value]


async def test_every_subscriber_gets_the_message_encrypted_for_them(
    db: AsyncSession, service: FakePushService
) -> None:
    await subscribe(db, "one", "two")
    sent = await broadcast(db)

    await drain(db, service)

    assert service.devices() == ["one", "two"]
    request = service.requests[0]
    plain = http_ece.decrypt(
        request.content, private_key=RECEIVER, auth_secret=SECRET, version="aes128gcm"
    )
    assert json.loads(plain) == MESSAGE | {"tag": sent.id.hex}
    assert request.headers["topic"] == sent.id.hex and len(sent.id.hex) == 32
    assert 172_700 <= int(request.headers["ttl"]) <= 172_800
    assert request.headers["urgency"] == "normal"
    assert request.headers["authorization"].startswith("vapid t=")
    row, subscriptions = await reload(db)
    assert (row.status, row.sent) == (BroadcastStatus.DONE, 2)
    assert all(s.last_success_at and s.last_broadcast_id == row.id for s in subscriptions)


async def test_a_second_run_sends_nothing_again(db: AsyncSession, service: FakePushService) -> None:
    await subscribe(db, "one")
    await broadcast(db)

    await drain(db, service)
    await drain(db, service)

    assert service.devices() == ["one"]


async def test_an_interrupted_send_resumes_where_it_stopped(
    db: AsyncSession, service: FakePushService
) -> None:
    await subscribe(db, *[f"d{n:02}" for n in range(25)])
    await broadcast(db)
    ticks = iter([0.0, 0.0, 100.0])  # one batch of 20, then out of time

    await drain(db, service, clock=lambda: next(ticks))
    row, _ = await reload(db)
    assert (len(service.requests), row.status) == (20, BroadcastStatus.SENDING)

    await drain(db, service)

    assert service.devices() == [f"d{n:02}" for n in range(25)]
    row, _ = await reload(db)
    assert (row.status, row.sent) == (BroadcastStatus.DONE, 25)


@pytest.mark.parametrize("status", [404, 410])
async def test_a_gone_subscription_is_deleted(
    db: AsyncSession, service: FakePushService, status: int
) -> None:
    await subscribe(db, "gone", "here")
    await broadcast(db)
    service.answers["gone"] = status

    await drain(db, service)

    row, subscriptions = await reload(db)
    assert len(subscriptions) == 1
    assert (row.sent, row.expired, row.status) == (1, 1, BroadcastStatus.DONE)


@pytest.mark.parametrize("status", [307, 429, 500])
async def test_a_failure_is_counted_and_tried_again_in_a_later_run(
    db: AsyncSession, service: FakePushService, status: int
) -> None:
    await subscribe(db, "flaky")
    await broadcast(db)
    service.answers["flaky"] = status

    await drain(db, service)

    row, (subscription,) = await reload(db)
    assert len(service.requests) == 1  # no redirect followed, no retry in the same run
    assert (subscription.failure_count, row.failed, row.status) == (1, 1, "sending")

    service.answers.clear()
    await drain(db, service)

    row, (subscription,) = await reload(db)
    assert (subscription.failure_count, row.sent, row.status) == (0, 1, "done")


@pytest.mark.parametrize("status", [400, 401, 403, 413])
async def test_when_everything_is_refused_the_run_stops_and_blames_nobody(
    db: AsyncSession, service: FakePushService, status: int
) -> None:
    await subscribe(db, "one", "two")
    await broadcast(db)
    service.answers = {"one": status, "two": status}

    result = await drain(db, service)

    assert result.stopped
    row, subscriptions = await reload(db)
    assert (row.status, row.failed) == ("pending", 0)
    assert [s.failure_count for s in subscriptions] == [0, 0]


async def test_one_refused_subscription_does_not_block_the_others(
    db: AsyncSession, service: FakePushService
) -> None:
    await subscribe(db, "bad", "good")
    await broadcast(db)
    service.answers["bad"] = 400

    result = await drain(db, service)

    assert not result.stopped
    row, _ = await reload(db)
    assert (row.sent, row.failed) == (1, 1)


@pytest.mark.parametrize("address", ["127.0.0.1", "10.0.0.5", "169.254.169.254", "::1"])
async def test_an_address_that_is_not_public_is_never_called(
    db: AsyncSession, service: FakePushService, address: str
) -> None:
    await subscribe(db, "inside")
    await broadcast(db)
    service.addresses = [address]

    await drain(db, service)

    assert service.requests == []


async def test_a_stored_address_off_the_list_is_never_called(
    db: AsyncSession, service: FakePushService
) -> None:
    await subscribe(db, "moved", endpoint="https://evil.example/push")
    await broadcast(db)

    await drain(db, service)

    assert service.requests == []


async def test_after_48_hours_it_is_dropped(db: AsyncSession, service: FakePushService) -> None:
    await subscribe(db, "late", created_at=datetime.now(UTC) - timedelta(days=3))
    await broadcast(db, created_at=datetime.now(UTC) - timedelta(hours=49))

    await drain(db, service)

    assert service.requests == []
    row, _ = await reload(db)
    assert row.status == BroadcastStatus.DONE


async def test_someone_who_subscribes_later_does_not_get_an_older_message(
    db: AsyncSession, service: FakePushService
) -> None:
    await broadcast(db, created_at=datetime.now(UTC) - timedelta(hours=1))
    await subscribe(db, "new")

    await drain(db, service)

    assert service.requests == []


def call(service: FakePushService, method: str, url: str, **kwargs: Any) -> httpx2.Response:
    app = create_app()
    app.dependency_overrides[get_push_sender] = service.sender
    app.dependency_overrides[optional_push_sender] = service.sender
    with TestClient(app, raise_server_exceptions=False) as client:
        return client.request(method, url, **kwargs)


def post(service: FakePushService, **changes: Any) -> httpx2.Response:
    payload = MESSAGE | changes
    return call(service, "POST", "/v1/push/broadcasts", json=payload, headers=AUTH)


@pytest.fixture
def threaded(db: AsyncSession) -> Callable[..., Any]:
    """Run a blocking client call off the test's own event loop."""
    import asyncio

    return lambda function, *args, **kwargs: asyncio.to_thread(function, *args, **kwargs)


async def test_a_dry_run_counts_and_sends_and_stores_nothing(
    db: AsyncSession, service: FakePushService, threaded: Callable[..., Any]
) -> None:
    await subscribe(db, "one", "two")

    response = await threaded(post, service)

    assert (response.status_code, response.json()) == (200, {"status": "dry_run", "recipients": 2})
    assert service.requests == []
    assert (await reload(db))[0] is None


async def test_sending_answers_at_once_and_delivers(
    db: AsyncSession, service: FakePushService, threaded: Callable[..., Any]
) -> None:
    await subscribe(db, "one")

    response = await threaded(post, service, send=True)

    assert response.json() == {"status": "sending", "recipients": 1}
    assert service.devices() == ["one"]


async def test_the_same_message_within_a_day_is_not_sent_twice(
    db: AsyncSession, service: FakePushService, threaded: Callable[..., Any]
) -> None:
    await subscribe(db, "one")
    await threaded(post, service, send=True)

    response = await threaded(post, service, send=True)

    assert response.json()["status"] == "duplicate"
    assert service.devices() == ["one"]


async def test_an_eleventh_message_in_7_days_is_refused(
    db: AsyncSession, service: FakePushService, threaded: Callable[..., Any]
) -> None:
    for _ in range(9):
        await broadcast(db, created_at=datetime.now(UTC) - timedelta(days=6))
    await broadcast(db, created_at=datetime.now(UTC) - timedelta(days=8))

    assert (await threaded(post, service, send=True)).json()["status"] == "sending"

    response = await threaded(post, service, title="One more", send=True)

    assert (response.status_code, response.json()["error"]["code"]) == (409, "weekly_limit")


@pytest.mark.parametrize(
    "changes",
    [
        {"title": ""},
        {"title": "   "},
        {"title": "a" * 81},
        {"body": "a" * 161},
        {"url": "https://evil.example"},
        {"url": "//evil.example"},
        {"url": "/\\evil.example"},
        {"url": "devotionals"},
        {"url": "/" + "a" * 200},
        {"extra": "no"},
    ],
)
async def test_a_bad_message_is_refused(
    db: AsyncSession,
    service: FakePushService,
    threaded: Callable[..., Any],
    changes: dict[str, Any],
) -> None:
    assert (await threaded(post, service, send=True, **changes)).status_code == 422


@pytest.mark.parametrize(
    ("method", "url", "headers"),
    [("POST", "/v1/push/broadcasts", CRON), ("GET", "/cron/push-drain", AUTH)],
)
def test_each_route_needs_its_own_secret(
    service: FakePushService, method: str, url: str, headers: dict[str, str]
) -> None:
    assert call(service, method, url, headers=headers).status_code == 401


async def test_the_cron_finishes_a_send_and_creates_none(
    db: AsyncSession, service: FakePushService, threaded: Callable[..., Any]
) -> None:
    await subscribe(db, "one")
    nothing = {"sent": 0, "expired": 0, "failed": 0}

    response = await threaded(call, service, "GET", "/cron/push-drain", headers=CRON)

    assert response.json() == nothing
    assert (await db.scalars(select(PushBroadcast))).all() == []

    await broadcast(db)
    response = await threaded(call, service, "GET", "/cron/push-drain", headers=CRON)
    assert response.json() == nothing | {"sent": 1}


@pytest.mark.parametrize("answer", [201, 400, 500])
async def test_no_endpoint_is_logged(
    db: AsyncSession, service: FakePushService, answer: int
) -> None:
    await subscribe(db, "secret-device")
    await broadcast(db)
    service.answers["secret-device"] = answer

    with capture_logs() as logs:
        await drain(db, service)

    assert "secret-device" not in str(logs) and "fcm" not in str(logs)
