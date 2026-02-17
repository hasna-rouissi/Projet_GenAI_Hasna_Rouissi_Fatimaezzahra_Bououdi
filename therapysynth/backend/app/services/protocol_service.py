# app/services/protocol_service.py - VERSION FINALE CORRIGÉE
import json
from datetime import datetime
from typing import Dict, List, Optional, Any
from bson import ObjectId
from fastapi import HTTPException

from app.db.database import protocol_collection, patient_collection, doctor_collection, notification_collection
from app.services.openai_protocol_generator import openai_protocol_generator

class ProtocolService:
    """Service de gestion des protocoles avec générateur flexible"""
    
    # ==================== MÉTHODE PRINCIPALE ULTIME ====================
    
    async def create_protocol_from_questionnaire(
        self, 
        patient_id: str, 
        questionnaire_data: Any
    ) -> Dict[str, Any]:
        """
        Crée un nouveau protocole basé sur les résultats du questionnaire
        VERSION ULTIME - Extrait le score RÉEL des réponses du patient
        """
        print(f"\n" + "="*60)
        print(f"🔄 CRÉATION PROTOCOLE POUR PATIENT: {patient_id}")
        print("="*60)
        
        try:
            # ⭐⭐ DEBUG COMPLET : Voir EXACTEMENT ce qui arrive
            print(f"   📥 DONNÉES REÇUES DU QUESTIONNAIRE:")
            print(f"      Type: {type(questionnaire_data)}")
            
            # Variables d'extraction
            extracted_data = {}
            score = 0
            questionnaire_type = "PHQ-9"
            
            # 1. EXTRACTION DES DONNÉES
            if isinstance(questionnaire_data, list) and len(questionnaire_data) > 0:
                print(f"   📋 Format: LISTE")
                extracted_data = questionnaire_data[0]
            elif isinstance(questionnaire_data, dict):
                print(f"   📋 Format: DICTIONNAIRE")
                extracted_data = questionnaire_data
            else:
                print(f"   ⚠️  Format inconnu")
                extracted_data = {}
            
            # Afficher les clés disponibles
            print(f"   🔍 Clés disponibles: {list(extracted_data.keys())}")
            
            # ⭐⭐ 2. EXTRACTION DU SCORE RÉEL (CORRECTION CRITIQUE)
            print(f"\n   🎯 CALCUL DU SCORE RÉEL:")
            
            # Vérifier d'abord si le score est fourni directement
            provided_score = extracted_data.get("score") or extracted_data.get("total_score")
            if provided_score is not None:
                print(f"      ✓ Score fourni dans les données: {provided_score}")
                score = int(provided_score)
            else:
                print(f"      ⚠️  Pas de score fourni, calcul depuis réponses...")
            
            # 3. CALCULER LE SCORE DEPUIS LES RÉPONSES (MOST IMPORTANT!)
            questions = extracted_data.get("questions", [])
            answers = extracted_data.get("answers", [])
            
            if questions:
                print(f"      📝 Calcul depuis {len(questions)} questions:")
                calculated_score = 0
                for i, q in enumerate(questions):
                    if isinstance(q, dict):
                        answer_value = q.get("answer") or q.get("value") or 0
                        calculated_score += int(answer_value)
                        print(f"         Q{i+1}: answer={answer_value} (cumul: {calculated_score})")
                
                print(f"      🧮 Score calculé depuis questions: {calculated_score}")
                
                # Si le score fourni est différent du calculé, utiliser le calculé
                if score != calculated_score:
                    print(f"      ⚠️  Différence! Score fourni={score}, Score calculé={calculated_score}")
                    print(f"      ✅ Utilisation du score calculé (plus fiable)")
                    score = calculated_score
            
            elif answers:
                print(f"      📝 Calcul depuis {len(answers)} answers:")
                calculated_score = sum(a.get("value", 0) for a in answers if isinstance(a, dict))
                print(f"      🧮 Score calculé depuis answers: {calculated_score}")
                score = calculated_score
            
            # 4. VÉRIFICATION FINALE
            print(f"\n   📊 SCORE FINAL DÉTERMINÉ: {score}")
            
            # Vérifier que le score est réaliste
            if score < 0 or score > 27:
                print(f"      ⚠️  Score anormal: {score}, ajustement...")
                score = max(0, min(score, 27))
                print(f"      ✅ Score ajusté: {score}")
            
            # 5. TYPE DE QUESTIONNAIRE
            questionnaire_type = extracted_data.get("questionnaire_type", "PHQ-9")
            print(f"   📋 Type questionnaire: {questionnaire_type}")
            
            # 6. RÉCUPÉRATION DU PATIENT
            patient = await patient_collection.find_one({"_id": ObjectId(patient_id)})
            if not patient:
                raise ValueError(f"Patient {patient_id} non trouvé")
            
            patient_name = patient.get("full_name", "Patient")
            print(f"   👤 Patient: {patient_name}")
            
            # 7. SÉVÉRITÉ
            severity = self._get_severity_label(score)
            print(f"   🏷️  Sévérité: {severity}")
            
            # 8. DÉTECTION SUICIDAIRE
            suicidal_thoughts = False
            if questionnaire_type == "PHQ-9" and questions and len(questions) >= 9:
                last_q = questions[8] if isinstance(questions[8], dict) else {}
                suicidal_thoughts = last_q.get("answer", 0) >= 1
            print(f"   💭 Pensées suicidaires: {'⚠️  OUI' if suicidal_thoughts else 'Non'}")
            
            # 9. MÉDECIN
            doctor_id_str = self._normalize_doctor_id(patient.get("doctor_id"))
            doctor_name = await self._get_doctor_name(doctor_id_str)
            print(f"   👨‍⚕️ Médecin: {doctor_name}")
            
            # 10. GÉNÉRATION DU PROTOCOLE
            print(f"   🤖 Génération du protocole...")
            start_time = datetime.utcnow()
            
            patient_info = {
                "full_name": patient_name,
                "age": patient.get("age"),
                "symptoms": patient.get("symptoms", ""),
                "doctor_name": doctor_name
            }
            
            generator_data = {
                "score": score,
                "severity": severity,
                "questionnaire_type": questionnaire_type,
                "suicidal_thoughts": suicidal_thoughts,
                "questions": questions
            }
            
            try:
                protocol_content = await openai_protocol_generator.generate_personalized_protocol(
                    patient_info=patient_info,
                    questionnaire_data=generator_data
                )
            except Exception as gen_error:
                print(f"   ❌ Erreur générateur: {gen_error}")
                raise ValueError(f"Génération échouée: {str(gen_error)}")
            
            end_time = datetime.utcnow()
            duration = (end_time - start_time).total_seconds()
            print(f"   ✅ Protocole généré ({duration:.1f}s)")
            
            # 11. ANALYSE DU RÉSULTAT
            modules = protocol_content.get("modules", [])
            activities_count = sum(len(m.get("activities", [])) for m in modules)
            metadata = protocol_content.get("metadata", {})
            
            # 12. CRÉATION DU DOCUMENT PROTOCOLE
            protocol_doc = {
                # Identifiants
                "patient_id": patient_id,
                "doctor_id": doctor_id_str,
                "questionnaire_id": str(extracted_data.get("_id", "")) if extracted_data.get("_id") else None,
                
                # Informations
                "patient_name": patient_name,
                "patient_age": patient.get("age"),
                "patient_symptoms": patient.get("symptoms", ""),
                "doctor_name": doctor_name,
                
                # Contenu
                "title": protocol_content.get("title", f"Protocole pour {patient_name}"),
                "description": protocol_content.get("description", ""),
                "content": protocol_content,
                "content_preview": {
                    "objectives": protocol_content.get("overall_objectives", [])[:3],
                    "modules_count": len(modules),
                    "techniques": protocol_content.get("therapeutic_techniques", [])[:2]
                },
                
                # ⭐⭐ DONNÉES CLINIQUES AVEC SCORE RÉEL
                "status": "pending",
                "severity": severity,
                "score": score,  # SCORE RÉEL CORRECT
                "questionnaire_type": questionnaire_type,
                "suicidal_risk": suicidal_thoughts,
                "duration_weeks": protocol_content.get("duration_weeks", 8),
                
                # Statistiques
                "total_activities": activities_count,
                "completed_activities": 0,
                "progress_percentage": 0,
                "current_week": 1,
                "activities_completion": {},
                
                # Génération
                "ai_generated": metadata.get("ai_generated", True),
                "generated_by": metadata.get("generated_by", "unknown"),
                "model_used": metadata.get("model_used", "local"),
                "generation_success": True,
                "generation_time": duration,
                "doctor_modified": False,
                "doctor_feedback": "",
                
                # Dates
                "created_at": datetime.utcnow(),
                "updated_at": datetime.utcnow(),
                "validated_at": None,
                "rejected_at": None,
                "rejection_reason": None,
                "started_at": None,
                "completed_at": None
            }
            
            # 13. INSERTION DANS MONGODB
            result = await protocol_collection.insert_one(protocol_doc)
            protocol_id = str(result.inserted_id)
            
            print(f"\n✅ PROTOCOLE CRÉÉ!")
            print(f"   🆔 ID: {protocol_id}")
            print(f"   📊 Score: {score}")
            print(f"   🏷️  Sévérité: {severity}")
            print(f"   🤖 IA: {metadata.get('generated_by', 'unknown')}")
            print("="*60)
            
            # 14. MISE À JOUR PATIENT
            try:
                await patient_collection.update_one(
                    {"_id": ObjectId(patient_id)},
                    {
                        "$set": {
                            "last_score": score,
                            "last_activity": datetime.utcnow(),
                            "updated_at": datetime.utcnow()
                        }
                    }
                )
                print(f"   👤 Score patient mis à jour")
            except Exception as update_error:
                print(f"   ⚠️  Erreur mise à jour patient: {update_error}")
            
            # 15. NOTIFICATIONS
            await self._create_patient_notification_creation(
                patient_id=patient_id,
                patient_name=patient_name,
                protocol_id=protocol_id,
                score=score,
                ai_used=metadata.get("ai_generated", True),
                model_used=metadata.get("model_used", "local")
            )
            
            if doctor_id_str:
                await self._create_doctor_notification(
                    doctor_id=doctor_id_str,
                    patient_name=patient_name,
                    protocol_id=protocol_id,
                    score=score,
                    suicidal_thoughts=suicidal_thoughts,
                    ai_used=metadata.get("ai_generated", True)
                )
            
            # 16. RETOUR
            return self._format_protocol_response(protocol_doc)
            
        except Exception as e:
            print(f"\n❌ ERREUR CRÉATION PROTOCOLE")
            print(f"   Type: {type(e).__name__}")
            print(f"   Message: {str(e)}")
            import traceback
            traceback.print_exc()
            print("="*60)
            
            raise HTTPException(
                status_code=500,
                detail={
                    "error": "Échec de génération de protocole",
                    "message": str(e),
                    "patient_id": patient_id
                }
            )
    
    # ==================== FONCTION DE TEST ====================
    
    async def debug_score_extraction(self, questionnaire_data: Any) -> Dict:
        """
        Fonction de debug pour tester l'extraction du score
        """
        print(f"\n🔍 DEBUG SCORE EXTRACTION")
        print(f"Données reçues: {questionnaire_data}")
        
        extracted_data = {}
        if isinstance(questionnaire_data, list) and len(questionnaire_data) > 0:
            extracted_data = questionnaire_data[0]
        elif isinstance(questionnaire_data, dict):
            extracted_data = questionnaire_data
        
        # Score fourni
        provided_score = extracted_data.get("score") or extracted_data.get("total_score")
        
        # Score calculé
        questions = extracted_data.get("questions", [])
        calculated_score = 0
        if questions:
            for i, q in enumerate(questions):
                if isinstance(q, dict):
                    answer = q.get("answer") or q.get("value") or 0
                    calculated_score += int(answer)
        
        return {
            "provided_score": provided_score,
            "calculated_score": calculated_score,
            "questions_count": len(questions),
            "match": provided_score == calculated_score,
            "data_structure": list(extracted_data.keys()) if isinstance(extracted_data, dict) else []
        }
    
    # ==================== MÉTHODES UTILITAIRES ====================
    
    def _normalize_doctor_id(self, doctor_id: Any) -> str:
        """Normalise le doctor_id"""
        if not doctor_id:
            return "694db0594cc25102bdb08737"
        
        if isinstance(doctor_id, ObjectId):
            return str(doctor_id)
        elif isinstance(doctor_id, str):
            return doctor_id.strip()
        else:
            return str(doctor_id)
    
    async def _get_doctor_name(self, doctor_id: str) -> str:
        """Récupère le nom du médecin"""
        try:
            if ObjectId.is_valid(doctor_id):
                doctor = await doctor_collection.find_one({"_id": ObjectId(doctor_id)})
                if doctor:
                    return doctor.get("full_name", "Médecin")
        except:
            pass
        return "Médecin"
    
    def _get_severity_label(self, score: int) -> str:
        """Détermine la sévérité basée sur le score"""
        if score <= 4: return "Minimal"
        if score <= 9: return "Léger"
        if score <= 14: return "Modéré"
        if score <= 19: return "Modérément sévère"
        return "Sévère"
    
    def _detect_suicidal_thoughts(self, questionnaire_data: Dict[str, Any]) -> bool:
        """Détecte les pensées suicidaires"""
        if not isinstance(questionnaire_data, dict):
            return False
            
        questions = questionnaire_data.get("questions", [])
        if len(questions) >= 9:
            last_q = questions[8] if isinstance(questions[8], dict) else {}
            return last_q.get("answer", 0) >= 1
        
        return False
    
    async def _create_patient_notification_creation(
        self,
        patient_id: str,
        patient_name: str,
        protocol_id: str,
        score: int,
        ai_used: bool = False,
        model_used: str = None
    ):
        """Notification patient"""
        try:
            notification = {
                "recipient_id": patient_id,
                "recipient_type": "patient",
                "type": "protocol_created",
                "message": f"Votre protocole a été généré. Score: {score}/27",
                "metadata": {
                    "protocol_id": protocol_id,
                    "score": score,
                    "ai_generated": ai_used,
                    "ai_model": model_used
                },
                "read": False,
                "created_at": datetime.utcnow()
            }
            
            await notification_collection.insert_one(notification)
            print(f"   📨 Notification patient créée")
            
        except Exception as e:
            print(f"   ⚠️  Erreur notification patient: {e}")
    
    async def _create_doctor_notification(
        self,
        doctor_id: str,
        patient_name: str,
        protocol_id: str,
        score: int,
        suicidal_thoughts: bool,
        ai_used: bool = False
    ):
        """Notification médecin"""
        try:
            notification = {
                "recipient_id": doctor_id,
                "recipient_type": "doctor",
                "type": "new_protocol",
                "message": f"Nouveau protocole pour {patient_name}. Score: {score}/27",
                "metadata": {
                    "patient_name": patient_name,
                    "protocol_id": protocol_id,
                    "score": score,
                    "suicidal_risk": suicidal_thoughts,
                    "priority": "high" if suicidal_thoughts else "normal",
                    "ai_generated": ai_used
                },
                "read": False,
                "created_at": datetime.utcnow()
            }
            
            await notification_collection.insert_one(notification)
            print(f"   📨 Notification médecin créée")
            
        except Exception as e:
            print(f"   ⚠️  Erreur notification médecin: {e}")
    
    def _format_protocol_response(self, protocol_doc: Dict[str, Any]) -> Dict[str, Any]:
        """Formate un document MongoDB pour la réponse API"""
        formatted = dict(protocol_doc)
        
        if "_id" in formatted:
            formatted["id"] = str(formatted["_id"])
            formatted["_id"] = str(formatted["_id"])
        
        # Convertir les dates
        for field in ["created_at", "updated_at", "validated_at", "started_at", "completed_at"]:
            if field in formatted and isinstance(formatted[field], datetime):
                formatted[field] = formatted[field].isoformat()
        
        return formatted
    
    # ==================== MÉTHODES EXISTANTES (inchangées) ====================
    
    async def get_doctor_pending_protocols(self, doctor_id: str) -> List[Dict[str, Any]]:
        """Récupère les protocoles en attente pour un médecin"""
        try:
            clean_doctor_id = str(doctor_id).strip()
            query_conditions = [{"doctor_id": clean_doctor_id}]
            
            if ObjectId.is_valid(clean_doctor_id):
                query_conditions.append({"doctor_id": ObjectId(clean_doctor_id)})
            
            query = {
                "status": "pending",
                "$or": query_conditions
            }
            
            cursor = protocol_collection.find(query).sort("created_at", -1)
            
            protocols = []
            async for protocol in cursor:
                protocols.append(self._format_protocol_response(protocol))
            
            return protocols
            
        except Exception as e:
            print(f"❌ Erreur: {e}")
            return []
    
    async def get_pending_protocols(self) -> List[Dict[str, Any]]:
        """Récupère tous les protocoles en attente"""
        try:
            cursor = protocol_collection.find({"status": "pending"}).sort("created_at", -1)
            protocols = []
            async for protocol in cursor:
                protocols.append(self._format_protocol_response(protocol))
            return protocols
        except Exception as e:
            print(f"❌ Erreur: {e}")
            return []
    
    async def get_protocol_by_id(self, protocol_id: str) -> Optional[Dict[str, Any]]:
        """Récupère un protocole par son ID"""
        try:
            if not protocol_id or not ObjectId.is_valid(protocol_id):
                return None
            
            protocol = await protocol_collection.find_one({"_id": ObjectId(protocol_id)})
            if protocol:
                return self._format_protocol_response(protocol)
            return None
        except Exception as e:
            print(f"❌ Erreur: {e}")
            return None
    
    async def get_patient_protocols(self, patient_id: str) -> List[Dict[str, Any]]:
        """Récupère tous les protocoles d'un patient"""
        try:
            cursor = protocol_collection.find({"patient_id": patient_id}).sort("created_at", -1)
            protocols = []
            async for protocol in cursor:
                protocols.append(self._format_protocol_response(protocol))
            return protocols
        except Exception as e:
            print(f"❌ Erreur: {e}")
            return []
    
    async def start_protocol(self, protocol_id: str, patient_id: str) -> Dict[str, Any]:
        """Démarre un protocole"""
        try:
            result = await protocol_collection.update_one(
                {
                    "_id": ObjectId(protocol_id),
                    "patient_id": patient_id,
                    "status": "validated"
                },
                {
                    "$set": {
                        "status": "active",
                        "started_at": datetime.utcnow(),
                        "updated_at": datetime.utcnow()
                    }
                }
            )
            
            if result.modified_count > 0:
                return {"success": True, "message": "Protocole démarré"}
            else:
                return {"success": False, "message": "Protocole non trouvé"}
                
        except Exception as e:
            print(f"❌ Erreur: {e}")
            return {"success": False, "message": f"Erreur: {str(e)}"}
    
    async def complete_activity(
        self, 
        protocol_id: str, 
        patient_id: str, 
        activity_data: Dict[str, Any]
    ) -> Dict[str, Any]:
        """Marque une activité comme complétée"""
        try:
            protocol = await protocol_collection.find_one({
                "_id": ObjectId(protocol_id),
                "patient_id": patient_id
            })
            
            if not protocol:
                return {"success": False, "message": "Protocole non trouvé"}
            
            completed_activities = protocol.get("completed_activities", 0) + 1
            total_activities = protocol.get("total_activities", 1)
            progress_percentage = int((completed_activities / total_activities) * 100)
            
            await protocol_collection.update_one(
                {"_id": ObjectId(protocol_id)},
                {
                    "$set": {
                        "completed_activities": completed_activities,
                        "progress_percentage": progress_percentage,
                        "updated_at": datetime.utcnow()
                    }
                }
            )
            
            return {
                "success": True, 
                "message": "Activité complétée",
                "progress": {
                    "completed": completed_activities,
                    "total": total_activities,
                    "percentage": progress_percentage
                }
            }
                
        except Exception as e:
            print(f"❌ Erreur: {e}")
            return {"success": False, "message": f"Erreur: {str(e)}"}
    
    async def get_protocol_progress(self, protocol_id: str, patient_id: str) -> Dict[str, Any]:
        """Récupère la progression d'un protocole"""
        try:
            protocol = await protocol_collection.find_one({
                "_id": ObjectId(protocol_id),
                "patient_id": patient_id
            })
            
            if not protocol:
                return {"error": "Protocole non trouvé"}
            
            return {
                "completed_activities": protocol.get("completed_activities", 0),
                "total_activities": protocol.get("total_activities", 0),
                "progress_percentage": protocol.get("progress_percentage", 0),
                "current_week": protocol.get("current_week", 1),
                "status": protocol.get("status"),
                "started_at": protocol.get("started_at"),
                "last_activity_at": protocol.get("updated_at")
            }
        except Exception as e:
            print(f"❌ Erreur: {e}")
            return {"error": str(e)}
    
    async def update_protocol(self, protocol_id: str, updates: Dict[str, Any]) -> Dict[str, Any]:
        """Met à jour un protocole"""
        try:
            updates["updated_at"] = datetime.utcnow()
            updates["doctor_modified"] = True
            
            result = await protocol_collection.update_one(
                {"_id": ObjectId(protocol_id)},
                {"$set": updates}
            )
            
            if result.modified_count > 0:
                return {"success": True, "message": "Protocole mis à jour"}
            else:
                return {"success": False, "message": "Protocole non trouvé"}
                
        except Exception as e:
            print(f"❌ Erreur: {e}")
            return {"success": False, "message": f"Erreur: {str(e)}"}
    
    async def validate_protocol(
        self, 
        protocol_id: str, 
        doctor_id: str, 
        feedback: str = ""
    ) -> Dict[str, Any]:
        """Valide un protocole"""
        try:
            result = await protocol_collection.update_one(
                {"_id": ObjectId(protocol_id), "doctor_id": doctor_id},
                {
                    "$set": {
                        "status": "validated",
                        "validated_at": datetime.utcnow(),
                        "doctor_feedback": feedback,
                        "updated_at": datetime.utcnow()
                    }
                }
            )
            
            if result.modified_count > 0:
                return {"success": True, "message": "Protocole validé"}
            else:
                return {"success": False, "message": "Protocole non trouvé"}
                
        except Exception as e:
            print(f"❌ Erreur: {e}")
            return {"success": False, "message": f"Erreur: {str(e)}"}

# Instance globale
protocol_service = ProtocolService()