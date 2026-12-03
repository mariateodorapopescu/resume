"""Punctul de intrare pentru gunicorn (serverul de producție): `gunicorn wsgi:app`."""
from app import create_app

app = create_app()
