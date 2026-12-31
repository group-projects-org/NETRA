from typing import Any, Dict, List, Optional

from pydantic import BaseModel

from app.schemas.common import MessageResponse


class HealthResponse(BaseModel):
    success: bool
    status: str


class DatabaseHealthResponse(MessageResponse):
    database: Optional[str]
    data: Dict[str, int]


class ExaminerListResponse(MessageResponse):
    count: int
    data: List[Dict[str, Any]]  # every column of the examiners table
