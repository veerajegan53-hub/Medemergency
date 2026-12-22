# MedMango — AI Clinical History & Medical Records Platform

A full-stack healthcare app: **React (frontend) + Node.js (API) + Python (AI service) + PostgreSQL**.
The database starts completely empty — no demo/sample data anywhere.

## Project Structure

```
medmango/
├── backend/        # Node.js + Express REST API
├── ai-service/      # Python Flask AI summary service
├── frontend/        # React (Vite) app
└── database/        # PostgreSQL schema.sql
```

## Prerequisites (install once)

- Node.js 18+ and npm
- Python 3.10+
- PostgreSQL 14+ running locally (or a connection string to one)

## 1. Database setup

Create an empty database:

```bash
# in psql or pgAdmin
CREATE DATABASE medmango;
```

## 2. Backend (Node.js)

```bash
cd backend
npm install
copy .env.example .env      # Windows (use `cp` on macOS/Linux)
```

Edit `.env` and set your real PostgreSQL credentials and a long random `JWT_SECRET`.

Apply the schema (safe to re-run):

```bash
npm run init-db
```

Start the API:

```bash
npm run dev
```

The backend runs at **http://localhost:5000**. Check `http://localhost:5000/api/health`.

## 3. AI service (Python)

```bash
cd ai-service
python -m venv venv
venv\Scripts\activate         # Windows
# source venv/bin/activate    # macOS/Linux
pip install -r requirements.txt
copy .env.example .env
python app.py
```

The AI service runs at **http://localhost:6000**. It works fully offline with a
built-in rule-based summarizer. To use Claude for richer summaries instead,
set `ANTHROPIC_API_KEY` in `ai-service/.env`.

> Optional OCR: image-based report text extraction uses `pytesseract`, which
> needs the Tesseract OCR binary installed separately on your machine. If it's
> not installed, image text extraction is skipped gracefully (PDF extraction
> still works without it).

## 4. Frontend (React)

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

The app runs at **http://localhost:3000**.

## Run order

Start all three in separate terminals, in this order:
1. `backend` (`npm run dev`)
2. `ai-service` (`python app.py`)
3. `frontend` (`npm run dev`)

## First use

1. Open http://localhost:3000
2. Register a new **Patient** account — a unique Patient ID and QR code are
   generated automatically.
3. Add medical history, upload a report, then generate an AI summary.
4. In a separate browser/incognito window, register a **Doctor** account.
5. From the Doctor Portal, use **Scan Patient QR** (camera, or the manual
   entry fallback if no camera is available) using the patient's QR code
   value from their **My QR Code** page.
6. The doctor can now view the authorized patient record, add a
   consultation, and upload additional reports — all without ever
   overwriting the patient's own original entries.

## Security notes

- QR codes carry only an opaque random identifier — never medical data.
- All patient/doctor records are isolated by JWT-authenticated, role-checked
  API endpoints.
- A doctor must successfully scan a patient's QR before any record endpoint
  for that patient becomes accessible (enforced server-side via
  `access_records`).
- Passwords are hashed with bcrypt; never stored in plain text.

## Troubleshooting

- **Backend can't connect to PostgreSQL**: double-check `PGHOST`, `PGPORT`,
  `PGUSER`, `PGPASSWORD`, `PGDATABASE` in `backend/.env`.
- **AI summary button fails**: make sure `ai-service` is running on the port
  configured in `backend/.env` (`AI_SERVICE_URL`).
- **CORS errors in the browser**: confirm `FRONTEND_ORIGIN` in `backend/.env`
  matches the URL the frontend is actually running on.
