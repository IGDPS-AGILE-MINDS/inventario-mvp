"""US044 - Historial de ventas y reporte consolidado de ventas e inventario."""

from datetime import date, datetime

from app.models.sale import Sale

REPORT = "/api/v1/reports/sales"


def _product(client, sku, quantity=20, purchase_price=4.0, sale_price=10.0, min_stock=1):
    response = client.post("/api/v1/products/", json={
        "sku": sku, "name": f"Producto {sku}", "quantity": quantity, "min_stock": min_stock,
        "purchase_price": purchase_price if quantity > 0 else None, "sale_price": sale_price,
    })
    assert response.status_code == 201, response.text
    return response.json()


def _sell(client, session, items, when=None):
    response = client.post("/api/v1/sales/", json={
        "items": [{"product_id": pid, "quantity": qty} for pid, qty in items],
    })
    assert response.status_code == 201, response.text
    sale = response.json()
    if when is not None:
        row = session.get(Sale, sale["id"])
        row.created_at = when
        session.add(row)
        session.commit()
    return sale


def _report(client, date_from, date_to, tz=0):
    response = client.get(REPORT, params={
        "date_from": date_from, "date_to": date_to, "tz_offset_minutes": tz,
    })
    assert response.status_code == 200, response.text
    return response.json()


# ---------------------------------------------------------------------------
# Totales con distintos productos, cantidades y costos historicos
# ---------------------------------------------------------------------------

def test_totales_con_distintos_productos_cantidades_y_costos(client, session):
    a = _product(client, "REP-A", quantity=20, purchase_price=4, sale_price=10)
    b = _product(client, "REP-B", quantity=10, purchase_price=2.5, sale_price=6)
    _sell(client, session, [(a["id"], 3), (b["id"], 2)], when=datetime(2026, 3, 10, 15))  # 42 / 17
    _sell(client, session, [(a["id"], 1)], when=datetime(2026, 3, 12, 15))                 # 10 / 4

    report = _report(client, "2026-03-01", "2026-03-31")

    assert report["sales_count"] == 2
    assert report["units_sold"] == 6
    assert report["income"] == 52
    assert report["cost_of_goods_sold"] == 21
    assert report["gross_profit"] == 31
    assert report["gross_margin_pct"] == 59.6

    rows = {row["product_sku"]: row for row in report["by_product"]}
    assert rows["REP-A"] == {**rows["REP-A"], "units_sold": 4, "income": 40, "cost_of_goods_sold": 16, "gross_profit": 24}
    assert rows["REP-B"] == {**rows["REP-B"], "units_sold": 2, "income": 12, "cost_of_goods_sold": 5, "gross_profit": 7}


def test_trazabilidad_los_totales_cuadran_con_productos_y_periodos(client, session):
    a = _product(client, "TRZ-A", quantity=30, purchase_price=3.33, sale_price=7.77)
    b = _product(client, "TRZ-B", quantity=30, purchase_price=1.1, sale_price=2.2)
    _sell(client, session, [(a["id"], 3), (b["id"], 7)], when=datetime(2026, 3, 2, 12))
    _sell(client, session, [(b["id"], 4)], when=datetime(2026, 3, 20, 12))

    report = _report(client, "2026-03-01", "2026-03-31")

    for field in ("income", "cost_of_goods_sold", "gross_profit"):
        assert round(sum(row[field] for row in report["by_product"]), 2) == report[field]
        assert round(sum(point[field] for point in report["series"]), 2) == report[field]
    assert sum(row["units_sold"] for row in report["by_product"]) == report["units_sold"]
    assert sum(point["sales_count"] for point in report["series"]) == report["sales_count"]


# ---------------------------------------------------------------------------
# Valores historicos: cambios posteriores no alteran el reporte
# ---------------------------------------------------------------------------

def test_cambio_posterior_de_cppm_y_precio_no_altera_reportes(client, session):
    product = _product(client, "HIS-001", quantity=10, purchase_price=4, sale_price=10)
    sale = _sell(client, session, [(product["id"], 2)], when=datetime(2026, 3, 10, 15))
    before = _report(client, "2026-03-01", "2026-03-31")

    # Nueva compra a otro costo -> cambia el CPPM; y se cambia el precio de venta
    client.post("/api/v1/movements/in", json={"product_id": product["id"], "quantity": 10, "unit_cost": 10})
    client.patch(f"/api/v1/products/{product['id']}", json={"sale_price": 99})
    assert client.get(f"/api/v1/products/{product['id']}").json()["weighted_average_cost"] != 4

    after = _report(client, "2026-03-01", "2026-03-31")
    for field in ("income", "cost_of_goods_sold", "gross_profit", "gross_margin_pct"):
        assert after[field] == before[field]
    assert after["income"] == 20
    assert after["cost_of_goods_sold"] == 8

    line = client.get(f"/api/v1/sales/{sale['id']}").json()["lines"][0]
    assert line["quantity"] == 2
    assert line["unit_price"] == 10
    assert line["unit_cost"] == 4


# ---------------------------------------------------------------------------
# Intervalo de fechas
# ---------------------------------------------------------------------------

def test_reporte_e_historial_filtran_por_intervalo_de_fechas(client, session):
    product = _product(client, "FEC-001", quantity=30)
    _sell(client, session, [(product["id"], 1)], when=datetime(2026, 3, 5, 12))
    _sell(client, session, [(product["id"], 1)], when=datetime(2026, 3, 15, 12))
    _sell(client, session, [(product["id"], 1)], when=datetime(2026, 4, 2, 12))

    assert _report(client, "2026-03-01", "2026-03-31")["sales_count"] == 2
    assert _report(client, "2026-03-15", "2026-03-15")["sales_count"] == 1

    history = client.get("/api/v1/sales/", params={"date_from": "2026-03-10", "date_to": "2026-03-31"}).json()
    assert history["total"] == 1
    assert history["items"][0]["created_at"].startswith("2026-03-15")
    assert len(history["items"][0]["lines"]) == 1

    # Sin fechas el historial sigue devolviendo todo (VentasPage no cambia)
    assert client.get("/api/v1/sales/").json()["total"] == 3


def test_venta_nocturna_cuenta_en_el_dia_local(client, session):
    product = _product(client, "TZ-001")
    # 2026-03-11 03:00 UTC = 2026-03-10 22:00 en Bogota (UTC-5)
    _sell(client, session, [(product["id"], 1)], when=datetime(2026, 3, 11, 3))

    assert _report(client, "2026-03-10", "2026-03-10", tz=-300)["sales_count"] == 1
    assert _report(client, "2026-03-10", "2026-03-10", tz=0)["sales_count"] == 0
    history = client.get("/api/v1/sales/", params={
        "date_from": "2026-03-10", "date_to": "2026-03-10", "tz_offset_minutes": -300,
    }).json()
    assert history["total"] == 1


def test_intervalo_invalido_es_rechazado(client):
    assert client.get(REPORT, params={"date_from": "2026-03-10", "date_to": "2026-03-01"}).status_code == 400
    assert client.get(REPORT, params={"date_from": "2025-01-01", "date_to": "2026-03-01"}).status_code == 400
    assert client.get(REPORT, params={"date_from": "2026-03-01"}).status_code == 422
    assert client.get("/api/v1/sales/", params={"date_from": "2026-03-10", "date_to": "2026-03-01"}).status_code == 400


def test_periodo_sin_ventas_devuelve_ceros(client):
    report = _report(client, "2026-03-01", "2026-03-07")
    assert report["sales_count"] == 0
    assert report["income"] == 0
    assert report["gross_profit"] == 0
    assert report["gross_margin_pct"] is None
    assert report["by_product"] == []
    assert len(report["series"]) == 7
    assert all(point["income"] == 0 for point in report["series"])


# ---------------------------------------------------------------------------
# Serie por periodo
# ---------------------------------------------------------------------------

def test_serie_diaria_para_intervalos_cortos(client, session):
    product = _product(client, "SER-001", quantity=10, purchase_price=4, sale_price=10)
    _sell(client, session, [(product["id"], 2)], when=datetime(2026, 3, 3, 12))
    report = _report(client, "2026-03-01", "2026-03-07")
    assert report["granularity"] == "day"
    assert [p["start"] for p in report["series"]][:3] == ["2026-03-01", "2026-03-02", "2026-03-03"]
    day = report["series"][2]
    assert day["income"] == 20
    assert day["cost_of_goods_sold"] == 8
    assert day["gross_profit"] == 12


def test_serie_semanal_para_intervalos_largos(client, session):
    product = _product(client, "SER-002", quantity=10)
    _sell(client, session, [(product["id"], 1)], when=datetime(2026, 4, 29, 12))
    report = _report(client, "2026-03-01", "2026-04-30")
    assert report["granularity"] == "week"
    assert report["series"][0]["start"] == "2026-03-01"
    assert report["series"][-1]["end"] == "2026-04-30"
    for previous, current in zip(report["series"], report["series"][1:]):
        assert date.fromisoformat(current["start"]) == date.fromordinal(date.fromisoformat(previous["end"]).toordinal() + 1)
    assert report["series"][-1]["sales_count"] == 1


# ---------------------------------------------------------------------------
# Estado vigente del inventario
# ---------------------------------------------------------------------------

def test_reporte_muestra_existencias_y_stock_bajo(client):
    _product(client, "INV-LOW", quantity=2, min_stock=5)
    _product(client, "INV-OUT", quantity=0, min_stock=5)
    _product(client, "INV-OK", quantity=8, min_stock=5)

    inventory = _report(client, "2026-03-01", "2026-03-31")["inventory"]
    dashboard = client.get("/api/v1/dashboard/summary").json()

    assert inventory["total_units"] == 10
    assert inventory["low_stock"] == 1
    assert inventory["out_of_stock"] == 1
    assert inventory["low_stock"] == dashboard["low_stock"]
    assert inventory["out_of_stock"] == dashboard["out_of_stock"]
    items = {item["sku"]: item["stock_condition"] for item in inventory["low_stock_items"]}
    assert items == {"INV-OUT": "agotado", "INV-LOW": "stock_bajo"}


def test_inventario_del_reporte_refleja_las_ventas(client, session):
    product = _product(client, "INV-SALE", quantity=6, min_stock=3)
    assert _report(client, "2026-03-01", "2026-03-31")["inventory"]["low_stock"] == 0
    _sell(client, session, [(product["id"], 4)])
    inventory = _report(client, "2026-03-01", "2026-03-31")["inventory"]
    assert inventory["total_units"] == 2
    assert inventory["low_stock"] == 1
