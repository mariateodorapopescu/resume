def test_resume_contains_cv_content(client, seeded):
    data = client.get("/api/resume").get_json()
    assert data["profile"]["name"] == "Maria-Teodora Popescu"
    assert data["profile"]["cv_pdf"].endswith(".pdf")
    assert data["education"][0]["degree"] == "Master's Degree in E-Government"  # cel mai recent primul
    assert data["education"][1]["details"].startswith("Overall GPA")
    assert data["education"][0]["faculty"] == "Faculty of Automatic Control and Computers"
    assert data["featured_projects"][0]["slug"] == "leave-management-system"  # ordinea din CV-ul vechi
    assert len(data["featured_projects"]) == 15  # toate proiectele din CV sunt evidențiate
    assert data["experience"][0]["role"] == "Teaching Assistant"
    assert [s["order"] for s in data["skills"]] == sorted(s["order"] for s in data["skills"])


def test_projects_include_public_github_repos_without_duplicates(client, seeded):
    data = client.get("/api/projects?per_page=60").get_json()
    names = [p["github"]["name"] for p in data["items"] if p.get("github")]
    assert len(names) == len(set(names))  # niciun repo de două ori
    assert "orareeee" in names
    # repo-ul de profil e importat, dar ascuns
    assert "mariateodorapopescu" not in names


def test_resume_has_research_with_links(client, seeded):
    research = client.get("/api/resume").get_json()["research"]
    assert len(research) == 5
    assert research[0]["venue"] == "ICAITE 2026"
    assert research[0]["links"][0]["url"].startswith("https://")


def test_new_cv_projects_are_linked_to_their_repos(client, seeded):
    p = client.get("/api/projects/skincare-recommender-system").get_json()
    assert p["github"]["name"] == "sr_cosmetice"
    data = client.get("/api/projects?per_page=60").get_json()
    names = [x["github"]["name"] for x in data["items"] if x.get("github")]
    assert names.count("sr_cosmetice") == 1 and names.count("askmeanything") == 1


def test_cv_project_is_merged_with_its_repo(client, seeded):
    p = client.get("/api/projects/intelligent-timetable-generator").get_json()
    assert p["source"] == "cv"
    assert p["github"]["name"] == "orareeee"
    assert p["highlights"]


def test_search_and_language_filter(client, seeded):
    res = client.get("/api/projects?q=marching").get_json()
    assert res["total"] >= 1
    assert all("arching" in (p["title"] + p["summary"]) for p in res["items"])
    haskell = client.get("/api/projects?language=Haskell").get_json()
    assert any(p["github"]["language"] == "Haskell" for p in haskell["items"])


def test_search_text_is_not_treated_as_regex(client, seeded):
    assert client.get("/api/projects?q=.*").get_json()["total"] == 0


def test_pagination_limits(client, seeded):
    res = client.get("/api/projects?per_page=1000&page=-3").get_json()
    assert res["per_page"] == 60 and res["page"] == 1


def test_bad_source_and_unknown_project(client, seeded):
    assert client.get("/api/projects?source=evil").status_code == 400
    assert client.get("/api/projects/nu-exista").status_code == 404


def test_languages_endpoint(client, seeded):
    langs = client.get("/api/projects/languages").get_json()
    assert langs and all(l["count"] > 0 for l in langs)
