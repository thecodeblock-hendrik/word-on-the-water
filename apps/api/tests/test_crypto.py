"""Envelope encryption (ADR 0006): what goes to the database is unreadable and cannot be moved."""

import secrets

import pytest
from cryptography.exceptions import InvalidTag

from app.core.crypto import decrypt, encrypt, load_key

KEY = secrets.token_bytes(32)
PLAIN = b"p256dh-and-auth"


def test_round_trip() -> None:
    assert decrypt(encrypt(PLAIN, KEY, b"row-1"), KEY, b"row-1") == PLAIN


def test_the_stored_bytes_hide_the_plaintext_and_never_repeat() -> None:
    first, second = encrypt(PLAIN, KEY, b"row-1"), encrypt(PLAIN, KEY, b"row-1")
    assert PLAIN not in first
    assert first != second


@pytest.mark.parametrize(
    ("key", "context"),
    [(secrets.token_bytes(32), b"row-1"), (KEY, b"row-2")],
    ids=["another key", "moved to another row"],
)
def test_decrypting_fails(key: bytes, context: bytes) -> None:
    with pytest.raises(InvalidTag):
        decrypt(encrypt(PLAIN, KEY, b"row-1"), key, context)


def test_tampered_bytes_fail() -> None:
    blob = bytearray(encrypt(PLAIN, KEY, b"row-1"))
    blob[-1] ^= 1
    with pytest.raises(InvalidTag):
        decrypt(bytes(blob), KEY, b"row-1")


def test_a_key_is_32_bytes_of_url_safe_base64() -> None:
    assert len(load_key(secrets.token_urlsafe(32))) == 32
    with pytest.raises(ValueError, match="32 bytes"):
        load_key(secrets.token_urlsafe(16))
