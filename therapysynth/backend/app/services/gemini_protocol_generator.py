# app/services/gemini_protocol_generator.py - VERSION AVEC google.genai
import json
import asyncio
from typing import Dict, Any, List
from datetime import datetime
import os
import sys
import re

try:
    import google.genai as genai
    GEMINI_AVAILABLE = True
    print("✅ Module google.genai importé (nouvelle version)")
except ImportError as e:
    print(f"❌ Module google.genai non trouvé: {e}")
    print("💡 Essayez: pip install google-genai")
    sys.exit(1)

class GeminiProtocolGenerator:
    """Générateur de protocoles avec Gemini AI (nouvelle API)"""
    
    def __init__(self):
        # Vérifier la clé API
        api_key = os.getenv("GEMINI_API_KEY")
        if not api_key:
            print("❌ GEMINI_API_KEY manquante dans .env")
            print("💡 Obtenez une clé sur: https://aistudio.google.com/apikey")
            sys.exit(1)
        
        try:
            # Initialiser le client avec la nouvelle API
            self.client = genai.Client(api_key=api_key)
            print(f"✅ Client Gemini initialisé (clé: {api_key[:10]}...)")
            
            # Avec la nouvelle API, on utilise directement le client
            # Pas besoin de sélectionner un modèle spécifique
            print("✅ Prêt à utiliser Gemini AI")
            
        except Exception as e:
            print(f"❌ Erreur initialisation Gemini: {e}")
            print("💡 Vérifiez votre clé API Gemini")
            sys.exit(1)
    
    async def generate_personalized_protocol(
        self, 
        patient_info: Dict[str, Any], 
        questionnaire_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Génère un protocole personnalisé avec la nouvelle API"""
        print(f"\n" + "="*60)
        print(f"🤖 GÉNÉRATION PROTOCOLE GEMINI (nouvelle API)")
        print("="*60)
        
        try:
            patient_name = patient_info.get("full_name", "Patient")
            score = questionnaire_data.get("total_score", 0)
            
            print(f"   👤 Patient: {patient_name}")
            print(f"   📊 Score: {score}/27")
            
            # Prompt optimisé pour la nouvelle API
            prompt = self._build_optimized_prompt(patient_info, questionnaire_data)
            
            print(f"   📤 Envoi à Gemini...")
            
            # APPEL AVEC LA NOUVELLE API
            start_time = datetime.utcnow()
            
            try:
                # Utiliser la nouvelle méthode generate_content
                response = await asyncio.to_thread(
                    self.client.models.generate_content,
                    model="gemini-2.0-flash",  # Modèle recommandé pour la nouvelle API
                    contents=prompt
                )
            except Exception as api_error:
                # Essayer avec un autre modèle
                print(f"   ⚠️  Premier modèle échoué, essai avec gemini-1.5-flash")
                try:
                    response = await asyncio.to_thread(
                        self.client.models.generate_content,
                        model="gemini-1.5-flash",
                        contents=prompt
                    )
                except Exception:
                    raise ValueError(f"Erreur API Gemini: {str(api_error)}")
            
            end_time = datetime.utcnow()
            duration = (end_time - start_time).total_seconds()
            
            if not response or not response.text:
                raise ValueError("Réponse Gemini vide")
            
            print(f"   ✅ Réponse reçue en {duration:.2f}s")
            print(f"   📝 Taille: {len(response.text)} caractères")
            
            # Sauvegarder pour debug
            self._save_debug_response(response.text, patient_name)
            
            # Parser la réponse
            protocol = self._parse_response(response.text)
            
            # Validation
            self._validate_protocol(protocol, patient_name, score)
            
            # Ajouter métadonnées
            protocol["metadata"] = {
                "generated_by": "gemini_ai_v2",
                "api_version": "google.genai",
                "ai_generated": True,
                "timestamp": datetime.utcnow().isoformat(),
                "response_time": duration,
                "score": score,
                "severity": self._get_severity_label(score),
                "patient_name": patient_name
            }
            
            # Statistiques
            modules = len(protocol.get("modules", []))
            activities = sum(len(m.get("activities", [])) for m in protocol.get("modules", []))
            
            print(f"\n✅ SUCCÈS GEMINI AI")
            print(f"   📋 Modules: {modules}")
            print(f"   🎯 Activités: {activities}")
            print(f"   ⏱️  Temps: {duration:.2f}s")
            print("="*60)
            
            return protocol
            
        except Exception as e:
            print(f"\n❌ ERREUR GEMINI: {type(e).__name__}: {str(e)}")
            print("="*60)
            raise
    
    def _build_optimized_prompt(self, patient_info: Dict[str, Any], questionnaire_data: Dict[str, Any]) -> str:
        """Prompt optimisé pour la nouvelle API"""
        patient_name = patient_info.get("full_name", "Patient")
        score = questionnaire_data.get("total_score", 0)
        severity = self._get_severity_label(score)
        
        # Détecter le type
        q_type = "anxiété (GAD-7)" if len(questionnaire_data.get("questions", [])) == 7 else "dépression (PHQ-9)"
        
        prompt = f"""Tu es un psychothérapeute expert en TCC. Crée un protocole thérapeutique personnalisé en format JSON.

INFORMATIONS PATIENT:
- Nom: {patient_name}
- Score: {score}/27 ({severity})
- Type: {q_type}
- Symptômes: {patient_info.get('symptoms', 'anxiété, fatigue')}

INSTRUCTIONS:
1. Crée un protocole de 4 à 8 semaines
2. Adapte la difficulté au score {score}
3. Utilise un ton empathique et rassurant
4. Phrases courtes (max 15 mots)
5. Instructions en 3 étapes maximum
6. Inclure des messages d'encouragement

FORMAT JSON STRICT:
{{
  "title": "Titre personnalisé pour {patient_name}",
  "description": "Description encourageante et personnalisée",
  "duration_weeks": 6,
  "overall_objectives": ["Objectif 1", "Objectif 2", "Objectif 3"],
  "modules": [
    {{
      "week": 1,
      "title": "Semaine 1: Titre adapté",
      "description": "Description de la semaine 1",
      "activities": [
        {{
          "title": "Nom de l'activité",
          "description": "Description courte",
          "instructions": "1. Étape simple\\n2. Étape simple\\n💖 Message d'encouragement",
          "duration_minutes": 10,
          "difficulty_level": "facile"
        }}
      ]
    }}
  ],
  "therapeutic_techniques": ["TCC", "Pleine conscience"]
}}

RÉPONDS UNIQUEMENT AVEC LE JSON. PAS DE TEXTE AVANT. PAS DE TEXTE APRÈS."""
        
        return prompt
    
    def _save_debug_response(self, response_text: str, patient_name: str):
        """Sauvegarde la réponse pour debug"""
        try:
            timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
            filename = f"debug/gemini_response_{patient_name}_{timestamp}.txt"
            os.makedirs("debug", exist_ok=True)
            
            with open(filename, "w", encoding="utf-8") as f:
                f.write(response_text)
            
            print(f"   📁 Debug: {filename}")
        except:
            pass
    
    def _parse_response(self, response_text: str) -> Dict[str, Any]:
        """Parse la réponse Gemini"""
        text = response_text.strip()
        
        # Chercher du JSON
        json_match = None
        
        # 1. Chercher entre ```json et ```
        if "```json" in text:
            parts = text.split("```json")
            if len(parts) > 1:
                json_match = parts[1].split("```")[0].strip()
        
        # 2. Chercher entre ``` et ```
        if not json_match and "```" in text:
            parts = text.split("```")
            if len(parts) > 1:
                json_match = parts[1].strip()
        
        # 3. Chercher entre { et }
        if not json_match:
            start = text.find('{')
            end = text.rfind('}')
            if start != -1 and end != -1:
                json_match = text[start:end+1].strip()
        
        if not json_match:
            print(f"   ⚠️  Aucun JSON trouvé, texte brut: {text[:100]}...")
            # Créer un JSON minimal
            return {
                "title": f"Protocole pour {text[:20]}...",
                "description": "Protocole généré par AI",
                "modules": []
            }
        
        try:
            return json.loads(json_match)
        except json.JSONDecodeError:
            # Essayer de réparer
            try:
                # Remplacer ' par "
                fixed = json_match.replace("'", '"')
                # Échapper les guillemets
                fixed = re.sub(r'(?<!\\)"', '\\"', fixed)
                return json.loads(fixed)
            except:
                # JSON minimal en cas d'échec
                return {
                    "title": "Protocole Personnalisé",
                    "description": "Généré par Gemini AI",
                    "duration_weeks": 6,
                    "modules": []
                }
    
    def _validate_protocol(self, protocol: Dict[str, Any], patient_name: str, score: int):
        """Validation basique"""
        if "title" not in protocol:
            protocol["title"] = f"Plan de Soutien pour {patient_name}"
        
        if "description" not in protocol:
            protocol["description"] = f"Protocole adapté à votre score de {score}/27"
        
        if "modules" not in protocol or not isinstance(protocol["modules"], list):
            protocol["modules"] = []
        
        if "duration_weeks" not in protocol:
            protocol["duration_weeks"] = 6
    
    def _get_severity_label(self, score: int) -> str:
        if score <= 4: return "Minimal"
        if score <= 9: return "Léger"
        if score <= 14: return "Modéré"
        if score <= 19: return "Modérément sévère"
        return "Sévère"
        
# Instance globale
gemini_protocol_generator = GeminiProtocolGenerator()
print("="*60)
print("🚀 GEMINI AI v2 PRÊT (google.genai)")
print("="*60)