"""FastAPI app for the Team Task Board.

Run it with:  uv run uvicorn app.main:app --reload --port 4000
Interactive API docs are served at /docs.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import RedirectResponse

from app.config import get_settings
from app.errors import register_error_handlers
from app.ratelimit import RateLimiter
from app.routers import auth_router, health_router, tasks_router


def create_app() -> FastAPI:
    app = FastAPI(
        title="Team Task Board API",
        version="3.0.0",
        description=(
            "Tasks for a small team: create, edit, move between columns and track progress.\n\n"
            "**Try it:** run `POST /api/auth/demo` (or register and log in), copy the `token` "
            "from the response, press **Authorize** and paste it. Every task route then "
            "works on that account's own tasks."
        ),
    )
    app.state.rate_limiter = RateLimiter()
    app.add_middleware(
        CORSMiddleware,
        allow_origins=get_settings().allowed_origins,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    register_error_handlers(app)
    app.include_router(health_router)
    app.include_router(auth_router)
    app.include_router(tasks_router)

    @app.get("/", include_in_schema=False)
    def root() -> RedirectResponse:
        # The bare URL opens the interactive docs.
        return RedirectResponse("/docs")

    return app


app = create_app()
