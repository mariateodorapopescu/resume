# Arhitectura, explicată

Documentul ăsta e pentru tine, ca să înțelegi de ce aplicația arată așa și cum circulă datele.

## De ce nu un singur `index.html`?

Vechiul CV avea totul într-un fișier: textul, stilurile și scripturile. Merge pentru o pagină, dar:

- ca să schimbi un rând de text, editezi HTML;
- proiectele noi de pe GitHub nu apar singure;
- nu poți căuta, filtra sau pagina proiectele.

În industrie, o aplicație web se împarte în straturi, fiecare cu o singură treabă.

```
Browser ──► Nginx (frontend) ──► /api/... ──► Flask (backend) ──► MongoDB
               │                                  │
               └─ fișierele Angular gata construite└─ GitHub API (la sincronizare)
```

1. **Browserul** cere `http://localhost:8080/`. Nginx îi dă aplicația Angular (HTML + JS + CSS).
2. Angular pornește și cere datele: `GET /api/resume`.
3. Nginx vede că adresa începe cu `/api/` și trimite cererea la **Flask**.
4. Flask citește din **MongoDB** și răspunde cu JSON.
5. Angular desenează pagina din JSON.

## De ce stack-ul ăsta (MongoDB + Flask + Angular)?

Ai zis „mână liberă, dar nu SQLite”. Am ales aceleași unelte ca la blog, ca să înveți un singur set de tehnologii mai bine, nu trei pe jumătate:

- **MongoDB** — conținutul unui CV are forme diferite (un proiect are listă de realizări, o competență are listă de tag-uri, un repo are un dicționar de limbaje). Mongo păstrează astfel de „documente” direct, fără tabele de legătură. E și baza din blog.
- **Flask** — Python, pe care îl iubești; mic și ușor de citit. Fiecare rută e o funcție.
- **Angular** — framework „complet” (routing, formulare, HTTP, teste incluse), folosit mult în firme mari. Tot ce ai învățat la blog se aplică și aici.
- **Docker Compose** — pornește cele 3 servicii la fel pe orice calculator sau server.

Alternative pe care le-ai putea întâlni: PostgreSQL în loc de Mongo (date foarte relaționale), FastAPI în loc de Flask (tipuri și documentație automată), React/Vue în loc de Angular. Ideile de mai jos rămân aceleași.

## Backend (Flask)

- **Application factory** (`create_app`): aplicația se construiește într-o funcție. Testele își fac fiecare propria aplicație, cu o bază falsă.
- **Blueprints**: rutele sunt grupate pe fișiere (`public`, `auth`, `admin`).
- **Validare cu Pydantic** (`schemas.py`): orice date venite din formular sunt verificate înainte de salvare. Câmpurile necunoscute sunt respinse — asta împiedică „mass assignment” (cineva trimite `{"is_admin": true}`).
- **Rute generice de admin**: în loc de 20 de rute (4 operații × 5 colecții), avem 4 rute care primesc numele colecției. Sunt sigure pentru că numele e verificat dintr-o listă fixă, iar fiecare colecție are schema ei.
- **JWT**: după login primești un token semnat cu `SECRET_KEY`. Serverul nu ține sesiuni; verifică semnătura la fiecare cerere.
- **Servicii** (`services/`): logica care nu ține de HTTP (importul GitHub, seed-ul). Le poți apela și din terminal (`flask github-sync`).
- **Indexuri MongoDB**: `slug` unic (apare în URL), `github.name` unic (un repo = un proiect).

## Frontend (Angular)

- **Componente standalone și signals**: stilul modern Angular. Un `signal` e o valoare care anunță singură pagina când se schimbă.
- **`core/`** — ce e folosit peste tot: `ApiService` (singurul loc care știe adresele API), `AuthService`, interceptorul care pune token-ul la cererile de admin, guard-ul care blochează `/admin` fără login.
- **`shared/`** — componente refolosite: `ProjectCard`, directiva `appReveal` (animația la derulare), bara de progres.
- **`pages/`** — fiecare pagină e o rută. Paginile în afară de CV sunt încărcate „lazy” (doar când intri pe ele).
- **Filtrele stau în URL** (`/projects?language=C&sort=recent`): poți trimite cuiva exact căutarea ta, iar butonul Back merge corect.
- **Formular generic de admin**: câmpurile fiecărui tip de conținut sunt descrise în `admin/fields.ts`; un singur component desenează toate formularele.
- **Design tokens** (`styles/_tokens.scss`): culorile și fonturile vechiului CV, într-un singur loc.

## Cum adaugi ceva nou (exemplu: secțiunea „Publications”)

1. backend: o schemă nouă în `schemas.py`, adaugi numele în `LIST_COLLECTIONS` (`db.py`) și în `SCHEMAS`;
2. backend: o linie în `/api/resume` (`routes/public.py`);
3. frontend: tipul în `core/models.ts`, câmpurile în `admin/fields.ts`, un tab în dashboard;
4. frontend: secțiunea în `pages/home/home.html`;
5. un test pentru fiecare parte.

## Ce ar urma pentru producție

- un domeniu și HTTPS (de exemplu un VPS cu Docker și Caddy/Traefik, sau Render/Railway);
- MongoDB Atlas în loc de containerul local, cu backup-uri;
- SSR (randare pe server) pentru SEO mai bun, ca la blog în faza 3;
- un job programat care rulează `flask github-sync` zilnic.
