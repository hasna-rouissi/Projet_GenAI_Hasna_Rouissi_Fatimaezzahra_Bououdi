#!/usr/bin/env python3
"""
Script d'initialisation du système RAG
À exécuter une fois au début pour construire le vector store
"""
import sys
import os
sys.path.append(os.path.dirname(os.path.dirname(__file__)))

from app.rag.questionnaire_rag import rag_system

def main():
    print("🎯 Initialisation du système RAG TherapySynth")
    print("=" * 50)
    
    try:
        # Initialiser avec reconstruction forcée
        rag_system.initialize(force_rebuild=True)
        
        print("\n✅ Système RAG initialisé avec succès!")
        print("\n📊 Informations:")
        print(f"- PDF source: PHQ-9_and_GAD-7_Form_a.pdf")
        print(f"- Vector store: app/rag/vector_store.pkl")
        print(f"- Embeddings: HuggingFace (gratuit)")
        
        # Tester le système
        print("\n🧪 Test de génération...")
        test_symptoms = ["tristesse", "fatigue", "insomnie"]
        questionnaire = rag_system.generate_questionnaire(test_symptoms, "moderate")
        
        print(f"✅ Questionnaire généré: {questionnaire['type']}")
        print(f"📝 Questions: {len(questionnaire['questions'])}")
        print(f"🎯 Personnalisé pour: {test_symptoms}")
        
    except Exception as e:
        print(f"❌ Erreur lors de l'initialisation: {e}")
        sys.exit(1)

if __name__ == "__main__":
    main()