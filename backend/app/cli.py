"""Comenzi de terminal: `flask seed`, `flask github-sync`, `flask hash-password`."""
import getpass
import json

import click
from flask import current_app
from werkzeug.security import generate_password_hash

from .db import get_db
from .services.github_sync import sync_github
from .services.seed import seed


def register_cli(app):
    @app.cli.command("seed")
    @click.option("--reset", is_flag=True, help="Șterge datele existente și le reimportă.")
    def seed_cmd(reset):
        """Importă conținutul CV-ului și proiectele GitHub (fotografia salvată)."""
        click.echo(json.dumps(seed(get_db(), reset=reset), ensure_ascii=False, indent=2))

    @app.cli.command("github-sync")
    def github_sync_cmd():
        """Aduce la zi proiectele din repo-urile publice GitHub."""
        cfg = current_app.config
        report = sync_github(get_db(), cfg["GITHUB_USERNAME"], token=cfg["GITHUB_TOKEN"] or None,
                             include_forks=cfg["GITHUB_INCLUDE_FORKS"])
        click.echo(json.dumps(report, ensure_ascii=False, indent=2))

    @app.cli.command("hash-password")
    def hash_password_cmd():
        """Generează hash-ul parolei de admin (îl pui în .env la ADMIN_PASSWORD_HASH)."""
        pwd = getpass.getpass("Parola nouă: ")
        if len(pwd) < 12:
            raise click.ClickException("Folosește cel puțin 12 caractere.")
        if pwd != getpass.getpass("Repetă parola: "):
            raise click.ClickException("Parolele nu coincid.")
        # ghilimelele simple sunt importante: hash-ul conține „$”, pe care Docker
        # Compose l-ar interpreta altfel ca pe o variabilă
        click.echo(f"ADMIN_PASSWORD_HASH='{generate_password_hash(pwd)}'")
        click.echo("Copiază linia de mai sus în fișierul .env (înlocuind linia veche).")
