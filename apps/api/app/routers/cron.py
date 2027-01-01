"""Endpoints called by Vercel Cron, authenticated with CRON_SECRET."""

from collections.abc import AsyncIterator
from dataclasses import asdict
from typing import Annotated

import sentry_sdk
import structlog
from fastapi import APIRouter, Depends
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.crypto import load_key
from app.core.security import require_cron_secret
from app.db.session import get_session
from app.integrations.email.base import EmailProvider
from app.integrations.email.factory import get_email_provider
from app.integrations.kit.client import KitClient
from app.integrations.kit.factory import get_kit_client, get_kit_job
from app.integrations.push import PushSender, get_push_sender
from app.jobs.drain_outbox import drain_outbox
from app.jobs.drain_push import drain_push
from app.jobs.retention import run_retention
from app.jobs.sync_kit import sync_kit
from app.services.kit_jobs import KitSubscribeJob

router = APIRouter(prefix="/cron", tags=["cron"], dependencies=[Depends(require_cron_secret)])
log = structlog.get_logger()


def email_provider(settings: Annotated[Settings, Depends(get_settings)]) -> EmailProvider:
    return get_email_provider(settings)


def kit_job(settings: Annotated[Settings, Depends(get_settings)]) -> KitSubscribeJob | None:
    return get_kit_job(settings)


def kit_source(settings: Annotated[Settings, Depends(get_settings)]) -> KitClient | None:
    return get_kit_client(settings)


async def optional_push_sender(
    settings: Annotated[Settings, Depends(get_settings)],
) -> AsyncIterator[PushSender | None]:
    """No sender while push is off or unconfigured, so the daily cron does not fail."""
    if not settings.web_push_enabled or settings.vapid_private_key is None:
        yield None
        return
    async for sender in get_push_sender(settings):
        yield sender


@router.get("/drain-outbox")
async def drain(
    session: Annotated[AsyncSession, Depends(get_session)],
    provider: Annotated[EmailProvider, Depends(email_provider)],
    kit: Annotated[KitSubscribeJob | None, Depends(kit_job)],
) -> dict[str, int]:
    result = await drain_outbox(session, provider, kit=kit)
    counts = {"sent": result.sent, "retried": result.retried, "failed": result.failed}
    log.info("outbox_drained", **counts)
    if result.failed:
        # The outbox swallows delivery errors, so Sentry would never hear of a message that has run
        # out of retries. The text is fixed: no address and no count, so these group into one issue.
        log.error("outbox_messages_failed", failed=result.failed)
        sentry_sdk.capture_message("Outbox messages failed for good", level="error")
    return counts


@router.get("/retention")
async def retention(session: Annotated[AsyncSession, Depends(get_session)]) -> dict[str, int]:
    """Delete data past its retention period (docs/privacy.md). Logs counts, never rows."""
    counts = asdict(await run_retention(session))
    log.info("retention_run", **counts)
    return counts


@router.get("/sync-kit")
async def sync_kit_status(
    session: Annotated[AsyncSession, Depends(get_session)],
    kit: Annotated[KitClient | None, Depends(kit_source)],
) -> dict[str, int]:
    """Copy each subscriber's state from Kit's list into our mirror. Counts only are logged."""
    if kit is None:
        return {"checked": 0, "updated": 0}
    counts = asdict(await sync_kit(session, kit))
    log.info("kit_synced", **counts)
    return counts


@router.get("/push-drain")
async def push_drain(
    session: Annotated[AsyncSession, Depends(get_session)],
    settings: Annotated[Settings, Depends(get_settings)],
    sender: Annotated[PushSender | None, Depends(optional_push_sender)],
) -> dict[str, int]:
    """Finish an interrupted or failed send. It never creates a notification. Counts only."""
    key, key_id = settings.push_encryption_key, settings.push_encryption_key_id
    counts = {"sent": 0, "expired": 0, "failed": 0}
    if sender is None or key is None or key_id is None:
        return counts
    result = await drain_push(session, sender, load_key(key.get_secret_value()), key_id)
    counts = {"sent": result.sent, "expired": result.expired, "failed": result.failed}
    log.info("push_drained", **counts)
    return counts
