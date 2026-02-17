import re
from typing import List, Dict
from langchain.schema import Document

def extract_questions_from_pdf(chunks: List[Document]) -> Dict[str, List[str]]:
    """
    Extrait les questions PHQ-9 et GAD-7 du PDF
    Retourne un dictionnaire avec les questions par type
    """
    phq9_questions = []
    gad7_questions = []
    
    for chunk in chunks:
        text = chunk.page_content
        
        # Chercher les questions PHQ-9 (avec les scores 0-1-2-3)
        if "PHQ-9" in text or "Little interest" in text:
            lines = text.split('\n')
            for line in lines:
                line = line.strip()
                # Pattern pour les questions PHQ-9
                if re.match(r'^\d+\.\s+[A-Z]', line) or re.match(r'^\d+\.\s+[a-z]', line):
                    # Nettoyer la question
                    question = re.sub(r'\s+0\s+1\s+2\s+3\s*$', '', line)
                    question = re.sub(r'^\d+\.\s*', '', question)
                    if question and len(question) > 10:
                        phq9_questions.append(question)
        
        # Chercher les questions GAD-7
        elif "GAD-7" in text or "Feeling nervous" in text:
            lines = text.split('\n')
            for line in lines:
                line = line.strip()
                if re.match(r'^\d+\.\s+[A-Z]', line) or re.match(r'^\d+\.\s+[a-z]', line):
                    question = re.sub(r'\s+0\s+1\s+2\s+3\s*$', '', line)
                    question = re.sub(r'^\d+\.\s*', '', question)
                    if question and len(question) > 10:
                        gad7_questions.append(question)
    
    # Questions par défaut si extraction échoue
    if not phq9_questions:
        phq9_questions = [
            "Little interest or pleasure in doing things",
            "Feeling down, depressed, or hopeless",
            "Trouble falling or staying asleep, or sleeping too much",
            "Feeling tired or having little energy",
            "Poor appetite or overeating",
            "Feeling bad about yourself or that you are a failure",
            "Trouble concentrating on things",
            "Moving or speaking so slowly or being fidgety/restless",
            "Thoughts that you would be better off dead"
        ]
    
    if not gad7_questions:
        gad7_questions = [
            "Feeling nervous, anxious, or on edge",
            "Not being able to stop or control worrying",
            "Worrying too much about different things",
            "Trouble relaxing",
            "Being so restless that it's hard to sit still",
            "Becoming easily annoyed or irritable",
            "Feeling afraid as if something awful might happen"
        ]
    
    return {
        "PHQ-9": phq9_questions[:9],  # 9 questions max
        "GAD-7": gad7_questions[:7]   # 7 questions max
    }

def chunk_questions_for_embeddings(questions: List[str]) -> List[Document]:
    """
    Convertir les questions en Documents pour l'embedding
    """
    documents = []
    for i, question in enumerate(questions):
        doc = Document(
            page_content=question,
            metadata={
                "question_id": i + 1,
                "type": "question",
                "source": "PHQ-9/GAD-7 PDF"
            }
        )
        documents.append(doc)
    return documents