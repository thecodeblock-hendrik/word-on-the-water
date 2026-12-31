"""Web Push subscriptions, called by the web server with the service token."""

from typing import Annotated

import structlog
from fastapi import APIRouter, BackgroundTasks, Depends, Request, Response
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.crypto import load_key
from app.core.errors import ApiError
from app.core.rate_limit import RateLimiter, client_ip, get_rate_limiter
from app.db.session import get_session
from app.integrations.push import PushSender, get_push_sender
from app.jobs.drain_push import drain_now
from app.schemas.push import (
    PushBroadcastRequest,
    PushBroadcastResponse,
    PushSubscribeRequest,
    PushSubscribeResponse,
    PushUnsubscribeRequest,
)
from app.services.push_broadcasts import create_broadcast
from app.services.push_subscriptions import remove_subscription, save_subscription

log = structlog.get_logger()

# Turning notifications on or off, per visitor address and hour.
CHANGES_PER_IP = 10
SENDS_PER_IP = 30
WINDOW_SECONDS = 3600


def push_settings(settings: Annotated[Settings, Depends(get_settings)]) -> Settings:
    if not settings.web_push_enabled:
        raise ApiError(503, "push_unavailable", "Notifications are not available right now.")
    return settings


def push_key(settings: Settings) -> tuple[bytes, str]:
    key, key_id = settings.push_encryption_key, settings.push_encryption_key_id
    if key is None or key_id is None:
        log.error("push_not_configured")
        raise ApiError(503, "push_unavailable", "Notifications are not available right now.")
    return load_key(key.get_secret_value()), key_id


router = APIRouter(prefix="/push", tags=["push"])


@router.post("/subscriptions")
async def subscribe(
    request: Request,
    data: PushSubscribeRequest,
    settings: Annotated[Settings, Depends(push_settings)],
    session: Annotated[AsyncSession, Depends(get_session)],
    limiter: Annotated[RateLimiter, Depends(get_rate_limiter)],
) -> PushSubscribeResponse:
    """The same 200 body for a new subscription and a repeated one."""
    await limiter.hit("push_subscribe", client_ip(request), CHANGES_PER_IP, WINDOW_SECONDS)
    await save_subscription(session, data, *push_key(settings))
    return PushSubscribeResponse()


@router.delete("/subscriptions", status_code=204, response_class=Response)
async def unsubscribe(
    request: Request,
    data: PushUnsubscribeRequest,
    _: Annotated[Settings, Depends(push_settings)],
    session: Annotated[AsyncSession, Depends(get_session)],
    limiter: Annotated[RateLimiter, Depends(get_rate_limiter)],
) -> None:
    """Always 204, so nobody can probe which endpoints exist."""
    await limiter.hit("push_unsubscribe", client_ip(request), CHANGES_PER_IP, WINDOW_SECONDS)
    await remove_subscription(session, data.endpoint)


@router.post("/broadcasts")
async def broadcast(
    request: Request,
    data: PushBroadcastRequest,
    settings: Annotated[Settings, Depends(push_settings)],
    session: Annotated[AsyncSession, Depends(get_session)],
    limiter: Annotated[RateLimiter, Depends(get_rate_limiter)],
    sender: Annotated[PushSender, Depends(get_push_sender)],
    background: BackgroundTasks,
) -> PushBroadcastResponse:
    """Dry run, or store the notification and start sending once the answer has gone.

    Repeating a message within a day sends nothing new, but carries on an unfinished send.
    """
    await limiter.hit("push_broadcast", client_ip(request), SENDS_PER_IP, WINDOW_SECONDS)
    key, key_id = push_key(settings)
    result = await create_broadcast(session, data)
    if data.send:
        background.add_task(drain_now, sender, key, key_id)
    return result
