"""Subscribe and unsubscribe (spec R4, R5, R17 to R19). Needs `make up` and `make migrate`."""

import asyncio
import base64
import hashlib
import secrets
from collections.abc import Sequence
from typing import Any

import pytest
from cryptography.hazmat.primitives import serialization
from cryptography.hazmat.primitives.asymmetric import ec
from fastapi.testclient import TestClient
from sqlalchemy import RowMapping, text
from sqlalchemy.ext.asyncio import create_async_engine
from structlog.testing import capture_logs

from app.core.config import Settings, get_settings
from app.core.crypto import decrypt, load_key
from app.main import create_app
from tests.integration.conftest import RUNTIME_URL

URL = "/v1/push/subscriptions"
ENDPOINT = "https://fcm.googleapis.com/fcm/send/device-one"
MASTER_KEY = secrets.token_urlsafe(32)
AUTH = {"Authorization": "Bearer test-service-token", "X-Client-IP": "203.0.113.9"}
OK = {"status": "ok"}


def b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


POINT = (
    ec.generate_private_key(ec.SECP256R1())
    .public_key()
    .public_bytes(serialization.Encoding.X962, serialization.PublicFormat.UncompressedPoint)
)
SECRET = secrets.token_bytes(16)


def body(**changes: Any) -> dict[str, Any]:
    return {
        "endpoint": ENDPOINT,
        "keys": {"p256dh": b64(POINT), "auth": b64(SECRET)},
        "platform": "android",
        "consent_text_version": "v1",
        "source": "thank_you",
    } | changes


def sql(statement: str) -> Sequence[RowMapping]:
    """Run a statement on its own engine: the API's loop belongs to the test client."""

    async def run() -> Sequence[RowMapping]:
        engine = create_async_engine(RUNTIME_URL)
        async with engine.begin() as connection:
            result = await connection.execute(text(statement))
            rows = result.mappings().all() if result.returns_rows else []
        await engine.dispose()
        return rows

    return asyncio.run(run())


def rows() -> Sequence[RowMapping]:
    return sql("SELECT * FROM push_subscriptions")


@pytest.fixture(autouse=True)
def push_on(monkeypatch: pytest.MonkeyPatch, local_services: None, fresh_limits: None) -> None:
    monkeypatch.setenv("WEB_PUSH_ENABLED", "1")
    monkeypatch.setenv("PUSH_ENCRYPTION_KEY", MASTER_KEY)
    monkeypatch.setenv("PUSH_ENCRYPTION_KEY_ID", "test-1")
    get_settings.cache_clear()
    sql("DELETE FROM push_subscriptions")


def subscribe(payload: dict[str, Any] | None = None, headers: dict[str, str] = AUTH) -> Any:
    with TestClient(create_app(), raise_server_exceptions=False) as client:
        return client.post(URL, json=payload or body(), headers=headers)


def unsubscribe(endpoint: str = ENDPOINT, headers: dict[str, str] = AUTH) -> Any:
    with TestClient(create_app(), raise_server_exceptions=False) as client:
        return client.request("DELETE", URL, json={"endpoint": endpoint}, headers=headers)


def test_subscribing_stores_the_keys_sealed_to_the_row() -> None:
    response = subscribe()

    assert (response.status_code, response.json()) == (200, OK)
    (row,) = rows()
    assert row["endpoint_hash"] == hashlib.sha256(ENDPOINT.encode()).hexdigest()
    assert (row["platform"], row["source"], row["key_id"]) == ("android", "thank_you", "test-1")
    assert row["consent_text_version"] == "v1"
    assert row["consent_at"] is not None
    assert POINT not in row["keys_ciphertext"] and SECRET not in row["keys_ciphertext"]
    context = row["endpoint_hash"].encode()
    assert decrypt(row["keys_ciphertext"], load_key(MASTER_KEY), context) == POINT + SECRET


def test_subscribing_again_answers_the_same_and_refreshes_the_one_row() -> None:
    subscribe()
    sql("UPDATE push_subscriptions SET failure_count = 3")

    response = subscribe(body(consent_text_version="v2", source="menu"))

    assert (response.status_code, response.json()) == (200, OK)
    (row,) = rows()
    assert (row["consent_text_version"], row["source"], row["failure_count"]) == ("v2", "menu", 0)


def test_unsubscribing_removes_the_row_and_never_says_whether_it_was_there() -> None:
    subscribe()

    assert unsubscribe().status_code == 204
    assert rows() == []
    assert unsubscribe().status_code == 204
    assert unsubscribe("https://evil.example/x").status_code == 204


@pytest.mark.parametrize(
    "changes",
    [
        {"endpoint": "https://evil.example/push"},
        {"endpoint": "https://fcm.googleapis.com/" + "a" * 2048},
        {"keys": {"p256dh": b64(b"\x04" + bytes(64)), "auth": b64(SECRET)}},
        {"keys": {"p256dh": b64(POINT[:-1]), "auth": b64(SECRET)}},
        {"keys": {"p256dh": b64(POINT), "auth": b64(SECRET[:-1])}},
        {"keys": {"p256dh": "not base64!", "auth": b64(SECRET)}},
        {"platform": "toaster"},
        {"source": "elsewhere"},
        {"consent_text_version": ""},
        {"email": "reader@example.com"},
    ],
)
def test_a_bad_request_stores_nothing(changes: dict[str, Any]) -> None:
    response = subscribe(body(**changes))

    assert response.status_code == 422
    assert rows() == []


@pytest.mark.parametrize("call", [subscribe, unsubscribe])
def test_without_the_service_token_it_is_refused(call: Any) -> None:
    assert call(headers={}).status_code == 401


@pytest.mark.parametrize("call", [subscribe, unsubscribe])
def test_switched_off_it_answers_503(call: Any, monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("WEB_PUSH_ENABLED", "0")
    get_settings.cache_clear()

    assert call().status_code == 503


def test_without_an_encryption_key_nothing_is_stored(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("PUSH_ENCRYPTION_KEY_ID", "")
    monkeypatch.setenv("PUSH_ENCRYPTION_KEY", "")
    # Empty values are ignored, so the local .env would fill them: read no file at all.
    monkeypatch.setitem(Settings.model_config, "env_file", None)
    get_settings.cache_clear()

    assert subscribe().status_code == 503
    assert rows() == []


@pytest.mark.parametrize("call", [subscribe, unsubscribe])
def test_each_route_is_rate_limited_by_visitor(call: Any) -> None:
    statuses = [call().status_code for _ in range(11)]

    assert statuses[-1] == 429
    assert 429 not in statuses[:-1]
    other = AUTH | {"X-Client-IP": "203.0.113.10"}
    assert call(headers=other).status_code != 429


def test_no_endpoint_or_key_is_logged() -> None:
    with capture_logs() as logs:
        subscribe()
        subscribe(body(endpoint="https://evil.example/secret-path"))
        unsubscribe()

    written = str(logs)
    for secret in ("device-one", "secret-path", b64(POINT), b64(SECRET)):
        assert secret not in written


@pytest.mark.parametrize("source", ["notifications", "card"])
def test_it_records_where_it_was_turned_on(client: TestClient, source: str) -> None:
    response = client.post(URL, json=body(source=source), headers=AUTH)
    assert response.status_code == 200
    assert [row["source"] for row in rows()] == [source]
