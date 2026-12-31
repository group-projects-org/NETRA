"""
Entry point of the NETRA FastAPI server: `uvicorn main:app` or `python main.py`.
"""

import uvicorn

from app.application import create_app
from app.core.config import settings

app = create_app()

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.is_development,
    )
