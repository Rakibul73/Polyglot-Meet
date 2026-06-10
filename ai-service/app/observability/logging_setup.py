import sys
import json
import logging
from datetime import datetime, timezone
from loguru import logger
from app.core.config import settings


class JsonFormatter:
    def __call__(self, record):
        log_entry = {
            "timestamp": datetime.now(timezone.utc).isoformat(),
            "level": record["level"].name,
            "module": record["name"],
            "function": record["function"],
            "line": record["line"],
            "message": record["message"],
        }
        if record["exception"]:
            log_entry["exception"] = str(record["exception"])
        if record.get("extra"):
            log_entry["extra"] = record["extra"]
        record["message"] = json.dumps(log_entry)


def setup_logging():
    logger.remove()

    log_level = settings.LOG_LEVEL.upper()

    logger.add(
        sys.stdout,
        level=log_level,
        format="<green>{time:YYYY-MM-DD HH:mm:ss}</green> | <level>{level:8s}</level> | <cyan>{name}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> - <level>{message}</level>",
        colorize=True,
    )

    logger.add(
        "logs/ai-service_{time:YYYY-MM-DD}.log",
        level=log_level,
        rotation="1 day",
        retention="30 days",
        compression="gz",
        format="{message}",
        filter=lambda record: JsonFormatter()(record),
    )

    logger.add(
        "logs/errors_{time:YYYY-MM-DD}.log",
        level="ERROR",
        rotation="1 day",
        retention="90 days",
        compression="gz",
        format="{message}",
        filter=lambda record: JsonFormatter()(record),
    )

    logging.getLogger("uvicorn").handlers.clear()
    logging.getLogger("uvicorn.access").handlers.clear()

    class InterceptHandler(logging.Handler):
        def emit(self, record):
            try:
                level = logger.level(record.levelname).name
            except ValueError:
                level = record.levelno
            logger.opt(depth=6, exception=record.exc_info).log(level, record.getMessage())

    logging.basicConfig(handlers=[InterceptHandler()], level=logging.WARNING, force=True)

    logger.info(f"Logging configured at {log_level} level")
