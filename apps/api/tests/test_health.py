"""Health endpoint tests."""

from fastapi.testclient import TestClient

from resthub.main import app

client = TestClient(app)


def test_health_returns_ok() -> None:
    """The health endpoint should report the service as ok."""
    response = client.get("/health")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}
