from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.database import get_db
from app.models import Product
from app.schemas import ProductResponse

router = APIRouter(prefix="/api/products", tags=["Products"])


@router.get("", response_model=list[ProductResponse])
def list_products(page: int = Query(1, ge=1), limit: int = Query(100, ge=1, le=500), db: Session = Depends(get_db)):
    return list(db.scalars(select(Product).order_by(Product.name).offset((page - 1) * limit).limit(limit)))


@router.get("/search", response_model=list[ProductResponse])
def search_products(q: str = Query(..., min_length=1, max_length=200), page: int = Query(1, ge=1), limit: int = Query(100, ge=1, le=500), db: Session = Depends(get_db)):
    pattern = f"%{q.lower()}%"
    query = select(Product).where((Product.name.ilike(pattern)) | (Product.description.ilike(pattern)) | (Product.category.ilike(pattern)))
    return list(db.scalars(query.order_by(Product.name).offset((page - 1) * limit).limit(limit)))


@router.get("/category/{category}", response_model=list[ProductResponse])
def category_products(category: str, page: int = Query(1, ge=1), limit: int = Query(100, ge=1, le=500), db: Session = Depends(get_db)):
    query = select(Product).where(Product.category.ilike(category)).order_by(Product.name)
    return list(db.scalars(query.offset((page - 1) * limit).limit(limit)))


@router.get("/{product_id}", response_model=ProductResponse)
def product_detail(product_id: str, db: Session = Depends(get_db)):
    product = db.get(Product, product_id)
    if not product:
        raise HTTPException(status_code=404, detail="Product not found")
    return product
