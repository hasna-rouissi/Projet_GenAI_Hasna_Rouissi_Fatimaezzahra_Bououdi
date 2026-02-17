import json
import re
from typing import Dict, Any, Optional, Tuple

class JSONFixer:
    """Garantit un JSON 100% valide pour le frontend"""
    
    @staticmethod
    def ensure_valid_protocol(json_data: Dict[str, Any]) -> Dict[str, Any]:
        """Garantit que le protocole a une structure parfaite pour React"""
        
        # Structure de base REQUISE par le frontend
        base_structure = {
            "title": "",
            "description": "",
            "duration_weeks": 8,
            "overall_objectives": [],
            "modules": [],
            "therapeutic_techniques": [],
            "progress_monitoring": "",
            "safety_considerations": "",
            "ai_metadata": {}
        }
        
        # Fusionner avec les données Gemini
        for key in base_structure:
            if key not in json_data or json_data[key] is None:
                json_data[key] = base_structure[key]
        
        # VALIDER et CORRIGER chaque module
        json_data["modules"] = JSONFixer._validate_modules(json_data.get("modules", []))
        
        # VALIDER et CORRIGER chaque activité
        for module in json_data["modules"]:
            module["activities"] = JSONFixer._validate_activities(module.get("activities", []))
        
        # Garantir les types corrects
        json_data["duration_weeks"] = int(json_data.get("duration_weeks", 8))
        json_data["overall_objectives"] = list(json_data.get("overall_objectives", []))
        
        return json_data
    
    @staticmethod
    def _validate_modules(modules: list) -> list:
        """Valide la structure des modules"""
        validated = []
        
        for i, module in enumerate(modules if modules else []):
            # Structure minimale pour un module
            validated_module = {
                "id": module.get("id", f"module_{i+1}"),
                "week": int(module.get("week", i + 1)),
                "title": module.get("title", f"Module semaine {i+1}"),
                "description": module.get("description", ""),
                "learning_objectives": module.get("learning_objectives", []),
                "activities": module.get("activities", []),
                "key_concepts": module.get("key_concepts", []),
                "common_challenges": module.get("common_challenges", [])
            }
            validated.append(validated_module)
        
        # Si aucun module, en créer un par défaut
        if not validated:
            validated = [{
                "id": "module_1",
                "week": 1,
                "title": "Introduction au protocole",
                "description": "Module initial pour commencer le traitement",
                "learning_objectives": ["Comprendre les bases", "Identifier les objectifs"],
                "activities": [],
                "key_concepts": ["Psychoéducation", "Observation"],
                "common_challenges": ["Manque de motivation", "Difficulté à suivre"]
            }]
        
        return validated
    
    @staticmethod
    def _validate_activities(activities: list) -> list:
        """Valide la structure des activités"""
        validated = []
        
        for i, activity in enumerate(activities if activities else []):
            # Structure REQUISE par le frontend React
            validated_activity = {
                "id": activity.get("id", f"activity_{i+1}"),
                "title": activity.get("title", f"Activité {i+1}"),
                "description": activity.get("description", ""),
                "instructions": activity.get("instructions", "Instructions à suivre"),
                "frequency": activity.get("frequency", "quotidien"),
                "duration_minutes": int(activity.get("duration_minutes", 15)),
                "difficulty_level": activity.get("difficulty_level", "moyen"),
                "materials_needed": activity.get("materials_needed", []),
                "success_criteria": activity.get("success_criteria", ""),
                "status": "not_started",
                "completed": False,
                "created_at": activity.get("created_at", "")
            }
            validated.append(validated_activity)
        
        # Si aucune activité, en créer une par défaut
        if not validated:
            validated = [{
                "id": "activity_1",
                "title": "Journal de bord",
                "description": "Notez vos observations quotidiennes",
                "instructions": "1. Choisissez un moment calme\n2. Notez vos pensées et émotions\n3. Identifiez les patterns",
                "frequency": "quotidien",
                "duration_minutes": 10,
                "difficulty_level": "facile",
                "materials_needed": ["Cahier", "Stylo"],
                "success_criteria": "10 entrées complètes",
                "status": "not_started",
                "completed": False
            }]
        
        return validated
    
    @staticmethod
    def fix_json_response(llm_text: str) -> Dict[str, Any]:
        """Extrait et répare le JSON de la réponse LLM"""
        try:
            # 1. Extraire le JSON
            json_match = JSONFixer._extract_json(llm_text)
            if not json_match:
                print("   ⚠️  Aucun JSON trouvé, utilisation du protocole par défaut")
                return JSONFixer._create_default_protocol()
            
            # 2. Essayer de réparer le JSON de manière agressive
            json_match = JSONFixer._repair_json_string(json_match)
            
            # 3. Parser avec plusieurs tentatives
            json_data = JSONFixer._parse_with_retry(json_match)
            
            # 4. Valider la structure complète
            return JSONFixer.ensure_valid_protocol(json_data)
            
        except Exception as e:
            print(f"   ⚠️  Erreur réparation JSON: {e}")
            print(f"   🔄 Utilisation du protocole par défaut")
            return JSONFixer._create_default_protocol()
    
    @staticmethod
    def _extract_json(text: str) -> Optional[str]:
        """Extrait le JSON du texte LLM - version plus robuste"""
        # Chercher le premier { et le dernier }
        start = text.find('{')
        end = text.rfind('}')
        
        if start != -1 and end != -1 and start < end:
            json_str = text[start:end + 1]
            return json_str
        
        return None
    
    @staticmethod
    def _repair_json_string(json_str: str) -> str:
        """Tente de réparer les erreurs courantes dans le JSON de manière agressive"""
        if not json_str:
            return "{}"
        
        # 1. Supprimer les commentaires
        json_str = re.sub(r'//.*?\n', '', json_str)
        json_str = re.sub(r'/\*.*?\*/', '', json_str, flags=re.DOTALL)
        
        # 2. Réparer les guillemets non fermés
        lines = json_str.split('\n')
        repaired_lines = []
        in_string = False
        escape_next = False
        
        for line in lines:
            new_line = ''
            for i, char in enumerate(line):
                if escape_next:
                    new_line += char
                    escape_next = False
                elif char == '\\':
                    new_line += char
                    escape_next = True
                elif char == '"':
                    new_line += char
                    in_string = not in_string
                elif char == "'" and not in_string:
                    # Remplacer les guillemets simples par des doubles quand on n'est pas dans une string
                    new_line += '"'
                else:
                    new_line += char
            
            repaired_lines.append(new_line)
        
        json_str = '\n'.join(repaired_lines)
        
        # 3. Réparer les trailing commas
        # Chercher les virgules avant } ou ]
        json_str = re.sub(r',(\s*[}\]])', r'\1', json_str)
        
        # 4. Réparer les clés sans guillemets
        # Chercher les patterns comme { title: "value" } et les convertir en { "title": "value" }
        def add_quotes_to_keys(match):
            key = match.group(1).strip()
            return f'"{key}":'
        
        json_str = re.sub(r'(\b\w+\b)\s*:', add_quotes_to_keys, json_str)
        
        # 5. S'assurer que le JSON est bien fermé
        open_braces = json_str.count('{') - json_str.count('}')
        open_brackets = json_str.count('[') - json_str.count(']')
        
        if open_braces > 0:
            json_str += '}' * open_braces
        elif open_braces < 0:
            json_str = json_str.rstrip('}')
        
        if open_brackets > 0:
            json_str += ']' * open_brackets
        elif open_brackets < 0:
            json_str = json_str.rstrip(']')
        
        return json_str
    
    @staticmethod
    def _parse_with_retry(json_str: str, max_retries: int = 3) -> Dict[str, Any]:
        """Tente de parser le JSON avec plusieurs méthodes"""
        # Méthode 1: Parser directement
        try:
            return json.loads(json_str)
        except json.JSONDecodeError as e:
            print(f"   ⚠️  Tentative 1 échouée: {e}")
        
        # Méthode 2: Essayer avec des réparations supplémentaires
        for attempt in range(2, max_retries + 1):
            try:
                # Réparations supplémentaires
                repaired = JSONFixer._advanced_json_repair(json_str)
                return json.loads(repaired)
            except json.JSONDecodeError as e:
                print(f"   ⚠️  Tentative {attempt} échouée: {e}")
        
        # Si toutes les tentatives échouent, utiliser le protocole par défaut
        raise json.JSONDecodeError("Impossible de parser le JSON après plusieurs tentatives", json_str, 0)
    
    @staticmethod
    def _advanced_json_repair(json_str: str) -> str:
        """Réparations JSON avancées"""
        # Réparer les strings multilignes
        json_str = re.sub(r'"\s*\n\s*"', ' ', json_str)
        
        # Réparer les échappements manquants
        json_str = json_str.replace('\n', '\\n').replace('\r', '\\r').replace('\t', '\\t')
        
        # Réparer les apostrophes non échappées
        json_str = re.sub(r"(?<!\\)'(?=(?:[^\"\\]*\\.)*[^\"\\]*\")", r"\\'", json_str)
        
        return json_str
    
    @staticmethod
    def _create_default_protocol() -> Dict[str, Any]:
        """Protocole par défaut 100% valide"""
        return {
            "title": "Protocole Thérapeutique Personnalisé",
            "description": "Plan de traitement basé sur l'analyse de votre profil",
            "duration_weeks": 8,
            "overall_objectives": [
                "Réduction des symptômes ciblés",
                "Amélioration du fonctionnement quotidien",
                "Développement de compétences d'adaptation"
            ],
            "modules": [
                {
                    "id": "module_1",
                    "week": 1,
                    "title": "Introduction et psychoéducation",
                    "description": "Comprendre les bases du traitement",
                    "learning_objectives": ["Identifier les symptômes", "Comprendre les mécanismes"],
                    "activities": [
                        {
                            "id": "activity_1_1",
                            "title": "Journal d'observation",
                            "description": "Observation quotidienne des pensées et émotions",
                            "instructions": "Notez 3 moments significatifs de votre journée",
                            "frequency": "quotidien",
                            "duration_minutes": 15,
                            "difficulty_level": "facile",
                            "materials_needed": ["Cahier", "Stylo"],
                            "success_criteria": "7 entrées complètes",
                            "status": "not_started",
                            "completed": False
                        }
                    ],
                    "key_concepts": ["Psychoéducation", "Auto-observation"],
                    "common_challenges": ["Oubli", "Manque de temps"]
                }
            ],
            "therapeutic_techniques": ["TCC", "Mindfulness", "Activation comportementale"],
            "progress_monitoring": "Questionnaire hebdomadaire + journal",
            "safety_considerations": "Consultez un professionnel en cas d'aggravation",
            "ai_metadata": {
                "generated_by": "system_fallback",
                "validated": True,
                "json_repaired": True
            }
        }