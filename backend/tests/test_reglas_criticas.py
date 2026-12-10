"""US034 - Pruebas automatizadas de reglas criticas de negocio.

Complementa test_movements.py, test_products.py y test_expiration.py con las
reglas que aun no tenian prueba:

1. Costo promedio ponderado (CPPM) en entradas y salidas.
2. Ventas (US042): descuento de stock, registro del movimiento, rechazo por
   stock insuficiente sin cambios parciales y bloqueo de productos inactivos.
3. Limites exactos del estado de vencimiento segun los dias configurados.
4. Regresiones de endpoints de productos que fallaban con TypeError.
"""

from datetime import date, timedelta

from app.services.expiration import expiration_status


def _product(client, sku, quantity=10, purchase_price=4.0, sale_price=10.0, **extra):
    payload = {
        "sku": sku,
        "name": f"Producto {sku}",
        "quantity": quantity,
        "min_stock": 1,
        "purchase_price": purchase_price if quantity > 0 else None,
        "sale_price": sale_price,
    }
    payload.update(extra)
    response = client.post("/api/v1/products/", json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def _get(client, product_id):
    return client.get(f"/api/v1/products/{product_id}").json()


def _sell(client, *items):
    return client.post("/api/v1/sales/", json={
        "items": [{"product_id": pid, "quantity": qty} for pid, qty in items],
    })


# ---------------------------------------------------------------------------
# 1. Costo promedio ponderado (CPPM)
# ---------------------------------------------------------------------------

def test_entrada_recalcula_cppm(client):
    product = _product(client, "CPPM-001", quantity=10, purchase_price=2)
    response = client.post("/api/v1/movements/in", json={
        "product_id": product["id"], "quantity": 10, "unit_cost": 4,
    })
    assert response.status_code == 201
    # (10 x 2 + 10 x 4) / 20 = 3
    assert _get(client, product["id"])["weighted_average_cost"] == 3


def test_cppm_se_redondea_a_dos_decimales(client):
    product = _product(client, "CPPM-002", quantity=3, purchase_price=1)
    client.post("/api/v1/movements/in", json={
        "product_id": product["id"], "quantity": 4, "unit_cost": 2,
    })
    # (3 x 1 + 4 x 2) / 7 = 1.5714... -> 1.57
    assert _get(client, product["id"])["weighted_average_cost"] == 1.57


def test_entrada_con_stock_cero_toma_el_costo_recibido(client):
    product = _product(client, "CPPM-003", quantity=0)
    assert product["weighted_average_cost"] is None
    client.post("/api/v1/movements/in", json={
        "product_id": product["id"], "quantity": 5, "unit_cost": 7,
    })
    assert _get(client, product["id"])["weighted_average_cost"] == 7


def test_entrada_sin_costo_unitario_es_rechazada(client):
    product = _product(client, "CPPM-004")
    response = client.post("/api/v1/movements/in", json={
        "product_id": product["id"], "quantity": 5,
    })
    assert response.status_code == 422
    assert _get(client, product["id"])["quantity"] == 10


def test_salida_usa_cppm_vigente_y_no_lo_modifica(client):
    product = _product(client, "CPPM-005", quantity=10, purchase_price=2.5)
    response = client.post("/api/v1/movements/out", json={
        "product_id": product["id"], "quantity": 4, "reason": "perdida",
    })
    assert response.status_code == 201
    body = response.json()
    assert body["unit_cost"] == 2.5
    assert body["total_cost"] == 10
    assert body["reason"] == "perdida"
    assert _get(client, product["id"])["weighted_average_cost"] == 2.5


def test_movimiento_sobre_producto_inexistente_devuelve_404(client):
    response = client.post("/api/v1/movements/in", json={
        "product_id": 9999, "quantity": 1, "unit_cost": 1,
    })
    assert response.status_code == 404


# ---------------------------------------------------------------------------
# 2. Ventas (US042)
# ---------------------------------------------------------------------------

def test_venta_descuenta_stock_y_calcula_totales(client):
    product = _product(client, "VTA-001", quantity=10, purchase_price=4, sale_price=10)
    response = _sell(client, (product["id"], 3))
    assert response.status_code == 201, response.text
    sale = response.json()
    assert sale["total"] == 30
    assert sale["cost_total"] == 12
    assert len(sale["lines"]) == 1
    assert sale["lines"][0]["unit_price"] == 10
    assert sale["lines"][0]["unit_cost"] == 4
    assert _get(client, product["id"])["quantity"] == 7


def test_venta_registra_movimiento_de_salida(client):
    product = _product(client, "VTA-002", quantity=10)
    sale = _sell(client, (product["id"], 2)).json()
    history = client.get("/api/v1/movements/", params={"product_id": product["id"]}).json()
    assert history["total"] == 1
    movement = history["items"][0]
    assert movement["movement_type"] == "OUT"
    assert movement["reason"] == "venta"
    assert movement["sale_id"] == sale["id"]
    assert movement["previous_quantity"] == 10
    assert movement["new_quantity"] == 8


def test_venta_que_excede_stock_es_rechazada_sin_cambios(client):
    product = _product(client, "VTA-003", quantity=5)
    response = _sell(client, (product["id"], 6))
    assert response.status_code == 400
    assert "Stock insuficiente" in response.json()["detail"]
    assert _get(client, product["id"])["quantity"] == 5
    assert client.get("/api/v1/sales/").json()["total"] == 0
    assert client.get("/api/v1/movements/").json()["total"] == 0


def test_venta_con_varias_lineas_es_todo_o_nada(client):
    con_stock = _product(client, "VTA-004", quantity=10)
    sin_stock = _product(client, "VTA-005", quantity=2)
    response = _sell(client, (con_stock["id"], 5), (sin_stock["id"], 3))
    assert response.status_code == 400
    # La linea valida tampoco debe descontarse
    assert _get(client, con_stock["id"])["quantity"] == 10
    assert _get(client, sin_stock["id"])["quantity"] == 2
    assert client.get("/api/v1/sales/").json()["total"] == 0
    assert client.get("/api/v1/movements/").json()["total"] == 0


def test_lineas_repetidas_del_mismo_producto_se_suman_para_validar_stock(client):
    product = _product(client, "VTA-006", quantity=5)
    # 3 + 3 = 6 > 5 -> debe rechazarse aunque cada linea por separado cabe
    assert _sell(client, (product["id"], 3), (product["id"], 3)).status_code == 400
    assert _get(client, product["id"])["quantity"] == 5


def test_venta_que_deja_stock_en_cero_marca_agotado(client):
    product = _product(client, "VTA-007", quantity=5)
    response = _sell(client, (product["id"], 2), (product["id"], 3))
    assert response.status_code == 201
    assert len(response.json()["lines"]) == 1
    body = _get(client, product["id"])
    assert body["quantity"] == 0
    assert body["status"] == "agotado"
    assert body["stock_condition"] == "agotado"


def test_venta_de_producto_desactivado_es_rechazada(client):
    product = _product(client, "VTA-008", quantity=5)
    assert client.patch(f"/api/v1/products/{product['id']}/deactivate").status_code == 200
    response = _sell(client, (product["id"], 1))
    assert response.status_code == 409
    assert _get(client, product["id"])["quantity"] == 5


def test_venta_de_producto_inexistente_devuelve_404(client):
    assert _sell(client, (9999, 1)).status_code == 404


def test_venta_sin_lineas_o_con_cantidad_invalida_es_rechazada(client):
    product = _product(client, "VTA-009", quantity=5)
    assert client.post("/api/v1/sales/", json={"items": []}).status_code == 422
    assert _sell(client, (product["id"], 0)).status_code == 422
    assert _sell(client, (product["id"], -1)).status_code == 422
    assert _get(client, product["id"])["quantity"] == 5


# ---------------------------------------------------------------------------
# 3. Limites del estado de vencimiento
# ---------------------------------------------------------------------------

def test_vence_hoy_es_proximo_a_vencer_no_vencido():
    assert expiration_status(date.today(), 30) == "proximo_a_vencer"


def test_limite_exacto_de_dias_configurados():
    today = date.today()
    assert expiration_status(today + timedelta(days=30), 30) == "proximo_a_vencer"
    assert expiration_status(today + timedelta(days=31), 30) == "vigente"


def test_umbral_cero_dias():
    today = date.today()
    assert expiration_status(today, 0) == "proximo_a_vencer"
    assert expiration_status(today + timedelta(days=1), 0) == "vigente"
    assert expiration_status(today - timedelta(days=1), 0) == "vencido"


def test_api_respeta_limite_exacto_con_dias_configurados(client):
    client.put("/api/v1/settings/", json={"expiration_warning_days": 10})
    today = date.today()
    en_limite = _product(client, "LIM-010", expiration_date=(today + timedelta(days=10)).isoformat())
    fuera = _product(client, "LIM-011", expiration_date=(today + timedelta(days=11)).isoformat())
    assert _get(client, en_limite["id"])["expiration_status"] == "proximo_a_vencer"
    assert _get(client, fuera["id"])["expiration_status"] == "vigente"


# ---------------------------------------------------------------------------
# 4. Regresiones de productos
# ---------------------------------------------------------------------------

def test_desactivar_producto_devuelve_estado_de_vencimiento(client):
    product = _product(client, "REG-001", expiration_date=(date.today() - timedelta(days=1)).isoformat())
    response = client.patch(f"/api/v1/products/{product['id']}/deactivate")
    assert response.status_code == 200
    assert response.json()["expiration_status"] == "vencido"


def test_patch_sin_cambios_devuelve_el_producto(client):
    product = _product(client, "REG-002")
    response = client.patch(f"/api/v1/products/{product['id']}", json={})
    assert response.status_code == 200
    assert response.json()["sku"] == "REG-002"
