from app.database import Db


class RecordingConnection:
    def __init__(self):
        self.calls = []

    def execute(self, sql, params):
        self.calls.append((sql, params))


def test_postgres_placeholders_are_rewritten_and_values_stay_bound():
    conn = RecordingConnection()
    Db(conn, postgres=True).execute("SELECT * FROM plans WHERE id = :id", {"id": 7})
    assert conn.calls == [("SELECT * FROM plans WHERE id = %(id)s", {"id": 7})]


def test_sqlite_sql_is_passed_through_unchanged():
    conn = RecordingConnection()
    Db(conn, postgres=False).execute("SELECT * FROM plans WHERE id = :id", {"id": 7})
    assert conn.calls == [("SELECT * FROM plans WHERE id = :id", {"id": 7})]


def test_postgres_url_drops_the_supabase_only_parameter(monkeypatch):
    from app.database import postgres_url

    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.setenv(
        "POSTGRES_URL", "postgres://u:p@host:6543/postgres?sslmode=require&supa=base-pooler.x"
    )
    assert postgres_url() == "postgres://u:p@host:6543/postgres?sslmode=require"


def test_no_url_means_sqlite(monkeypatch):
    from app.database import postgres_url

    monkeypatch.delenv("DATABASE_URL", raising=False)
    monkeypatch.delenv("POSTGRES_URL", raising=False)
    assert postgres_url() is None
