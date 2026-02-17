# app/services/rejection_service.py
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from bson import ObjectId

from app.db.database import (
    protocol_collection, 
    patient_collection, 
    doctor_collection,
    rejection_collection,
    get_database
)
from app.models.protocol import ProtocolRejectRequest, ProtocolRejection, RejectionReason
from app.services.notification_service import notification_service

class RejectionService:
    """Service de gestion des rejets de protocoles"""
    
    async def reject_protocol(
        self,
        protocol_id: str,
        doctor_id: str,
        rejection_request: ProtocolRejectRequest
    ) -> Dict[str, Any]:
        """
        Rejette un protocole et notifie le patient
        """
        print(f"🚫 Début du processus de rejet pour le protocole {protocol_id}")
        
        try:
            # 1. Récupérer le protocole
            protocol = await protocol_collection.find_one({"_id": ObjectId(protocol_id)})
            if not protocol:
                print(f"❌ Protocole {protocol_id} non trouvé")
                raise ValueError(f"Protocole {protocol_id} non trouvé")
            
            print(f"📋 Protocole trouvé: {protocol.get('title', 'Sans titre')}")
            
            # 2. Vérifier les autorisations
            if protocol.get("doctor_id") != doctor_id:
                print(f"❌ Médecin non autorisé: {doctor_id} != {protocol.get('doctor_id')}")
                raise ValueError("Médecin non autorisé à rejeter ce protocole")
            
            # 3. Vérifier que le protocole est en attente
            if protocol.get("status") != "pending":
                raise ValueError(f"Le protocole doit être en attente (status: {protocol.get('status')})")
            
            # 4. Créer l'enregistrement de rejet
            rejection_record = ProtocolRejection(
                protocol_id=protocol_id,
                doctor_id=doctor_id,
                reason=rejection_request.reason,
                detailed_reason=rejection_request.detailed_reason,
                recommendations=rejection_request.recommendations,
                doctor_notes=rejection_request.doctor_notes,
                suggested_retry_days=rejection_request.suggested_retry_days
            )
            
            # 5. Mettre à jour le protocole
            update_data = {
                "status": "rejected",
                "rejected_at": datetime.utcnow(),
                "rejection_reason": rejection_record.reason.value,
                "rejection_details": {
                    "detailed_reason": rejection_record.detailed_reason,
                    "doctor_notes": rejection_record.doctor_notes,
                    "recommendations": rejection_record.recommendations
                },
                "doctor_notes": rejection_record.doctor_notes,
                "requires_retry": True,
                "retry_suggested_date": datetime.utcnow() + timedelta(days=rejection_record.suggested_retry_days),
                "can_retry_now": False,
                "updated_at": datetime.utcnow()
            }
            
            # 6. Exécuter les opérations de base de données
            db = await get_database()
            
            async with await db.client.start_session() as session:
                async with session.start_transaction():
                    # Mettre à jour le protocole
                    update_result = await protocol_collection.update_one(
                        {"_id": ObjectId(protocol_id)},
                        {"$set": update_data},
                        session=session
                    )
                    
                    if update_result.modified_count == 0:
                        raise ValueError("Échec de la mise à jour du protocole")
                    
                    # Insérer l'enregistrement de rejet
                    rejection_result = await rejection_collection.insert_one(
                        rejection_record.dict(),
                        session=session
                    )
                    
                    # Récupérer les informations du médecin
                    doctor = await doctor_collection.find_one(
                        {"_id": ObjectId(doctor_id)},
                        session=session
                    )
                    doctor_name = doctor.get("full_name", "Médecin") if doctor else "Médecin"
                    
                    # Envoyer la notification
                    notification_sent = await notification_service.send_rejection_notification(
                        patient_id=protocol["patient_id"],
                        protocol_id=protocol_id,
                        rejection_data=rejection_record,
                        doctor_name=doctor_name
                    )
                    
                    # Mettre à jour le patient
                    retry_date = datetime.utcnow() + timedelta(days=rejection_record.suggested_retry_days)
                    await patient_collection.update_one(
                        {"_id": ObjectId(protocol["patient_id"])},
                        {
                            "$set": {
                                "last_protocol_rejection": {
                                    "protocol_id": protocol_id,
                                    "reason": rejection_record.reason.value,
                                    "date": datetime.utcnow(),
                                    "can_retry_after": retry_date
                                },
                                "updated_at": datetime.utcnow()
                            },
                            "$push": {
                                "protocol_history": {
                                    "protocol_id": protocol_id,
                                    "action": "rejected",
                                    "date": datetime.utcnow(),
                                    "by": doctor_id,
                                    "reason": rejection_record.reason.value
                                }
                            }
                        },
                        session=session
                    )
            
            print(f"✅ Protocole {protocol_id} rejeté avec succès")
            
            return {
                "success": True,
                "message": "Protocole rejeté avec succès",
                "protocol_id": protocol_id,
                "rejection_id": str(rejection_result.inserted_id),
                "patient_notified": notification_sent,
                "patient_id": protocol["patient_id"],
                "next_recommendation": f"Patient invité à refaire le questionnaire dans {rejection_record.suggested_retry_days} jours",
                "retry_date": retry_date.isoformat(),
                "status": "rejected"
            }
            
        except Exception as e:
            print(f"❌ Erreur lors du rejet du protocole: {str(e)}")
            import traceback
            traceback.print_exc()
            raise
    
    async def get_rejection_history(
        self,
        doctor_id: Optional[str] = None,
        patient_id: Optional[str] = None,
        limit: int = 50
    ) -> List[Dict[str, Any]]:
        """Récupère l'historique des rejets"""
        try:
            query = {}
            if doctor_id:
                query["doctor_id"] = doctor_id
            if patient_id:
                # Récupérer les protocoles du patient
                protocols_cursor = protocol_collection.find({"patient_id": patient_id})
                protocols = await protocols_cursor.to_list(length=100)
                protocol_ids = [str(p["_id"]) for p in protocols]
                query["protocol_id"] = {"$in": protocol_ids}
            
            cursor = rejection_collection.find(query).sort("created_at", -1).limit(limit)
            rejections = await cursor.to_list(length=limit)
            
            # Enrichir les données
            enriched_rejections = []
            for rejection in rejections:
                rejection_dict = dict(rejection)
                rejection_dict["id"] = str(rejection_dict["_id"])
                del rejection_dict["_id"]
                
                # Récupérer les infos du protocole
                protocol = await protocol_collection.find_one(
                    {"_id": ObjectId(rejection_dict["protocol_id"])}
                )
                if protocol:
                    rejection_dict["protocol_title"] = protocol.get("title", "Sans titre")
                    rejection_dict["patient_name"] = protocol.get("patient_name", "Patient")
                    rejection_dict["score"] = protocol.get("score", 0)
                    rejection_dict["severity"] = protocol.get("severity", "Inconnue")
                
                # Récupérer les infos du médecin
                doctor = await doctor_collection.find_one(
                    {"_id": ObjectId(rejection_dict["doctor_id"])}
                )
                if doctor:
                    rejection_dict["doctor_name"] = doctor.get("full_name", "Médecin")
                
                enriched_rejections.append(rejection_dict)
            
            return enriched_rejections
            
        except Exception as e:
            print(f"❌ Erreur récupération historique rejets: {e}")
            return []
    
    async def can_patient_retry_questionnaire(
        self,
        patient_id: str,
        protocol_id: str
    ) -> Dict[str, Any]:
        """
        Vérifie si un patient peut refaire le questionnaire
        après un rejet
        """
        try:
            # Récupérer le protocole rejeté
            protocol = await protocol_collection.find_one({
                "_id": ObjectId(protocol_id),
                "patient_id": patient_id,
                "status": "rejected"
            })
            
            if not protocol:
                return {
                    "can_retry": False,
                    "reason": "Protocole non trouvé ou non rejeté"
                }
            
            # Vérifier la date de reprise
            retry_date = protocol.get("retry_suggested_date")
            now = datetime.utcnow()
            
            if retry_date and isinstance(retry_date, datetime):
                can_retry = now >= retry_date
                remaining_days = (retry_date - now).days if not can_retry else 0
                
                return {
                    "can_retry": can_retry,
                    "retry_date": retry_date.isoformat(),
                    "remaining_days": max(0, remaining_days),
                    "protocol_title": protocol.get("title", "Protocole rejeté"),
                    "rejection_reason": protocol.get("rejection_reason", "Non spécifié")
                }
            else:
                # Pas de date spécifiée, peut retenter immédiatement
                return {
                    "can_retry": True,
                    "retry_date": now.isoformat(),
                    "remaining_days": 0,
                    "protocol_title": protocol.get("title", "Protocole rejeté"),
                    "rejection_reason": protocol.get("rejection_reason", "Non spécifié")
                }
                
        except Exception as e:
            print(f"❌ Erreur vérification reprise: {e}")
            return {"can_retry": False, "reason": str(e)}
    
    async def get_rejection_statistics(
        self,
        doctor_id: str,
        days: int = 30
    ) -> Dict[str, Any]:
        """Récupère les statistiques de rejet pour un médecin"""
        try:
            start_date = datetime.utcnow() - timedelta(days=days)
            
            # Compter les rejets par raison
            pipeline = [
                {
                    "$match": {
                        "doctor_id": doctor_id,
                        "created_at": {"$gte": start_date}
                    }
                },
                {
                    "$group": {
                        "_id": "$reason",
                        "count": {"$sum": 1}
                    }
                },
                {
                    "$sort": {"count": -1}
                }
            ]
            
            cursor = rejection_collection.aggregate(pipeline)
            reasons_stats = await cursor.to_list(length=10)
            
            # Compter les rejets par patient
            patient_pipeline = [
                {
                    "$match": {
                        "doctor_id": doctor_id,
                        "created_at": {"$gte": start_date}
                    }
                },
                {
                    "$lookup": {
                        "from": "protocols",
                        "localField": "protocol_id",
                        "foreignField": "_id",
                        "as": "protocol"
                    }
                },
                {
                    "$unwind": "$protocol"
                },
                {
                    "$group": {
                        "_id": "$protocol.patient_id",
                        "patient_name": {"$first": "$protocol.patient_name"},
                        "rejections_count": {"$sum": 1},
                        "last_rejection": {"$max": "$created_at"}
                    }
                },
                {
                    "$sort": {"rejections_count": -1}
                },
                {
                    "$limit": 10
                }
            ]
            
            patient_cursor = rejection_collection.aggregate(patient_pipeline)
            patients_stats = await patient_cursor.to_list(length=10)
            
            # Statistiques générales
            total_rejections = await rejection_collection.count_documents({
                "doctor_id": doctor_id,
                "created_at": {"$gte": start_date}
            })
            
            return {
                "total_rejections": total_rejections,
                "rejection_reasons": reasons_stats,
                "patients_with_rejections": patients_stats,
                "period_days": days,
                "period_start": start_date.isoformat()
            }
            
        except Exception as e:
            print(f"❌ Erreur statistiques rejets: {e}")
            return {"error": str(e)}

# Instance globale
rejection_service = RejectionService()