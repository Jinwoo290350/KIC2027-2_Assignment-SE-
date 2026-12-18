import sqlite3

import pytest
from fastapi.testclient import TestClient

from app.database import get_db
from app.main import app

VALID = {"initial_amount": 10_000, "monthly_amount": 5_000, "years": 10, "annual_return_pct": 8}
JSON = {"content-type": "application/json"}


@pytest.fixture
def client(tmp_path, monkeypatch):
    monkeypatch.setenv("DCA_DB_PATH", str(tmp_path / "test.db"))
    with TestClient(app, raise_server_exceptions=False) as c:
        yield c


def test_calculate(client):
    res = client.post("/api/calculate", json=VALID)
    assert res.status_code == 200
    body = res.json()
    assert body["total_principal"] == 610_000
    assert body["total_profit"] == 312_210.62
    assert body["total_value"] == 922_210.62
    assert len(body["yearly_breakdown"]) == 10
    assert body["range"]["low_values"][-1] < body["total_value"] < body["range"]["high_values"][-1]


def test_initial_amount_is_optional(client):
    data = {k: v for k, v in VALID.items() if k != "initial_amount"}
    res = client.post("/api/calculate", json=data)
    assert res.status_code == 200
    assert res.json()["total_principal"] == 600_000


@pytest.mark.parametrize(
    "field, raw",
    [
        ("initial_amount", "-1"),
        ("monthly_amount", "0"),
        ("monthly_amount", "-5"),
        ("monthly_amount", '"100"'),
        ("monthly_amount", "true"),
        ("monthly_amount", "null"),
        ("monthly_amount", "NaN"),
        ("monthly_amount", "Infinity"),
        ("monthly_amount", "1e999"),
        ("years", "0"),
        ("years", "2.5"),
        ("years", "51"),
        ("annual_return_pct", "-0.1"),
        ("annual_return_pct", '"abc"'),
        ("annual_return_pct", "101"),
    ],
)
def test_invalid_numbers_return_400(client, field, raw):
    raw_fields = {k: str(v) for k, v in VALID.items()} | {field: raw}
    content = "{" + ",".join(f'"{k}":{v}' for k, v in raw_fields.items()) + "}"
    res = client.post("/api/calculate", content=content, headers=JSON)
    assert res.status_code == 400
    assert list(res.json()["error"]["fields"]) == [field]


@pytest.mark.parametrize("content", ["", "{bad json", "[]", "null", '"text"'])
def test_malformed_body_returns_400(client, content):
    assert client.post("/api/calculate", content=content, headers=JSON).status_code == 400


@pytest.mark.parametrize("raw_name", ['""', '"   "', '"' + "a" * 101 + '"', "5", '"\\ud800"'])
def test_invalid_name_returns_400(client, raw_name):
    content = '{"name":' + raw_name + ',"monthly_amount":1,"years":1,"annual_return_pct":1}'
    res = client.post("/api/plans", content=content, headers=JSON)
    assert res.status_code == 400
    assert "name" in res.json()["error"]["fields"]


def test_plan_lifecycle(client):
    created = client.post("/api/plans", json={**VALID, "name": "  เงินเกษียณ  "})
    assert created.status_code == 201
    plan = created.json()
    assert plan["name"] == "เงินเกษียณ"
    assert plan["total_value"] == 922_210.62

    listed = client.get("/api/plans").json()
    assert [p["id"] for p in listed] == [plan["id"]]
    assert "yearly_breakdown" not in listed[0]

    assert client.get(f"/api/plans/{plan['id']}").json() == plan

    assert client.delete(f"/api/plans/{plan['id']}").status_code == 204
    assert client.get("/api/plans").json() == []
    assert client.get(f"/api/plans/{plan['id']}").status_code == 404
    assert client.delete(f"/api/plans/{plan['id']}").status_code == 404


def test_saving_stops_at_the_plan_limit(client, monkeypatch):
    monkeypatch.setattr("app.routes.MAX_PLANS", 2)
    for name in ("a", "b"):
        assert client.post("/api/plans", json={**VALID, "name": name}).status_code == 201
    full = client.post("/api/plans", json={**VALID, "name": "c"})
    assert full.status_code == 409
    assert full.json() == {"error": {"message": "Plan limit reached", "fields": {}}}

    # Deleting one makes room again.
    first = client.get("/api/plans").json()[0]["id"]
    client.delete(f"/api/plans/{first}")
    assert client.post("/api/plans", json={**VALID, "name": "c"}).status_code == 201


def test_plans_survive_restart(client):
    client.post("/api/plans", json={**VALID, "name": "keep me"})
    with TestClient(app) as restarted:
        assert [p["name"] for p in restarted.get("/api/plans").json()] == ["keep me"]


def test_client_cannot_send_its_own_totals(client):
    res = client.post("/api/plans", json={**VALID, "name": "x", "total_value": 1})
    assert res.status_code == 400


def test_sql_in_name_is_stored_as_text(client):
    name = "'); DROP TABLE plans; --"
    client.post("/api/plans", json={**VALID, "name": name})
    assert client.get("/api/plans").json()[0]["name"] == name


@pytest.mark.parametrize("plan_id", ["abc", "0", "-1", "99999999999999999999"])
def test_invalid_id_returns_400(client, plan_id):
    assert client.get(f"/api/plans/{plan_id}").status_code == 400
    assert client.delete(f"/api/plans/{plan_id}").status_code == 400


def test_database_failure_returns_clean_500(client):
    def broken_db():
        raise sqlite3.OperationalError("secret path /var/db")

    app.dependency_overrides[get_db] = broken_db
    try:
        res = client.get("/api/plans")
    finally:
        app.dependency_overrides.clear()
    assert res.status_code == 500
    assert "secret" not in res.text
