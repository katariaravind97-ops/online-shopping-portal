import os
from dotenv import load_dotenv
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

load_dotenv()

from app.database import engine
from app.database import Base
from app.models import User, Product, CartItem, WishlistItem, Order, OrderItem, ProductReview
from app.routers import auth_routes, product_routes, cart_routes, wishlist_routes, order_routes, product_review_routes

Base.metadata.create_all(bind=engine)

app = FastAPI(title="AR Market API", version="1.0.0")

cors_origins = [origin.strip() for origin in os.getenv(
    "CORS_ORIGINS",
    "http://127.0.0.1:5500,http://localhost:5500,http://127.0.0.1:8080,http://localhost:8080,http://127.0.0.1:8000,http://localhost:8000",
).split(",") if origin.strip()]

app.add_middleware(
    CORSMiddleware,
    allow_origins=cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth_routes.router)
app.include_router(product_routes.router)
app.include_router(cart_routes.router)
app.include_router(wishlist_routes.router)
app.include_router(order_routes.router)
app.include_router(product_review_routes.router)
