from qdrant_client import QdrantClient
from qdrant_client.models import Distance, VectorParams, PointStruct, Filter, FieldCondition, MatchValue
import os
import uuid

VECTOR_SIZE = 384

class MemoryManager:
    def __init__(self):
        qdrant_host = os.getenv("QDRANT_HOST", "qdrant")
        try:
            self.client = QdrantClient(host=qdrant_host, port=6333)
            self.collection_name = "nexus_mae_memory"
            self._ensure_collection()
        except Exception as e:
            self.client = None
            print(f"Aviso: Não foi possível conectar ao Qdrant: {e}")

    def _ensure_collection(self):
        if not self.client.collection_exists(self.collection_name):
            self.client.create_collection(
                collection_name=self.collection_name,
                vectors_config=VectorParams(size=VECTOR_SIZE, distance=Distance.COSINE),
            )

    def _mock_embedding(self, text: str) -> list[float]:
        return [0.1] * VECTOR_SIZE

    def ingest_knowledge(self, text: str, metadata: dict = None):
        if not self.client:
            return "Qdrant offline"
            
        vector = self._mock_embedding(text)
        point_id = str(uuid.uuid4())
        
        payload = {"text": text}
        if metadata:
            payload.update(metadata)
            
        self.client.upsert(
            collection_name=self.collection_name,
            points=[PointStruct(id=point_id, vector=vector, payload=payload)]
        )
        return point_id

    def search_by_niche(self, niche: str, layer: int = None, discipline: str = None, limit: int = 10) -> list:
        """Busca conteúdos relevantes de um nicho específico para montar o contexto (Camadas 1 e 2)."""
        if not self.client:
            return [f"[Qdrant Offline] Conhecimento mockado do nicho '{niche}': Regras estritas, padronização."]
            
        query_vector = self._mock_embedding(niche)
        
        must_conditions = [FieldCondition(key="niche", match=MatchValue(value=niche))]
        if layer is not None:
            must_conditions.append(FieldCondition(key="layer", match=MatchValue(value=layer)))
        if discipline is not None:
            must_conditions.append(FieldCondition(key="discipline", match=MatchValue(value=discipline)))
            
        try:
            results = self.client.search(
                collection_name=self.collection_name,
                query_vector=query_vector,
                query_filter=Filter(must=must_conditions),
                limit=limit
            )
            return [hit.payload.get("text", "") for hit in results]
        except Exception:
            return []

    def search_by_client(self, client_id: str, query: str, limit: int = 5) -> list:
        """Busca conteúdos exclusivos do cliente (Camada 3 - Tenant Isolation)."""
        if not self.client:
            return []
            
        query_vector = self._mock_embedding(query)
        must_conditions = [
            FieldCondition(key="client_id", match=MatchValue(value=client_id)),
            FieldCondition(key="layer", match=MatchValue(value=3))
        ]
            
        try:
            results = self.client.search(
                collection_name=self.collection_name,
                query_vector=query_vector,
                query_filter=Filter(must=must_conditions),
                limit=limit
            )
            return [hit.payload.get("text", "") for hit in results]
        except Exception:
            return []
