from contextlib import asynccontextmanager
import httpx
from fastapi import FastAPI, Request
from fastapi.responses import JSONResponse
from app.config import Settings
from app.integrations.ollama import OllamaService
from app.routes.chat import router

MAX_REQUEST_BODY_BYTES = 32768


def create_app(settings: Settings | None = None,
               transport: httpx.AsyncBaseTransport | None = None) -> FastAPI:
    config = settings if settings is not None else Settings.from_env()

    @asynccontextmanager
    async def lifespan(app: FastAPI):
        async with httpx.AsyncClient(base_url=str(config.base_url),
                                    timeout=config.timeout_seconds,
                                    transport=transport,
                                    follow_redirects=False,
                                    trust_env=False) as client:
            app.state.ollama = OllamaService(client, config.model)
            yield

    app = FastAPI(title="Academy — FastAPI + Ollama", lifespan=lifespan)

    @app.middleware("http")
    async def limit_request_body(request: Request, call_next):
        content_length = request.headers.get("content-length")
        if content_length is not None:
            try:
                if int(content_length) > MAX_REQUEST_BODY_BYTES:
                    return JSONResponse(status_code=413, content={"detail": "Payload muito grande."})
            except ValueError:
                return JSONResponse(status_code=400, content={"detail": "Content-Length inválido."})
        body = await request.body()
        if len(body) > MAX_REQUEST_BODY_BYTES:
            return JSONResponse(status_code=413, content={"detail": "Payload muito grande."})
        return await call_next(request)

    app.include_router(router)

    @app.get("/health")
    async def health() -> dict[str, str]:
        return {"status": "ok"}

    return app
