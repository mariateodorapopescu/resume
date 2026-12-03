"""Erorile sunt trimise mereu ca JSON, ca frontend-ul să le poată afișa frumos."""
from flask import jsonify
from pydantic import ValidationError
from werkzeug.exceptions import HTTPException


class ApiError(Exception):
    def __init__(self, message, status=400, details=None):
        super().__init__(message)
        self.message, self.status, self.details = message, status, details


def register_error_handlers(app):
    @app.errorhandler(ApiError)
    def _api_error(err):
        body = {"error": err.message}
        if err.details:
            body["details"] = err.details
        return jsonify(body), err.status

    @app.errorhandler(ValidationError)
    def _validation(err):
        details = [{"field": ".".join(str(p) for p in e["loc"]), "message": e["msg"]} for e in err.errors()]
        return jsonify({"error": "Date invalide", "details": details}), 422

    @app.errorhandler(HTTPException)
    def _http(err):
        return jsonify({"error": err.description or err.name}), err.code

    @app.errorhandler(Exception)
    def _unexpected(err):  # nu arătăm niciodată detalii interne vizitatorilor
        app.logger.exception("Eroare neașteptată")
        return jsonify({"error": "Eroare internă"}), 500
