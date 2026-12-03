"""Importul repo-urilor PUBLICE din GitHub în colecția `projects`.

Reguli:
- doar repo-uri publice (`private == False`), fără fork-uri (dacă nu ceri altfel);
- un repo nou devine un proiect nou, ascuns de pe prima pagină (featured=False);
- la un repo deja importat actualizăm DOAR sub-documentul `github`
  (stele, limbaje, data ultimei modificări). Titlul, descrierea și ce ai mai
  scris tu în admin rămân neatinse;
- dacă un proiect din CV are `github.name` egal cu numele repo-ului, nu se
  creează duplicat: proiectul din CV primește datele din GitHub.
"""
import re
from datetime import datetime, timezone

import requests

API = "https://api.github.com"


class GithubError(Exception):
    pass


def _get(session, url, **params):
    resp = session.get(url, params=params, timeout=15)
    if resp.status_code == 403 and resp.headers.get("X-RateLimit-Remaining") == "0":
        raise GithubError("Limita de cereri GitHub a fost atinsă. Pune un GITHUB_TOKEN în .env sau încearcă peste o oră.")
    if resp.status_code == 404:
        raise GithubError("Utilizatorul GitHub nu există")
    if not resp.ok:
        raise GithubError(f"GitHub a răspuns cu eroarea {resp.status_code}")
    return resp.json()


def fetch_public_repos(username, token=None, include_forks=False, session=None, with_languages=True):
    session = session or requests.Session()
    session.headers.update({"Accept": "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28"})
    if token:
        session.headers["Authorization"] = f"Bearer {token}"
    repos, page = [], 1
    while True:
        batch = _get(session, f"{API}/users/{username}/repos", type="owner", per_page=100, page=page, sort="pushed")
        repos.extend(batch)
        if len(batch) < 100:
            break
        page += 1
    result = []
    for r in repos:
        if r.get("private") or (r.get("fork") and not include_forks):
            continue
        langs = _get(session, r["languages_url"]) if with_languages else {}
        result.append(normalize_repo(r, langs))
    return result


def normalize_repo(r, languages=None):
    """Păstrăm doar câmpurile de care avem nevoie, cu nume stabile."""
    return {
        "name": r["name"],
        "url": r["html_url"],
        "description": r.get("description"),
        "homepage": r.get("homepage") or None,
        "language": r.get("language"),
        "languages": {k.replace(".", "_").lstrip("$"): v for k, v in (languages or {}).items()},
        "topics": r.get("topics") or [],
        "stars": r.get("stargazers_count", 0),
        "forks": r.get("forks_count", 0),
        "fork": bool(r.get("fork")),
        "archived": bool(r.get("archived")),
        "created_at": _date(r.get("created_at")),
        "pushed_at": _date(r.get("pushed_at")),
    }


def _date(raw):
    if not raw:
        return None
    if isinstance(raw, datetime):
        return raw
    return datetime.fromisoformat(raw.replace("Z", "+00:00"))


def slugify(text):
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-") or "project"


def pretty_title(repo_name):
    """`book-rest-web-server` -> `Book Rest Web Server`."""
    words = re.split(r"[-_\s]+", repo_name)
    return " ".join(w if w.isupper() else w[:1].upper() + w[1:] for w in words if w)


def upsert_repos(db, repos, hidden_names=()):
    created, updated = [], []
    now = datetime.now(timezone.utc)
    for gh in repos:
        existing = db.projects.find_one({"github.name": gh["name"]})
        if existing:
            db.projects.update_one({"_id": existing["_id"]}, {"$set": {"github": gh, "github_synced_at": now}})
            updated.append(gh["name"])
            continue
        slug = _unique_slug(db, slugify(gh["name"]))
        db.projects.insert_one({
            "slug": slug,
            "title": pretty_title(gh["name"]),
            "summary": gh["description"] or "",
            "period": gh["created_at"].strftime("%B %Y") if gh["created_at"] else "",
            "category": "GitHub",
            "tech": [gh["language"]] if gh["language"] else [],
            "highlights": [],
            "repo_url": gh["url"],
            "demo_url": gh["homepage"] if (gh["homepage"] or "").startswith("http") else None,
            "source": "github",
            "featured": False,
            "hidden": gh["name"] in hidden_names,
            "order": 1000,
            "github": gh,
            "github_synced_at": now,
        })
        created.append(gh["name"])
    return {"created": created, "updated": updated}


def _unique_slug(db, base):
    slug, n = base, 2
    while db.projects.find_one({"slug": slug}):
        slug, n = f"{base}-{n}", n + 1
    return slug


def sync_github(db, username, token=None, include_forks=False, session=None):
    repos = fetch_public_repos(username, token=token, include_forks=include_forks, session=session)
    # repo-ul special <username>/<username> e doar README-ul de profil: îl importăm ascuns
    report = upsert_repos(db, repos, hidden_names={username})
    report["total_public"] = len(repos)
    return report
