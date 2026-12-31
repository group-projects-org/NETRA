from fastapi import APIRouter

from app.schemas.common import MessageResponse

router = APIRouter(tags=["Root"])


@router.get("/", response_model=MessageResponse)
async def root():
    return {"success": True, "message": "Welcome to NETRA API"}
