# AR Market Full-Stack E-Commerce

This project keeps the existing HTML/CSS/JavaScript storefront and adds a FastAPI + SQLAlchemy + SQLite backend.

## Backend setup (Windows)

```powershell
cd backend
python -m venv venv
venv\Scripts\activate
pip install -r requirements.txt
copy .env.example .env
python seed.py
uvicorn app.main:app --reload
```

API documentation: http://127.0.0.1:8000/docs

## Frontend

Serve the project root with VS Code Live Server or:

```powershell
python -m http.server 5500
```

Open http://127.0.0.1:5500/index.html. The configurable API URL is `http://127.0.0.1:8000` in `api.js`.

## API endpoints

- `POST /api/auth/register`
- `POST /api/auth/login`
- `GET /api/auth/me`
- `GET /api/products`
- `GET /api/products/search?q=...`
- `GET /api/products/category/{category}`
- `GET /api/products/{product_id}`
- `GET /api/cart`
- `POST /api/cart`
- `PUT /api/cart/{item_id}`
- `DELETE /api/cart/{item_id}`
- `DELETE /api/cart`
- `GET /api/wishlist`
- `POST /api/wishlist/{product_id}`
- `DELETE /api/wishlist/{product_id}`
- `POST /api/orders`
- `GET /api/orders`
- `GET /api/orders/{order_id}`

Cart, wishlist and order endpoints require `Authorization: Bearer <JWT>`. Product prices and stock are read from SQLite on the backend.
