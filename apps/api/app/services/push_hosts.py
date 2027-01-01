"""The push services we will call. A visitor supplies the URL, so anything else is refused (SSRF).

A browser vendor moving to a new host shows up as refused subscriptions; add it here.
Apple: "Sending web push notifications in web apps and browsers". Microsoft: the WNS overview.
"""

import httpx

HOSTS = {"fcm.googleapis.com", "updates.push.services.mozilla.com"}
HOST_SUFFIXES = (".push.apple.com", ".notify.windows.com")


def is_allowed_endpoint(endpoint: str) -> bool:
    """HTTPS on the default port, to a known host, with nothing a parser could read two ways."""
    if not endpoint.isascii() or any(c.isspace() or c == "\\" for c in endpoint):
        return False
    try:
        url = httpx.URL(endpoint)  # the same parser that sends the request
    except httpx.InvalidURL:
        return False
    known = url.host in HOSTS or url.host.endswith(HOST_SUFFIXES)
    return url.scheme == "https" and url.port is None and not url.userinfo and known
