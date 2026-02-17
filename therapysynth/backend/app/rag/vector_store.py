import os
import pickle
from typing import List
from langchain.vectorstores import FAISS
from langchain.schema import Document
from .embeddings import get_embeddings

class QuestionnaireVectorStore:
    """Gestionnaire du vector store pour les questionnaires"""
    
    def __init__(self, use_huggingface: bool = False):
        self.vector_store = None
        self.embeddings = get_embeddings(use_huggingface)
        self.store_path = "app/rag/vector_store.pkl"
    
    def build_from_documents(self, documents: List[Document]):
        """Construit le vector store à partir des documents"""
        print("🔨 Construction du vector store...")
        self.vector_store = FAISS.from_documents(documents, self.embeddings)
        print(f"✅ Vector store construit avec {len(documents)} documents")
        return self.vector_store
    
    def save(self, path: str = None):
        """Sauvegarde le vector store sur disque"""
        if path is None:
            path = self.store_path
        
        os.makedirs(os.path.dirname(path), exist_ok=True)
        with open(path, "wb") as f:
            pickle.dump(self.vector_store, f)
        print(f"💾 Vector store sauvegardé: {path}")
    
    def load(self, path: str = None):
        """Charge le vector store depuis le disque"""
        if path is None:
            path = self.store_path
        
        if os.path.exists(path):
            with open(path, "rb") as f:
                self.vector_store = pickle.load(f)
            print(f"📂 Vector store chargé: {path}")
            return True
        else:
            print(f"⚠️  Vector store non trouvé: {path}")
            return False
    
    def similarity_search(self, query: str, k: int = 5):
        """Recherche les documents les plus similaires"""
        if self.vector_store is None:
            raise ValueError("Vector store non initialisé")
        
        return self.vector_store.similarity_search(query, k=k)
    
    def get_questions_by_type(self, question_type: str) -> List[str]:
        """Récupère les questions par type (PHQ-9 ou GAD-7)"""
        if question_type.upper() == "PHQ-9":
            query = "depression sad hopeless sleep energy appetite concentration"
        elif question_type.upper() == "GAD-7":
            query = "anxiety nervous worry control restless irritable afraid"
        else:
            query = "mental health questionnaire symptoms"
        
        results = self.similarity_search(query, k=10)
        
        # Filtrer et nettoyer les résultats
        questions = []
        for doc in results:
            question = doc.page_content.strip()
            if question and question not in questions:
                questions.append(question)
        
        return questions[:9] if "PHQ-9" in question_type.upper() else questions[:7]

# Instance globale
vector_store = QuestionnaireVectorStore(use_huggingface=True)