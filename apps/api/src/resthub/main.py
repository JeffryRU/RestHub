"""RestHub API application factory."""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from resthub.api.routes.health import router as health_router
from resthub.api.routes.menu import router as menu_router
from resthub.core.config import settings


def create_app() -> FastAPI:
    """Build and configure the FastAPI application."""
    app = FastAPI(title=settings.app_name, version="0.1.0")

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.include_router(health_router)
    app.include_router(menu_router)

    return app


app = create_app()
