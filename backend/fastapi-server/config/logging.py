"""
Logging configuration for NETRA FastAPI backend.
Provides structured, colored console logging and optional JSON formatting.
"""

import json
import logging
import os
import sys
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

# Path to the fastapi-server root directory
root_path = Path(__file__).resolve().parent.parent


class ColoredConsoleFormatter(logging.Formatter):
    """Custom formatter with ANSI color coding for terminal development output."""

    # ANSI escape sequences
    GREY = "\x1b[38;20m"
    CYAN = "\x1b[36;20m"
    GREEN = "\x1b[32;20m"
    YELLOW = "\x1b[33;20m"
    RED = "\x1b[31;20m"
    BOLD_RED = "\x1b[31;1m"
    RESET = "\x1b[0m"

    COLORS = {
        logging.DEBUG: CYAN,
        logging.INFO: GREEN,
        logging.WARNING: YELLOW,
        logging.ERROR: RED,
        logging.CRITICAL: BOLD_RED,
    }

    def format(self, record: logging.LogRecord) -> str:
        color = self.COLORS.get(record.levelno, self.RESET)
        time_str = datetime.fromtimestamp(record.created).strftime("%Y-%m-%d %H:%M:%S")
        log_fmt = f"{self.GREY}{time_str}{self.RESET} | {color}{record.levelname:<8}{self.RESET} | {self.CYAN}{record.name}:{record.lineno}{self.RESET} - {record.getMessage()}"
        if record.exc_info:
            log_fmt += "\n" + self.formatException(record.exc_info)
        return log_fmt


class JSONFormatter(logging.Formatter):
    """Structured JSON formatter for cloud/production environments."""

    def format(self, record: logging.LogRecord) -> str:
        log_record = {
            "timestamp": datetime.fromtimestamp(record.created, tz=timezone.utc).isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "module": record.module,
            "line": record.lineno,
        }
        if record.exc_info:
            log_record["exception"] = self.formatException(record.exc_info)
        return json.dumps(log_record)


def setup_logging(
    log_level: Optional[str] = None,
    log_format: Optional[str] = None,
) -> logging.Logger:
    """
    Configures and initializes logging for the entire FastAPI application.
    """
    from settings import settings

    level_name = (log_level or settings.LOG_LEVEL or "INFO").upper()
    level = getattr(logging, level_name, logging.INFO)
    format_type = (log_format or settings.LOG_FORMAT or "text").lower()

    # Create root / base handler
    handler = logging.StreamHandler(sys.stdout)
    if format_type == "json":
        handler.setFormatter(JSONFormatter())
    else:
        # Check if output is interactive or colorable
        use_color = hasattr(sys.stdout, "isatty") and (sys.stdout.isatty() or os.name == "nt")
        if use_color:
            handler.setFormatter(ColoredConsoleFormatter())
        else:
            standard_format = "%(asctime)s | %(levelname)-8s | %(name)s:%(lineno)d - %(message)s"
            handler.setFormatter(logging.Formatter(standard_format, datefmt="%Y-%m-%d %H:%M:%S"))

    # Configure root logger
    root_logger = logging.getLogger()
    root_logger.setLevel(level)

    # Avoid duplicate handlers on re-initialization
    if not any(isinstance(h, logging.StreamHandler) for h in root_logger.handlers):
        root_logger.addHandler(handler)
    else:
        root_logger.handlers = [handler]

    # Silence overly noisy third-party loggers
    logging.getLogger("uvicorn.access").setLevel(logging.WARNING)
    logging.getLogger("watchfiles.main").setLevel(logging.WARNING)

    # Main netra logger
    netra_logger = logging.getLogger("netra")
    netra_logger.setLevel(level)
    return netra_logger


def get_logger(name: str = "netra") -> logging.Logger:
    """Helper function to obtain a named logger."""
    return logging.getLogger(name)


# Pre-configured default logger instance
logger: logging.Logger = logging.getLogger("netra")
