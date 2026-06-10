import json
import logging
from typing import Optional
import httpx
from app.core.config import settings

logger = logging.getLogger(__name__)


class TurboVecService:
    def __init__(self):
        self.base_url = settings.TURBOVEC_URL.rstrip("/")

    async def store_embedding(
        self, vector_id: str, embedding: list[float], metadata: dict
    ) -> bool:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                payload = {
                    "id": vector_id,
                    "vector": embedding,
                    "metadata": metadata,
                }
                response = await client.post(f"{self.base_url}/vectors", json=payload)
                response.raise_for_status()
                return True
        except Exception as e:
            logger.error(f"Failed to store embedding {vector_id}: {e}", exc_info=True)
            return False

    async def search_similar(
        self,
        query_embedding: list[float],
        limit: int = 10,
        filters: Optional[dict] = None,
    ) -> list[dict]:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                payload = {
                    "vector": query_embedding,
                    "top_k": limit,
                }
                if filters:
                    payload["filters"] = filters
                response = await client.post(f"{self.base_url}/search", json=payload)
                response.raise_for_status()
                data = response.json()
                return data.get("results", [])
        except Exception as e:
            logger.error(f"Search failed: {e}", exc_info=True)
            return []

    async def delete_embedding(self, vector_id: str) -> bool:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                response = await client.delete(
                    f"{self.base_url}/vectors/{vector_id}"
                )
                response.raise_for_status()
                return True
        except Exception as e:
            logger.error(
                f"Failed to delete embedding {vector_id}: {e}", exc_info=True
            )
            return False

    async def delete_meeting_embeddings(self, meeting_id: str) -> bool:
        try:
            async with httpx.AsyncClient(timeout=10.0) as client:
                payload = {"metadata": {"meeting_id": meeting_id}}
                response = await client.request(
                    "DELETE", f"{self.base_url}/vectors", json=payload
                )
                response.raise_for_status()
                return True
        except Exception as e:
            logger.error(
                f"Failed to delete embeddings for meeting {meeting_id}: {e}",
                exc_info=True,
            )
            return False


turbovec_service = TurboVecService()
