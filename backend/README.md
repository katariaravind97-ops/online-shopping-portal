# AR Market FastAPI Backend

## Setup

```powershell
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python seed.py
uvicorn app.main:app --reload
```

To use Supabase PostgreSQL, replace `DATABASE_URL` in `backend/.env` with:

```text
postgresql+psycopg://postgres:<DATABASE_PASSWORD>@db.bstzxwzzqefquunxcgfn.supabase.co:5432/postgres
```

Set `SUPABASE_URL`, `SUPABASE_PUBLISHABLE_KEY`, and optionally `SUPABASE_ANON_KEY` from the Supabase project's API settings. The database password should remain in `.env` and must not be committed.

Run these commands from the `backend` directory.

## Initialize the database

Starting the backend creates the SQLAlchemy tables automatically. Run `python seed.py` to add or refresh the existing AR Market sample products.

## API documentation

Open http://127.0.0.1:8000/docs
