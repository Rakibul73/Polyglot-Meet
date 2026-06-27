import redis.asyncio as redis
from typing import Optional
from app.core.config import settings

_redis_pool: Optional[redis.Redis] = None
_rabbitmq_connection = None
_rabbitmq_channel = None


async def get_redis() -> redis.Redis:
    global _redis_pool
    if _redis_pool is None:
        _redis_pool = redis.from_url(
            settings.REDIS_URL,
            decode_responses=True,
            socket_connect_timeout=5,
            socket_timeout=10,
            ssl=settings.REDIS_USE_SSL,
        )
    return _redis_pool


async def close_redis():
    global _redis_pool
    if _redis_pool:
        await _redis_pool.close()
        _redis_pool = None


async def get_rabbitmq():
    global _rabbitmq_connection, _rabbitmq_channel
    if _rabbitmq_channel is None:
        import aio_pika

        url = settings.RABBITMQ_URL
        if settings.RABBITMQ_USE_SSL:
            url = url.replace("amqp://", "amqps://")
        _rabbitmq_connection = await aio_pika.connect_robust(url)
        _rabbitmq_channel = await _rabbitmq_connection.channel()
    return _rabbitmq_channel


async def close_rabbitmq():
    global _rabbitmq_connection, _rabbitmq_channel
    if _rabbitmq_channel and not _rabbitmq_channel.is_closed:
        await _rabbitmq_channel.close()
        _rabbitmq_channel = None
    if _rabbitmq_connection and not _rabbitmq_connection.is_closed:
        await _rabbitmq_connection.close()
        _rabbitmq_connection = None


_db_pool = None


async def get_db():
    global _db_pool
    if _db_pool is None:
        import asyncpg

        _db_pool = await asyncpg.create_pool(
            settings.DATABASE_URL,
            min_size=2,
            max_size=10,
            ssl="require" if settings.DATABASE_USE_SSL else False,
        )
    conn = await _db_pool.acquire()
    try:
        yield conn
    finally:
        await _db_pool.release(conn)


async def close_db():
    global _db_pool
    if _db_pool:
        await _db_pool.close()
        _db_pool = None
