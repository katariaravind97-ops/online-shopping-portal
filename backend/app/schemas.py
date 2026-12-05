from datetime import datetime
from pydantic import BaseModel, EmailStr, Field


class UserCreate(BaseModel):
    name: str = Field(min_length=1, max_length=100)
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)


class UserLogin(BaseModel):
    email: EmailStr
    password: str = Field(min_length=1, max_length=128)


class UserResponse(BaseModel):
    id: int
    name: str
    email: str
    created_at: datetime
    model_config = {"from_attributes": True}


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    user: UserResponse


class ProductResponse(BaseModel):
    id: str
    name: str
    description: str
    price: float
    category: str
    image_url: str
    stock: int
    created_at: datetime
    model_config = {"from_attributes": True}


class ProductReviewCreate(BaseModel):
    product_id: str = Field(min_length=1, max_length=100)
    rating: int = Field(ge=1, le=5)
    title: str = Field(min_length=3, max_length=120)
    body: str = Field(min_length=10, max_length=2000)


class ProductReviewResponse(BaseModel):
    id: int
    rating: int
    title: str
    body: str
    reviewer_name: str
    created_at: datetime


class ProductReviewListResponse(BaseModel):
    items: list[ProductReviewResponse]
    total: int
    average_rating: float | None
    rating_distribution: dict[str, int]


class CartAdd(BaseModel):
    product_id: str = Field(min_length=1, max_length=100)
    quantity: int = Field(default=1, ge=1, le=100)


class CartUpdate(BaseModel):
    quantity: int = Field(ge=1, le=100)


class CartItemResponse(BaseModel):
    id: int
    product_id: str
    quantity: int
    product: ProductResponse


class WishlistResponse(BaseModel):
    id: int
    product_id: str
    product: ProductResponse


class OrderCreate(BaseModel):
    shipping_address: str = Field(min_length=10, max_length=1000)


class OrderItemResponse(BaseModel):
    id: int
    product_id: str
    product_name: str
    price: float
    quantity: int


class OrderResponse(BaseModel):
    id: int
    total_amount: float
    status: str
    shipping_address: str
    created_at: datetime
    items: list[OrderItemResponse]
