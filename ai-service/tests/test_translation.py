import pytest
from app.services.translation.gemini_service import GeminiTranslationService, SUPPORTED_LANGUAGES


@pytest.fixture
def service():
    return GeminiTranslationService()


@pytest.mark.asyncio
async def test_translate(service):
    text = "Hello, how are you?"
    result = await service.translate(text, "en", "es")
    assert isinstance(result, str)
    assert len(result) > 0


@pytest.mark.asyncio
async def test_detect_language(service):
    text = "Bonjour le monde"
    lang, confidence = await service.detect_language(text)
    assert isinstance(lang, str)
    assert isinstance(confidence, float)
    assert lang in SUPPORTED_LANGUAGES


@pytest.mark.asyncio
async def test_translate_batch(service):
    texts = ["Hello", "Good morning", "Thank you"]
    results = await service.translate_batch(texts, "en", "fr")
    assert isinstance(results, list)
    assert len(results) == 3
    for r in results:
        assert isinstance(r, str)


@pytest.mark.asyncio
async def test_translate_returns_original_on_error(service):
    result = await service.translate("", "en", "es")
    assert result == ""


def test_supported_languages():
    assert "en" in SUPPORTED_LANGUAGES
    assert "es" in SUPPORTED_LANGUAGES
    assert "fr" in SUPPORTED_LANGUAGES
    assert "de" in SUPPORTED_LANGUAGES
    assert len(SUPPORTED_LANGUAGES) == 20
