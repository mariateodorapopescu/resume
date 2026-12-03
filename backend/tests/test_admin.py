from tests.conftest import PASSWORD


def test_login_wrong_password(client):
    res = client.post("/api/auth/login", json={"username": "popi", "password": "gresit"})
    assert res.status_code == 401


def test_login_is_rate_limited(client):
    codes = [client.post("/api/auth/login", json={"username": "x", "password": "y"}).status_code for _ in range(7)]
    assert codes[-1] == 429


def test_admin_routes_require_token(client, seeded):
    assert client.get("/api/admin/projects").status_code == 401
    bad = {"Authorization": "Bearer nu-e-un-token"}
    assert client.get("/api/admin/projects", headers=bad).status_code == 401


def test_create_update_delete_project(client, seeded, auth_headers):
    new = {"slug": "proiect-nou", "title": "Proiect nou", "tech": ["Python"], "featured": True}
    res = client.post("/api/admin/projects", json=new, headers=auth_headers)
    assert res.status_code == 201
    pid = res.get_json()["id"]

    upd = client.put(f"/api/admin/projects/{pid}", json={**new, "title": "Titlu schimbat"}, headers=auth_headers)
    assert upd.get_json()["title"] == "Titlu schimbat"

    assert client.delete(f"/api/admin/projects/{pid}", headers=auth_headers).status_code == 204
    assert client.get("/api/projects/proiect-nou").status_code == 404


def test_validation_rejects_unknown_fields_and_bad_urls(client, seeded, auth_headers):
    res = client.post("/api/admin/projects", json={"slug": "x", "title": "X", "is_admin": True}, headers=auth_headers)
    assert res.status_code == 422
    res = client.post("/api/admin/projects", json={"slug": "x", "title": "X", "demo_url": "javascript:alert(1)"},
                      headers=auth_headers)
    assert res.status_code == 422


def test_duplicate_slug_is_conflict(client, seeded, auth_headers):
    res = client.post("/api/admin/projects", json={"slug": "elf-dynamic-loader", "title": "Dublură"}, headers=auth_headers)
    assert res.status_code == 409


def test_hide_project_with_flags(client, seeded, auth_headers):
    p = client.get("/api/projects/elf-dynamic-loader").get_json()
    client.patch(f"/api/admin/projects/{p['id']}/flags", json={"hidden": True}, headers=auth_headers)
    assert client.get("/api/projects/elf-dynamic-loader").status_code == 404


def test_update_keeps_github_data(client, seeded, auth_headers):
    p = client.get("/api/projects/intelligent-timetable-generator").get_json()
    body = {k: v for k, v in p.items() if k not in ("id", "github", "updated_at", "github_synced_at")}
    body["summary"] = "Rezumat nou"
    res = client.put(f"/api/admin/projects/{p['id']}", json=body, headers=auth_headers)
    assert res.status_code == 200
    assert res.get_json()["github"]["name"] == "orareeee"


def test_profile_update_rejects_dangerous_contact(client, seeded, auth_headers):
    profile = client.get("/api/profile").get_json()
    profile["contacts"].append({"kind": "other", "label": "x", "url": "javascript:alert(1)"})
    assert client.put("/api/admin/profile", json=profile, headers=auth_headers).status_code == 422


def test_unknown_collection(client, auth_headers):
    assert client.get("/api/admin/users", headers=auth_headers).status_code == 404


def test_me(client, auth_headers):
    assert client.get("/api/auth/me", headers=auth_headers).get_json() == {"username": "popi"}


def test_no_login_without_configured_password(app, client):
    app.config["ADMIN_PASSWORD_HASH"] = ""
    assert client.post("/api/auth/login", json={"username": "popi", "password": PASSWORD}).status_code == 401


def test_admin_can_add_research_and_rejects_unsafe_links(client, auth_headers):
    ok = {"title": "Paper nou", "venue": "Conf", "links": [{"label": "PDF", "url": "https://example.org/p.pdf"}]}
    assert client.post("/api/admin/research", json=ok, headers=auth_headers).status_code == 201
    bad = {"title": "X", "links": [{"label": "rău", "url": "javascript:alert(1)"}]}
    assert client.post("/api/admin/research", json=bad, headers=auth_headers).status_code == 422
