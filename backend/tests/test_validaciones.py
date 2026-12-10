"""Validaciones transversales (subtareas SCRUM-27, SCRUM-37 y SCRUM-33).

Complementan las pruebas existentes de test_products.py, test_expiration.py,
test_movements.py y test_dashboard.py con los casos que faltaban para cumplir
los criterios de exito de cada subtarea.
"""

from datetime import date, timedelta

from sqlmodel import Session

from app.services.expiration import get_warning_days

SETTINGS = "/api/v1/settings/"


def _product(client, sku, quantity=10, min_stock=2, purchase_price=4.0, sale_price=10.0, **extra):
    payload = {
        "sku": sku, "name": f"Producto {sku}", "quantity": quantity, "min_stock": min_stock,
        "purchase_price": purchase_price if quantity > 0 else None, "sale_price": sale_price,
    }
    payload.update(extra)
    response = client.post("/api/v1/products/", json=payload)
    assert response.status_code == 201, response.text
    return response.json()


def _get(client, product_id):
    return client.get(f"/api/v1/products/{product_id}").json()


def _skus(client, **params):
    body = client.get("/api/v1/products/", params={"limit": 100, **params}).json()
    return {item["sku"] for item in body["items"]}


# ===========================================================================
# SCRUM-27 - Edicion segura y desactivacion sin perdida de trazabilidad
# ===========================================================================

def test_scrum27_caso1_edicion_descriptiva_y_comercial_no_altera_stock_ni_cppm(client):
    category = client.post("/api/v1/categories/", json={"name": "Bebidas"}).json()
    supplier = client.post("/api/v1/suppliers/", json={"name": "Proveedor Uno"}).json()
    product = _product(client, "S27-EDIT", quantity=10, purchase_price=4)
    client.post("/api/v1/movements/in", json={"product_id": product["id"], "quantity": 10, "unit_cost": 6})
    before = _get(client, product["id"])
    assert before["weighted_average_cost"] == 5

    response = client.patch(f"/api/v1/products/{product['id']}", json={
        "name": "Nombre corregido", "description": "Descripción corregida", "unit": "caja",
        "location": "Estante B", "category_id": category["id"], "supplier_id": supplier["id"],
        "sale_price": 15.5, "min_stock": 4,
        "expiration_date": (date.today() + timedelta(days=90)).isoformat(),
    })

    assert response.status_code == 200, response.text
    after = response.json()
    assert after["name"] == "Nombre corregido"
    assert after["sale_price"] == 15.5
    # Control transversal: cantidad, CPPM y costo inicial intactos
    assert after["quantity"] == before["quantity"] == 20
    assert after["weighted_average_cost"] == before["weighted_average_cost"]
    assert after["purchase_price"] == before["purchase_price"]
    # Campos omitidos se conservan
    assert after["sku"] == before["sku"]
    assert after["entry_date"] == before["entry_date"]
    assert after["is_active"] is True
    # El historial no cambia por editar la ficha
    history = client.get("/api/v1/movements/", params={"product_id": product["id"]}).json()
    assert history["total"] == 1


def test_scrum27_caso2_eliminar_producto_con_movimientos_no_borra_nada(client):
    product = _product(client, "S27-DEL", quantity=10)
    client.post("/api/v1/movements/out", json={"product_id": product["id"], "quantity": 2, "reason": "consumo"})
    sale = client.post("/api/v1/sales/", json={"items": [{"product_id": product["id"], "quantity": 1}]}).json()

    for url in (f"/api/v1/products/{product['id']}", f"/api/v1/admin/products/{product['id']}"):
        assert client.delete(url).status_code == 204
        # La ficha sigue existiendo, solo desactivada
        current = client.get(f"/api/v1/products/{product['id']}")
        assert current.status_code == 200
        assert current.json()["is_active"] is False
        assert current.json()["quantity"] == 7

    history = client.get("/api/v1/movements/", params={"product_id": product["id"]}).json()
    assert history["total"] == 2
    assert all(item["product_id"] == product["id"] for item in history["items"])
    assert all(item["product_name"] == product["name"] for item in history["items"])
    line = client.get(f"/api/v1/sales/{sale['id']}").json()["lines"][0]
    assert line["product_id"] == product["id"]
    assert line["product_sku"] == "S27-DEL"


def test_scrum27_movimiento_de_una_venta_no_se_puede_eliminar(client):
    product = _product(client, "S27-SALE", quantity=5)
    client.post("/api/v1/sales/", json={"items": [{"product_id": product["id"], "quantity": 1}]})
    movement = client.get("/api/v1/movements/", params={"product_id": product["id"]}).json()["items"][0]
    assert client.delete(f"/api/v1/admin/movements/{movement['id']}").status_code == 409
    assert client.get("/api/v1/movements/", params={"product_id": product["id"]}).json()["total"] == 1


def test_scrum27_caso3_desactivacion_impide_operaciones_y_conserva_trazabilidad(client):
    product = _product(client, "S27-OFF", quantity=10)
    client.post("/api/v1/movements/in", json={"product_id": product["id"], "quantity": 5, "unit_cost": 4})
    response = client.patch(f"/api/v1/products/{product['id']}/deactivate")
    assert response.status_code == 200
    assert response.json()["is_active"] is False

    assert client.post("/api/v1/movements/in", json={
        "product_id": product["id"], "quantity": 1, "unit_cost": 4,
    }).status_code == 409
    assert client.post("/api/v1/movements/out", json={
        "product_id": product["id"], "quantity": 1, "reason": "consumo",
    }).status_code == 409
    assert client.post("/api/v1/sales/", json={
        "items": [{"product_id": product["id"], "quantity": 1}],
    }).status_code == 409

    current = _get(client, product["id"])
    assert current["quantity"] == 15
    assert current["weighted_average_cost"] == 4
    assert client.get("/api/v1/movements/", params={"product_id": product["id"]}).json()["total"] == 1
    # Sigue visible para consulta y filtrable como desactivado
    assert "S27-OFF" in _skus(client)
    assert "S27-OFF" in _skus(client, is_active="false")
    assert "S27-OFF" not in _skus(client, is_active="true")


# ===========================================================================
# SCRUM-37 - Filtros de vencimiento y persistencia del umbral
# ===========================================================================

def _expiration_set(client):
    today = date.today()
    _product(client, "S37-VEN", expiration_date=(today - timedelta(days=1)).isoformat())
    _product(client, "S37-PROX", expiration_date=(today + timedelta(days=5)).isoformat())
    _product(client, "S37-VIG", expiration_date=(today + timedelta(days=120)).isoformat())
    _product(client, "S37-SIN")


def test_scrum37_cuatro_filtros_y_limpiar_restablece_listado(client):
    _expiration_set(client)
    assert _skus(client, expiration="vencido") == {"S37-VEN"}
    assert _skus(client, expiration="proximo_a_vencer") == {"S37-PROX"}
    assert _skus(client, expiration="vigente") == {"S37-VIG"}
    assert _skus(client, expiration="sin_fecha") == {"S37-SIN"}
    # Limpiar = consultar sin filtro: vuelven todos
    assert _skus(client) == {"S37-VEN", "S37-PROX", "S37-VIG", "S37-SIN"}
    assert client.get("/api/v1/products/").json()["total"] == 4


def test_scrum37_valor_inicial_es_30(client):
    assert client.get(SETTINGS).json()["expiration_warning_days"] == 30


def test_scrum37_limites_inclusivos_0_y_365(client):
    for value in (0, 365):
        response = client.put(SETTINGS, json={"expiration_warning_days": value})
        assert response.status_code == 200, value
        assert client.get(SETTINGS).json()["expiration_warning_days"] == value


def test_scrum37_valores_invalidos_no_sobrescriben_la_ultima_configuracion(client):
    assert client.put(SETTINGS, json={"expiration_warning_days": 45}).status_code == 200
    for invalid in (-1, 366, 1000, "abc", None, 10.5):
        response = client.put(SETTINGS, json={"expiration_warning_days": invalid})
        assert response.status_code == 422, invalid
        assert client.get(SETTINGS).json()["expiration_warning_days"] == 45


def test_scrum37_umbral_persiste_en_base_de_datos(client, engine):
    client.put(SETTINGS, json={"expiration_warning_days": 60})
    # Una sesion nueva (como al recargar la pagina o reiniciar el backend) lee el valor guardado
    with Session(engine) as new_session:
        assert get_warning_days(new_session) == 60


def test_scrum37_umbral_es_usado_por_us019_y_por_el_filtro(client):
    in_50_days = (date.today() + timedelta(days=50)).isoformat()
    product = _product(client, "S37-US019", expiration_date=in_50_days)
    assert _get(client, product["id"])["expiration_status"] == "vigente"
    assert "S37-US019" in _skus(client, expiration="vigente")

    client.put(SETTINGS, json={"expiration_warning_days": 50})
    assert _get(client, product["id"])["expiration_status"] == "proximo_a_vencer"
    assert "S37-US019" in _skus(client, expiration="proximo_a_vencer")
    assert "S37-US019" not in _skus(client, expiration="vigente")

    client.put(SETTINGS, json={"expiration_warning_days": 0})
    assert _get(client, product["id"])["expiration_status"] == "vigente"


# ===========================================================================
# SCRUM-33 - Estados de disponibilidad y actualizacion despues de movimientos
# ===========================================================================

def test_scrum33_tres_estados_en_valores_limite(client):
    cases = {
        "S33-0": (0, 5, "agotado"),
        "S33-1": (1, 5, "stock_bajo"),
        "S33-MIN": (5, 5, "stock_bajo"),
        "S33-MIN+1": (6, 5, "normal"),
        "S33-Z0": (0, 0, "agotado"),
        "S33-Z1": (1, 0, "normal"),
    }
    for sku, (quantity, min_stock, expected) in cases.items():
        product = _product(client, sku, quantity=quantity, min_stock=min_stock)
        assert product["stock_condition"] == expected, sku


def test_scrum33_entradas_salidas_y_ventas_recalculan_la_condicion(client):
    product = _product(client, "S33-MOV", quantity=6, min_stock=5)
    assert _get(client, product["id"])["stock_condition"] == "normal"

    client.post("/api/v1/movements/out", json={"product_id": product["id"], "quantity": 1, "reason": "consumo"})
    assert _get(client, product["id"])["stock_condition"] == "stock_bajo"

    client.post("/api/v1/sales/", json={"items": [{"product_id": product["id"], "quantity": 5}]})
    assert _get(client, product["id"])["stock_condition"] == "agotado"

    client.post("/api/v1/movements/in", json={"product_id": product["id"], "quantity": 3, "unit_cost": 4})
    assert _get(client, product["id"])["stock_condition"] == "stock_bajo"

    client.post("/api/v1/movements/in", json={"product_id": product["id"], "quantity": 3, "unit_cost": 4})
    assert _get(client, product["id"])["stock_condition"] == "normal"


def test_scrum33_indicador_no_modifica_stock_ni_estado_administrativo(client):
    product = _product(client, "S33-READ", quantity=2, min_stock=5)
    for _ in range(3):
        current = _get(client, product["id"])
        client.get("/api/v1/products/")
        client.get("/api/v1/dashboard/summary")
    assert current["stock_condition"] == "stock_bajo"
    assert current["quantity"] == 2
    assert current["is_active"] is True
    assert current["status"] == product["status"]
    assert current["weighted_average_cost"] == product["weighted_average_cost"]
    assert client.get("/api/v1/movements/").json()["total"] == 0


def test_scrum33_dashboard_coincide_con_los_productos_que_cumplen_la_regla(client):
    _product(client, "S33-D-LOW1", quantity=1, min_stock=3)
    _product(client, "S33-D-LOW2", quantity=3, min_stock=3)
    _product(client, "S33-D-OUT", quantity=0, min_stock=3)
    _product(client, "S33-D-OK", quantity=9, min_stock=3)
    inactive = _product(client, "S33-D-OFF", quantity=1, min_stock=3)
    client.patch(f"/api/v1/products/{inactive['id']}/deactivate")

    def matching(condition):
        items = client.get("/api/v1/products/", params={"limit": 100, "is_active": "true"}).json()["items"]
        return sum(1 for item in items if item["stock_condition"] == condition)

    summary = client.get("/api/v1/dashboard/summary").json()
    assert summary["low_stock"] == matching("stock_bajo") == 2
    assert summary["out_of_stock"] == matching("agotado") == 1

    # Tras un movimiento, ambos se siguen correspondiendo
    ok = next(i for i in client.get("/api/v1/products/", params={"search": "S33-D-OK"}).json()["items"])
    client.post("/api/v1/movements/out", json={"product_id": ok["id"], "quantity": 7, "reason": "ajuste"})
    summary = client.get("/api/v1/dashboard/summary").json()
    assert summary["low_stock"] == matching("stock_bajo") == 3
