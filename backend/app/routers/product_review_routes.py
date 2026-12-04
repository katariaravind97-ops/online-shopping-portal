from fastapi import APIRouter, Depends, HTTPException, Query, status
from sqlalchemy import desc, func, select
from sqlalchemy.orm import Session

from app.database import get_db
from app.dependencies import get_current_user
from app.models import Product, ProductReview, User
from app.schemas import ProductReviewCreate, ProductReviewListResponse, ProductReviewResponse

router = APIRouter(prefix="/api/reviews", tags=["Product reviews"])


def _reviewer_display_name(name: str) -> str:
    parts = name.strip().split()
    if len(parts) > 1:
        return f"{parts[0]} {parts[-1][0].upper()}."
    return parts[0] if parts else "AR Market customer"


@router.get("", response_model=ProductReviewListResponse)
def list_product_reviews(
    product_id: str = Query(..., min_length=1, max_length=100),
    page: int = Query(1, ge=1),
    limit: int = Query(10, ge=1, le=50),
    db: Session = Depends(get_db),
):
    if not db.get(Product, product_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    review_filter = ProductReview.product_id == product_id
    total = db.scalar(select(func.count(ProductReview.id)).where(review_filter)) or 0
    average = db.scalar(select(func.avg(ProductReview.rating)).where(review_filter))
    distribution_rows = db.execute(
        select(ProductReview.rating, func.count(ProductReview.id))
        .where(review_filter)
        .group_by(ProductReview.rating)
    ).all()
    distribution = {str(rating): count for rating, count in distribution_rows}
    for rating in range(1, 6):
        distribution.setdefault(str(rating), 0)

    review_rows = db.execute(
        select(ProductReview, User.name)
        .join(User, User.id == ProductReview.user_id)
        .where(review_filter)
        .order_by(desc(ProductReview.created_at), desc(ProductReview.id))
        .offset((page - 1) * limit)
        .limit(limit)
    ).all()
    items = [
        ProductReviewResponse(
            id=review.id,
            rating=review.rating,
            title=review.title,
            body=review.body,
            reviewer_name=_reviewer_display_name(name),
            created_at=review.created_at,
        )
        for review, name in review_rows
    ]
    return {
        "items": items,
        "total": total,
        "average_rating": round(float(average), 1) if average is not None else None,
        "rating_distribution": distribution,
    }


@router.post(
    "",
    response_model=ProductReviewResponse,
    status_code=status.HTTP_201_CREATED,
)
def create_product_review(
    payload: ProductReviewCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    product_id = payload.product_id
    if not db.get(Product, product_id):
        raise HTTPException(status_code=status.HTTP_404_NOT_FOUND, detail="Product not found")

    existing = db.scalar(
        select(ProductReview).where(
            ProductReview.product_id == product_id,
            ProductReview.user_id == current_user.id,
        )
    )
    if existing:
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail="You have already reviewed this product",
        )

    review = ProductReview(
        product_id=product_id,
        user_id=current_user.id,
        rating=payload.rating,
        title=payload.title.strip(),
        body=payload.body.strip(),
    )
    db.add(review)
    db.commit()
    db.refresh(review)
    return ProductReviewResponse(
        id=review.id,
        rating=review.rating,
        title=review.title,
        body=review.body,
        reviewer_name=_reviewer_display_name(current_user.name),
        created_at=review.created_at,
    )
