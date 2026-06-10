import base64
import json
import logging
from io import BytesIO
from typing import Optional
from google import genai
from app.core.config import settings

logger = logging.getLogger(__name__)


class SpeechToTextService:
    def __init__(self):
        self.client = genai.Client(api_key=settings.GEMINI_API_KEY)
        self.model = "gemini-2.0-flash"

    async def transcribe(
        self, audio_base64: str, language: Optional[str] = None
    ) -> dict:
        try:
            audio_bytes = base64.b64decode(audio_base64)
            audio_part = genai.types.Part.from_bytes(
                data=audio_bytes, mime_type="audio/wav"
            )

            lang_instruction = ""
            if language:
                lang_instruction = (
                    f"The audio is in {language}. "
                )

            prompt = (
                f"{lang_instruction}"
                "Transcribe the audio accurately. "
                "Return ONLY a JSON object with keys 'text', 'language', and 'confidence'. "
                "Example: {\"text\": \"hello world\", \"language\": \"en\", \"confidence\": 0.95}"
            )

            response = self.client.models.generate_content(
                model=self.model,
                contents=[prompt, audio_part],
            )

            raw = response.text.strip()
            raw = raw.removeprefix("```json").removesuffix("```").strip()
            result = json.loads(raw)
            return {
                "text": result.get("text", ""),
                "language": result.get("language", language or "en"),
                "confidence": float(result.get("confidence", 0.0)),
            }
        except Exception as e:
            logger.error(f"STT failed: {e}", exc_info=True)
            return {"text": "", "language": language or "en", "confidence": 0.0}


stt_service = SpeechToTextService()
