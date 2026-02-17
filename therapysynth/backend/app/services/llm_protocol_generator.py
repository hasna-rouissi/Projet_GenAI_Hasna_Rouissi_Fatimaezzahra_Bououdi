import os
import json
import asyncio
import aiohttp
from typing import Dict, List, Any, Optional
from datetime import datetime
from dotenv import load_dotenv

load_dotenv()

class LLMProtocolGenerator:
    """Générateur de protocoles utilisant Hugging Face Router API"""
    
    def __init__(self):
        self.api_token = os.getenv("HUGGINGFACE_API_TOKEN")
        self.model = "google/flan-t5-xxl"
        self.api_url = "https://api-inference.huggingface.co/models/google/flan-t5-xxl"
        self.max_retries = 2
        self.timeout = 45
        
        if not self.api_token:
            print("⚠️  Avertissement: HUGGINGFACE_API_TOKEN non trouvé dans .env")
            print("   Le système utilisera uniquement le générateur de secours")
    
    async def generate_personalized_protocol(
        self, 
        patient_info: Dict[str, Any],
        questionnaire_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """
        Génère un protocole personnalisé avec Hugging Face Router API
        """
        print(f"🤖 Génération protocole avec Hugging Face Router (model: {self.model})")
        
        if not self.api_token:
            print("   ⚠️  Pas de token API, utilisation du fallback")
            return self._create_basic_protocol_fallback(patient_info, questionnaire_data)
        
        try:
            # Construire le prompt
            prompt = self._build_generation_prompt(patient_info, questionnaire_data)
            
            # Appeler l'API Hugging Face Router
            protocol_content = await self._call_huggingface_router_api(prompt)
            
            # Valider et enrichir la structure
            validated_protocol = self._validate_and_enrich_protocol(
                protocol_content, 
                patient_info, 
                questionnaire_data
            )
            
            print(f"✅ Protocole généré avec succès via Hugging Face Router")
            return validated_protocol
            
        except Exception as e:
            print(f"❌ Erreur génération Hugging Face: {e}")
            print("   🔄 Utilisation du fallback...")
            return self._create_basic_protocol_fallback(patient_info, questionnaire_data)
    
    async def _call_huggingface_router_api(self, prompt: str) -> Dict[str, Any]:
        """
        Appelle le nouveau router API de Hugging Face
        """
        headers = {
            "Authorization": f"Bearer {self.api_token}",
            "Content-Type": "application/json"
        }
        
        payload = {
            "model": self.model,
            "messages": [
                {
                    "role": "system", 
                    "content": """Tu es THERAPY_ASSISTANT, un assistant thérapeutique bienveillant et expert en psychologie clinique. 
                    Ton rôle est de créer des protocoles thérapeutiques personnalisés basés sur des preuves scientifiques (TCC).
                    
                    IMPORTANT: Tu dois toujours répondre avec un JSON valide, sans texte supplémentaire."""
                },
                {"role": "user", "content": prompt}
            ],
            "temperature": 0.7,
            "max_tokens": 1500
        }
        
        async with aiohttp.ClientSession() as session:
            for attempt in range(self.max_retries):
                try:
                    print(f"   📡 Tentative {attempt + 1}/{self.max_retries}")
                    
                    async with session.post(
                        self.api_url,
                        headers=headers,
                        json=payload,
                        timeout=aiohttp.ClientTimeout(total=self.timeout)
                    ) as response:
                        
                        if response.status == 200:
                            result = await response.json()
                            
                            if "choices" in result and len(result["choices"]) > 0:
                                generated_text = result["choices"][0]["message"]["content"]
                                
                                # Essayer d'extraire le JSON
                                json_content = self._extract_json_from_response(generated_text)
                                
                                if json_content:
                                    return json_content
                                else:
                                    # Créer une structure basique
                                    return self._create_fallback_protocol_from_text(generated_text)
                            else:
                                print(f"   ⚠️  Format réponse inattendu: {result}")
                                raise Exception("Format de réponse inattendu")
                        
                        elif response.status == 429:
                            # Rate limit - attendre et réessayer
                            wait_time = (attempt + 1) * 3
                            print(f"   ⏳ Rate limit, attente de {wait_time}s...")
                            await asyncio.sleep(wait_time)
                            continue
                        
                        else:
                            error_text = await response.text()
                            print(f"   ❌ Erreur API {response.status}: {error_text[:200]}")
                            
                            if attempt < self.max_retries - 1:
                                await asyncio.sleep(2)
                                continue
                            else:
                                raise Exception(f"Erreur API {response.status}: {error_text}")
                
                except asyncio.TimeoutError:
                    print(f"   ⏱️  Timeout, tentative {attempt + 1}")
                    if attempt < self.max_retries - 1:
                        await asyncio.sleep(5)
                        continue
                    else:
                        raise Exception("Timeout après plusieurs tentatives")
                
                except Exception as e:
                    print(f"   ❌ Erreur tentative {attempt + 1}: {e}")
                    if attempt < self.max_retries - 1:
                        await asyncio.sleep(3)
                        continue
                    else:
                        raise
        
        raise Exception("Échec après toutes les tentatives")
    
    def _extract_json_from_response(self, text: str) -> Optional[Dict[str, Any]]:
        """
        Tente d'extraire un JSON valide de la réponse texte
        """
        try:
            # Chercher un bloc JSON
            import re
            
            # Chercher entre ```json ... ```
            json_pattern = r'```json\s*(.*?)\s*```'
            matches = re.findall(json_pattern, text, re.DOTALL)
            
            if not matches:
                # Chercher juste le premier objet JSON
                json_pattern = r'\{.*\}'
                matches = re.findall(json_pattern, text, re.DOTALL)
            
            if matches:
                json_str = matches[0].strip()
                
                # Nettoyer
                if "'" in json_str and '"' not in json_str:
                    import ast
                    try:
                        return ast.literal_eval(json_str)
                    except:
                        json_str = json_str.replace("'", '"')
                
                return json.loads(json_str)
            
            return None
            
        except Exception as e:
            print(f"   ⚠️  Impossible de parser JSON: {e}")
            print(f"   📝 Texte reçu: {text[:300]}...")
            return None
    
    def _create_fallback_protocol_from_text(self, text: str) -> Dict[str, Any]:
        """
        Crée un protocole structuré à partir de texte brut
        """
        print("   🔄 Création de protocole à partir de texte brut")
        
        return {
            "title": "Protocole Thérapeutique Personnalisé",
            "description": f"Basé sur l'analyse de votre situation. {text[:100]}...",
            "duration_weeks": 8,
            "overall_objectives": [
                "Réduire les symptômes dépressifs",
                "Améliorer le fonctionnement quotidien",
                "Développer des compétences d'adaptation"
            ],
            "modules": [
                {
                    "id": "module_1",
                    "week": 1,
                    "title": "Introduction et psychoéducation",
                    "description": "Comprendre les mécanismes de base",
                    "activities": [
                        {
                            "id": "activity_1_1",
                            "title": "Journal des observations",
                            "description": "Notez vos pensées et émotions quotidiennes",
                            "instructions": "1. Choisissez un moment calme\n2. Notez 2-3 observations\n3. Ne jugez pas, observez seulement",
                            "frequency": "quotidien",
                            "duration_minutes": 10,
                            "difficulty_level": "facile"
                        }
                    ]
                }
            ],
            "metadata": {
                "generated_by": "huggingface_fallback",
                "fallback_reason": "API response format issue",
                "generation_timestamp": datetime.utcnow().isoformat()
            }
        }
    
    def _create_basic_protocol_fallback(self, patient_info, questionnaire_data):
        """Crée un protocole basique en cas d'échec API"""
        score = questionnaire_data.get("total_score", 0)
        severity = questionnaire_data.get("severity", "modéré")
        symptoms = self._extract_symptoms(patient_info.get("symptoms", []))
        
        return {
            "title": f"Protocole {severity} - Suivi personnalisé",
            "description": f"Plan thérapeutique pour {patient_info.get('full_name', 'Patient')}. Score: {score}/27",
            "duration_weeks": 8,
            "overall_objectives": [
                f"Réduire le score de {score} d'au moins 30%",
                "Améliorer le fonctionnement quotidien",
                "Développer 2-3 stratégies d'adaptation"
            ],
            "modules": [
                {
                    "id": "module_1",
                    "week": 1,
                    "title": "Observation et psychoéducation",
                    "description": "Prendre conscience de vos pensées et émotions",
                    "activities": [
                        {
                            "id": "activity_1_1",
                            "title": "Journal des émotions (2x/jour)",
                            "description": "Notez votre émotion principale matin et soir",
                            "instructions": "Le matin au réveil et le soir avant de dormir, notez en 1 mot votre émotion principale",
                            "frequency": "2x_par_jour",
                            "duration_minutes": 2,
                            "difficulty_level": "facile",
                            "success_criteria": "7 jours consécutifs"
                        }
                    ]
                },
                {
                    "id": "module_2",
                    "week": 2,
                    "title": "Activation comportementale",
                    "description": "Recommencer des activités plaisantes progressivement",
                    "activities": [
                        {
                            "id": "activity_2_1",
                            "title": "Planification d'activités plaisantes",
                            "description": "Planifiez 2 activités simples pour la semaine",
                            "instructions": "1. Liste 5 activités que vous aimiez\n2. Choisissez 2 réalisables\n3. Planifiez date/heure\n4. Notez plaisir (0-10) après",
                            "frequency": "hebdomadaire",
                            "duration_minutes": 15
                        }
                    ]
                }
            ],
            "therapeutic_techniques": ["Observation", "Activation comportementale"],
            "progress_monitoring": "Questionnaire hebdomadaire + journal",
            "safety_considerations": "Consultez un professionnel en cas d'aggravation",
            "metadata": {
                "generated_by": "basic_fallback",
                "fallback_reason": "API Hugging Face indisponible",
                "generation_timestamp": datetime.utcnow().isoformat(),
                "symptoms_targeted": symptoms[:3]
            }
        }
    
    def _build_generation_prompt(
        self, 
        patient_info: Dict[str, Any], 
        questionnaire_data: Dict[str, Any]
    ) -> str:
        """Construit le prompt détaillé - VERSION CORRIGÉE"""
        
        symptoms = self._extract_symptoms(patient_info.get('symptoms', []))
        score = questionnaire_data.get('total_score', 0)
        severity = questionnaire_data.get('severity', 'modéré')
        q_type = questionnaire_data.get('questionnaire_type', 'PHQ-9')
        
        # Construire le prompt sans problèmes d'échappement
        prompt_lines = [
            "Crée un protocole thérapeutique personnalisé en format JSON valide.",
            "",
            "# PATIENT",
            f"- Nom: {patient_info.get('full_name', 'Patient')}",
            f"- Âge: {patient_info.get('age', 'Non spécifié')}",
            f"- Symptômes principaux: {', '.join(symptoms) if symptoms else 'Non spécifiés'}",
            "",
            "# ÉVALUATION",
            f"- Questionnaire: {q_type}",
            f"- Score: {score}/27",
            f"- Sévérité: {severity}",
            "",
            "# EXIGENCES",
            "1. Durée: 8 semaines",
            f"2. Adapté au niveau: {severity}",
            f"3. Cible ces symptômes: {', '.join(symptoms[:3]) if symptoms else 'difficultés émotionnelles'}",
            "4. Basé sur des preuves scientifiques (TCC principalement)",
            "5. Instructions claires, pratiques et étape par étape",
            "",
            "# FORMAT JSON OBLIGATOIRE",
            "Retourne UNIQUEMENT un JSON valide avec cette structure:",
            "",
            '{',
            '  "title": "Titre personnalisé incluant sévérité et symptômes",',
            '  "description": "Description adaptée au patient",',
            '  "duration_weeks": 8,',
            '  "overall_objectives": [',
            '    "Objectif SMART 1",',
            '    "Objectif SMART 2", ',
            '    "Objectif SMART 3"',
            '  ],',
            '  "modules": [',
            '    {',
            '      "id": "module_1",',
            '      "week": 1,',
            '      "title": "Titre module semaine 1",',
            '      "description": "Description du module",',
            '      "learning_objectives": ["Objectif apprentissage 1", "Objectif 2"],',
            '      "activities": [',
            '        {',
            '          "id": "activity_1_1",',
            '          "title": "Nom activité clair",',
            '          "description": "Description courte de l\'activité",',
            '          "instructions": "Instructions étape par étape détaillées",',
            '          "frequency": "quotidien/hebdomadaire/2x_semaine",',
            '          "duration_minutes": 10,',
            '          "difficulty_level": "facile/moyen/difficile",',
            '          "materials_needed": ["Matériel 1", "Matériel 2"],',
            '          "success_criteria": "Critère de réussite mesurable"',
            '        }',
            '      ],',
            '      "key_concepts": ["Concept 1", "Concept 2"],',
            '      "common_challenges": ["Défi 1 avec solution", "Défi 2 avec solution"]',
            '    }',
            '  ],',
            '  "therapeutic_techniques": ["TCC", "Activation comportementale", "Mindfulness"],',
            '  "progress_monitoring": "Comment le patient peut mesurer ses progrès",',
            '  "safety_considerations": "Précautions et quand consulter un professionnel"',
            '}',
            "",
            f"# IMPORTANT",
            f"- Score {score} signifie un besoin d'intervention {severity}",
            "- Les activités doivent être réalisables et progressives",
            "- Inclure des indicateurs de progression mesurables",
            f"- Adapter la difficulté au niveau {severity}"
        ]
        
        return "\n".join(prompt_lines)
    
    def _validate_and_enrich_protocol(
        self, 
        protocol: Dict[str, Any], 
        patient_info: Dict[str, Any],
        questionnaire_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Valide et enrichit le protocole généré"""
        
        # Champs obligatoires
        required_fields = ['title', 'description', 'modules']
        for field in required_fields:
            if field not in protocol:
                protocol[field] = f"Champ {field} manquant"
        
        # Assurer la structure des modules
        if 'modules' not in protocol:
            protocol['modules'] = []
        
        # Enrichir chaque module et activité
        for i, module in enumerate(protocol.get('modules', [])):
            module['id'] = module.get('id', f"module_{i+1}")
            module['week'] = module.get('week', i + 1)
            
            # Initialiser les activités
            if 'activities' not in module:
                module['activities'] = []
            
            for j, activity in enumerate(module.get('activities', [])):
                activity['id'] = activity.get('id', f"activity_{i+1}_{j+1}")
                activity['status'] = 'not_started'
                activity['completed'] = False
                activity['created_at'] = datetime.utcnow().isoformat()
                activity['completion_date'] = None
        
        # Ajouter des métadonnées
        protocol['metadata'] = {
            'generated_by': 'huggingface_router',
            'model_used': self.model,
            'generation_timestamp': datetime.utcnow().isoformat(),
            'patient_name': patient_info.get('full_name', 'Unknown'),
            'score': questionnaire_data.get('total_score', 0),
            'severity': questionnaire_data.get('severity', 'unknown')
        }
        
        return protocol
    
    def _extract_symptoms(self, symptoms_input) -> List[str]:
        """Extrait et nettoie les symptômes"""
        if not symptoms_input:
            return []
        
        if isinstance(symptoms_input, str):
            if ', ' in symptoms_input:
                return [s.strip() for s in symptoms_input.split(', ')]
            elif ',' in symptoms_input:
                return [s.strip() for s in symptoms_input.split(',')]
            else:
                return [symptoms_input.strip()]
        
        elif isinstance(symptoms_input, list):
            return [str(s).strip() for s in symptoms_input]
        
        return []

# Instance globale
llm_protocol_generator = LLMProtocolGenerator()