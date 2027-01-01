import pytest
from fastapi.testclient import TestClient


@pytest.mark.parametrize(
    "headers",
    [
        {},
        {"Authorization": "Bearer wrong"},
        {"Authorization": "Bearer test-service-token"},
    ],
)
@pytest.mark.parametrize("path", ["/cron/drain-outbox", "/cron/retention"])
def test_cron_endpoints_reject_bad_credentials(
    client: TestClient, path: str, headers: dict[str, str]
) -> None:
    response = client.get(path, headers=headers)
    assert response.status_code == 401
    assert response.json()["error"]["code"] == "unauthorized"


# HEAD runs the same job as GET, so it must meet the same guard.
@pytest.mark.parametrize("path", ["/cron/drain-outbox", "/cron/retention"])
def test_cron_endpoints_reject_head_without_the_secret(client: TestClient, path: str) -> None:
    assert client.head(path).status_code == 401
