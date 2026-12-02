from fastapi import HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session
from app.models import CartItem, Order, OrderItem, User


def create_order(db: Session, user: User, shipping_address: str) -> Order:
    cart_items = list(db.scalars(select(CartItem).where(CartItem.user_id == user.id)))
    if not cart_items:
        raise HTTPException(status_code=400, detail="Cart is empty")

    total = 0.0
    for item in cart_items:
        if item.quantity < 1:
            raise HTTPException(status_code=400, detail="Invalid cart quantity")
        if item.quantity > item.product.stock:
            raise HTTPException(status_code=409, detail=f"Insufficient stock for {item.product.name}")
        total += float(item.product.price) * item.quantity

    order = Order(user_id=user.id, total_amount=total, status="Pending", shipping_address=shipping_address)
    db.add(order)
    db.flush()

    for item in cart_items:
        db.add(OrderItem(
            order_id=order.id,
            product_id=item.product_id,
            product_name=item.product.name,
            price=item.product.price,
            quantity=item.quantity,
        ))
        item.product.stock -= item.quantity

    db.query(CartItem).filter(CartItem.user_id == user.id).delete()
    db.commit()
    db.refresh(order)
    return order
