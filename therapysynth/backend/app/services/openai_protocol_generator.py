# app/services/openai_protocol_generator.py
import json
import asyncio
from typing import Dict, Any
from datetime import datetime
import os
from openai import AsyncOpenAI

class OpenAIProtocolGenerator:
    """Générateur de protocoles avec OpenAI GPT"""
    
    def __init__(self):
        # Vérifier la clé API
        api_key = os.getenv("OPENAI_API_KEY")
        if not api_key:
            print("⚠️  OPENAI_API_KEY manquante - Mode local activé")
            self.client = None
            self.available = False
        else:
            try:
                self.client = AsyncOpenAI(api_key=api_key)
                self.available = True
                print(f"✅ Client OpenAI initialisé (clé: {api_key[:10]}...)")
            except Exception as e:
                print(f"❌ Erreur initialisation OpenAI: {e}")
                self.client = None
                self.available = False
        
        # Fallback local si OpenAI n'est pas disponible
        if not self.available:
            from app.services.protocol_generator_local import ProtocolGeneratorLocal
            self.local_generator = ProtocolGeneratorLocal()
            print("✅ Mode local activé en fallback")
    
    async def generate_personalized_protocol(
        self, 
        patient_info: Dict[str, Any], 
        questionnaire_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Génère un protocole personnalisé avec OpenAI GPT ou fallback local
        """
        print(f"\n🤖 GÉNÉRATION PROTOCOLE (OpenAI/Local)")
        
        patient_name = patient_info.get("full_name", "Patient")
        score = questionnaire_data.get("total_score", 0)
        
        print(f"   👤 Patient: {patient_name}")
        print(f"   📊 Score: {score}/27")
        
        # Si OpenAI n'est pas disponible, utiliser le générateur local
        if not self.available or not self.client:
            print("   🏠 Utilisation du générateur local")
            return await self.local_generator.generate_personalized_protocol(
                patient_info, questionnaire_data
            )
        
        # Essayer OpenAI
        try:
            print("   🚀 Appel OpenAI GPT...")
            start_time = datetime.utcnow()
            
            # Construire le prompt
            prompt = self._build_openai_prompt(patient_info, questionnaire_data)
            
            # Appeler OpenAI
            response = await self.client.chat.completions.create(
                model="gpt-4o-mini",  # Modèle économique et efficace
                messages=[
                    {"role": "system", "content": "Tu es un psychothérapeute expert en TCC."},
                    {"role": "user", "content": prompt}
                ],
                temperature=0.7,
                max_tokens=2000,
                response_format={"type": "json_object"}
            )
            
            end_time = datetime.utcnow()
            duration = (end_time - start_time).total_seconds()
            
            if not response or not response.choices:
                raise ValueError("Réponse OpenAI vide")
            
            content = response.choices[0].message.content
            print(f"   ✅ Réponse OpenAI reçue en {duration:.2f}s")
            
            # Parser la réponse JSON
            protocol = json.loads(content)
            
            # Ajouter métadonnées
            protocol["metadata"] = {
                "generated_by": "openai_gpt",
                "model_used": "gpt-4o-mini",
                "ai_generated": True,
                "timestamp": datetime.utcnow().isoformat(),
                "response_time": duration,
                "score": score,
                "severity": self._get_severity_label(score)
            }
            
            print(f"   📋 Modules générés: {len(protocol.get('modules', []))}")
            return protocol
            
        except Exception as e:
            print(f"   ❌ Erreur OpenAI: {e}")
            print("   🔄 Fallback au générateur local")
            return await self.local_generator.generate_personalized_protocol(
                patient_info, questionnaire_data
            )
    
    def _build_openai_prompt(self, patient_info: Dict[str, Any], questionnaire_data: Dict[str, Any]) -> str:
        """Construit le prompt pour OpenAI"""
        patient_name = patient_info.get("full_name", "Patient")
        score = questionnaire_data.get("total_score", 0)
        severity = self._get_severity_label(score)
        
        return f"""Tu es un psychothérapeute expert en TCC (Thérapie Cognitive et Comportementale).

CRÉE UN PROTOCOLE THÉRAPEUTIQUE PERSONNALISÉ EN JSON.

INFORMATIONS PATIENT:
- Nom: {patient_name}
- Âge: {patient_info.get('age', 'non spécifié')}
- Symptômes: {patient_info.get('symptoms', 'anxiété, fatigue')}
- Score: {score}/27 ({severity})
- Questionnaire: {"GAD-7 (anxiété)" if len(questionnaire_data.get('questions', [])) == 7 else "PHQ-9 (dépression)"}

CONSIGNES:
1. Ton EMPATHIQUE: Phrases courtes, rassurantes
2. Activités PROGRESSIVES: Commencer très simple
3. Instructions en 3 étapes MAXIMUM
4. Messages d'encouragement à la fin
5. Adapter au score {score} (difficulté appropriée)

FORMAT JSON STRICT:
{{
  "title": "Titre personnalisé",
  "description": "Description encourageante",
  "duration_weeks": 8,
  "overall_objectives": ["Objectif 1", "Objectif 2", "Objectif 3"],
  "modules": [
    {{
      "week": 1,
      "title": "Semaine 1: titre",
      "description": "Description",
      "activities": [
        {{
          "title": "Titre activité",
          "description": "Description courte",
          "instructions": "1. Étape simple\\n2. Étape simple\\n💖 Message encouragement",
          "duration_minutes": 10,
          "difficulty_level": "facile",
          "frequency": "quotidien"
        }}
      ]
    }}
  ],
  "therapeutic_techniques": ["TCC", "Pleine conscience"]
}}

EXEMPLE POUR SCORE {score}:
- Difficulté: {"très facile" if score >= 15 else "facile à moyen"}
- Durée: {"5-10 minutes" if score >= 15 else "10-15 minutes"}
- Focus: {"stabilisation" if score >= 15 else "progression douce"}

GÉNÈRE UNIQUEMENT LE JSON. PAS DE TEXTE SUPPLÉMENTAIRE."""

    def _get_severity_label(self, score: int) -> str:
        if score <= 4: return "Minimal"
        if score <= 9: return "Léger"
        if score <= 14: return "Modéré"
        if score <= 19: return "Modérément sévère"
        return "Sévère"

# Instance globale
openai_protocol_generator = OpenAIProtocolGenerator()