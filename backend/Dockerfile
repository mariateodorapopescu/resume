# Imaginea backend-ului: Python + Flask servit de gunicorn
FROM python:3.13-slim

# nu scrie fișiere .pyc și afișează log-urile imediat
ENV PYTHONDONTWRITEBYTECODE=1 PYTHONUNBUFFERED=1

WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt

COPY app ./app
COPY seed ./seed
COPY wsgi.py .

# rulăm ca utilizator obișnuit, nu ca root (mai sigur)
RUN useradd --create-home appuser
USER appuser

ENV FLASK_APP=wsgi.py
EXPOSE 5000
CMD ["gunicorn", "--bind", "0.0.0.0:5000", "--workers", "2", "--access-logfile", "-", "wsgi:app"]
