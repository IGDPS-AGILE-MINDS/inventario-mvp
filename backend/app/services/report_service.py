"""US044 - Reporte consolidado de ventas e inventario.

Todas las cifras de ventas salen de los valores historicos guardados en cada
venta y en cada linea (precio unitario y CPPM aplicados en ese momento). Por eso
un cambio posterior del CPPM o del precio de un producto no altera los reportes.
"""

from datetime import date, datetime, time, timedelta

from fastapi import HTTPException
from sqlmodel import Session, SQLModel, select

from app.models.product import Product
from app.models.sale import Sale, SaleLine
from app.services.dashboard import get_dashboard_summary
from app.services.stock_condition import get_stock_condition

MAX_RANGE_DAYS = 366
DAILY_MAX_DAYS = 31


class ReportPeriodPoint(SQLModel):
    start: date
    end: date
    sales_count: int
    income: float
    cost_of_goods_sold: float
    gross_profit: float


class ReportProductRow(SQLModel):
    product_id: int | None
    product_name: str
    product_sku: str
    units_sold: int
    income: float
    cost_of_goods_sold: float
    gross_profit: float


class LowStockItem(SQLModel):
    id: int
    sku: str
    name: str
    quantity: int
    min_stock: int
    unit: str
    stock_condition: str


class InventorySnapshot(SQLModel):
    total_products: int
    total_units: int
    low_stock: int
    out_of_stock: int
    low_stock_items: list[LowStockItem]


class SalesReport(SQLModel):
    date_from: date
    date_to: date
    granularity: str
    sales_count: int
    units_sold: int
    income: float
    cost_of_goods_sold: float
    gross_profit: float
    gross_margin_pct: float | None
    series: list[ReportPeriodPoint]
    by_product: list[ReportProductRow]
    inventory: InventorySnapshot


def validate_range(date_from: date | None, date_to: date | None) -> None:
    if date_from and date_to and date_from > date_to:
        raise HTTPException(400, "La fecha inicial no puede ser posterior a la fecha final")
    if date_from and date_to and (date_to - date_from).days + 1 > MAX_RANGE_DAYS:
        raise HTTPException(400, f"El intervalo no puede superar {MAX_RANGE_DAYS} días")


def utc_bounds(
    date_from: date | None, date_to: date | None, tz_offset_minutes: int,
) -> tuple[datetime | None, datetime | None]:
    """Convierte dias locales del usuario en limites UTC [inicio, fin).

    Las ventas se guardan en UTC. tz_offset_minutes es la diferencia local - UTC
    (Bogota = -300). Asi una venta a las 9 p. m. en Colombia cuenta en su dia local.
    """
    offset = timedelta(minutes=tz_offset_minutes)
    start = datetime.combine(date_from, time.min) - offset if date_from else None
    end = datetime.combine(date_to + timedelta(days=1), time.min) - offset if date_to else None
    return start, end


def _money(value: float) -> float:
    return round(value + 0.0, 2)


def _bucket_start(day: date, date_from: date, granularity: str) -> date:
    if granularity == "day":
        return day
    monday = day - timedelta(days=day.weekday())
    return max(monday, date_from)


def _empty_series(date_from: date, date_to: date, granularity: str) -> dict[date, dict]:
    buckets: dict[date, dict] = {}
    current = date_from
    while current <= date_to:
        start = _bucket_start(current, date_from, granularity)
        if start not in buckets:
            end = start if granularity == "day" else min(start + timedelta(days=6 - start.weekday()), date_to)
            buckets[start] = {"start": start, "end": end, "sales_count": 0, "income": 0.0, "cost": 0.0}
        current += timedelta(days=1)
    return buckets


def build_sales_report(
    session: Session, date_from: date, date_to: date, tz_offset_minutes: int = 0,
) -> SalesReport:
    validate_range(date_from, date_to)
    start, end = utc_bounds(date_from, date_to, tz_offset_minutes)
    offset = timedelta(minutes=tz_offset_minutes)

    sales = session.exec(
        select(Sale).where(Sale.created_at >= start, Sale.created_at < end).order_by(Sale.created_at)
    ).all()
    sale_ids = [sale.id for sale in sales]
    lines = session.exec(select(SaleLine).where(SaleLine.sale_id.in_(sale_ids))).all() if sale_ids else []

    income = _money(sum(sale.total for sale in sales))
    cost = _money(sum(sale.cost_total for sale in sales))
    gross_profit = _money(income - cost)

    granularity = "day" if (date_to - date_from).days + 1 <= DAILY_MAX_DAYS else "week"
    buckets = _empty_series(date_from, date_to, granularity)
    for sale in sales:
        local_day = (sale.created_at + offset).date()
        bucket = buckets[_bucket_start(local_day, date_from, granularity)]
        bucket["sales_count"] += 1
        bucket["income"] += sale.total
        bucket["cost"] += sale.cost_total
    series = [
        ReportPeriodPoint(
            start=b["start"], end=b["end"], sales_count=b["sales_count"],
            income=_money(b["income"]), cost_of_goods_sold=_money(b["cost"]),
            gross_profit=_money(b["income"] - b["cost"]),
        )
        for b in buckets.values()
    ]

    products: dict[tuple, dict] = {}
    for line in lines:
        key = (line.product_id, line.product_sku)
        row = products.setdefault(key, {
            "product_id": line.product_id, "product_name": line.product_name,
            "product_sku": line.product_sku, "units_sold": 0, "income": 0.0, "cost": 0.0,
        })
        row["units_sold"] += line.quantity
        row["income"] += line.line_total
        row["cost"] += line.cost_total
    by_product = sorted(
        (
            ReportProductRow(
                product_id=r["product_id"], product_name=r["product_name"], product_sku=r["product_sku"],
                units_sold=r["units_sold"], income=_money(r["income"]),
                cost_of_goods_sold=_money(r["cost"]), gross_profit=_money(r["income"] - r["cost"]),
            )
            for r in products.values()
        ),
        key=lambda r: (-r.income, r.product_name),
    )

    return SalesReport(
        date_from=date_from, date_to=date_to, granularity=granularity,
        sales_count=len(sales), units_sold=sum(line.quantity for line in lines),
        income=income, cost_of_goods_sold=cost, gross_profit=gross_profit,
        gross_margin_pct=round(gross_profit / income * 100, 1) if income > 0 else None,
        series=series, by_product=by_product, inventory=build_inventory_snapshot(session),
    )


def build_inventory_snapshot(session: Session) -> InventorySnapshot:
    # Se reutilizan los conteos del dashboard para que ambas pantallas coincidan.
    summary = get_dashboard_summary(session)
    low = session.exec(
        select(Product)
        .where(Product.is_active.is_(True), Product.quantity <= Product.min_stock)
        .order_by(Product.quantity, Product.name)
    ).all()
    return InventorySnapshot(
        total_products=summary.total_products, total_units=summary.total_units,
        low_stock=summary.low_stock, out_of_stock=summary.out_of_stock,
        low_stock_items=[
            LowStockItem(
                id=p.id, sku=p.sku, name=p.name, quantity=p.quantity, min_stock=p.min_stock,
                unit=p.unit, stock_condition=get_stock_condition(p.quantity, p.min_stock).value,
            )
            for p in low
        ],
    )
