import logging
from fastapi import APIRouter, HTTPException
from app.models.schemas import TranslationRequest, TranslationResponse
from app.services.translation.gemini_service import (
    gemini_translation,
    LANGUAGE_NAMES,
)
from app.observability.metrics import TRANSLATION_COUNT

logger = logging.getLogger(__name__)
router = APIRouter(prefix="/api/v1/translation", tags=["translation"])


@router.post("/translate", response_model=TranslationResponse)
async def translate_text(request: TranslationRequest):
    try:
        detected_lang, confidence = await gemini_translation.detect_language(
            request.text
        )
        translated = await gemini_translation.translate(
            request.text, request.source_lang, request.target_lang
        )
        TRANSLATION_COUNT.labels(
            source_lang=request.source_lang,
            target_lang=request.target_lang,
        ).inc()
        return TranslationResponse(
            translated_text=translated,
            detected_lang=detected_lang,
            confidence=confidence,
        )
    except Exception as e:
        logger.error(f"Translation endpoint error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Translation failed")


@router.post("/detect-language")
async def detect_language(text: str):
    try:
        lang, confidence = await gemini_translation.detect_language(text)
        return {
            "language": lang,
            "language_name": LANGUAGE_NAMES.get(lang, lang),
            "confidence": confidence,
        }
    except Exception as e:
        logger.error(f"Language detection endpoint error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Language detection failed")


@router.post("/translate-stream")
async def translate_stream(request: TranslationRequest):
    try:
        translated = await gemini_translation.translate(
            request.text, request.source_lang, request.target_lang
        )
        TRANSLATION_COUNT.labels(
            source_lang=request.source_lang,
            target_lang=request.target_lang,
        ).inc()
        return {"translated_text": translated}
    except Exception as e:
        logger.error(f"Stream translation endpoint error: {e}", exc_info=True)
        raise HTTPException(status_code=500, detail="Stream translation failed")
