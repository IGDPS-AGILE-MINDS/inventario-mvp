from datetime import datetime

from sqlmodel import Field, SQLModel

from app.models.base import utcnow


class Sale(SQLModel, table=True):
    id: int | None = Field(default=None, primary_key=True)
    created_at: datetime = Field(default_factory=utcnow, index=True)
    total: float = Field(ge=0)
    cost_total: float = Field(ge=0)


class SaleLine(SQLModel, table=True):
    __tablename__ = "sale_line"

    id: int | None = Field(default=None, primary_key=True)
    sale_id: int = Field(foreign_key="sale.id", index=True)
    product_id: int | None = Field(default=None, foreign_key="product.id", ondelete="SET NULL", index=True)
    product_name: str = Field(max_length=160)
    product_sku: str = Field(max_length=60)
    quantity: int = Field(gt=0)
    unit_price: float = Field(ge=0)
    unit_cost: float = Field(ge=0)
    line_total: float = Field(ge=0)
    cost_total: float = Field(ge=0)
