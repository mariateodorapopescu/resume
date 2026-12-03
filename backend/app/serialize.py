"""Mongo folosește ObjectId și datetime, pe care JSON nu le știe. Le convertim aici."""
from datetime import datetime

from bson import ObjectId


def clean(value):
    if isinstance(value, ObjectId):
        return str(value)
    if isinstance(value, datetime):
        return value.isoformat()
    if isinstance(value, dict):
        return {("id" if k == "_id" else k): clean(v) for k, v in value.items()}
    if isinstance(value, list):
        return [clean(v) for v in value]
    return value


def parse_id(raw: str):
    from .errors import ApiError

    if not ObjectId.is_valid(raw):
        raise ApiError("Id invalid", 404)
    return ObjectId(raw)
