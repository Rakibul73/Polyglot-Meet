import logging
from fastapi import APIRouter, HTTPException
from fastapi.responses import Response
from app.models.schemas import SpeechToTextRequest, TextToSpeechRequest
from app.services.speech.stt_service import stt_service
from app.services.speech.tts_service import tts_service

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/speech", tags=["speech"])


@router.post("/stt")
async def speech_to_text(request: SpeechToTextRequest):
    try:
        result = await stt_service.transcribe(request.audio_base64, request.language)
        return result
    except Exception as e:
        logger.error(f"STT endpoint error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Speech-to-text failed")


@router.post("/tts")
async def text_to_speech(request: TextToSpeechRequest):
    try:
        audio_bytes = await tts_service.synthesize(
            request.text, request.language, request.voice_id
        )
        if not audio_bytes:
            raise HTTPException(status_code=500, detail="Text-to-speech failed")
        return Response(
            content=audio_bytes,
            media_type="audio/wav",
            headers={
                "Content-Disposition": f'attachment; filename="speech_{request.language}.wav"'
            },
        )
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"TTS endpoint error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Text-to-speech failed")
