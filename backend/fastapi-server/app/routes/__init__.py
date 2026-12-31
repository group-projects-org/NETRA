"""HTTP endpoints. Routes read the request, call a service or repository, and build the response."""

from fastapi import FastAPI

from app.routes import captcha, health, otp, root


def register_routes(app: FastAPI) -> None:
    app.include_router(root.router)
    app.include_router(health.router)
    # Served with and without the /api prefix.
    for prefix in ("/api", ""):
        app.include_router(captcha.router, prefix=prefix, tags=["Authentication Management"])
        app.include_router(otp.router, prefix=prefix, tags=["Authentication Management"])
