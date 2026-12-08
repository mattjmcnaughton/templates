"""Static file serving for the frontend in production."""

from pathlib import Path

from fastapi import FastAPI
from starlette.exceptions import HTTPException
from starlette.responses import Response
from starlette.staticfiles import StaticFiles
from starlette.types import Scope

FRONTEND_DIST = Path(__file__).parent / "frontend" / "dist"

# Path prefixes the backend owns. A miss under one of these stays a JSON 404 and
# never falls back to the SPA shell as 200 + HTML.
BACKEND_PREFIXES = frozenset(
    {".well-known", "api", "docs", "healthz", "openapi.json", "readyz"}
)


class SPAStaticFiles(StaticFiles):
    """Serve client-side routes while keeping API and missing-asset 404s."""

    async def get_response(self, path: str, scope: Scope) -> Response:
        try:
            return await super().get_response(path, scope)
        except HTTPException as exc:
            if exc.status_code != 404 or not _is_spa_navigation(path, scope):
                raise
            return await super().get_response("index.html", scope)


def _is_spa_navigation(path: str, scope: Scope) -> bool:
    """Whether a miss on ``path`` should render the SPA shell.

    Deliberately narrow: only a GET or HEAD for a route the client router could
    own. Everything else keeps the 404 it earned.
    """
    if scope.get("method") not in ("GET", "HEAD"):
        return False
    if path.split("/", 1)[0] in BACKEND_PREFIXES:
        return False
    # A missing *file* is a real 404. Falling back would answer a stale bundle
    # reference with 200 + HTML, turning a failed request into a blank page.
    return "." not in path.rsplit("/", 1)[-1]


def mount_frontend(app: FastAPI, dist: Path = FRONTEND_DIST) -> None:
    """Mount the built frontend if ``dist`` exists.

    In production, the frontend is built to `web/frontend/dist/` and served
    from here, with deep links such as `/items/42` answered by `index.html`.
    In development, the frontend dev server runs separately.
    """
    if dist.is_dir():
        app.mount("/", SPAStaticFiles(directory=str(dist), html=True), name="frontend")
