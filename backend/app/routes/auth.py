from flask import Blueprint, request

from ..auth import create_token, require_admin, verify_credentials
from ..errors import ApiError
from ..extensions import limiter

bp = Blueprint("auth", __name__, url_prefix="/api/auth")


@bp.post("/login")
@limiter.limit("5 per minute")  # cel mult 5 încercări pe minut de pe aceeași adresă
def login():
    body = request.get_json(silent=True) or {}
    username, password = str(body.get("username", "")), str(body.get("password", ""))
    if not verify_credentials(username, password):
        # același mesaj pentru user greșit și parolă greșită: nu ajutăm un atacator
        raise ApiError("Utilizator sau parolă greșite", 401)
    return {"token": create_token(username)}


@bp.get("/me")
@require_admin
def me():
    from flask import g

    return {"username": g.admin}
