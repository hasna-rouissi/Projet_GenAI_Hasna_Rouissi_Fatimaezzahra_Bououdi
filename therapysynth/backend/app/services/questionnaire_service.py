# app/services/questionnaire_service.py - VERSION FINALE AVEC PCL-5
from typing import List, Dict, Any
from datetime import datetime
from bson import ObjectId
from app.rag.questionnaire_rag import rag_system
from app.services.protocol_service import protocol_service
from app.db.database import questionnaire_collection

class QuestionnaireService:
    """Service de génération et gestion des questionnaires"""
    
    def __init__(self):
        self.rag_initialized = False
    
    async def initialize_rag(self):
        """Initialise le système RAG"""
        if not self.rag_initialized:
            try:
                rag_system.initialize(force_rebuild=False)
                self.rag_initialized = True
                print("✅ RAG système initialisé avec détection automatique PHQ-9/GAD-7/PCL-5")
            except Exception as e:
                print(f"⚠️  Erreur d'initialisation RAG: {e}")
                self.rag_initialized = False
    
    # ==================== DÉTECTION AMÉLIORÉE AVEC PCL-5 ====================
    
    def _analyze_symptoms_for_questionnaire_type(self, symptoms: List[str]) -> str:
        """
        Analyse les symptômes pour déterminer le type de questionnaire
        Version améliorée avec pondération pour PHQ-9, GAD-7 et PCL-5
        """
        if not symptoms:
            return "PHQ-9"  # Par défaut
        
        # Normaliser les symptômes (minuscules, sans accents)
        symptoms_lower = [s.strip().lower() for s in symptoms]
        all_symptoms_text = ' '.join(symptoms_lower)
        
        # Mots-clés pondérés pour la dépression (PHQ-9)
        depression_keywords = {
            "triste": 2.0, "tristesse": 2.0,
            "déprimé": 3.0, "dépression": 3.0,
            "espoir": 2.0, "désespoir": 2.5,
            "suicide": 4.0, "mort": 3.5, "mourir": 3.0,
            "inutile": 1.5, "échec": 1.5, "culpabilité": 1.5,
            "plaisir": 2.0, "intérêt": 2.0, "joie": 1.5,
            "fatigue": 1.0, "énergie": 1.0,
            "concentration": 1.0, "mémoire": 1.0,
            "appétit": 1.5, "poids": 1.0,
            "sommeil": 1.0, "insomnie": 1.5
        }
        
        # Mots-clés pondérés pour l'anxiété (GAD-7)
        anxiety_keywords = {
            "anxieux": 3.0, "anxiété": 3.0,
            "stress": 2.0, "stressé": 2.0,
            "inquiet": 2.5, "inquiétude": 2.5,
            "nerveux": 2.0, "nerveuse": 2.0,
            "panique": 3.0, "attaque": 2.5,
            "peur": 2.0, "phobie": 2.0,
            "agité": 1.5, "agitation": 1.5,
            "détente": 1.5, "relax": 1.0,
            "tension": 2.0, "tendu": 2.0,
            "souci": 2.0, "préoccupation": 2.0
        }
        
        # Mots-clés pondérés pour TSPT (PCL-5)
        ptsd_keywords = {
            "traumatisme": 5.0, "traumatique": 5.0, "stress post-traumatique": 6.0,
            "souvenir": 3.0, "rêve": 3.0, "cauchemar": 3.5, "revivre": 4.0,
            "flashback": 4.5, "évitement": 3.0, "éviter": 2.5, "hypervigilance": 3.5,
            "sursaut": 2.5, "alerte": 2.0, "vigilant": 2.0, "sécurité": 2.0,
            "accident": 4.0, "violence": 5.0, "agression": 5.0, "abus": 5.0,
            "guerre": 5.0, "catastrophe": 4.0, "événement stressant": 3.0,
            "expérience stressante": 3.0, "intrusion": 3.0, "mémoire": 2.5,
            "peur intense": 3.0, "impuissance": 2.5, "horreur": 3.0,
            "détachement": 2.0, "émoussement": 2.0, "irritabilité": 2.0,
            "colère": 2.0, "conduite risquée": 2.5
        }
        
        # Calculer les scores pondérés
        depression_score = 0
        anxiety_score = 0
        ptsd_score = 0
        
        for symptom in symptoms_lower:
            for keyword, weight in depression_keywords.items():
                if keyword in symptom:
                    depression_score += weight
            
            for keyword, weight in anxiety_keywords.items():
                if keyword in symptom:
                    anxiety_score += weight
            
            for keyword, weight in ptsd_keywords.items():
                if keyword in symptom:
                    ptsd_score += weight
        
        # Ajuster pour les symptômes ambigus
        if "insomnie" in all_symptoms_text or "difficulté à dormir" in all_symptoms_text:
            depression_score += 0.5
            anxiety_score += 0.5
            ptsd_score += 1.0  # Plus fort pour TSPT
        
        if "fatigue" in all_symptoms_text:
            depression_score += 1.0
            ptsd_score += 0.5
        
        if "concentration" in all_symptoms_text:
            depression_score += 1.0
            anxiety_score += 0.5
            ptsd_score += 1.0
        
        print(f"🔍 Analyse symptômes améliorée:")
        print(f"   Symptômes: {symptoms}")
        print(f"   Score Dépression (PHQ-9): {depression_score}")
        print(f"   Score Anxiété (GAD-7): {anxiety_score}")
        print(f"   Score TSPT (PCL-5): {ptsd_score}")
        
        # Logique de décision avec priorités
        scores = {
            "PCL-5": ptsd_score,
            "GAD-7": anxiety_score,
            "PHQ-9": depression_score
        }
        
        # Trouver le score maximum
        max_type = max(scores, key=scores.get)
        max_score = scores[max_type]
        
        print(f"   📊 Score maximum: {max_score} ({max_type})")
        
        # Seuil minimum pour PCL-5 (nécessite des symptômes spécifiques)
        if max_type == "PCL-5" and ptsd_score >= 8:
            print(f"   → Recommandation: PCL-5 (symptômes de TSPT dominants)")
            return "PCL-5"
        elif max_type == "GAD-7" and anxiety_score > depression_score + 1:
            print(f"   → Recommandation: GAD-7 (anxiété dominante)")
            return "GAD-7"
        elif max_type == "PHQ-9" and depression_score > anxiety_score + 1:
            print(f"   → Recommandation: PHQ-9 (dépression dominante)")
            return "PHQ-9"
        else:
            # En cas d'égalité ou scores proches
            if ptsd_score >= 5:
                print(f"   → Recommandation: PCL-5 (scores équilibrés, priorité TSPT)")
                return "PCL-5"
            elif anxiety_score > depression_score:
                print(f"   → Recommandation: GAD-7 (légère prédominance anxiété)")
                return "GAD-7"
            else:
                print(f"   → Recommandation: PHQ-9 (défaut ou dépression légèrement dominante)")
                return "PHQ-9"
    
    def generate_questionnaire_for_patient(self, symptoms: List[str]) -> Dict:
        """
        Génère un questionnaire personnalisé pour un patient
        basé sur ses symptômes avec détection automatique PHQ-9/GAD-7/PCL-5
        """
        print(f"🔍 Génération questionnaire pour symptômes: {symptoms}")
        
        # Vérifier si le RAG est initialisé
        if not self.rag_initialized:
            # Fallback sans RAG avec détection améliorée
            return self._generate_fallback_questionnaire_improved(symptoms)
        
        try:
            # Déterminer la sévérité
            severity = self._determine_severity(symptoms)
            print(f"   📊 Sévérité détectée: {severity}")
            
            # D'abord déterminer le type avec notre analyse améliorée
            questionnaire_type = self._analyze_symptoms_for_questionnaire_type(symptoms)
            print(f"   📋 Type déterminé: {questionnaire_type}")
            
            # Générer le questionnaire avec RAG
            questionnaire = rag_system.generate_questionnaire(symptoms, severity)
            
            # S'assurer que le type est correct
            if questionnaire.get("type") != questionnaire_type:
                print(f"   ⚠️  Type RAG différent, ajustement: {questionnaire.get('type')} -> {questionnaire_type}")
                questionnaire["type"] = questionnaire_type
                questionnaire["title"] = f"Questionnaire {questionnaire_type}"
                
                # Ajuster la description selon le type
                if questionnaire_type == "PHQ-9":
                    questionnaire["description"] = "Évaluation des symptômes dépressifs"
                elif questionnaire_type == "GAD-7":
                    questionnaire["description"] = "Évaluation des symptômes anxieux"
                else:  # PCL-5
                    questionnaire["description"] = "Évaluation des symptômes de stress post-traumatique (TSPT)"
            
            # Ajouter des métadonnées
            questionnaire["personalized"] = True
            questionnaire["rag_based"] = True
            questionnaire["symptoms_count"] = len(symptoms)
            questionnaire["symptoms_detected"] = symptoms
            
            print(f"   ✅ Questionnaire généré: {questionnaire['type']}")
            
            return questionnaire
            
        except Exception as e:
            print(f"⚠️  Erreur RAG, fallback activé: {e}")
            return self._generate_fallback_questionnaire_improved(symptoms)
    
    def _generate_fallback_questionnaire_improved(self, symptoms: List[str]) -> Dict:
        """Génère un questionnaire de secours avec détection améliorée"""
        print(f"   🚨 Fallback activé - Symptômes: {symptoms}")
        
        # Utiliser la détection améliorée
        questionnaire_type = self._analyze_symptoms_for_questionnaire_type(symptoms)
        
        if questionnaire_type == "PCL-5":
            print("   ✅ Questionnaire fallback: PCL-5 (détection améliorée)")
            return self._get_static_pcl5(symptoms)
        elif questionnaire_type == "GAD-7":
            print("   ✅ Questionnaire fallback: GAD-7 (détection améliorée)")
            return self._get_static_gad7(symptoms)
        else:
            print("   ✅ Questionnaire fallback: PHQ-9 (détection améliorée)")
            return self._get_static_phq9(symptoms)
    
    def _determine_severity(self, symptoms: List[str]) -> str:
        """Détermine la sévérité basée sur le nombre de symptômes"""
        count = len(symptoms)
        if count <= 2:
            return "mild"
        elif count <= 4:
            return "moderate"
        else:
            return "severe"
    
    def _get_static_phq9(self, symptoms: List[str] = None) -> Dict:
        """Questionnaire PHQ-9 statique personnalisé"""
        return {
            "type": "PHQ-9",
            "title": "Questionnaire PHQ-9 (Dépression)",
            "description": "Évaluation des symptômes dépressifs",
            "personalized": True if symptoms else False,
            "rag_based": False,
            "symptoms_detected": symptoms if symptoms else [],
            "questions": [
                {"id": 1, "text": "Peu d'intérêt ou de plaisir à faire les choses", "required": True},
                {"id": 2, "text": "Se sentir triste, déprimé ou sans espoir", "required": True},
                {"id": 3, "text": "Difficultés à dormir ou trop dormir", "required": True},
                {"id": 4, "text": "Se sentir fatigué ou avoir peu d'énergie", "required": True},
                {"id": 5, "text": "Perte d'appétit ou excès alimentaire", "required": True},
                {"id": 6, "text": "Sentiment d'échec ou déception envers soi-même", "required": True},
                {"id": 7, "text": "Difficultés de concentration", "required": True},
                {"id": 8, "text": "Lenteur ou agitation excessive", "required": True},
                {"id": 9, "text": "Pensées de mort ou de suicide", "required": True, "warning": "Si oui, contactez immédiatement un professionnel"},
            ],
            "scale": [0, 1, 2, 3],
            "scale_labels": {
                "0": "Pas du tout",
                "1": "Plusieurs jours", 
                "2": "Plus de la moitié des jours",
                "3": "Presque tous les jours"
            },
            "instructions": "Sur les 2 dernières semaines, à quelle fréquence avez-vous été gêné par ces problèmes?",
            "detection_info": {
                "reason": "Basé sur vos symptômes indiqués lors de l'inscription",
                "recommended_for": "symptômes dépressifs" if symptoms else "évaluation générale"
            }
        }
    
    def _get_static_gad7(self, symptoms: List[str] = None) -> Dict:
        """Questionnaire GAD-7 statique personnalisé"""
        return {
            "type": "GAD-7",
            "title": "Questionnaire GAD-7 (Anxiété)",
            "description": "Évaluation des symptômes anxieux",
            "personalized": True if symptoms else False,
            "rag_based": False,
            "symptoms_detected": symptoms if symptoms else [],
            "questions": [
                {"id": 1, "text": "Se sentir nerveux, anxieux ou à bout", "required": True},
                {"id": 2, "text": "Ne pas pouvoir arrêter ou contrôler l'inquiétude", "required": True},
                {"id": 3, "text": "S'inquiéter trop de différentes choses", "required": True},
                {"id": 4, "text": "Avoir du mal à se détendre", "required": True},
                {"id": 5, "text": "Être si agité qu'il est difficile de rester assis", "required": True},
                {"id": 6, "text": "Devenir facilement irritable ou agacé", "required": True},
                {"id": 7, "text": "Avoir peur que quelque chose de terrible n'arrive", "required": True},
            ],
            "scale": [0, 1, 2, 3],
            "scale_labels": {
                "0": "Pas du tout",
                "1": "Plusieurs jours", 
                "2": "Plus de la moitié des jours",
                "3": "Presque tous les jours"
            },
            "instructions": "Sur les 2 dernières semaines, à quelle fréquence avez-vous été gêné par ces problèmes?",
            "detection_info": {
                "reason": "Basé sur vos symptômes indiqués lors de l'inscription",
                "recommended_for": "symptômes anxieux" if symptoms else "évaluation générale"
            }
        }
    
    def _get_static_pcl5(self, symptoms: List[str] = None) -> Dict:
        """Questionnaire PCL-5 statique pour le trouble de stress post-traumatique"""
        return {
            "type": "PCL-5",
            "title": "Questionnaire PCL-5 (TSPT)",
            "description": "Évaluation des symptômes de stress post-traumatique",
            "personalized": True if symptoms else False,
            "rag_based": False,
            "symptoms_detected": symptoms if symptoms else [],
            "questions": [
                {"id": 1, "text": "Des souvenirs répétés, pénibles et involontaires de l'expérience stressante", "required": True},
                {"id": 2, "text": "Des rêves répétés et pénibles de l'expérience stressante", "required": True},
                {"id": 3, "text": "Se sentir soudainement comme si l'expérience stressante recommençait (comme si vous la vivez de nouveau)", "required": True},
                {"id": 4, "text": "Être bouleversé lorsque quelque chose vous rappelle l'expérience stressante", "required": True},
                {"id": 5, "text": "Réagir physiquement lorsque quelque chose vous rappelle l'expérience stressante (p. ex. avoir le cœur qui bat très fort, du mal à respirer, ou avoir des sueurs)", "required": True},
                {"id": 6, "text": "Éviter souvenirs, pensées, ou sentiments en lien avec l'expérience stressante", "required": True},
                {"id": 7, "text": "Éviter les personnes et les choses qui vous rappellent l'expérience stressante (p. ex. des gens, des lieux, des conversations, des activités, des objets, ou des situations)", "required": True},
                {"id": 8, "text": "Avoir du mal à vous rappeler d'éléments importants de l'expérience stressante", "required": True},
                {"id": 9, "text": "Avoir des croyances négatives sur vous-même, les autres ou sur le monde (p. ex avoir des pensées telles que je suis mauvais, il y a quelque chose qui cloche sérieusement chez moi, nul n'est digne de confiance, le monde est un endroit complètement dangereux)", "required": True},
                {"id": 10, "text": "Vous blâmer ou blâmer les autres pour la survenue de l'expérience stressante ou ce qui est arrivé par la suite", "required": True},
                {"id": 11, "text": "Avoir des sentiments négatifs intenses tels que peur, horreur, colère, culpabilité, ou honte", "required": True},
                {"id": 12, "text": "Perdre de l'intérêt pour les activités que vous aimiez auparavant", "required": True},
                {"id": 13, "text": "Vous sentir distant ou coupé des autres", "required": True},
                {"id": 14, "text": "Avoir du mal à éprouver des sentiments positifs (p. ex. être incapable de ressentir la joie ou de l'amour envers vos proches)", "required": True},
                {"id": 15, "text": "Être irritable, avoir des bouffées de colère, ou agir agressivement", "required": True},
                {"id": 16, "text": "Prendre des risques inconsidérés ou encore avoir des conduites qui pourraient vous mettre en danger", "required": True, "warning": "Consultez un professionnel si présent"},
                {"id": 17, "text": "Être 'super-alerte', vigilant, ou sur vos gardes", "required": True},
                {"id": 18, "text": "Sursauter facilement", "required": True},
                {"id": 19, "text": "Avoir du mal à vous concentrer", "required": True},
                {"id": 20, "text": "Avoir du mal à trouver ou garder le sommeil", "required": True}
            ],
            "scale": [0, 1, 2, 3, 4],
            "scale_labels": {
                "0": "Pas du tout",
                "1": "Un peu", 
                "2": "Moyennement",
                "3": "Souvent",
                "4": "Extrêmement"
            },
            "instructions": "Voici une liste de problèmes que les gens éprouvent parfois suite à une expérience vraiment stressante. Veuillez lire chaque énoncé attentivement et choisir le chiffre à droite pour indiquer dans quelle mesure ce problème vous a affecté durant la dernière semaine.",
            "detection_info": {
                "reason": "Basé sur vos symptômes indiqués lors de l'inscription",
                "recommended_for": "symptômes de stress post-traumatique (TSPT)" if symptoms else "évaluation générale"
            },
            "scoring_info": {
                "max_score": 80,
                "interpretation": {
                    "minimal": "Score 0-23 : Symptômes minimes ou absents",
                    "moderate": "Score 24-39 : Symptômes modérés",
                    "severe": "Score 40-59 : Symptômes sévères",
                    "very_severe": "Score 60-80 : Symptômes très sévères"
                },
                "diagnostic_cutoff": 33,
                "clinical_significance": "Un score de 33 ou plus suggère un diagnostic probable de TSPT"
            }
        }
    
    # ==================== MÉTHODE SOUMISSION CORRIGÉE ====================
    
    async def submit_questionnaire(self, patient_id: str, answers: List[Dict[str, Any]]) -> Dict[str, Any]:
        """
        Soumet un questionnaire et génère un protocole
        VERSION CORRIGÉE - Extrait correctement le score
        """
        print(f"\n📝 SUBMISSION QUESTIONNAIRE POUR PATIENT: {patient_id}")
        print("="*60)
        
        try:
            # DEBUG
            print(f"   📋 Données reçues: {answers}")
            print(f"   🔍 Type: {type(answers)}, Longueur: {len(answers)}")
            
            # 1. EXTRACTION DES RÉPONSES
            extracted_answers = []
            total_score = 0
            
            # Vérifier le format
            if isinstance(answers, list) and len(answers) > 0:
                first_item = answers[0]
                
                # Cas 1: Format frontend (objet avec champ questions)
                if isinstance(first_item, dict) and 'questions' in first_item:
                    print("   ⚠️  Format frontend détecté")
                    extracted_answers = first_item.get('questions', [])
                # Cas 2: Format correct (liste de réponses)
                else:
                    print("   ✅ Format correct détecté")
                    extracted_answers = answers
            
            # 2. CALCULER LE SCORE
            print(f"   📝 Nombre de réponses extraites: {len(extracted_answers)}")
            
            for answer in extracted_answers:
                if isinstance(answer, dict):
                    answer_value = answer.get('answer', 0)
                    total_score += int(answer_value)
                    print(f"      Q{answer.get('id', '?')}: {answer_value} (total: {total_score})")
            
            print(f"   📊 SCORE CALCULÉ: {total_score}")
            
            # 3. DÉTERMINER LE TYPE (avec PCL-5)
            if len(extracted_answers) == 20:  # PCL-5
                questionnaire_type = "PCL-5"
                max_possible = 80
            elif len(extracted_answers) == 9:  # PHQ-9
                questionnaire_type = "PHQ-9"
                max_possible = 27
            elif len(extracted_answers) == 7:  # GAD-7
                questionnaire_type = "GAD-7"
                max_possible = 21
            else:
                questionnaire_type = "PHQ-9"
                max_possible = 27
            
            print(f"   📋 Type déterminé: {questionnaire_type}")
            print(f"   📈 Score maximum possible: {max_possible}")
            
            # Vérifier que le score est réaliste
            if total_score > max_possible:
                print(f"   ⚠️  Score anormalement élevé: {total_score} > {max_possible}")
                total_score = min(total_score, max_possible)
                print(f"   ✅ Score ajusté: {total_score}")
            
            # 4. SAUVEGARDER
            questionnaire_data = {
                "patient_id": patient_id,
                "questions": extracted_answers,
                "total_score": total_score,
                "questionnaire_type": questionnaire_type,
                "max_score_possible": max_possible,
                "created_at": datetime.utcnow()
            }
            
            result = await questionnaire_collection.insert_one(questionnaire_data)
            questionnaire_id = str(result.inserted_id)
            print(f"   💾 Questionnaire sauvegardé: {questionnaire_id}")
            
            # 5. GÉNÉRER PROTOCOLE
            protocol_ready_data = {
                "patient_id": patient_id,
                "questionnaire_type": questionnaire_type,
                "score": total_score,
                "questions": extracted_answers,
                "_id": result.inserted_id,
                "max_score": max_possible
            }
            
            print(f"   🔄 Appel création protocole...")
            
            try:
                protocol = await protocol_service.create_protocol_from_questionnaire(
                    patient_id=patient_id,
                    questionnaire_data=protocol_ready_data
                )
                
                if protocol:
                    print(f"   ✅ Protocole créé!")
                    return {
                        "success": True,
                        "message": "Questionnaire soumis avec succès",
                        "score": total_score,
                        "max_score": max_possible,
                        "questionnaire_id": questionnaire_id,
                        "protocol_id": protocol.get("id"),
                        "questionnaire_type": questionnaire_type
                    }
                
            except Exception as protocol_error:
                print(f"   ❌ Erreur protocole: {protocol_error}")
                import traceback
                traceback.print_exc()
            
            return {
                "success": True,
                "message": "Questionnaire sauvegardé",
                "score": total_score,
                "questionnaire_id": questionnaire_id,
                "questionnaire_type": questionnaire_type
            }
            
        except Exception as e:
            print(f"\n❌ ERREUR: {str(e)}")
            import traceback
            traceback.print_exc()
            return {"success": False, "message": str(e)}

# Instance globale du service
questionnaire_service = QuestionnaireService()