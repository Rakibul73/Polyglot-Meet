import logging
from fastapi import APIRouter, HTTPException
from app.models.schemas import SummaryRequest
from app.services.summary.summary_service import summary_service
from app.storage.db_service import db_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/summary", tags=["summary"])


@router.post("/summarize")
async def summarize(request: SummaryRequest):
    try:
        result = await summary_service.generate_summary(request.transcripts)
        result["meeting_id"] = request.meeting_id
        await db_service.save_summary(result)
        return result
    except Exception as e:
        logger.error(f"Summarize endpoint error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Summarization failed")


@router.get("/summaries/{meeting_id}")
async def get_summary(meeting_id: str):
    try:
        summary = await db_service.get_summary_for_meeting(meeting_id)
        if not summary:
            raise HTTPException(
                status_code=404, detail="Summary not found for this meeting"
            )
        return summary
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"Get summary endpoint error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to retrieve summary")
