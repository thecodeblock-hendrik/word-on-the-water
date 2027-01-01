"""Request and reply models for Web Push subscriptions."""

import base64
import binascii
from typing import Annotated, Literal

from cryptography.hazmat.primitives.asymmetric import ec
from pydantic import AfterValidator, BaseModel, ConfigDict, Field, StringConstraints

from app.services.push_hosts import is_allowed_endpoint


def _decode(value: str) -> bytes:
    """URL-safe base64, as the browser gives it: without padding."""
    try:
        return base64.b64decode(value + "=" * (-len(value) % 4), altchars=b"-_", validate=True)
    except binascii.Error as exc:
        raise ValueError("not base64url") from exc


def _public_key(value: str) -> str:
    raw = _decode(value)
    if len(raw) != 65 or raw[0] != 4:
        raise ValueError("not an uncompressed P-256 point")
    ec.EllipticCurvePublicKey.from_encoded_point(ec.SECP256R1(), raw)  # raises if off the curve
    return value


def _auth_secret(value: str) -> str:
    if len(_decode(value)) != 16:
        raise ValueError("not 16 bytes")
    return value


def _endpoint(value: str) -> str:
    if not is_allowed_endpoint(value):
        raise ValueError("not a known push service")
    return value


Endpoint = Annotated[str, Field(max_length=2048)]


class PushKeys(BaseModel):
    model_config = ConfigDict(extra="forbid")

    p256dh: Annotated[str, Field(max_length=100), AfterValidator(_public_key)]
    auth: Annotated[str, Field(max_length=30), AfterValidator(_auth_secret)]

    def raw(self) -> bytes:
        """The 65-byte public key followed by the 16-byte secret."""
        return _decode(self.p256dh) + _decode(self.auth)


class PushSubscribeRequest(BaseModel):
    model_config = ConfigDict(extra="forbid")

    endpoint: Annotated[Endpoint, AfterValidator(_endpoint)]
    keys: PushKeys
    platform: Literal["desktop", "android", "ios", "other"]
    consent_text_version: Annotated[str, Field(min_length=1, max_length=20)]
    source: Literal["thank_you", "devotional", "menu", "notifications", "card", "resubscribe"]


class PushUnsubscribeRequest(BaseModel):
    """Any address: removing one we never stored answers like removing one we did."""

    model_config = ConfigDict(extra="forbid")

    endpoint: Endpoint


class PushSubscribeResponse(BaseModel):
    status: Literal["ok"] = "ok"


def _site_path(value: str) -> str:
    """A path on this site: one leading slash, nothing a browser would read as another host."""
    plain = value.isascii() and value.isprintable() and not any(c in value for c in " \\")
    if not plain or not value.startswith("/") or value.startswith("//"):
        raise ValueError("not a path on this site")
    return value


class PushBroadcastRequest(BaseModel):
    """A notification typed by hand. Without `send` it is a dry run."""

    model_config = ConfigDict(extra="forbid")

    title: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=80)]
    body: Annotated[str, StringConstraints(strip_whitespace=True, min_length=1, max_length=160)]
    url: Annotated[str, Field(max_length=200), AfterValidator(_site_path)] = "/"
    send: bool = False


class PushBroadcastResponse(BaseModel):
    status: Literal["dry_run", "sending", "duplicate"]
    recipients: int
