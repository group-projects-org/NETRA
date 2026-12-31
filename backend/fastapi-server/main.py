"""
FastAPI Main Application Entry Point.
Configures CORS, Rate Limiting, Request Logging, Exception Handlers, and Routers.
"""

from contextlib import asynccontextmanager

import uvicorn
from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from config.logging import logger, setup_logging
from middlewares.rate_limiter import RateLimitMiddleware
from middlewares.request_logger import RequestLoggingMiddleware
from routes.auth_supp import authSupp_router
from routes.health import router as health_router
from settings import settings

# Initialize application-wide logging
setup_logging(log_level=settings.LOG_LEVEL, log_format=settings.LOG_FORMAT)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info(f"Starting {settings.APP_NAME} v{settings.APP_VERSION} ({settings.APP_ENV})...")
    yield
    logger.info(f"Shutting down {settings.APP_NAME}...")


app = FastAPI(
    title=settings.APP_NAME,
    description="Backend API Service for NETRA Secure Document & Steganography Engine",
    version=settings.APP_VERSION,
    debug=settings.DEBUG,
    lifespan=lifespan,
)

# -------------------------------------------------------------
# Middlewares Execution Order (Outer -> Inner)
# 1. CORS Middleware
# 2. Request Logging & Process Time Middleware
# 3. Rate Limiting Middleware
# -------------------------------------------------------------
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.ALLOWED_ORIGINS,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(RequestLoggingMiddleware)

if settings.RATE_LIMIT_ENABLED:
    app.add_middleware(
        RateLimitMiddleware,
        requests_per_window=settings.RATE_LIMIT_DEFAULT_REQUESTS,
        window_seconds=settings.RATE_LIMIT_DEFAULT_WINDOW,
    )


# -------------------------------------------------------------
# Global Exception Handlers
# -------------------------------------------------------------
@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    logger.exception(f"Unhandled exception on {request.method} {request.url.path}: {exc}")
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content={"success": False, "message": "Internal Server Error"},
    )


# -------------------------------------------------------------
# Core Root & Health Endpoints
# -------------------------------------------------------------
@app.get("/", tags=["Root"])
async def root():
    return {
        "success": True,
        "message": "Welcome to NETRA API",
    }


@app.get("/health", tags=["Health"])
async def health_check():
    return {
        "success": True,
        "status": "healthy",
    }


# -------------------------------------------------------------
# Register Application Routers
# -------------------------------------------------------------
app.include_router(health_router)
app.include_router(authSupp_router, prefix="/api", tags=["Authentication Management"])
app.include_router(authSupp_router, tags=["Authentication Management"])

if __name__ == "__main__":
    uvicorn.run(
        "main:app",
        host=settings.HOST,
        port=settings.PORT,
        reload=settings.is_development,
    )
