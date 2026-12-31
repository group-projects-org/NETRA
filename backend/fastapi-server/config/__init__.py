"""
Configuration package for NETRA FastAPI backend.
Exports application logger, root_path, setup_logging, and settings.
"""

from config.logging import (
    logger,
    setup_logging,
    get_logger,
    root_path,
)
from settings import settings, get_settings

__all__ = [
    "logger",
    "setup_logging",
    "get_logger",
    "root_path",
    "settings",
    "get_settings",
]
