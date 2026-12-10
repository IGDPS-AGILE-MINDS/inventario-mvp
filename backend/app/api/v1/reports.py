from datetime import date

from fastapi import APIRouter, Depends, Query
from sqlmodel import Session

from app.db.session import get_session
from app.services.report_service import SalesReport, build_sales_report

router = APIRouter(prefix="/reports", tags=["reports"])


@router.get(
    "/sales", response_model=SalesReport,
    description=(
        "Consolidado de ventas del intervalo (ingresos, CMV y ganancia bruta con valores históricos) "
        "y estado vigente del inventario. tz_offset_minutes = diferencia hora local - UTC (Bogotá: -300)."
    ),
)
def sales_report(
    date_from: date = Query(...),
    date_to: date = Query(...),
    tz_offset_minutes: int = Query(default=0, ge=-840, le=840),
    session: Session = Depends(get_session),
):
    return build_sales_report(session, date_from, date_to, tz_offset_minutes)
