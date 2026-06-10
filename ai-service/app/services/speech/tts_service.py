import logging
from typing import Optional
from google import genai
from app.core.config import settings

logger = logging.getLogger(__name__)

VOICE_MAP = {
    "en": "Puck", "es": "Puck", "fr": "Puck", "de": "Puck",
    "it": "Puck", "pt": "Puck", "ru": "Puck", "zh": "Puck",
    "ja": "Puck", "ko": "Puck", "ar": "Puck", "hi": "Puck",
    "bn": "Puck", "ur": "Puck", "fa": "Puck", "tr": "Puck",
    "nl": "Puck", "pl": "Puck", "vi": "Puck", "th": "Puck",
}


class TextToSpeechService:
    def __init__(self):
        self.client = genai.Client(api_key=settings.GEMINI_API_KEY)
        self.model = "gemini-2.0-flash"

    async def synthesize(
        self, text: str, language: str, voice_id: Optional[str] = None
    ) -> bytes:
        try:
            voice = voice_id or VOICE_MAP.get(language, "Puck")
            prompt = (
                f"Read the following text aloud in {language} "
                f"with a clear, natural voice ({voice}). "
                f"Return ONLY audio data.\n\n{text}"
            )
            response = self.client.models.generate_content(
                model=self.model,
                contents=prompt,
                config=genai.types.GenerateContentConfig(
                    response_modalities=["Audio"],
                ),
            )

            for part in response.candidates[0].content.parts:
                if part.inline_data and part.inline_data.mime_type.startswith("audio/"):
                    return part.inline_data.data

            logger.warning("No audio data in Gemini response")
            return b""
        except Exception as e:
            logger.error(f"TTS failed: {e}", exc_info=True)
            return b""


tts_service = TextToSpeechService()
