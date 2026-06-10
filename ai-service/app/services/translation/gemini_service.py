import logging
from typing import Optional
from google import genai
from app.core.config import settings

logger = logging.getLogger(__name__)

SUPPORTED_LANGUAGES = [
    "en", "es", "fr", "de", "it", "pt", "ru", "zh", "ja", "ko",
    "ar", "hi", "bn", "ur", "fa", "tr", "nl", "pl", "vi", "th",
]

LANGUAGE_NAMES = {
    "en": "English", "es": "Spanish", "fr": "French", "de": "German",
    "it": "Italian", "pt": "Portuguese", "ru": "Russian", "zh": "Chinese",
    "ja": "Japanese", "ko": "Korean", "ar": "Arabic", "hi": "Hindi",
    "bn": "Bengali", "ur": "Urdu", "fa": "Persian", "tr": "Turkish",
    "nl": "Dutch", "pl": "Polish", "vi": "Vietnamese", "th": "Thai",
}


class GeminiTranslationService:
    def __init__(self):
        self.client = genai.Client(api_key=settings.GEMINI_API_KEY)
        self.model = "gemini-2.0-flash"

    async def translate(
        self, text: str, source_lang: str, target_lang: str
    ) -> str:
        try:
            source_name = LANGUAGE_NAMES.get(source_lang, source_lang)
            target_name = LANGUAGE_NAMES.get(target_lang, target_lang)
            prompt = (
                f"Translate the following text from {source_name} to {target_name}. "
                f"Return ONLY the translated text, no explanations.\n\n{text}"
            )
            response = self.client.models.generate_content(
                model=self.model, contents=prompt
            )
            result = response.text.strip()
            return result if result else text
        except Exception as e:
            logger.error(f"Translation failed: {e}", exc_info=True)
            return text

    async def detect_language(self, text: str) -> tuple[str, float]:
        try:
            prompt = (
                "Detect the language of the following text. "
                "Return ONLY the ISO 639-1 language code and confidence score "
                "as a JSON object with keys 'language' and 'confidence'. "
                "Example: {\"language\": \"en\", \"confidence\": 0.98}\n\n"
                f"{text}"
            )
            response = self.client.models.generate_content(
                model=self.model, contents=prompt
            )
            import json

            raw = response.text.strip()
            raw = raw.removeprefix("```json").removesuffix("```").strip()
            result = json.loads(raw)
            return result.get("language", "en"), float(result.get("confidence", 0.0))
        except Exception as e:
            logger.error(f"Language detection failed: {e}", exc_info=True)
            return "en", 0.0

    async def translate_batch(
        self, texts: list[str], source_lang: str, target_lang: str
    ) -> list[str]:
        results = []
        for text in texts:
            translated = await self.translate(text, source_lang, target_lang)
            results.append(translated)
        return results


gemini_translation = GeminiTranslationService()
