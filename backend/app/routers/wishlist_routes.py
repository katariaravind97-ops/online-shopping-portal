from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.database import get_db
from app.dependencies import get_current_user
from app.models import Product, User, WishlistItem
from app.schemas import WishlistResponse

router = APIRouter(prefix="/api/wishlist", tags=["Wishlist"])


@router.get("", response_model=list[WishlistResponse])
def get_wishlist(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    return list(db.scalars(select(WishlistItem).where(WishlistItem.user_id == current_user.id)))


@router.post("/{product_id}", response_model=WishlistResponse, status_code=status.HTTP_201_CREATED)
def add_wishlist(product_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    if not db.get(Product, product_id):
        raise HTTPException(status_code=404, detail="Product not found")
    item = db.scalar(select(WishlistItem).where(WishlistItem.user_id == current_user.id, WishlistItem.product_id == product_id))
    if item:
        return item
    item = WishlistItem(user_id=current_user.id, product_id=product_id)
    db.add(item)
    db.commit()
    db.refresh(item)
    return item


@router.delete("/{product_id}", status_code=status.HTTP_204_NO_CONTENT)
def remove_wishlist(product_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    item = db.scalar(select(WishlistItem).where(WishlistItem.user_id == current_user.id, WishlistItem.product_id == product_id))
    if not item:
        raise HTTPException(status_code=404, detail="Wishlist item not found")
    db.delete(item)
    db.commit()
