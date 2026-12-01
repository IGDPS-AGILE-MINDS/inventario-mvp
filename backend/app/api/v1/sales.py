from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy import func
from sqlmodel import Session, select

from app.db.session import get_session
from app.models.sale import Sale, SaleLine
from app.schemas.sale import SaleCreate, SaleList, SaleRead
from app.services.sale_service import register_sale, sale_lines

router = APIRouter(prefix="/sales", tags=["sales"])


def _from_lines(sale: Sale, lines: list[SaleLine]) -> SaleRead:
    return SaleRead.model_validate({
        "id": sale.id, "created_at": sale.created_at, "total": sale.total,
        "cost_total": sale.cost_total, "lines": lines,
    })


def _to_read(session: Session, sale: Sale) -> SaleRead:
    return _from_lines(sale, sale_lines(session, sale.id))


def _to_reads(session: Session, sales: list[Sale]) -> list[SaleRead]:
    if not sales:
        return []
    sale_ids = [sale.id for sale in sales]
    lines = session.exec(
        select(SaleLine)
        .where(SaleLine.sale_id.in_(sale_ids))
        .order_by(SaleLine.sale_id, SaleLine.id)
    ).all()
    lines_by_sale: dict[int, list[SaleLine]] = {sale_id: [] for sale_id in sale_ids}
    for line in lines:
        lines_by_sale[line.sale_id].append(line)
    return [_from_lines(sale, lines_by_sale[sale.id]) for sale in sales]


@router.post("/", response_model=SaleRead, status_code=201)
def create_sale(data: SaleCreate, session: Session = Depends(get_session)):
    return _to_read(session, register_sale(session, data))


@router.get("/", response_model=SaleList)
def list_sales(limit: int = Query(default=50, ge=1, le=100), offset: int = Query(default=0, ge=0), session: Session = Depends(get_session)):
    sales = session.exec(select(Sale).order_by(Sale.created_at.desc(), Sale.id.desc()).offset(offset).limit(limit)).all()
    total = session.exec(select(func.count(Sale.id))).one()
    return SaleList(items=_to_reads(session, sales), total=total, limit=limit, offset=offset)


@router.get("/{sale_id}", response_model=SaleRead)
def get_sale(sale_id: int, session: Session = Depends(get_session)):
    sale = session.get(Sale, sale_id)
    if sale is None:
        raise HTTPException(404, "Venta no encontrada")
    return _to_read(session, sale)
