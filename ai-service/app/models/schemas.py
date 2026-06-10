from pydantic import BaseModel
from typing import Optional


class TranslationRequest(BaseModel):
    text: str
    source_lang: str
    target_lang: str
    meeting_id: str
    user_id: str


class TranslationResponse(BaseModel):
    translated_text: str
    detected_lang: str
    confidence: float


class SpeechToTextRequest(BaseModel):
    audio_base64: str
    language: Optional[str] = None


class TextToSpeechRequest(BaseModel):
    text: str
    language: str
    voice_id: Optional[str] = None


class SummaryRequest(BaseModel):
    meeting_id: str
    transcripts: list[dict]


class SearchRequest(BaseModel):
    query: str
    meeting_id: Optional[str] = None
    limit: int = 10


class EmbeddingRequest(BaseModel):
    text: str
    meeting_id: str
    user_id: str
    transcript_id: str
    speaker_name: str
    metadata: Optional[dict] = None
