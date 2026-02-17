from typing import List, Dict

class QuestionnaireRAGSystem:
    """Système RAG pour la génération de questionnaires basé sur les symptômes"""
    
    def __init__(self, pdf_path: str = None):
        self.pdf_path = pdf_path
        self.questions_cache = None
        self.initialized = False
    
    def initialize(self, force_rebuild: bool = False):
        """
        Initialisation avec les deux types de questionnaires
        """
        print("✅ RAG système initialisé avec PHQ-9 et GAD-7")
        
        # Questions pré-définies pour les deux types
        self.questions_cache = {
            "PHQ-9": [
                "Peu d'intérêt ou de plaisir à faire les choses",
                "Se sentir triste, déprimé ou sans espoir",
                "Difficultés à dormir ou trop dormir",
                "Se sentir fatigué ou avoir peu d'énergie",
                "Perte d'appétit ou excès alimentaire",
                "Sentiment d'échec ou déception envers soi-même",
                "Difficultés de concentration",
                "Lenteur ou agitation excessive",
                "Pensées de mort ou de suicide"
            ],
            "GAD-7": [
                "Se sentir nerveux, anxieux ou à bout",
                "Ne pas pouvoir arrêter ou contrôler l'inquiétude",
                "S'inquiéter trop de différentes choses",
                "Avoir du mal à se détendre",
                "Être si agité qu'il est difficile de rester assis",
                "Devenir facilement irritable ou agacé",
                "Avoir peur que quelque chose de terrible n'arrive"
            ]
        }
        
        # Mots-clés pour détecter le type de questionnaire
        self.depression_keywords = [
            "triste", "tristesse", "déprimé", "dépression", "désespoir",
            "fatigue", "énergie", "sommeil", "insomnie", "appétit",
            "concentration", "échec", "suicide", "mort", "pleurs",
            "isolement", "solitude", "vide", "inutile"
        ]
        
        self.anxiety_keywords = [
            "anxieux", "anxiété", "stress", "inquiet", "inquiétude",
            "nerveux", "tendu", "panique", "peur", "phobie",
            "agitation", "irritable", "agacé", "crise", "oppression",
            "palpitations", "sueurs", "tremblements"
        ]
        
        self.initialized = True
        return True
    
    def detect_questionnaire_type(self, symptoms: List[str]) -> str:
        """
        Détecte quel questionnaire est le plus approprié basé sur les symptômes
        """
        if not symptoms:
            return "PHQ-9"  # Par défaut
        
        symptoms_text = ' '.join(symptoms).lower()
        
        # Compter les mots-clés
        depression_score = 0
        anxiety_score = 0
        
        for symptom in symptoms:
            symptom_lower = symptom.lower()
            
            # Vérifier les mots-clés de dépression
            for keyword in self.depression_keywords:
                if keyword in symptom_lower:
                    depression_score += 1
            
            # Vérifier les mots-clés d'anxiété
            for keyword in self.anxiety_keywords:
                if keyword in symptom_lower:
                    anxiety_score += 1
        
        print(f"🔍 Détection questionnaire - Dépression: {depression_score}, Anxiété: {anxiety_score}")
        
        # Logique de décision
        if depression_score > anxiety_score:
            return "PHQ-9"
        elif anxiety_score > depression_score:
            return "GAD-7"
        elif depression_score == anxiety_score and depression_score > 0:
            # Si égalité mais symptômes présents, priorité à la dépression (plus critique)
            return "PHQ-9"
        else:
            # Aucun symptôme détecté, par défaut PHQ-9
            return "PHQ-9"
    
    def generate_questionnaire(self, symptoms: List[str], severity: str = "moderate") -> Dict:
        """
        Génère le questionnaire approprié basé sur les symptômes
        """
        if not self.initialized:
            self.initialize()
        
        # Détecter le type de questionnaire
        questionnaire_type = self.detect_questionnaire_type(symptoms)
        print(f"📋 Questionnaire détecté: {questionnaire_type}")
        
        questions = self.questions_cache.get(questionnaire_type, self.questions_cache["PHQ-9"])
        
        # Adapter à la sévérité
        severity_text = {
            "mild": " (léger)",
            "moderate": "",
            "severe": " (sévère)"
        }.get(severity, "")
        
        # Titres et descriptions selon le type
        titles = {
            "PHQ-9": "Questionnaire PHQ-9 (Dépression)",
            "GAD-7": "Questionnaire GAD-7 (Anxiété)"
        }
        
        descriptions = {
            "PHQ-9": "Évaluation des symptômes dépressifs",
            "GAD-7": "Évaluation des symptômes anxieux"
        }
        
        formatted_questions = []
        for i, question in enumerate(questions):
            formatted_questions.append({
                "id": i + 1,
                "text": question + severity_text,
                "required": True
            })
        
        return {
            "type": questionnaire_type,
            "title": titles.get(questionnaire_type, "Questionnaire"),
            "description": descriptions.get(questionnaire_type, "Évaluation de votre état émotionnel"),
            "severity_level": severity,
            "questions": formatted_questions,
            "instructions": "Pour chaque question, indiquez à quelle fréquence cela vous a affecté au cours des 2 dernières semaines",
            "scale": {
                "0": "Pas du tout",
                "1": "Plusieurs jours", 
                "2": "Plus de la moitié des jours",
                "3": "Presque tous les jours"
            },
            "detection_info": {
                "detected_based_on_symptoms": symptoms,
                "questionnaire_reason": "PHQ-9" if questionnaire_type == "PHQ-9" else "GAD-7"
            }
        }

# Instance globale
rag_system = QuestionnaireRAGSystem()