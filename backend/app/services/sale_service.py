import math

from fastapi import HTTPException
from sqlalchemy import select as sa_select
from sqlmodel import Session, select

from app.models.movement import InventoryMovement, MovementType
from app.models.product import Product, ProductStatus
from app.models.sale import Sale, SaleLine
from app.schemas.sale import SaleCreate


def register_sale(session: Session, data: SaleCreate) -> Sale:
    try:
        quantities: dict[int, int] = {}
        for item in data.items:
            quantities[item.product_id] = quantities.get(item.product_id, 0) + item.quantity

        products: dict[int, Product] = {}
        for product_id in sorted(quantities):
            product = session.execute(
                sa_select(Product).where(Product.id == product_id).with_for_update()
            ).scalar_one_or_none()
            if product is None:
                raise HTTPException(404, f"Producto {product_id} no encontrado")
            if not product.is_active:
                raise HTTPException(409, f"El producto {product.name} está desactivado")
            if product.quantity < quantities[product_id]:
                raise HTTPException(400, f"Stock insuficiente para {product.name}: disponible {product.quantity}, solicitado {quantities[product_id]}")
            cost = product.weighted_average_cost
            if cost is None or not math.isfinite(cost) or cost < 0:
                raise HTTPException(400, f"El producto {product.name} no tiene un costo promedio ponderado válido")
            if not math.isfinite(product.sale_price) or product.sale_price < 0:
                raise HTTPException(400, f"El producto {product.name} no tiene un precio de venta válido")
            products[product_id] = product

        lines: list[SaleLine] = []
        total = cost_total = 0.0
        for product_id in sorted(quantities):
            product = products[product_id]
            quantity = quantities[product_id]
            line_total = round(quantity * product.sale_price, 2)
            line_cost = round(quantity * product.weighted_average_cost, 2)
            total = round(total + line_total, 2)
            cost_total = round(cost_total + line_cost, 2)
            lines.append(SaleLine(
                product_id=product_id, product_name=product.name, product_sku=product.sku,
                quantity=quantity, unit_price=product.sale_price,
                unit_cost=product.weighted_average_cost, line_total=line_total, cost_total=line_cost,
            ))

        sale = Sale(total=total, cost_total=cost_total)
        session.add(sale)
        session.flush()
        for line in lines:
            line.sale_id = sale.id
            product = products[line.product_id]
            previous = product.quantity
            product.quantity -= line.quantity
            if product.quantity == 0:
                product.status = ProductStatus.agotado.value
            session.add(product)
            session.add(line)
            session.add(InventoryMovement(
                product_id=product.id, product_name=product.name, movement_type=MovementType.OUT.value,
                quantity=line.quantity, previous_quantity=previous, new_quantity=product.quantity,
                unit_cost=line.unit_cost, total_cost=line.cost_total, reason="venta", sale_id=sale.id,
                note=f"Venta {sale.id}",
            ))
        session.commit()
        session.refresh(sale)
        return sale
    except Exception:
        session.rollback()
        raise


def sale_lines(session: Session, sale_id: int) -> list[SaleLine]:
    return session.exec(select(SaleLine).where(SaleLine.sale_id == sale_id).order_by(SaleLine.id)).all()
