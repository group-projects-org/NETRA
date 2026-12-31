"""
MySQL connection, configured from the DB_* settings.
"""

from pathlib import Path

from sqlalchemy import RowMapping, create_engine, text
from sqlalchemy.engine import URL, Engine
from sqlalchemy.exc import SQLAlchemyError

from app.core.config import BASE_DIR, Settings, settings

REQUIRED_SETTINGS = ("DB_HOST", "DB_USER", "DB_NAME")


def create_database_engine(settings: Settings) -> Engine:
    """Raises if a required setting is missing, rather than connecting to a default database."""
    missing = [
        name for name in REQUIRED_SETTINGS
        if name not in settings.model_fields_set or not getattr(settings, name)
    ]
    if missing:
        raise RuntimeError(f"Missing database environment variables: {', '.join(missing)}")

    connect_args = {}
    if settings.DB_SSL:
        ca_path = Path(settings.DB_SSL_CA)
        if not ca_path.is_absolute():
            ca_path = BASE_DIR / ca_path
        if not ca_path.is_file():
            raise FileNotFoundError(f"MySQL CA certificate not found: {ca_path}")
        connect_args["ssl"] = {"ca": str(ca_path)}

    url = URL.create(
        drivername="mysql+pymysql",
        username=settings.DB_USER,
        password=settings.DB_PASSWORD,
        host=settings.DB_HOST,
        port=settings.DB_PORT,
        database=settings.DB_NAME,
    )
    return create_engine(
        url, connect_args=connect_args, pool_pre_ping=True, pool_size=5, max_overflow=5, pool_recycle=1800
    )


engine = create_database_engine(settings)


def check_database_connection() -> bool:
    try:
        with engine.connect() as connection:
            connection.execute(text("SELECT 1"))
        return True
    except SQLAlchemyError:
        return False


def fetch_database_status() -> RowMapping:
    with engine.connect() as connection:
        result = connection.execute(text("SELECT DATABASE() AS database_name, 1 AS result"))
        return result.mappings().one()
