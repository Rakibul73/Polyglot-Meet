import json
import logging
import uuid
from datetime import datetime, timezone
from typing import Optional
import asyncpg
from app.core.config import settings

logger = logging.getLogger(__name__)


class DatabaseService:
    def __init__(self):
        self.pool: Optional[asyncpg.Pool] = None

    async def _get_pool(self) -> asyncpg.Pool:
        if self.pool is None:
            self.pool = await asyncpg.create_pool(
                settings.DATABASE_URL,
                min_size=2,
                max_size=10,
                command_timeout=30,
                ssl="require" if settings.DATABASE_USE_SSL else False,
            )
        return self.pool

    async def save_translation(self, translation_data: dict) -> dict:
        pool = await self._get_pool()
        async with pool.acquire() as conn:
            try:
                row = await conn.fetchrow(
                    """
                    INSERT INTO translations (id, transcript_id, meeting_id, user_id,
                        target_lang, translated_text, created_at)
                    VALUES ($1, $2, $3, $4, $5, $6, $7)
                    RETURNING id
                    """,
                    str(uuid.uuid4()),
                    translation_data.get("transcript_id", ""),
                    translation_data.get("meeting_id", ""),
                    translation_data.get("user_id", ""),
                    translation_data.get("target_lang", ""),
                    translation_data.get("translated_text", ""),
                    datetime.now(timezone.utc),
                )
                return {"id": row["id"], **translation_data}
            except Exception as e:
                logger.error(f"Failed to save translation: {e}", exc_info=True)
                return {"error": str(e)}

    async def save_summary(self, summary_data: dict) -> dict:
        pool = await self._get_pool()
        async with pool.acquire() as conn:
            try:
                row = await conn.fetchrow(
                    """
                    INSERT INTO summaries (id, meeting_id, summary, key_decisions,
                        risks, follow_ups, created_at)
                    VALUES ($1, $2, $3, $4, $5, $6, $7)
                    ON CONFLICT (meeting_id)
                    DO UPDATE SET summary = $3, key_decisions = $4,
                        risks = $5, follow_ups = $6, updated_at = NOW()
                    RETURNING id
                    """,
                    str(uuid.uuid4()),
                    summary_data.get("meeting_id", ""),
                    summary_data.get("summary", ""),
                    json.dumps(summary_data.get("key_decisions", [])),
                    json.dumps(summary_data.get("risks", [])),
                    json.dumps(summary_data.get("follow_ups", [])),
                    datetime.now(timezone.utc),
                )
                return {"id": row["id"], **summary_data}
            except Exception as e:
                logger.error(f"Failed to save summary: {e}", exc_info=True)
                return {"error": str(e)}

    async def save_embedding_record(self, embedding_data: dict) -> dict:
        pool = await self._get_pool()
        async with pool.acquire() as conn:
            try:
                row = await conn.fetchrow(
                    """
                    INSERT INTO embeddings (id, meeting_id, user_id, transcript_id,
                        original_text, speaker_name, vector_id, metadata, created_at)
                    VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
                    RETURNING id
                    """,
                    str(uuid.uuid4()),
                    embedding_data.get("meeting_id", ""),
                    embedding_data.get("user_id", ""),
                    embedding_data.get("transcript_id", ""),
                    embedding_data.get("original_text", ""),
                    embedding_data.get("speaker_name", ""),
                    embedding_data.get("vector_id", ""),
                    json.dumps(embedding_data.get("metadata") or {}),
                    datetime.now(timezone.utc),
                )
                return {"id": row["id"], **embedding_data}
            except Exception as e:
                logger.error(f"Failed to save embedding record: {e}", exc_info=True)
                return {"error": str(e)}

    async def get_transcripts_for_meeting(self, meeting_id: str) -> list[dict]:
        pool = await self._get_pool()
        async with pool.acquire() as conn:
            try:
                rows = await conn.fetch(
                    """
                    SELECT t.id, t.meeting_id, t.user_id, u.name as speaker_name,
                        t.original_text, t.detected_lang, t.created_at
                    FROM transcripts t
                    JOIN users u ON u.id = t.user_id
                    WHERE t.meeting_id = $1
                    ORDER BY t.created_at ASC
                    """,
                    meeting_id,
                )
                return [
                    {
                        "id": row["id"],
                        "meeting_id": row["meeting_id"],
                        "user_id": row["user_id"],
                        "speaker": row["speaker_name"],
                        "text": row["original_text"],
                        "language": row["detected_lang"],
                        "created_at": row["created_at"].isoformat(),
                    }
                    for row in rows
                ]
            except Exception as e:
                logger.error(
                    f"Failed to get transcripts for meeting {meeting_id}: {e}",
                    exc_info=True,
                )
                return []

    async def get_summary_for_meeting(self, meeting_id: str) -> Optional[dict]:
        pool = await self._get_pool()
        async with pool.acquire() as conn:
            try:
                row = await conn.fetchrow(
                    """
                    SELECT id, meeting_id, summary, key_decisions,
                        risks, follow_ups, created_at
                    FROM summaries
                    WHERE meeting_id = $1
                    """,
                    meeting_id,
                )
                if not row:
                    return None
                return {
                    "id": row["id"],
                    "meeting_id": row["meeting_id"],
                    "summary": row["summary"],
                    "key_decisions": json.loads(row["key_decisions"] or "[]"),
                    "risks": json.loads(row["risks"] or "[]"),
                    "follow_ups": json.loads(row["follow_ups"] or "[]"),
                    "created_at": row["created_at"].isoformat(),
                }
            except Exception as e:
                logger.error(
                    f"Failed to get summary for meeting {meeting_id}: {e}",
                    exc_info=True,
                )
                return None

    async def get_transcripts_for_ids(self, ids: list[str]) -> list[dict]:
        pool = await self._get_pool()
        async with pool.acquire() as conn:
            try:
                rows = await conn.fetch(
                    """
                    SELECT id, meeting_id, user_id, original_text, detected_lang
                    FROM transcripts
                    WHERE id = ANY($1::uuid[])
                    """,
                    ids,
                )
                return [
                    {
                        "id": row["id"],
                        "meeting_id": row["meeting_id"],
                        "user_id": row["user_id"],
                        "original_text": row["original_text"],
                        "detected_lang": row["detected_lang"],
                    }
                    for row in rows
                ]
            except Exception as e:
                logger.error(f"Failed to get transcripts by ids: {e}", exc_info=True)
                return []

    async def close(self):
        if self.pool:
            await self.pool.close()
            self.pool = None


db_service = DatabaseService()
