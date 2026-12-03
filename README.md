# Portofoliu — Maria-Teodora Popescu

Vechiul CV dintr-un singur `index.html`, transformat într-o aplicație web ca cele din industrie:

- **frontend** separat (Angular) — ce vede vizitatorul;
- **backend** separat (Flask, Python) — un API JSON;
- **bază de date** MongoDB — tot conținutul (profil, educație, experiență, proiecte, competențe, cercetare, activități);
- **panou de administrare** cu login — editezi conținutul fără să atingi codul;
- **import automat din GitHub** — toate repo-urile tale **publice** devin proiecte;
- **teste** automate (backend + frontend) și **Docker** (pornești totul cu o comandă).

Textul din CV a fost extras automat din vechiul `index.html`, neschimbat. Aspectul (fonturi Georgia/Courier, gri-ardezie, carduri, animații la derulare, bara de progres, butonul „sus”) e păstrat.

---

## 1. Pornire rapidă cu Docker (recomandat)

Ai nevoie doar de Docker.

```bash
cp .env.example .env
# 1) pune o cheie secretă în .env la SECRET_KEY:
python3 -c "import secrets; print(secrets.token_hex(32))"
# 2) generează parola de admin (vezi secțiunea 2) și pune linia în .env

docker compose up --build -d          # pornește mongo + backend + frontend
docker compose exec backend flask seed           # importă CV-ul și proiectele (o singură dată)
docker compose exec backend flask github-sync    # opțional: aduce repo-urile la zi din GitHub
```

Deschide **http://localhost:8484**. Administrarea e la **http://localhost:8484/admin**.

Oprire: `docker compose down` (datele rămân în volumul `mongo-data`).

## 2. Parola de administrator

Parola nu se păstrează nicăieri în clar, doar „hash”-ul ei (o amprentă din care nu se poate reconstitui parola).

```bash
cd backend
python3 -m venv .venv && source .venv/bin/activate
pip install -r requirements.txt
flask --app wsgi hash-password
```

Comanda îți afișează o linie `ADMIN_PASSWORD_HASH='scrypt:...'`. Copiaz-o în `.env`, **cu tot cu ghilimelele simple** (hash-ul conține `$`, iar fără ghilimele Docker l-ar strica).

## 3. Rulare pentru dezvoltare (fără Docker pentru cod)

Ai nevoie de Python 3.11+, Node 22+ și un MongoDB (cel mai simplu: `docker run -d -p 27027:27017 --name portofoliu-mongo mongo:8`).

```bash
# terminal 1 — backend (http://localhost:5100)
cd backend
source .venv/bin/activate
pip install -r requirements-dev.txt
flask --app wsgi seed
flask --app wsgi run --debug --port 5100

# terminal 2 — frontend (http://localhost:4400)
cd frontend
npm install
npm start
```

`npm start` folosește `proxy.conf.json`: orice cerere către `/api` ajunge la Flask pe portul 5100.

**Porturi folosite pe calculator:** 8484 (site-ul din Docker), 4400 (Angular în dezvoltare), 5100 (Flask în dezvoltare), 27027 (Mongo în dezvoltare). Am evitat 80, 3000, 3100, 3200, 4200, 4321, 5434, 8080, 8081, 8090 și 8787, folosite de alte proiecte.

## 4. Teste

```bash
cd backend && pytest          # 24 de teste: API, securitate, import GitHub
cd frontend && npx ng test --watch=false   # teste pentru componente și funcții
```

Testele de backend folosesc `mongomock` (o bază MongoDB falsă, în memorie), deci nu ai nevoie de Mongo pornit. Importul din GitHub e testat cu o sesiune HTTP falsă, fără internet.

## 5. Ce face fiecare parte

```
portofoliu/
├── docker-compose.yml     cele 3 servicii: mongo, backend, frontend
├── .env.example           modelul pentru setările secrete (.env nu se urcă pe GitHub)
├── backend/               API-ul Flask
│   ├── app/
│   │   ├── __init__.py    create_app(): asamblează aplicația
│   │   ├── config.py      setările, citite din variabile de mediu
│   │   ├── db.py          conexiunea la MongoDB și indexurile
│   │   ├── schemas.py     forma datelor (Pydantic) — validează tot ce intră
│   │   ├── auth.py        login cu JWT, decoratorul @require_admin
│   │   ├── routes/        public.py (citire), auth.py (login), admin.py (scriere)
│   │   ├── services/      github_sync.py (import repo-uri), seed.py (date inițiale)
│   │   └── cli.py         comenzile flask seed / github-sync / hash-password
│   ├── seed/              cv.json (textul CV-ului), github_repos.json (copie a repo-urilor publice)
│   └── tests/
└── frontend/              aplicația Angular
    ├── src/app/core/      modele, ApiService, autentificare, interceptor, guard
    ├── src/app/shared/    componente refolosite: card de proiect, animații, bara de progres
    ├── src/app/pages/     CV (home), lista de proiecte, pagina unui proiect, 404
    ├── src/app/admin/     login și panoul de administrare (formular generic)
    ├── src/styles/        culorile și fonturile („design tokens”)
    └── nginx.conf         în producție: servește site-ul și trimite /api la backend
```

Detalii despre arhitectură și de ce am ales fiecare lucru: [docs/ARHITECTURA.md](docs/ARHITECTURA.md).

## 6. API (pe scurt)

| Metodă | Adresă | Ce face |
| --- | --- | --- |
| GET | `/api/resume` | tot conținutul paginii principale |
| GET | `/api/projects?q=&language=&source=&sort=&page=` | proiecte cu căutare, filtre, paginare |
| GET | `/api/projects/<slug>` | un proiect |
| GET | `/api/projects/languages` | limbajele, cu numărul de proiecte |
| POST | `/api/auth/login` | primești token-ul de admin (max. 5 încercări/minut) |
| GET/POST | `/api/admin/<colecție>` | listă / adăugare (cere token) |
| PUT/DELETE | `/api/admin/<colecție>/<id>` | modificare / ștergere (cere token) |
| PATCH | `/api/admin/projects/<id>/flags` | evidențiat / ascuns |
| PUT | `/api/admin/profile` | profilul |
| POST | `/api/admin/github/sync` | importă repo-urile publice din GitHub |

Colecțiile: `projects`, `experience`, `education`, `skills`, `activities`, `research`.

## 7. Importul din GitHub

- se iau **doar repo-urile publice**, fără fork-uri (setarea `GITHUB_INCLUDE_FORKS`);
- un repo nou devine proiect **ne-evidențiat** (apare la „Projects”, nu pe prima pagină); îl bifezi în admin dacă îl vrei pe prima pagină;
- la o nouă sincronizare se actualizează doar datele din GitHub (stele, limbaje, data). **Titlul, rezumatul și ce ai scris tu rămân neschimbate**;
- proiectele din CV care au repo (ex. „Intelligent Timetable Generator” ↔ `orareeee`) sunt unite cu repo-ul, nu dublate;
- repo-ul de profil `mariateodorapopescu/mariateodorapopescu` e importat ca ascuns.

Fără token, GitHub permite 60 de cereri pe oră; o sincronizare folosește ~55 (o cerere pe repo pentru limbaje). Dacă dai de limită, creează un token „fine-grained” fără nicio permisiune și pune-l la `GITHUB_TOKEN`.

## 8. Securitate, pe scurt

- parola de admin doar ca hash; token JWT cu expirare (2 ore); login limitat la 5 încercări/minut;
- toate datele care intră sunt validate (câmpuri necunoscute respinse, link-uri `javascript:` blocate);
- căutarea nu poate fi folosită pentru a injecta expresii în MongoDB (`re.escape`);
- MongoDB nu e expus în afara Docker; backend-ul rulează ca utilizator ne-root;
- Nginx adaugă antete de securitate (CSP, X-Frame-Options etc.);
- `.env` e în `.gitignore`.
