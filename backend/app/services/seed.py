"""Popularea bazei de date cu conținutul inițial.

- seed/cv.json conține textul din vechiul tău index.html, completat cu CV-ul nou (cv2.pdf);
- seed/github_repos.json e o „fotografie” a repo-urilor publice, ca aplicația să
  aibă proiecte chiar și fără internet. `flask github-sync` le aduce la zi.
"""
import json
from pathlib import Path

from ..schemas import SCHEMAS, Profile, to_document
from .github_sync import normalize_repo, upsert_repos

SEED_DIR = Path(__file__).resolve().parent.parent.parent / "seed"


def load_json(name):
    return json.loads((SEED_DIR / name).read_text(encoding="utf-8"))


def seed(db, reset=False):
    if not reset and db.profile.count_documents({}) > 0:
        return {"skipped": True, "reason": "Baza are deja date. Folosește --reset ca s-o rescrii."}
    cv = load_json("cv.json")
    snapshot = {r["name"]: normalize_repo(r) for r in load_json("github_repos.json")}

    for name in ("profile", "projects", "experience", "education", "skills", "activities", "research"):
        db[name].delete_many({})

    db.profile.insert_one(Profile.model_validate(cv["profile"]).model_dump(mode="json"))
    counts = {}
    for name in ("experience", "education", "skills", "activities", "research"):
        docs = [to_document(SCHEMAS[name].model_validate(d)) for d in cv.get(name, [])]
        if docs:
            db[name].insert_many(docs)
        counts[name] = len(docs)

    for p in cv["projects"]:
        p = dict(p)
        gh_name = p.pop("github_name", None)
        if gh_name and gh_name in snapshot:
            p["github"] = snapshot[gh_name]
        db.projects.insert_one(to_document(SCHEMAS["projects"].model_validate(p)))
    gh = upsert_repos(db, list(snapshot.values()), hidden_names={cv["profile"]["github_username"]})
    counts["projects_cv"] = len(cv["projects"])
    counts["projects_github_new"] = len(gh["created"])
    return counts
