"""Legătura cu MongoDB.

MongoDB păstrează „documente” (asemănătoare cu obiecte JSON) în „colecții”
(asemănătoare cu tabelele din SQL). Aici deschidem conexiunea o singură dată
și creăm indexurile de care avem nevoie.
"""
from flask import current_app
from pymongo import ASCENDING, MongoClient

# Colecțiile pe care le are aplicația. Admin-ul poate edita doar acestea.
LIST_COLLECTIONS = ("projects", "experience", "education", "skills", "activities", "research")


def init_db(app, db=None):
    """Atașează baza de date la aplicație. În teste primim o bază falsă (mongomock)."""
    if db is None:
        client = MongoClient(app.config["MONGO_URI"], serverSelectionTimeoutMS=5000, tz_aware=True)
        db = client[app.config["MONGO_DB"]]
    app.extensions["mongo_db"] = db
    ensure_indexes(db)


def get_db():
    return current_app.extensions["mongo_db"]


def ensure_indexes(db):
    # slug-ul unui proiect apare în URL, deci trebuie să fie unic
    db.projects.create_index([("slug", ASCENDING)], unique=True)
    # un repo GitHub corespunde cel mult unui proiect (sparse = ignoră proiectele fără repo)
    db.projects.create_index([("github.name", ASCENDING)], unique=True, sparse=True)
    db.projects.create_index([("featured", ASCENDING), ("order", ASCENDING)])
    for name in ("experience", "education", "skills", "activities", "research"):
        db[name].create_index([("order", ASCENDING)])
