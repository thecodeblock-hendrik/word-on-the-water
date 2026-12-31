"""The push tables, used as the runtime role. Needs `make up` and `make migrate`."""

from collections.abc import AsyncIterator
from datetime import UTC, datetime

import pytest
from sqlalchemy import delete, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.models import PushBroadcast, PushSubscription


@pytest.fixture
async def db(session: AsyncSession) -> AsyncIterator[AsyncSession]:
    for model in (PushSubscription, PushBroadcast):
        await session.execute(delete(model))
    await session.commit()
    yield session
    await session.rollback()
    for model in (PushSubscription, PushBroadcast):
        await session.execute(delete(model))
    await session.commit()


def subscription(endpoint_hash: str = "a" * 64) -> PushSubscription:
    return PushSubscription(
        endpoint_hash=endpoint_hash,
        endpoint="https://fcm.googleapis.com/fcm/send/abc",
        keys_ciphertext=b"sealed",
        key_id="local-1",
        platform="android",
        consent_text_version="v1",
        consent_at=datetime.now(UTC),
        source="thank_you",
    )


async def test_a_subscription_starts_with_no_failures_or_sends(db: AsyncSession) -> None:
    db.add(subscription())
    await db.commit()
    row = (await db.scalars(select(PushSubscription))).one()
    assert (row.failure_count, row.last_success_at, row.last_broadcast_id) == (0, None, None)


async def test_one_row_per_endpoint(db: AsyncSession) -> None:
    db.add_all([subscription(), subscription()])
    with pytest.raises(IntegrityError):
        await db.commit()


async def test_a_broadcast_starts_pending_with_zero_counts(db: AsyncSession) -> None:
    db.add(PushBroadcast(message_hash="b" * 64, title="Friday", body="New devotion", url="/"))
    await db.commit()
    row = (await db.scalars(select(PushBroadcast))).one()
    assert (row.status, row.sent, row.expired, row.failed) == ("pending", 0, 0, 0)


def test_nothing_links_a_subscription_to_a_person() -> None:
    columns = set(PushSubscription.__table__.columns.keys())
    assert not {c for c in columns if "email" in c or "name" in c or "subscriber" in c}
