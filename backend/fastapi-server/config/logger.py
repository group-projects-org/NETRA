"""
Config logger module alias.
Provides direct access to logger, setup_logging, root_path, and get_logger.
"""

from config.logging import (
    logger,
    setup_logging,
    get_logger,
    root_path,
    ColoredConsoleFormatter,
    JSONFormatter,
)

__all__ = [
    "logger",
    "setup_logging",
    "get_logger",
    "root_path",
    "ColoredConsoleFormatter",
    "JSONFormatter",
]
