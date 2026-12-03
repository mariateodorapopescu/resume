"""Fabrica de aplicații Flask („application factory”).

create_app() construiește aplicația pas cu pas: configurare, bază de date,
rute, erori. Așa putem crea ușor o aplicație separată pentru fiecare test.
"""
import logging

from flask import Flask

from .cli import register_cli
from .config import Config
from .db import init_db
from .errors import register_error_handlers
from .extensions import limiter
from .routes import admin, auth, public


def create_app(overrides=None, db=None):
    app = Flask(__name__)
    app.config.from_object(Config)
    if overrides:
        app.config.update(overrides)

    if not app.config["TESTING"] and app.config["SECRET_KEY"] == "dev-only-change-me":
        app.logger.warning("SECRET_KEY are valoarea implicită. Schimb-o în .env înainte de producție!")

    logging.basicConfig(level=logging.INFO)
    init_db(app, db)
    limiter.init_app(app)
    register_error_handlers(app)
    for bp in (public.bp, auth.bp, admin.bp):
        app.register_blueprint(bp)
    register_cli(app)

    @app.after_request
    def security_headers(resp):
        # antete de securitate de bază pentru răspunsurile API
        resp.headers.setdefault("X-Content-Type-Options", "nosniff")
        resp.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
        return resp

    return app
