"""Testăm importul GitHub fără internet: înlocuim sesiunea HTTP cu una falsă."""
from app.services.github_sync import pretty_title, sync_github


class FakeResponse:
    def __init__(self, data, status=200, headers=None):
        self._data, self.status_code, self.headers = data, status, headers or {}
        self.ok = status < 400

    def json(self):
        return self._data


class FakeSession:
    def __init__(self, repos):
        self.repos, self.headers = repos, {}

    def get(self, url, params=None, timeout=None):
        if url.endswith("/languages"):
            return FakeResponse({"Python": 1200, "Shell": 30})
        return FakeResponse(self.repos if (params or {}).get("page", 1) == 1 else [])


def repo(name, **kw):
    base = {
        "name": name, "html_url": f"https://github.com/u/{name}", "description": "desc", "homepage": "",
        "language": "Python", "topics": [], "stargazers_count": 1, "forks_count": 0, "fork": False,
        "archived": False, "private": False, "created_at": "2024-01-02T00:00:00Z",
        "pushed_at": "2024-02-03T00:00:00Z", "languages_url": f"https://api.github.com/repos/u/{name}/languages",
    }
    return base | kw


def test_imports_only_public_non_fork_repos(db):
    session = FakeSession([repo("public-one"), repo("secret", private=True), repo("forked", fork=True)])
    report = sync_github(db, "u", session=session)
    assert report["created"] == ["public-one"]
    doc = db.projects.find_one({"github.name": "public-one"})
    assert doc["source"] == "github" and doc["featured"] is False
    assert doc["github"]["languages"] == {"Python": 1200, "Shell": 30}


def test_second_sync_updates_github_data_but_keeps_my_edits(db):
    sync_github(db, "u", session=FakeSession([repo("p")]))
    db.projects.update_one({"github.name": "p"}, {"$set": {"title": "Titlul meu"}})
    report = sync_github(db, "u", session=FakeSession([repo("p", stargazers_count=9)]))
    assert report["updated"] == ["p"]
    doc = db.projects.find_one({"github.name": "p"})
    assert doc["title"] == "Titlul meu" and doc["github"]["stars"] == 9
    assert db.projects.count_documents({}) == 1


def test_profile_repo_is_hidden(db):
    sync_github(db, "u", session=FakeSession([repo("u")]))
    assert db.projects.find_one({"github.name": "u"})["hidden"] is True


def test_pretty_title():
    assert pretty_title("book-rest-web-server") == "Book Rest Web Server"
    assert pretty_title("NASMx86-cryptography") == "NASMx86 Cryptography"
