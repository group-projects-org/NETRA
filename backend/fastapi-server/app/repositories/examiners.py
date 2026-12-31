from typing import Any, Dict, List

from sqlalchemy import text

from app.db.database import engine


def fetch_all_examiners() -> List[Dict[str, Any]]:
    """Every column of every examiner, including password_hash."""
    with engine.connect() as connection:
        result = connection.execute(text("SELECT * FROM examiners"))
        return [dict(row) for row in result.mappings().all()]
