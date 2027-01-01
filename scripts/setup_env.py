# /// script
# dependencies = ["cryptography"]
# ///
"""Create a working local .env from .env.example. Never overwrites an existing file.

Usage: uv run scripts/setup_env.py <example> <target>
"""

import base64
import secrets
import sys
from pathlib import Path

from cryptography.hazmat.primitives.asymmetric import ec
from cryptography.hazmat.primitives.serialization import Encoding, PublicFormat

LOCAL_VALUES = {
    "DATABASE_URL": "postgresql+asyncpg://app_runtime:runtime_local@localhost:5432/wotw",
    "DATABASE_URL_DIRECT": "postgresql+asyncpg://app_migrator:migrator_local@localhost:5432/wotw",
    "REDIS_URL": "redis://localhost:6379/0",
    "API_BASE_URL": "http://localhost:8000",
    "EMAIL_PROVIDER": "smtp",
    "SMTP_HOST": "localhost",
    "SMTP_PORT": "1025",
    "PUSH_ENCRYPTION_KEY_ID": "local-1",
    # Cloudflare's test keys: the widget and the check always pass. Never used in production.
    "TURNSTILE_SECRET_KEY": "1x0000000000000000000000000000000AA",
    "NEXT_PUBLIC_TURNSTILE_SITE_KEY": "1x00000000000000000000AA",
}
GENERATED = {"SERVICE_TOKEN", "CRON_SECRET", "IP_HASH_SALT", "PUSH_ENCRYPTION_KEY", "VAPID_PRIVATE_KEY"}


def public_half(private_key: str) -> str:
    """The VAPID public key for a private one: both URL-safe base64, unpadded."""
    raw = base64.urlsafe_b64decode(private_key + "=")
    public = ec.derive_private_key(int.from_bytes(raw), ec.SECP256R1()).public_key()
    point = public.public_bytes(Encoding.X962, PublicFormat.UncompressedPoint)
    return base64.urlsafe_b64encode(point).rstrip(b"=").decode()


def fill(line: str) -> str:
    key, sep, _ = line.partition("=")
    if not sep:
        return line
    if key in GENERATED:
        return f"{key}={secrets.token_urlsafe(32)}"
    if key in LOCAL_VALUES:
        return f"{key}={LOCAL_VALUES[key]}"
    return line


def main(example: Path, target: Path) -> None:
    if target.exists():
        print(f"{target} already exists, leaving it unchanged")
        return
    lines = [fill(line) for line in example.read_text().splitlines()]
    values = dict(line.split("=", 1) for line in lines if "=" in line)
    if private := values.get("VAPID_PRIVATE_KEY"):
        public = f"NEXT_PUBLIC_VAPID_PUBLIC_KEY={public_half(private)}"
        lines = [public if line == "NEXT_PUBLIC_VAPID_PUBLIC_KEY=" else line for line in lines]
    target.write_text("\n".join(lines) + "\n")
    print(f"Created {target}")


if __name__ == "__main__":
    main(Path(sys.argv[1]), Path(sys.argv[2]))
