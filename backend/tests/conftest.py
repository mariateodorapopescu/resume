"""Pregătirea testelor.

mongomock imită MongoDB în memorie, deci testele nu au nevoie de o bază reală.
Fiecare test primește o aplicație nouă, cu baza de date goală.
"""
import mongomock
import pytest
from werkzeug.security import generate_password_hash

from app import create_app
from app.extensions import limiter
from app.services.seed import seed

PASSWORD = "parola-de-test-123"


@pytest.fixture
def db():
    return mongomock.MongoClient(tz_aware=True)["test"]


@pytest.fixture
def app(db):
    app = create_app(
        {
            "TESTING": True,
            "SECRET_KEY": "test-secret",
            "ADMIN_USERNAME": "popi",
            "ADMIN_PASSWORD_HASH": generate_password_hash(PASSWORD),
        },
        db=db,
    )
    limiter.reset()
    return app


@pytest.fixture
def client(app):
    return app.test_client()


@pytest.fixture
def seeded(db, app):
    seed(db, reset=True)
    return db


@pytest.fixture
def auth_headers(client):
    token = client.post("/api/auth/login", json={"username": "popi", "password": PASSWORD}).get_json()["token"]
    return {"Authorization": f"Bearer {token}"}
