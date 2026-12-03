"""Rutele de administrare: creare, modificare, ștergere. Toate cer token de admin.

În loc să scriem câte 4 rute pentru fiecare colecție (proiecte, experiență...),
folosim rute generice /api/admin/<colecție>. Lista LIST_COLLECTIONS și schemele
Pydantic hotărăsc ce se poate scrie, deci rutele rămân sigure.
"""
from datetime import datetime, timezone

from flask import Blueprint, current_app, jsonify, request
from pymongo.errors import DuplicateKeyError

from ..auth import require_admin
from ..db import LIST_COLLECTIONS, get_db
from ..errors import ApiError
from ..schemas import SCHEMAS, Profile, to_document
from ..serialize import clean, parse_id
from ..services.github_sync import GithubError, sync_github

bp = Blueprint("admin", __name__, url_prefix="/api/admin")


def _collection(name):
    if name not in LIST_COLLECTIONS:
        raise ApiError("Colecție necunoscută", 404)
    return get_db()[name], SCHEMAS[name]


def _body():
    body = request.get_json(silent=True)
    if not isinstance(body, dict):
        raise ApiError("Corpul cererii trebuie să fie un obiect JSON")
    body.pop("id", None)  # id-ul vine din URL, nu din corp
    return body


@bp.get("/<name>")
@require_admin
def list_items(name):
    col, _ = _collection(name)
    return jsonify([clean(d) for d in col.find().sort("order", 1)])


@bp.post("/<name>")
@require_admin
def create_item(name):
    col, schema = _collection(name)
    doc = to_document(schema.model_validate(_body()))
    doc["updated_at"] = datetime.now(timezone.utc)
    try:
        result = col.insert_one(doc)
    except DuplicateKeyError:
        raise ApiError("Există deja un element cu același slug", 409)
    return clean(col.find_one({"_id": result.inserted_id})), 201


@bp.put("/<name>/<item_id>")
@require_admin
def update_item(name, item_id):
    col, schema = _collection(name)
    _id = parse_id(item_id)
    existing = col.find_one({"_id": _id})
    if not existing:
        raise ApiError("Elementul nu există", 404)
    body = _body()
    body.pop("updated_at", None)
    if name == "projects" and "github" not in body and existing.get("github"):
        body["github"] = existing["github"]  # datele din GitHub le gestionează sincronizarea
    doc = to_document(schema.model_validate(body))
    doc["updated_at"] = datetime.now(timezone.utc)
    try:
        col.replace_one({"_id": _id}, doc)
    except DuplicateKeyError:
        raise ApiError("Există deja un element cu același slug", 409)
    return clean(col.find_one({"_id": _id}))


@bp.patch("/projects/<item_id>/flags")
@require_admin
def project_flags(item_id):
    """Schimbare rapidă: evidențiat / ascuns / ordine (butoanele din tabel)."""
    body = _body()
    allowed = {k: body[k] for k in ("featured", "hidden") if isinstance(body.get(k), bool)}
    if isinstance(body.get("order"), int):
        allowed["order"] = body["order"]
    if not allowed:
        raise ApiError("Nimic de modificat")
    col = get_db().projects
    res = col.update_one({"_id": parse_id(item_id)}, {"$set": allowed})
    if res.matched_count == 0:
        raise ApiError("Elementul nu există", 404)
    return clean(col.find_one({"_id": parse_id(item_id)}))


@bp.delete("/<name>/<item_id>")
@require_admin
def delete_item(name, item_id):
    col, _ = _collection(name)
    res = col.delete_one({"_id": parse_id(item_id)})
    if res.deleted_count == 0:
        raise ApiError("Elementul nu există", 404)
    return "", 204


@bp.put("/profile")
@require_admin
def update_profile():
    doc = Profile.model_validate(_body()).model_dump(mode="json")
    get_db().profile.replace_one({}, doc, upsert=True)
    return doc


@bp.post("/github/sync")
@require_admin
def github_sync():
    cfg = current_app.config
    try:
        report = sync_github(
            get_db(), cfg["GITHUB_USERNAME"], token=cfg["GITHUB_TOKEN"] or None,
            include_forks=cfg["GITHUB_INCLUDE_FORKS"],
        )
    except GithubError as err:
        raise ApiError(str(err), 502)
    return report
