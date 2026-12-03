"""Configurarea aplicației.

Toate valorile vin din variabile de mediu (fișierul .env în dezvoltare,
docker-compose în producție). Așa nu scriem niciodată parole în cod.
"""
import os


class Config:
    # Adresa bazei de date MongoDB și numele bazei
    MONGO_URI = os.environ.get("MONGO_URI", "mongodb://localhost:27027")
    MONGO_DB = os.environ.get("MONGO_DB", "portofoliu")

    # Cheia cu care semnăm token-urile JWT. TREBUIE schimbată în producție.
    SECRET_KEY = os.environ.get("SECRET_KEY", "dev-only-change-me")
    JWT_EXPIRES_MINUTES = int(os.environ.get("JWT_EXPIRES_MINUTES", "120"))

    # Contul de administrator (unul singur: tu). Parola e păstrată doar ca hash.
    ADMIN_USERNAME = os.environ.get("ADMIN_USERNAME", "admin")
    ADMIN_PASSWORD_HASH = os.environ.get("ADMIN_PASSWORD_HASH", "")

    # Importul din GitHub
    GITHUB_USERNAME = os.environ.get("GITHUB_USERNAME", "mariateodorapopescu")
    GITHUB_TOKEN = os.environ.get("GITHUB_TOKEN", "")  # opțional: mărește limita de cereri
    GITHUB_INCLUDE_FORKS = os.environ.get("GITHUB_INCLUDE_FORKS", "false").lower() == "true"

    # Limitarea numărului de cereri (protecție la ghicirea parolei)
    RATELIMIT_STORAGE_URI = os.environ.get("RATELIMIT_STORAGE_URI", "memory://")
    RATELIMIT_HEADERS_ENABLED = True

    TESTING = False
