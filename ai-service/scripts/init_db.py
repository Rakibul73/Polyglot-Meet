"""
Initialize database tables for the AI service.
Run: python -m scripts.init_db
"""
import asyncio
import asyncpg
from app.core.config import settings


CREATE_TABLES_SQL = """
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

CREATE TABLE IF NOT EXISTS translations (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    transcript_id UUID NOT NULL,
    meeting_id UUID NOT NULL,
    user_id UUID NOT NULL,
    target_lang VARCHAR(10) NOT NULL,
    translated_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_translations_meeting_id ON translations(meeting_id);
CREATE INDEX IF NOT EXISTS idx_translations_transcript_id ON translations(transcript_id);

CREATE TABLE IF NOT EXISTS embeddings (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meeting_id UUID NOT NULL,
    user_id UUID NOT NULL,
    transcript_id UUID NOT NULL,
    original_text TEXT NOT NULL,
    translated_text TEXT,
    speaker_name VARCHAR(255) NOT NULL,
    vector_id VARCHAR(255) UNIQUE NOT NULL,
    metadata JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_embeddings_meeting_id ON embeddings(meeting_id);
CREATE INDEX IF NOT EXISTS idx_embeddings_vector_id ON embeddings(vector_id);

CREATE TABLE IF NOT EXISTS summaries (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meeting_id UUID NOT NULL UNIQUE,
    summary TEXT NOT NULL,
    key_decisions JSONB,
    risks JSONB,
    follow_ups JSONB,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_summaries_meeting_id ON summaries(meeting_id);

CREATE TABLE IF NOT EXISTS action_items (
    id UUID PRIMARY KEY DEFAULT uuid_generate_v4(),
    meeting_id UUID NOT NULL,
    description TEXT NOT NULL,
    assignee_id UUID,
    due_date TIMESTAMPTZ,
    is_completed BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_action_items_meeting_id ON action_items(meeting_id);
CREATE INDEX IF NOT EXISTS idx_action_items_assignee_id ON action_items(assignee_id);
"""


async def init_db():
    conn = await asyncpg.connect(settings.DATABASE_URL)
    try:
        for statement in CREATE_TABLES_SQL.split(";"):
            stmt = statement.strip()
            if stmt:
                await conn.execute(stmt)
        print("Database tables created successfully")
    except Exception as e:
        print(f"Error creating tables: {e}")
    finally:
        await conn.close()


if __name__ == "__main__":
    asyncio.run(init_db())
