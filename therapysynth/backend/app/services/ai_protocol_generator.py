import os
import openai
import requests
from dotenv import load_dotenv
from typing import Dict, List, Optional
import json

load_dotenv()

# =========================
# CONFIG - NOUVELLE VERSION OPENAI
# =========================
#from openai import OpenAI

#client = OpenAI(api_key=os.getenv("OPENAI_API_KEY"))

# =========================
# PROMPT BUILDER AMÉLIORÉ
# =========================

def build_protocol_prompt(
    patient_info: dict, 
    questionnaire_results: dict,
    severity: str,
    score: int
) -> str:
    """
    Construit un prompt structuré pour générer un protocole thérapeutique
    """
    
    symptoms = patient_info.get("symptoms", [])
    if isinstance(symptoms, str):
        symptoms = [s.strip() for s in symptoms.split(",")] if "," in symptoms else [symptoms]
    
    prompt = f"""# CONTEXTE
Tu es un expert en psychologie clinique et thérapie cognitivo-comportementale.
Tu dois créer un protocole thérapeutique PERSONNALISÉ basé sur des données réelles.

# INFORMATIONS PATIENT
- Nom: {patient_info.get('full_name', 'Patient')}
- Âge: {patient_info.get('age', 'Non spécifié')}
- Symptômes principaux: {', '.join(symptoms)}
- Type questionnaire: {questionnaire_results.get('type', 'PHQ-9')}
- Score total: {score}
- Niveau de sévérité: {severity}

# RÉSULTATS DÉTAILLÉS
Score par question:
{json.dumps(questionnaire_results.get('answers', {}), indent=2)}

# MISSION
Génère un protocole thérapeutique structuré avec les sections suivantes:

## 1. TITRE DU PROTOCOLE
[Titre personnalisé basé sur les symptômes et la sévérité]

## 2. OBJECTIFS THÉRAPEUTIQUES
[3-5 objectifs SMART spécifiques, mesurables, atteignables, réalistes, temporels]

## 3. DURÉE RECOMMANDÉE
[Durée en semaines avec justification]

## 4. MODULES HEBDOMADAIRES
[Structurer en 4-8 semaines selon la sévérité]
Pour chaque semaine:
- Thème principal
- 2-3 activités pratiques
- Objectifs de la semaine
- Difficultés potentielles et solutions

## 5. TECHNIQUES THÉRAPEUTIQUES
[Liste des techniques TCC/autres adaptées]

## 6. SUIVI ET ÉVALUATION
[Comment mesurer les progrès]

## 7. RECOMMANDATIONS SPÉCIFIQUES
[Basées sur les symptômes spécifiques]

# CONTRAINTES
- Professionnel mais accessible
- Basé sur des preuves scientifiques
- Adapté au niveau {severity}
- Inclure des exercices pratiques
- Prévoir des ajustements possibles

Format de réponse: JSON structuré"""

    return prompt


def build_validation_prompt(protocol_text: str, doctor_feedback: str = None) -> str:
    """
    Prompt pour améliorer/valider un protocole avec feedback médecin
    """
    prompt = f"""# PROTOCOLE À VALIDER
{protocol_text}

# FEEDBACK MÉDECIN (optionnel)
{doctor_feedback if doctor_feedback else "Aucun feedback spécifique"}

# TÂCHE
En tant que superviseur médical, analyse ce protocole et:
1. Identifie les points forts
2. Suggère des améliorations
3. Vérifie la sécurité
4. Propose des ajustements si besoin
5. Donne un avis final (validé/à modifier/rejeté)

Format de réponse JSON:
{{
  "analysis": "analyse détaillée",
  "strengths": ["point1", "point2"],
  "improvements": ["suggestion1", "suggestion2"],
  "safety_check": true/false,
  "recommendation": "validated/modified/rejected",
  "modified_protocol": "texte modifié si besoin"
}}"""
    
    return prompt

# =========================
# GÉNÉRATION AVEC OPENAI (Nouvelle API)
# =========================

async def generate_protocol_with_openai(prompt: str) -> Optional[Dict]:
    """
    Génère un protocole avec OpenAI (GPT-3.5/4)
    """
    try:
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",  # ou "gpt-4" si disponible
            messages=[
                {"role": "system", "content": "Tu es un expert en psychologie clinique. Tu génères des protocoles thérapeutiques structurés en JSON."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.5,
            max_tokens=1500,
            response_format={"type": "json_object"}
        )
        
        content = response.choices[0].message.content
        return json.loads(content)
        
    except Exception as e:
        print(f"❌ Erreur OpenAI: {e}")
        return None


async def validate_protocol_with_openai(prompt: str) -> Optional[Dict]:
    """
    Valide/améliore un protocole avec OpenAI
    """
    try:
        response = client.chat.completions.create(
            model="gpt-3.5-turbo",
            messages=[
                {"role": "system", "content": "Tu es un superviseur médical expert en validation de protocoles thérapeutiques."},
                {"role": "user", "content": prompt}
            ],
            temperature=0.3,
            max_tokens=1000,
            response_format={"type": "json_object"}
        )
        
        content = response.choices[0].message.content
        return json.loads(content)
        
    except Exception as e:
        print(f"❌ Erreur validation OpenAI: {e}")
        return None

# =========================
# FALLBACK HUGGINGFACE
# =========================

async def generate_protocol_with_huggingface(prompt: str) -> Optional[Dict]:
    """
    Fallback avec HuggingFace (gratuit)
    """
    try:
        HF_API_URL = "https://api-inference.huggingface.co/models/mistralai/Mistral-7B-Instruct-v0.1"
        HF_TOKEN = os.getenv("HUGGINGFACE_TOKEN")
        
        if not HF_TOKEN:
            return None
            
        headers = {
            "Authorization": f"Bearer {HF_TOKEN}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "inputs": prompt,
            "parameters": {
                "max_new_tokens": 800,
                "temperature": 0.5,
                "return_full_text": False
            }
        }
        
        response = requests.post(
            HF_API_URL,
            headers=headers,
            json=payload,
            timeout=30
        )
        
        if response.status_code == 200:
            result = response.json()
            generated_text = result[0]["generated_text"]
            
            # Essayer de parser en JSON
            try:
                return json.loads(generated_text)
            except:
                # Retourner comme texte si pas JSON
                return {"protocol_text": generated_text}
                
    except Exception as e:
        print(f"⚠️  Erreur HuggingFace: {e}")
    
    return None

# =========================
# SERVICE PRINCIPAL
# =========================

class AIProtocolGenerator:
    """Service de génération de protocoles avec IA"""
    
    async def generate_personalized_protocol(
        self,
        patient_info: Dict,
        questionnaire_results: Dict,
        severity: str,
        score: int
    ) -> Dict:
        """
        Génère un protocole personnalisé avec IA
        """
        print(f"🤖 Génération protocole IA pour {patient_info.get('full_name')}")
        
        # Construire le prompt
        prompt = build_protocol_prompt(patient_info, questionnaire_results, severity, score)
        
        # Essayer OpenAI d'abord
        protocol_data = await generate_protocol_with_openai(prompt)
        
        if protocol_data:
            return {
                **protocol_data,
                "generated_by": "openai",
                "status": "pending",
                "metadata": {
                    "patient_id": patient_info.get("_id"),
                    "score": score,
                    "severity": severity,
                    "generation_timestamp": "now"
                }
            }
        
        # Fallback HuggingFace
        protocol_data = await generate_protocol_with_huggingface(prompt)
        
        if protocol_data:
            return {
                **protocol_data,
                "generated_by": "huggingface",
                "status": "pending",
                "metadata": {
                    "patient_id": patient_info.get("_id"),
                    "score": score,
                    "severity": severity,
                    "generation_timestamp": "now"
                }
            }
        
        # Fallback manuel si tout échoue
        return self._generate_fallback_protocol(patient_info, severity, score)
    
    async def validate_and_improve_protocol(
        self,
        protocol_text: str,
        doctor_feedback: str = None
    ) -> Dict:
        """
        Valide et améliore un protocole avec IA
        """
        prompt = build_validation_prompt(protocol_text, doctor_feedback)
        validation_result = await validate_protocol_with_openai(prompt)
        
        if validation_result:
            return validation_result
        
        return {
            "analysis": "Validation automatique non disponible",
            "recommendation": "manual_review",
            "strengths": [],
            "improvements": []
        }
    
    def _generate_fallback_protocol(
        self,
        patient_info: Dict,
        severity: str,
        score: int
    ) -> Dict:
        """Protocole de secours si l'IA échoue"""
        symptoms = patient_info.get("symptoms", [])
        
        return {
            "title": f"Protocole Personnalisé - {severity}",
            "objectifs": [
                "Réduire les symptômes dépressifs",
                "Améliorer le fonctionnement quotidien",
                "Développer des stratégies d'adaptation"
            ],
            "duree_semaines": 8,
            "modules": [
                {
                    "semaine": 1,
                    "theme": "Psychoéducation",
                    "activites": [
                        "Tenir un journal des pensées",
                        "Identifier les déclencheurs"
                    ]
                },
                {
                    "semaine": 2,
                    "theme": "Activation comportementale",
                    "activites": [
                        "Planifier des activités plaisantes",
                        "Établir une routine"
                    ]
                }
            ],
            "techniques": [
                "Thérapie cognitivo-comportementale",
                "Mindfulness",
                "Activation comportementale"
            ],
            "suivi": "Questionnaire PHQ-9 hebdomadaire",
            "recommandations": [
                "Consulter régulièrement",
                "Pratiquer les exercices quotidiennement"
            ],
            "status": "pending",
            "generated_by": "fallback",
            "metadata": {
                "patient_id": patient_info.get("_id"),
                "score": score,
                "severity": severity
            }
        }


# Instance globale
ai_protocol_generator = AIProtocolGenerator()