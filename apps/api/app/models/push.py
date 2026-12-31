"""Web Push: anonymous subscriptions and the notifications sent to them."""

import enum
import uuid
from datetime import datetime

from sqlalchemy import DateTime, LargeBinary, String
from sqlalchemy.orm import Mapped, mapped_column

from app.db.base import Base, IdMixin, TimestampMixin


class BroadcastStatus(enum.StrEnum):
    PENDING = "pending"
    SENDING = "sending"
    DONE = "done"


class PushSubscription(IdMixin, TimestampMixin, Base):
    __tablename__ = "push_subscriptions"

    # SHA-256 of the endpoint: the lookup key, so a search never carries the endpoint itself.
    endpoint_hash: Mapped[str] = mapped_column(String(64), unique=True)
    endpoint: Mapped[str] = mapped_column(String(2048))
    keys_ciphertext: Mapped[bytes] = mapped_column(LargeBinary)
    key_id: Mapped[str] = mapped_column(String(40))
    platform: Mapped[str] = mapped_column(String(10))
    consent_text_version: Mapped[str] = mapped_column(String(20))
    consent_at: Mapped[datetime] = mapped_column(DateTime(timezone=True))
    source: Mapped[str] = mapped_column(String(40))
    failure_count: Mapped[int] = mapped_column(default=0)
    last_success_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    # The newest broadcast handled for this subscription, so an interrupted send can resume.
    last_broadcast_id: Mapped[uuid.UUID | None]


class PushBroadcast(IdMixin, TimestampMixin, Base):
    __tablename__ = "push_broadcasts"

    # SHA-256 of title, body and path, to refuse a repeat within a day.
    message_hash: Mapped[str] = mapped_column(String(64), index=True)
    title: Mapped[str] = mapped_column(String(80))
    body: Mapped[str] = mapped_column(String(160))
    url: Mapped[str] = mapped_column(String(200))
    status: Mapped[BroadcastStatus] = mapped_column(default=BroadcastStatus.PENDING)
    completed_at: Mapped[datetime | None] = mapped_column(DateTime(timezone=True))
    sent: Mapped[int] = mapped_column(default=0)
    expired: Mapped[int] = mapped_column(default=0)
    failed: Mapped[int] = mapped_column(default=0)
