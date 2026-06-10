import logging
import uuid
from fastapi import APIRouter, HTTPException
from app.models.schemas import EmbeddingRequest, SearchRequest
from app.services.memory.embedding_service import embedding_service
from app.services.memory.turbovec_service import turbovec_service
from app.services.search.search_service import search_service
from app.storage.db_service import db_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/memory", tags=["memory"])


@router.post("/embeddings")
async def store_embedding(request: EmbeddingRequest):
    try:
        embedding = embedding_service.generate_embedding(request.text)
        vector_id = f"emb_{request.transcript_id}_{request.meeting_id}_{uuid.uuid4().hex[:8]}"
        metadata = {
            "text": request.text,
            "meeting_id": request.meeting_id,
            "user_id": request.user_id,
            "transcript_id": request.transcript_id,
            "speaker_name": request.speaker_name,
            "metadata": request.metadata or {},
        }
        stored = await turbovec_service.store_embedding(vector_id, embedding, metadata)
        if not stored:
            raise HTTPException(status_code=500, detail="Failed to store embedding")
        await db_service.save_embedding_record(
            {
                "vector_id": vector_id,
                "meeting_id": request.meeting_id,
                "user_id": request.user_id,
                "transcript_id": request.transcript_id,
                "original_text": request.text,
                "speaker_name": request.speaker_name,
                "metadata": request.metadata,
            }
        )
        return {"vector_id": vector_id, "stored": True}
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Store embedding error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to store embedding")


@router.post("/search")
async def search(request: SearchRequest):
    try:
        results = await search_service.search(
            request.query, request.meeting_id, request.limit
        )
        formatted = search_service.format_search_results(results)
        return {"results": formatted, "total": len(formatted)}
    except Exception as e:
        logger.error(f"Search endpoint error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Search failed")


@router.delete("/embeddings/{meeting_id}")
async def delete_meeting_embeddings(meeting_id: str):
    try:
        deleted = await turbovec_service.delete_meeting_embeddings(meeting_id)
        return {"meeting_id": meeting_id, "deleted": deleted}
    except Exception as e:
        logger.error(
            f"Delete meeting embeddings error: {e}", exc_info=True
        )
        raise HTTPException(
            status_code=500, detail="Failed to delete meeting embeddings"
        )
