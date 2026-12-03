"""Rutele publice: ce vede orice vizitator. Toate sunt doar de citire (GET)."""
import re

from flask import Blueprint, jsonify, request

from ..db import get_db
from ..errors import ApiError
from ..serialize import clean

bp = Blueprint("public", __name__, url_prefix="/api")

# câmpurile pe care le trimitem în listă (fără detaliile lungi, ca răspunsul să fie mic)
LIST_FIELDS = {"highlights": 0}
VISIBLE = {"hidden": {"$ne": True}}


@bp.get("/health")
def health():
    get_db().command("ping")  # verifică și conexiunea la baza de date
    return {"status": "ok"}


@bp.get("/profile")
def profile():
    doc = get_db().profile.find_one({}, {"_id": 0})
    if not doc:
        raise ApiError("Profilul nu a fost încă importat", 404)
    return clean(doc)


def _sorted(collection, query=None, projection=None):
    return [clean(d) for d in get_db()[collection].find(query or {}, projection).sort("order", 1)]


@bp.get("/resume")
def resume():
    """Tot conținutul paginii principale într-o singură cerere."""
    db = get_db()
    return jsonify(
        profile=clean(db.profile.find_one({}, {"_id": 0}) or {}),
        education=_sorted("education"),
        experience=_sorted("experience"),
        featured_projects=_sorted("projects", {**VISIBLE, "featured": True}),
        skills=_sorted("skills"),
        activities=_sorted("activities"),
        research=_sorted("research"),
    )


@bp.get("/projects")
def projects():
    """Lista de proiecte, cu căutare, filtre și paginare.

    Parametri: q (text), language, source (cv|github|manual), featured (true),
    sort (recent|order|name), page, per_page.
    """
    args = request.args
    query = dict(VISIBLE)
    if q := args.get("q", "").strip()[:80]:
        rx = {"$regex": re.escape(q), "$options": "i"}  # re.escape: textul nu e interpretat ca regex
        query["$or"] = [{"title": rx}, {"summary": rx}, {"tech": rx}, {"github.topics": rx}, {"github.description": rx}]
    if lang := args.get("language"):
        query["$and"] = [{"$or": [{"github.language": lang}, {"tech": lang}, {f"github.languages.{_safe_key(lang)}": {"$exists": True}}]}]
    if src := args.get("source"):
        if src not in ("cv", "github", "manual"):
            raise ApiError("Sursă necunoscută")
        query["source"] = src
    if args.get("featured") == "true":
        query["featured"] = True

    sort = {
        "recent": [("github.pushed_at", -1), ("order", 1)],
        "name": [("title", 1)],
        "order": [("featured", -1), ("order", 1), ("github.pushed_at", -1)],
    }.get(args.get("sort", "order"))
    if sort is None:
        raise ApiError("Sortare necunoscută")

    page = max(_int(args.get("page"), 1), 1)
    per_page = min(max(_int(args.get("per_page"), 12), 1), 60)
    col = get_db().projects
    total = col.count_documents(query)
    items = col.find(query, LIST_FIELDS).sort(sort).skip((page - 1) * per_page).limit(per_page)
    return jsonify(items=[clean(i) for i in items], total=total, page=page, per_page=per_page)


@bp.get("/projects/languages")
def languages():
    """Limbajele folosite în proiecte, cu numărul de proiecte (pentru filtre)."""
    counts = {}
    for p in get_db().projects.find(VISIBLE, {"github.language": 1}):
        lang = (p.get("github") or {}).get("language")
        if lang:
            counts[lang] = counts.get(lang, 0) + 1
    return jsonify(sorted(({"name": k, "count": v} for k, v in counts.items()), key=lambda x: (-x["count"], x["name"])))


@bp.get("/projects/<slug>")
def project(slug):
    doc = get_db().projects.find_one({"slug": slug, **VISIBLE})
    if not doc:
        raise ApiError("Proiectul nu există", 404)
    return clean(doc)


def _int(raw, default):
    try:
        return int(raw)
    except (TypeError, ValueError):
        return default


def _safe_key(key):
    # cheile Mongo nu pot conține „.” sau începe cu „$”
    return key.replace(".", "_").lstrip("$")
