"""Schemele de date (cu Pydantic).

O schemă spune ce câmpuri are un document și de ce tip sunt. Orice date
venite din exterior (formularul de admin, GitHub) trec prin ea înainte de
a ajunge în baza de date. Câmpurile necunoscute sunt respinse („extra=forbid”),
așa nimeni nu poate strecura câmpuri ca `_id` sau `is_admin`.
"""
from datetime import datetime
from typing import Literal, Optional

from pydantic import BaseModel, ConfigDict, Field, HttpUrl, field_validator

Url = Optional[HttpUrl]


class Strict(BaseModel):
    model_config = ConfigDict(extra="forbid", str_strip_whitespace=True)


class Contact(Strict):
    kind: Literal["phone", "email", "linkedin", "github", "website", "other"]
    label: str = Field(min_length=1, max_length=120)
    url: str = Field(min_length=1, max_length=300)

    @field_validator("url")
    @classmethod
    def safe_scheme(cls, v):
        # blocăm „javascript:” și alte scheme periculoase în link-uri
        if not v.startswith(("http://", "https://", "mailto:", "tel:")):
            raise ValueError("URL-ul trebuie să înceapă cu http(s)://, mailto: sau tel:")
        return v


class Link(Strict):
    """Un link cu etichetă (ex. „Google Colab”, „Documentation”, „Paper”)."""
    label: str = Field(min_length=1, max_length=80)
    url: HttpUrl


class Profile(Strict):
    name: str = Field(min_length=1, max_length=120)
    tagline: str = Field(default="", max_length=200)
    about: str = Field(default="", max_length=5000)
    photo: str = Field(default="", max_length=300)
    cv_pdf: str = Field(default="", max_length=300)  # calea PDF-ului cu CV-ul, ex. assets/cv.pdf
    contacts: list[Contact] = []
    github_username: str = Field(default="", max_length=80)


class GithubInfo(Strict):
    name: str
    url: str
    description: Optional[str] = None
    homepage: Optional[str] = None
    language: Optional[str] = None
    languages: dict[str, int] = {}
    topics: list[str] = []
    stars: int = 0
    forks: int = 0
    fork: bool = False
    archived: bool = False
    created_at: Optional[datetime] = None
    pushed_at: Optional[datetime] = None


class Project(Strict):
    slug: str = Field(pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$", max_length=120)
    title: str = Field(min_length=1, max_length=160)
    summary: str = Field(default="", max_length=600)
    period: str = Field(default="", max_length=60)
    category: str = Field(default="", max_length=60)
    tech: list[str] = []
    highlights: list[str] = []
    repo_url: Url = None
    demo_url: Url = None
    links: list[Link] = []
    source: Literal["cv", "github", "manual"] = "manual"
    featured: bool = False
    hidden: bool = False
    order: int = 1000
    github: Optional[GithubInfo] = None


class Experience(Strict):
    role: str = Field(min_length=1, max_length=160)
    organization: str = Field(default="", max_length=200)
    period: str = Field(default="", max_length=60)
    description: str = Field(default="", max_length=3000)
    highlights: list[str] = []
    order: int = 0


class Education(Strict):
    institution: str = Field(min_length=1, max_length=200)
    faculty: str = Field(default="", max_length=200)
    degree: str = Field(default="", max_length=200)
    period: str = Field(default="", max_length=60)
    details: str = Field(default="", max_length=300)
    coursework: list[str] = []
    order: int = 0


class SkillGroup(Strict):
    name: str = Field(min_length=1, max_length=120)
    items: list[str] = []
    order: int = 0


class Activity(Strict):
    title: str = Field(min_length=1, max_length=200)
    period: str = Field(default="", max_length=60)
    description: str = Field(default="", max_length=2000)
    order: int = 0


class Research(Strict):
    """O lucrare, o prezentare sau o publicație."""
    title: str = Field(min_length=1, max_length=300)
    venue: str = Field(default="", max_length=300)
    kind: str = Field(default="", max_length=60)  # ex. Conference, Publication, Presentation
    period: str = Field(default="", max_length=60)
    description: str = Field(default="", max_length=3000)
    links: list[Link] = []
    order: int = 0


SCHEMAS = {
    "projects": Project,
    "experience": Experience,
    "education": Education,
    "skills": SkillGroup,
    "activities": Activity,
    "research": Research,
}


def to_document(model: BaseModel) -> dict:
    """Transformă un model Pydantic într-un dict salvabil în Mongo (URL-urile devin text)."""
    return model.model_dump(mode="json", exclude_none=False) | _datetimes(model)


def _datetimes(model):
    # păstrăm datele calendaristice ca obiecte datetime (Mongo le stochează nativ)
    gh = getattr(model, "github", None)
    if gh is None:
        return {}
    data = model.model_dump(mode="json")
    data["github"]["created_at"] = gh.created_at
    data["github"]["pushed_at"] = gh.pushed_at
    return {"github": data["github"]}
