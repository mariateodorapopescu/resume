"""Autentificarea administratorului cu JWT.

Flux: trimiți user + parolă la /api/auth/login -> primești un token semnat ->
frontend-ul îl trimite la fiecare cerere de admin în antetul
`Authorization: Bearer <token>`. Serverul verifică semnătura și expirarea.
"""
from datetime import datetime, timedelta, timezone
from functools import wraps

import jwt
from flask import current_app, g, request
from werkzeug.security import check_password_hash

from .errors import ApiError

ALGORITHM = "HS256"


def verify_credentials(username: str, password: str) -> bool:
    cfg = current_app.config
    stored = cfg.get("ADMIN_PASSWORD_HASH")
    if not stored:  # fără parolă configurată, nimeni nu se poate loga
        return False
    # comparăm și user-ul, și parola; check_password_hash e rezistent la atacuri de timp
    return username == cfg["ADMIN_USERNAME"] and check_password_hash(stored, password)


def create_token(username: str) -> str:
    now = datetime.now(timezone.utc)
    payload = {
        "sub": username,
        "role": "admin",
        "iat": now,
        "exp": now + timedelta(minutes=current_app.config["JWT_EXPIRES_MINUTES"]),
    }
    return jwt.encode(payload, current_app.config["SECRET_KEY"], algorithm=ALGORITHM)


def require_admin(view):
    """Decorator: rutele marcate cu @require_admin cer un token valid."""

    @wraps(view)
    def wrapper(*args, **kwargs):
        header = request.headers.get("Authorization", "")
        if not header.startswith("Bearer "):
            raise ApiError("Autentificare necesară", 401)
        try:
            payload = jwt.decode(header[7:], current_app.config["SECRET_KEY"], algorithms=[ALGORITHM])
        except jwt.ExpiredSignatureError:
            raise ApiError("Sesiunea a expirat, autentifică-te din nou", 401)
        except jwt.InvalidTokenError:
            raise ApiError("Token invalid", 401)
        if payload.get("role") != "admin":
            raise ApiError("Acces interzis", 403)
        g.admin = payload["sub"]
        return view(*args, **kwargs)

    return wrapper
