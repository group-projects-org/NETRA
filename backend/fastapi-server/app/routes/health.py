import logging

from fastapi import APIRouter, status
from fastapi.responses import JSONResponse
from sqlalchemy.exc import SQLAlchemyError

from app.db.database import fetch_database_status
from app.repositories.examiners import fetch_all_examiners
from app.schemas.common import MessageResponse
from app.schemas.health import DatabaseHealthResponse, ExaminerListResponse, HealthResponse

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/health", tags=["Health"])


@router.get("", response_model=HealthResponse)
async def health_check():
    return {"success": True, "status": "healthy"}


@router.get("/db", response_model=DatabaseHealthResponse, responses={503: {"model": MessageResponse}})
def database_health_check():
    try:
        row = fetch_database_status()
    except SQLAlchemyError:
        logger.exception("Database health check failed")
        return JSONResponse(
            status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
            content={"success": False, "message": "Database connection failed"},
        )
    return {
        "success": True,
        "message": "MySQL connected successfully",
        "database": row["database_name"],
        "data": {"result": row["result"]},
    }


# Documented under `responses`: as a response_model it would turn decimal columns into strings.
@router.get("/examiners", responses={200: {"model": ExaminerListResponse}, 500: {"model": MessageResponse}})
def get_all_examiners():
    """
    Fetch all records from the examiners table.
    """
    try:
        examiners = fetch_all_examiners()
    except SQLAlchemyError:
        logger.exception("Failed to fetch examiners")
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content={"success": False, "message": "Unable to fetch examiners"},
        )
    return {
        "success": True,
        "message": "Examiners fetched successfully",
        "count": len(examiners),
        "data": examiners,
    }
