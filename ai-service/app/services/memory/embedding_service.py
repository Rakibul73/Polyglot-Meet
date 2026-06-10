import logging
import numpy as np
from sentence_transformers import SentenceTransformer

logger = logging.getLogger(__name__)


class EmbeddingService:
    def __init__(self, model_name: str = "all-MiniLM-L6-v2"):
        self.model = SentenceTransformer(model_name)
        self.dimension = 384

    def generate_embedding(self, text: str) -> list[float]:
        try:
            embedding = self.model.encode(text, normalize_embeddings=True)
            return embedding.tolist()
        except Exception as e:
            logger.error(f"Embedding generation failed: {e}", exc_info=True)
            return [0.0] * self.dimension

    def generate_embeddings_batch(self, texts: list[str]) -> list[list[float]]:
        try:
            embeddings = self.model.encode(
                texts, normalize_embeddings=True, show_progress_bar=False
            )
            return [emb.tolist() for emb in embeddings]
        except Exception as e:
            logger.error(f"Batch embedding failed: {e}", exc_info=True)
            return [[0.0] * self.dimension for _ in texts]

    def tokenize(self, text: str) -> dict:
        try:
            tokens = self.model.tokenizer(
                text, return_tensors="np", truncation=True, max_length=256
            )
            return {
                "input_ids": tokens["input_ids"][0].tolist(),
                "attention_mask": tokens["attention_mask"][0].tolist(),
            }
        except Exception as e:
            logger.error(f"Tokenization failed: {e}", exc_info=True)
            return {"input_ids": [], "attention_mask": []}


embedding_service = EmbeddingService()
