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
