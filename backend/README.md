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

To read products from Supabase PostgreSQL, set `DATABASE_URL` in `backend/.env` to your Supabase database connection URI, using the installed `pg8000` driver:

```text
postgresql+pg8000://postgres:YOUR_DATABASE_PASSWORD@db.YOUR_PROJECT_REF.supabase.co:5432/postgres
```

Get the connection details from the Supabase project's **Connect** dialog. Keep the database password in `.env`; never commit it or send it in chat. The backend connects to the `public.products` table and expects the columns represented by `app/models.py` (`id`, `name`, `description`, `price`, `category`, `image_url`, and `stock`). The SQLAlchemy connection uses SSL for Supabase.

The Supabase project URL and publishable/anon API keys alone do not connect this backend to the database; `DATABASE_URL` must be set to the PostgreSQL connection URI. URL-encode special characters in the database password.

Run these commands from the `backend` directory.

## Initialize the database

Starting the backend creates the SQLAlchemy tables automatically. Run `python seed.py` to add or refresh the 25 local AR Market sample products. Do not run this seed against Supabase unless you want those demo rows inserted there. The product API reads every page from the configured database.

## API documentation

Open http://127.0.0.1:8000/docs
