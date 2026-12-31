"""Sends unfinished broadcasts, oldest first, in batches that survive an interruption."""

import asyncio
import json
import time
from collections.abc import Callable, Sequence
from dataclasses import dataclass
from datetime import UTC, datetime, timedelta
from uuid import UUID

import sentry_sdk
import structlog
from cryptography.exceptions import InvalidTag
from sqlalchemy import ColumnElement, and_, func, or_, select, update
from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker

from app.core.crypto import decrypt
from app.db.session import get_engine
from app.integrations.push import PushSender
from app.models import PushBroadcast, PushSubscription
from app.models.push import BroadcastStatus

log = structlog.get_logger()
LIFETIME = timedelta(hours=48)
BATCH_SIZE = 20
TIME_BUDGET_SECONDS = 25.0
DELIVERED = {200, 201, 202}
GONE = {404, 410}
# Refusals that point at us (a key or payload fault) when nothing in the batch got through.
REFUSED = {400, 401, 403, 413}


@dataclass
class PushCounts:
    sent: int = 0
    expired: int = 0
    failed: int = 0
    stopped: bool = False


def _due(broadcast: PushBroadcast) -> ColumnElement[bool]:
    """Subscribed before it was written, and not yet handled for it or a newer one."""
    handled = PushSubscription.last_broadcast_id
    return and_(
        PushSubscription.created_at <= broadcast.created_at,
        or_(handled.is_(None), handled < broadcast.id),
    )


def _payload(broadcast: PushBroadcast) -> bytes:
    message = {"title": broadcast.title, "body": broadcast.body, "url": broadcast.url}
    return json.dumps(message | {"tag": broadcast.id.hex}).encode()


class _Drain:
    def __init__(
        self,
        session: AsyncSession,
        sender: PushSender,
        key: bytes,
        key_id: str,
        now: datetime,
    ) -> None:
        self.session, self.sender, self.now = session, sender, now
        self.key, self.key_id = key, key_id
        self.counts = PushCounts()

    def _stop(self, reason: str) -> None:
        """Our fault, not the visitors': report it and leave every row as it was."""
        self.counts.stopped = True
        log.error("push_send_stopped", reason=reason)
        sentry_sdk.capture_message("Web push sending stopped", level="error")

    async def _answers(
        self, broadcast: PushBroadcast, rows: Sequence[PushSubscription]
    ) -> list[int] | None:
        ttl = int((broadcast.created_at + LIFETIME - self.now).total_seconds())
        try:
            if any(row.key_id != self.key_id for row in rows):
                raise InvalidTag
            keys = [decrypt(r.keys_ciphertext, self.key, r.endpoint_hash.encode()) for r in rows]
        except InvalidTag:
            self._stop("encryption_key")
            return None
        payload = _payload(broadcast)
        return await asyncio.gather(
            *(
                self.sender.send(row.endpoint, key, payload, ttl, broadcast.id.hex)
                for row, key in zip(rows, keys, strict=True)
            )
        )

    async def batch(self, broadcast: PushBroadcast, skip: set[UUID]) -> bool:
        """Send to the next rows and record the outcome. False when there is nothing more."""
        rows = (
            await self.session.scalars(
                select(PushSubscription)
                .where(_due(broadcast), PushSubscription.id.not_in(skip))
                .limit(BATCH_SIZE)
                .with_for_update(skip_locked=True)
            )
        ).all()
        if not rows:
            return False
        answers = await self._answers(broadcast, rows)
        if answers is None:
            return False
        refused = REFUSED.intersection(answers)
        if refused and not DELIVERED.intersection(answers):
            self._stop(f"status_{min(refused)}")
            return False
        await self._record(broadcast, rows, answers, skip)
        return True

    async def _record(
        self,
        broadcast: PushBroadcast,
        rows: Sequence[PushSubscription],
        answers: list[int],
        skip: set[UUID],
    ) -> None:
        sent = expired = failed = 0
        for row, status in zip(rows, answers, strict=True):
            if status in DELIVERED:
                row.last_broadcast_id, row.last_success_at = broadcast.id, self.now
                row.failure_count = 0
                sent += 1
            elif status in GONE:
                await self.session.delete(row)
                expired += 1
            else:
                # Left unhandled, so a later run tries again; not again in this one.
                row.failure_count += 1
                skip.add(row.id)
                failed += 1
        await self.session.execute(
            update(PushBroadcast)
            .where(PushBroadcast.id == broadcast.id)
            .values(
                status=BroadcastStatus.SENDING,
                sent=PushBroadcast.sent + sent,
                expired=PushBroadcast.expired + expired,
                failed=PushBroadcast.failed + failed,
            )
        )
        await self.session.commit()
        self.counts.sent += sent
        self.counts.expired += expired
        self.counts.failed += failed

    async def finish(self, broadcast_id: UUID) -> None:
        await self.session.execute(
            update(PushBroadcast)
            .where(PushBroadcast.id == broadcast_id)
            .values(status=BroadcastStatus.DONE, completed_at=self.now)
        )
        await self.session.commit()


async def drain_push(
    session: AsyncSession,
    sender: PushSender,
    key: bytes,
    key_id: str,
    now: datetime | None = None,
    budget: float = TIME_BUDGET_SECONDS,
    clock: Callable[[], float] = time.monotonic,
) -> PushCounts:
    """Send what is unfinished. A notification older than 48 hours is closed unsent."""
    drain = _Drain(session, sender, key, key_id, now or datetime.now(UTC))
    deadline = clock() + budget
    unfinished = (
        await session.scalars(
            select(PushBroadcast)
            .where(PushBroadcast.status != BroadcastStatus.DONE)
            .order_by(PushBroadcast.created_at)
        )
    ).all()
    for broadcast in unfinished:
        live = drain.now < broadcast.created_at + LIFETIME
        skip: set[UUID] = set()
        while live:
            if clock() >= deadline:
                return drain.counts
            if not await drain.batch(broadcast, skip):
                break
        if drain.counts.stopped:
            await session.rollback()
            return drain.counts
        waiting = await session.scalar(
            select(func.count()).select_from(PushSubscription).where(_due(broadcast))
        )
        if not live or not waiting:
            await drain.finish(broadcast.id)
    return drain.counts


async def drain_now(sender: PushSender, key: bytes, key_id: str) -> None:
    """Send right after the request, with its own session. The cron finishes what is left."""
    try:
        async with async_sessionmaker(get_engine(), expire_on_commit=False)() as session:
            await drain_push(session, sender, key, key_id)
    except Exception as exc:  # noqa: BLE001  never raise after the response; the cron retries
        log.warning("immediate_push_failed", error=type(exc).__name__)
