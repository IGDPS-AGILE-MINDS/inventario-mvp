from datetime import datetime

from pydantic import Field
from sqlmodel import SQLModel


class SaleLineCreate(SQLModel):
    product_id: int = Field(ge=1)
    quantity: int = Field(gt=0)


class SaleCreate(SQLModel):
    items: list[SaleLineCreate] = Field(min_length=1)


class SaleLineRead(SQLModel):
    id: int
    product_id: int | None
    product_name: str
    product_sku: str
    quantity: int
    unit_price: float
    unit_cost: float
    line_total: float
    cost_total: float


class SaleRead(SQLModel):
    id: int
    created_at: datetime
    total: float
    cost_total: float
    lines: list[SaleLineRead]


class SaleList(SQLModel):
    items: list[SaleRead]
    total: int
    limit: int
    offset: int
