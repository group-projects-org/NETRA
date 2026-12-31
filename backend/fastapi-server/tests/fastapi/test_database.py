import os
import pytest
from unittest.mock import MagicMock, patch
from sqlalchemy.exc import SQLAlchemyError

os.environ.update(
    {
        "DB_HOST": "127.0.0.1",
        "DB_USER": "netra_test",
        "DB_PASSWORD": "netra_test",
        "DB_NAME": "netra_test",
    }
)

from app.core.config import Settings
from app.db.database import check_database_connection, create_database_engine

def test_check_database_connection_true():
    mock_conn = MagicMock()
    mock_conn.__enter__.return_value = mock_conn

    with patch("app.db.database.engine.connect", return_value=mock_conn):
        assert check_database_connection() is True

def test_check_database_connection_false():
    with patch("app.db.database.engine.connect", side_effect=SQLAlchemyError("Connection refused")):
        assert check_database_connection() is False

@pytest.fixture
def make_settings(monkeypatch):
    """Builds Settings from the given values only, ignoring the environment and any .env file."""
    for name in Settings.model_fields:
        monkeypatch.delenv(name, raising=False)
    return lambda **values: Settings(_env_file=None, **values)

DATABASE = {"DB_HOST": "db.example.com", "DB_USER": "netra", "DB_NAME": "netra_db"}

@pytest.mark.parametrize("name", DATABASE)
def test_missing_database_variables_raises_runtime_error(make_settings, name):
    without = {key: value for key, value in DATABASE.items() if key != name}
    for values in (without, {**without, name: ""}):
        with pytest.raises(RuntimeError, match=f"Missing database environment variables: {name}$"):
            create_database_engine(make_settings(**values))

def test_engine_uses_the_database_settings(make_settings):
    engine = create_database_engine(make_settings(**DATABASE, DB_PASSWORD="p@ss", DB_PORT="3307"))
    assert engine.url.render_as_string(hide_password=False) == "mysql+pymysql://netra:p%40ss@db.example.com:3307/netra_db"

def test_ssl_requires_the_ca_certificate(make_settings, tmp_path):
    ca = tmp_path / "ca.pem"
    settings = make_settings(**DATABASE, DB_SSL="true", DB_SSL_CA=str(ca))
    with pytest.raises(FileNotFoundError, match="MySQL CA certificate not found"):
        create_database_engine(settings)

    ca.touch()
    with patch("app.db.database.create_engine") as create_engine:
        create_database_engine(settings)
    assert create_engine.call_args.kwargs["connect_args"] == {"ssl": {"ca": str(ca)}}
