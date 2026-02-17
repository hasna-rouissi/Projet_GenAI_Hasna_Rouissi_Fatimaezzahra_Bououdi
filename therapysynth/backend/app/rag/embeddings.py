# backend/app/rag/embeddings.py
import os
from dotenv import load_dotenv
import logging

logger = logging.getLogger(__name__)
load_dotenv()

def get_embeddings(use_huggingface: bool = False):
    """
    Version démo avec embeddings factices pour éviter les téléchargements
    """
    print("🔧 MODE DÉMO: Utilisation d'embeddings factices")
    
    class DemoEmbeddings:
        def __init__(self):
            self.model_name = "demo/embeddings"
            self.dimension = 384  # Même dimension que MiniLM-L6-v2
        
        def embed_documents(self, texts):
            """Retourne des embeddings factices pour documents"""
            import numpy as np
            embeddings = []
            for text in texts:
                # Générer un vecteur factice mais déterminé par le texte
                np.random.seed(hash(text) % 10000)
                embedding = np.random.randn(self.dimension).tolist()
                # Normaliser
                norm = np.linalg.norm(embedding)
                embedding = [e/norm for e in embedding]
                embeddings.append(embedding)
            return embeddings
        
        def embed_query(self, text):
            """Retourne des embeddings factices pour requêtes"""
            return self.embed_documents([text])[0]
    
    return DemoEmbeddings()

# Test
if __name__ == "__main__":
    emb = get_embeddings()
    test_text = "Test embedding"
    result = emb.embed_query(test_text)
    print(f"✅ Embeddings démarrés: {emb.model_name}")
    print(f"📏 Dimension: {len(result)}")
    print(f"🔍 Test: {result[:3]}...")