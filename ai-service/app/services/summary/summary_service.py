import json
import logging
from google import genai
from app.core.config import settings

logger = logging.getLogger(__name__)


class SummaryService:
    def __init__(self):
        self.client = genai.Client(api_key=settings.GEMINI_API_KEY)
        self.model = "gemini-2.0-flash"

    async def generate_summary(self, transcripts: list[dict]) -> dict:
        try:
            transcript_text = "\n".join(
                f"[{t.get('speaker', 'Unknown')}]: {t.get('text', '')}"
                for t in transcripts
            )
            prompt = (
                "Analyze the following meeting transcript and generate a structured summary. "
                "Return ONLY valid JSON with these keys:\n"
                "- summary (str): A concise 3-4 sentence meeting summary\n"
                "- key_decisions (list[str]): List of key decisions made\n"
                "- action_items (list[dict]): List of objects with 'description' and 'assignee' keys\n"
                "- risks (list[str]): List of risks or concerns raised\n"
                "- follow_ups (list[str]): List of follow-up items\n\n"
                f"Transcript:\n{transcript_text}"
            )
            response = self.client.models.generate_content(
                model=self.model, contents=prompt
            )
            raw = response.text.strip()
            raw = raw.removeprefix("```json").removesuffix("```").strip()
            result = json.loads(raw)
            return {
                "summary": result.get("summary", ""),
                "key_decisions": result.get("key_decisions", []),
                "action_items": result.get("action_items", []),
                "risks": result.get("risks", []),
                "follow_ups": result.get("follow_ups", []),
            }
        except Exception as e:
            logger.error(f"Summary generation failed: {e}", exc_info=True)
            return {
                "summary": "",
                "key_decisions": [],
                "action_items": [],
                "risks": [],
                "follow_ups": [],
            }

    async def generate_action_items(self, transcripts: list[dict]) -> list[dict]:
        try:
            transcript_text = "\n".join(
                f"[{t.get('speaker', 'Unknown')}]: {t.get('text', '')}"
                for t in transcripts
            )
            prompt = (
                "Extract all action items from the following meeting transcript. "
                "Return ONLY a JSON array of objects with keys 'description' and 'assignee'. "
                "If no action items exist, return an empty array.\n\n"
                f"Transcript:\n{transcript_text}"
            )
            response = self.client.models.generate_content(
                model=self.model, contents=prompt
            )
            raw = response.text.strip()
            raw = raw.removeprefix("```json").removesuffix("```").strip()
            return json.loads(raw)
        except Exception as e:
            logger.error(f"Action items extraction failed: {e}", exc_info=True)
            return []

    async def generate_decisions(self, transcripts: list[dict]) -> list[str]:
        try:
            transcript_text = "\n".join(
                f"[{t.get('speaker', 'Unknown')}]: {t.get('text', '')}"
                for t in transcripts
            )
            prompt = (
                "Extract all key decisions made in the following meeting transcript. "
                "Return ONLY a JSON array of strings. "
                "If no decisions were made, return an empty array.\n\n"
                f"Transcript:\n{transcript_text}"
            )
            response = self.client.models.generate_content(
                model=self.model, contents=prompt
            )
            raw = response.text.strip()
            raw = raw.removeprefix("```json").removesuffix("```").strip()
            return json.loads(raw)
        except Exception as e:
            logger.error(f"Decisions extraction failed: {e}", exc_info=True)
            return []


summary_service = SummaryService()
