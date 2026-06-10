import logging
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from app.api.v1.translation import router as translation_router
from app.api.v1.speech import router as speech_router
from app.api.v1.memory import router as memory_router
from app.api.v1.summary import router as summary_router
from app.observability.logging_setup import setup_logging
from app.observability.metrics import MetricsMiddleware, metrics_response
from app.core.deps import close_redis, close_rabbitmq, close_db
from app.services.search.rabbitmq_consumer import rabbitmq_consumer
from app.storage.db_service import db_service

setup_logging()
logger = logging.getLogger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    logger.info("Starting Polyglot Meet AI Service...")
    try:
        await rabbitmq_consumer.setup_consumers()
        logger.info("RabbitMQ consumers initialized")
    except Exception as e:
        logger.warning(f"RabbitMQ setup failed (non-fatal): {e}")
    yield
    logger.info("Shutting down Polyglot Meet AI Service...")
    await rabbitmq_consumer.disconnect()
    await close_redis()
    await close_rabbitmq()
    await close_db()
    await db_service.close()


app = FastAPI(
    title="Polyglot Meet AI Service",
    version="1.0.0",
    lifespan=lifespan,
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.add_middleware(MetricsMiddleware)

app.include_router(translation_router)
app.include_router(speech_router)
app.include_router(memory_router)
app.include_router(summary_router)


@app.get("/health")
async def health():
    return {"status": "healthy", "service": "ai-service", "version": "1.0.0"}


@app.get("/metrics")
async def metrics():
    return await metrics_response()
