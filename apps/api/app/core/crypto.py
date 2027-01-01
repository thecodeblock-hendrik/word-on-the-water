"""Envelope encryption for data at rest (ADR 0006), with AES-256-GCM.

Each value gets its own data key, which is stored beside it, encrypted with the master key.
The context binds the result to its row, so it cannot be copied to another one.
"""

import base64
import os

from cryptography.hazmat.primitives.ciphers.aead import AESGCM

KEY_BYTES = 32
NONCE_BYTES = 12
WRAPPED_KEY_BYTES = KEY_BYTES + 16  # the data key plus its authentication tag


def load_key(secret: str) -> bytes:
    """Decode a master key from URL-safe base64, with or without padding."""
    key = base64.urlsafe_b64decode(secret + "=" * (-len(secret) % 4))
    if len(key) != KEY_BYTES:
        raise ValueError("An encryption key must be 32 bytes")
    return key


def _seal(plaintext: bytes, key: bytes, context: bytes) -> bytes:
    nonce = os.urandom(NONCE_BYTES)
    return nonce + AESGCM(key).encrypt(nonce, plaintext, context)


def _open(sealed: bytes, key: bytes, context: bytes) -> bytes:
    return AESGCM(key).decrypt(sealed[:NONCE_BYTES], sealed[NONCE_BYTES:], context)


def encrypt(plaintext: bytes, master_key: bytes, context: bytes) -> bytes:
    data_key = AESGCM.generate_key(bit_length=KEY_BYTES * 8)
    return _seal(data_key, master_key, context) + _seal(plaintext, data_key, context)


def decrypt(blob: bytes, master_key: bytes, context: bytes) -> bytes:
    split = NONCE_BYTES + WRAPPED_KEY_BYTES
    data_key = _open(blob[:split], master_key, context)
    return _open(blob[split:], data_key, context)
