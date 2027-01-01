"""Delivers one notification to a push service (RFC 8030, 8291, 8292).

pywebpush encrypts and py-vapid signs; we POST with httpx, which does not follow redirects
(ADR 0011).
"""

import asyncio
import base64
import ipaddress
import socket
import time
from collections.abc import AsyncIterator, Awaitable, Callable
from typing import Annotated

import httpx
from fastapi import Depends
from py_vapid import Vapid02
from pywebpush import WebPusher

from app.core.config import Settings, get_settings
from app.core.errors import ApiError
from app.services.push_hosts import is_allowed_endpoint

SUBJECT = "mailto:hello@wordonthewater.net"
TOKEN_SECONDS = 12 * 3600
TIMEOUT_SECONDS = 10.0
UNREACHABLE = 0
Resolver = Callable[[str], Awaitable[list[str]]]


async def resolve_host(host: str) -> list[str]:
    found = await asyncio.get_running_loop().getaddrinfo(host, 443, type=socket.SOCK_STREAM)
    return [str(address[4][0]) for address in found]


def _b64(raw: bytes) -> str:
    return base64.urlsafe_b64encode(raw).rstrip(b"=").decode()


class PushSender:
    def __init__(
        self, client: httpx.AsyncClient, private_key: str, resolve: Resolver = resolve_host
    ) -> None:
        self.client = client
        self.vapid = Vapid02.from_string(private_key)
        self.resolve = resolve

    async def _is_public(self, host: str) -> bool:
        addresses = await self.resolve(host)
        return bool(addresses) and all(ipaddress.ip_address(a).is_global for a in addresses)

    async def send(self, endpoint: str, keys: bytes, payload: bytes, ttl: int, topic: str) -> int:
        """The push service's status, or UNREACHABLE when we could not or would not call it.

        `keys` is the 65-byte public key followed by the 16-byte secret.
        """
        if not is_allowed_endpoint(endpoint):
            return UNREACHABLE
        url = httpx.URL(endpoint)
        subscription = {
            "endpoint": endpoint,
            "keys": {"p256dh": _b64(keys[:65]), "auth": _b64(keys[65:])},
        }
        claims = {
            "sub": SUBJECT,
            "aud": f"https://{url.host}",
            "exp": int(time.time()) + TOKEN_SECONDS,
        }
        headers = self.vapid.sign(claims) | {
            "content-encoding": "aes128gcm",
            "ttl": str(ttl),
            "urgency": "normal",
            "topic": topic,
        }
        body = WebPusher(subscription).encode(payload)["body"]
        try:
            if not await self._is_public(url.host):
                return UNREACHABLE
            response = await self.client.post(url, content=body, headers=headers)
        except (OSError, httpx.HTTPError):
            return UNREACHABLE
        return response.status_code


async def get_push_sender(
    settings: Annotated[Settings, Depends(get_settings)],
) -> AsyncIterator[PushSender]:
    if settings.vapid_private_key is None:
        raise ApiError(503, "push_unavailable", "Notifications are not available right now.")
    async with httpx.AsyncClient(timeout=TIMEOUT_SECONDS) as client:
        yield PushSender(client, settings.vapid_private_key.get_secret_value())
