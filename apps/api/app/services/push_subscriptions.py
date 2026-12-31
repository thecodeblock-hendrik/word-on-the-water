"""Store and remove push subscriptions. No HTTP in here."""

import hashlib
from datetime import UTC, datetime

from sqlalchemy import delete, func
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.crypto import encrypt
from app.db.ids import uuid7
from app.models import PushSubscription
from app.schemas.push import PushSubscribeRequest


def endpoint_hash(endpoint: str) -> str:
    return hashlib.sha256(endpoint.encode()).hexdigest()


async def save_subscription(
    session: AsyncSession, data: PushSubscribeRequest, key: bytes, key_id: str
) -> None:
    """Insert, or refresh the row for this endpoint and forget its earlier failures."""
    digest = endpoint_hash(data.endpoint)
    fresh = {
        "keys_ciphertext": encrypt(data.keys.raw(), key, digest.encode()),
        "key_id": key_id,
        "platform": data.platform,
        "consent_text_version": data.consent_text_version,
        "consent_at": datetime.now(UTC),
        "source": data.source,
        "failure_count": 0,
    }
    await session.execute(
        insert(PushSubscription)
        .values(id=uuid7(), endpoint_hash=digest, endpoint=data.endpoint, **fresh)
        .on_conflict_do_update(
            index_elements=["endpoint_hash"], set_=fresh | {"updated_at": func.now()}
        )
    )
    await session.commit()


async def remove_subscription(session: AsyncSession, endpoint: str) -> None:
    await session.execute(
        delete(PushSubscription).where(PushSubscription.endpoint_hash == endpoint_hash(endpoint))
    )
    await session.commit()
