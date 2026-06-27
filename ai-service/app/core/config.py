from pydantic_settings import BaseSettings
from functools import lru_cache


class Settings(BaseSettings):
    GEMINI_API_KEY: str
    TURBOVEC_URL: str = "http://turbovec:8080"
    DATABASE_URL: str
    DATABASE_USE_SSL: bool = False
    REDIS_URL: str
    REDIS_USE_SSL: bool = False
    RABBITMQ_URL: str
    RABBITMQ_USE_SSL: bool = False
    LOG_LEVEL: str = "INFO"

    model_config = {"env_file": ".env", "env_file_encoding": "utf-8"}


@lru_cache()
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
