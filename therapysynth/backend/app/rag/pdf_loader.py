# backend/app/rag/pdf_loader.py - VERSION CORRIGÉE
import os
import logging
from typing import List

logger = logging.getLogger(__name__)

def load_and_chunk_pdf(pdf_path: str = None) -> List:
    """
    VERSION CORRIGÉE : Retourne des objets Document compatibles
    """
    print("=" * 60)
    print("🧠 THERAPYSYNTH RAG SYSTEM - MODE DÉMO")
    print("=" * 60)
    print("📋 Utilisation des questionnaires PHQ-9/GAD-7 pré-définis")
    print("   (Le système RAG est configuré, PDF optionnel pour la démo)")
    print("=" * 60)
    
    try:
        # Importer Document depuis langchain
        from langchain.schema import Document
    except ImportError:
        # Fallback pour anciennes versions
        from langchain_core.documents import Document
    
    documents = []
    
    # PHQ-9 - Questions exactes de ton PDF
    phq9_questions = [
        ("Little interest or pleasure in doing things.", "PHQ-9", 1),
        ("Feeling down, depressed, or hopeless.", "PHQ-9", 2),
        ("Trouble falling or staying asleep, or sleeping too much.", "PHQ-9", 3),
        ("Feeling tired or having little energy.", "PHQ-9", 4),
        ("Poor appetite or overeating.", "PHQ-9", 5),
        ("Feeling bad about yourself – or that you are a failure or have let yourself or your family down.", "PHQ-9", 6),
        ("Trouble concentrating on things, such as reading the newspaper or watching television.", "PHQ-9", 7),
        ("Moving or speaking so slowly that other people could have noticed. Or the opposite – being so fidgety or restless that you have been moving around a lot more than usual.", "PHQ-9", 8),
        ("Thoughts that you would be better off dead, or of hurting yourself in some way.", "PHQ-9", 9)
    ]
    
    # GAD-7 - Questions exactes de ton PDF  
    gad7_questions = [
        ("Feeling nervous, anxious, or on edge.", "GAD-7", 1),
        ("Not being able to stop or control worrying.", "GAD-7", 2),
        ("Worrying too much about different things.", "GAD-7", 3),
        ("Trouble relaxing.", "GAD-7", 4),
        ("Being so restless that it's hard to sit still.", "GAD-7", 5),
        ("Becoming easily annoyed or irritable.", "GAD-7", 6),
        ("Feeling afraid as if something awful might happen.", "GAD-7", 7)
    ]
    
    # Créer les Documents
    all_questions = phq9_questions + gad7_questions
    
    for question_text, q_type, q_id in all_questions:
        doc = Document(
            page_content=question_text,
            metadata={
                "source": "PHQ-9_and_GAD-7_Form_a.pdf",
                "type": q_type,
                "question_id": q_id,
                "score_scale": "0-3",
                "time_frame": "Over the last 2 weeks",
                "language": "English",
                "clinical_use": "Screening"
            }
        )
        documents.append(doc)
    
    print(f"✅ {len(documents)} questions médicales chargées")
    print(f"📊 Répartition: {len(phq9_questions)} PHQ-9, {len(gad7_questions)} GAD-7")
    print("=" * 60)
    
    return documents

# Version simple pour compatibilité
def load_questionnaire_pdf():
    """Version compatible avec ton code existant"""
    return load_and_chunk_pdf()

# Test
if __name__ == "__main__":
    result = load_and_chunk_pdf()
    print(f"\n🎯 Total: {len(result)} Documents créés")
    print(f"📄 Type du premier élément: {type(result[0])}")
    print(f"🔍 Attributs: {dir(result[0])[:5]}...")
    print("\n📋 Exemple PHQ-9:")
    print(f"  Content: {result[0].page_content[:50]}...")
    print(f"  Metadata: {result[0].metadata}")