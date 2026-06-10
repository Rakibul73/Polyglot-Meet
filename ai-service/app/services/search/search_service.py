import logging
from typing import Optional
from app.services.memory.embedding_service import embedding_service
from app.services.memory.turbovec_service import turbovec_service
from app.storage.db_service import db_service

logger = logging.getLogger(__name__)


class SearchService:
    async def search(
        self, query: str, meeting_id: Optional[str], limit: int = 10
    ) -> list[dict]:
        try:
            query_embedding = embedding_service.generate_embedding(query)
            filters = None
            if meeting_id:
                filters = {"meeting_id": meeting_id}
            results = await turbovec_service.search_similar(
                query_embedding, limit=limit, filters=filters
            )
            if not results:
                return self._format_empty_results(query)
            return await self._enrich_results(results)
        except Exception as e:
            logger.error(f"Search failed: {e}", exc_info=True)
            return self._format_empty_results(query)

    async def search_across_meetings(
        self, query: str, user_id: str, limit: int = 10
    ) -> list[dict]:
        try:
            query_embedding = embedding_service.generate_embedding(query)
            results = await turbovec_service.search_similar(
                query_embedding, limit=limit
            )
            if not results:
                return self._format_empty_results(query)
            return await self._enrich_results(results)
        except Exception as e:
            logger.error(f"Cross-meeting search failed: {e}", exc_info=True)
            return self._format_empty_results(query)

    def format_search_results(self, results: list[dict]) -> list[dict]:
        formatted = []
        for r in results:
            metadata = r.get("metadata", {})
            text = metadata.get("text", "")
            score = r.get("score", 0.0)
            formatted.append(
                {
                    "id": r.get("id", ""),
                    "text": text,
                    "score": round(score, 4),
                    "meeting_id": metadata.get("meeting_id", ""),
                    "speaker_name": metadata.get("speaker_name", ""),
                    "transcript_id": metadata.get("transcript_id", ""),
                    "highlight": self._highlight_match(query, text),
                }
            )
        return formatted

    def _highlight_match(self, query: str, text: str) -> str:
        try:
            words = query.lower().split()
            lower_text = text.lower()
            highlighted = text
            for word in words:
                idx = lower_text.find(word)
                if idx != -1:
                    end = idx + len(word)
                    highlighted = (
                        f"{highlighted[:idx]}**{highlighted[idx:end]}**{highlighted[end:]}"
                    )
            return highlighted
        except Exception:
            return text

    async def _enrich_results(self, results: list[dict]) -> list[dict]:
        enriched = []
        for r in results:
            metadata = r.get("metadata", {})
            transcript_id = metadata.get("transcript_id", "")
            if transcript_id:
                try:
                    transcripts = await db_service.get_transcripts_for_ids(
                        [transcript_id]
                    )
                    if transcripts:
                        metadata["text"] = transcripts[0].get("original_text", "")
                except Exception as e:
                    logger.warning(
                        f"Could not enrich result {transcript_id}: {e}"
                    )
            enriched.append(
                {
                    "id": r.get("id", ""),
                    "score": round(r.get("score", 0.0), 4),
                    "metadata": metadata,
                }
            )
        return enriched

    def _format_empty_results(self, query: str) -> list[dict]:
        return [
            {
                "id": "",
                "text": "",
                "score": 0.0,
                "meeting_id": "",
                "speaker_name": "",
                "highlight": "",
            }
        ]


search_service = SearchService()
