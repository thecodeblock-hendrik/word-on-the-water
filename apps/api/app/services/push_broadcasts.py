"""Accept a notification to send: the duplicate check and the weekly limit."""

import hashlib
import json
from datetime import UTC, datetime, timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import ApiError
from app.models import PushBroadcast, PushSubscription
from app.schemas.push import PushBroadcastRequest, PushBroadcastResponse

REPEAT_WINDOW = timedelta(hours=24)
LIMIT_WINDOW = timedelta(days=7)
MAX_PER_WINDOW = 10


async def create_broadcast(
    session: AsyncSession, data: PushBroadcastRequest
) -> PushBroadcastResponse:
    """Store it unless this is a dry run or a repeat. Refuses an eleventh in 7 days."""
    now = datetime.now(UTC)
    digest = hashlib.sha256(json.dumps([data.title, data.body, data.url]).encode()).hexdigest()
    # One at a time, so two commands at once cannot both pass the checks.
    await session.execute(select(func.pg_advisory_xact_lock(func.hashtext("push_broadcasts"))))
    recipients = await session.scalar(select(func.count()).select_from(PushSubscription)) or 0
    status = "dry_run"
    repeat = await session.scalar(
        select(PushBroadcast.id)
        .where(PushBroadcast.message_hash == digest, PushBroadcast.created_at > now - REPEAT_WINDOW)
        .limit(1)
    )
    if repeat is not None:
        status = "duplicate"
    else:
        recent = await session.scalar(
            select(func.count())
            .select_from(PushBroadcast)
            .where(PushBroadcast.created_at > now - LIMIT_WINDOW)
        )
        if (recent or 0) >= MAX_PER_WINDOW:
            raise ApiError(409, "weekly_limit", "Already 10 notifications in the last 7 days.")
        if data.send:
            session.add(
                PushBroadcast(
                    message_hash=digest,
                    title=data.title,
                    body=data.body,
                    url=data.url,
                    created_at=now,
                )
            )
            status = "sending"
    await session.commit()
    return PushBroadcastResponse.model_validate({"status": status, "recipients": recipients})
