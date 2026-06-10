import json
import logging
from typing import Optional
import asyncio
import aio_pika
from app.core.config import settings
from app.core.deps import get_db
from app.services.translation.gemini_service import gemini_translation
from app.services.summary.summary_service import summary_service
from app.services.memory.embedding_service import embedding_service
from app.services.memory.turbovec_service import turbovec_service
from app.storage.db_service import db_service

logger = logging.getLogger(__name__)

QUEUE_TRANSLATION = "translation_queue"
QUEUE_SUMMARY = "summary_queue"
QUEUE_EMBEDDING = "embedding_queue"


class RabbitMQConsumer:
    def __init__(self):
        self.connection: Optional[aio_pika.RobustConnection] = None
        self.channel: Optional[aio_pika.RobustChannel] = None

    async def connect(self):
        try:
            self.connection = await aio_pika.connect_robust(settings.RABBITMQ_URL)
            self.channel = await self.connection.channel()
            await self.channel.set_qos(prefetch_count=10)
            await self.channel.declare_queue(QUEUE_TRANSLATION, durable=True)
            await self.channel.declare_queue(QUEUE_SUMMARY, durable=True)
            await self.channel.declare_queue(QUEUE_EMBEDDING, durable=True)
            logger.info("RabbitMQ connected and queues declared")
        except Exception as e:
            logger.error(f"RabbitMQ connection failed: {e}", exc_info=True)

    async def disconnect(self):
        try:
            if self.channel and not self.channel.is_closed:
                await self.channel.close()
            if self.connection and not self.connection.is_closed:
                await self.connection.close()
            logger.info("RabbitMQ disconnected")
        except Exception as e:
            logger.error(f"RabbitMQ disconnect failed: {e}", exc_info=True)

    async def setup_consumers(self):
        await self.connect()
        if not self.channel:
            logger.error("Cannot setup consumers: no channel")
            return
        translation_queue = await self.channel.get_queue(QUEUE_TRANSLATION)
        summary_queue = await self.channel.get_queue(QUEUE_SUMMARY)
        embedding_queue = await self.channel.get_queue(QUEUE_EMBEDDING)
        await translation_queue.consume(self._handle_translation)
        await summary_queue.consume(self._handle_summary)
        await embedding_queue.consume(self._handle_embedding)
        logger.info("All consumers registered")

    async def _handle_translation(self, message: aio_pika.IncomingMessage):
        async with message.process():
            try:
                data = json.loads(message.body.decode())
                logger.info(f"Processing translation request: {data.get('id', 'unknown')}")
                translated = await gemini_translation.translate(
                    text=data["text"],
                    source_lang=data["source_lang"],
                    target_lang=data["target_lang"],
                )
                result = {
                    "translated_text": translated,
                    "source_lang": data["source_lang"],
                    "target_lang": data["target_lang"],
                    "meeting_id": data.get("meeting_id"),
                    "user_id": data.get("user_id"),
                    "transcript_id": data.get("transcript_id"),
                }
                await db_service.save_translation(result)
                if data.get("reply_to"):
                    await self._publish_result(data["reply_to"], result)
            except Exception as e:
                logger.error(f"Translation consumer error: {e}", exc_info=True)

    async def _handle_summary(self, message: aio_pika.IncomingMessage):
        async with message.process():
            try:
                data = json.loads(message.body.decode())
                logger.info(f"Processing summary for meeting: {data.get('meeting_id', 'unknown')}")
                result = await summary_service.generate_summary(data["transcripts"])
                result["meeting_id"] = data["meeting_id"]
                await db_service.save_summary(result)
                if data.get("reply_to"):
                    await self._publish_result(data["reply_to"], result)
            except Exception as e:
                logger.error(f"Summary consumer error: {e}", exc_info=True)

    async def _handle_embedding(self, message: aio_pika.IncomingMessage):
        async with message.process():
            try:
                data = json.loads(message.body.decode())
                logger.info(f"Processing embedding for transcript: {data.get('transcript_id', 'unknown')}")
                embedding = embedding_service.generate_embedding(data["text"])
                vector_id = f"emb_{data['transcript_id']}_{data['meeting_id']}"
                metadata = {
                    "text": data["text"],
                    "meeting_id": data["meeting_id"],
                    "user_id": data["user_id"],
                    "transcript_id": data["transcript_id"],
                    "speaker_name": data.get("speaker_name", ""),
                    "metadata": data.get("metadata", {}),
                }
                stored = await turbovec_service.store_embedding(
                    vector_id, embedding, metadata
                )
                if stored:
                    await db_service.save_embedding_record(
                        {
                            "vector_id": vector_id,
                            "meeting_id": data["meeting_id"],
                            "user_id": data["user_id"],
                            "transcript_id": data["transcript_id"],
                            "original_text": data["text"],
                            "speaker_name": data.get("speaker_name", ""),
                            "metadata": data.get("metadata"),
                        }
                    )
                if data.get("reply_to"):
                    await self._publish_result(
                        data["reply_to"], {"vector_id": vector_id, "stored": stored}
                    )
            except Exception as e:
                logger.error(f"Embedding consumer error: {e}", exc_info=True)

    async def _publish_result(self, routing_key: str, data: dict):
        try:
            await self.channel.default_exchange.publish(
                aio_pika.Message(
                    body=json.dumps(data).encode(),
                    delivery_mode=aio_pika.DeliveryMode.PERSISTENT,
                ),
                routing_key=routing_key,
            )
        except Exception as e:
            logger.error(f"Failed to publish result: {e}", exc_info=True)


rabbitmq_consumer = RabbitMQConsumer()
