# app/services/notification_service.py
import asyncio
from datetime import datetime, timedelta
from typing import Dict, List, Optional, Any
from bson import ObjectId

from app.db.database import notification_collection, patient_collection, doctor_collection
from app.models.protocol import RejectionNotification, ProtocolRejection, RejectionReason

class NotificationService:
    """Service de gestion des notifications"""
    
    async def send_rejection_notification(
        self,
        patient_id: str,
        protocol_id: str,
        rejection_data: ProtocolRejection,
        doctor_name: str
    ) -> bool:
        """
        Envoie une notification de rejet au patient
        """
        try:
            # Récupérer le patient
            patient = await patient_collection.find_one({"_id": ObjectId(patient_id)})
            if not patient:
                print(f"❌ Patient {patient_id} non trouvé")
                return False
            
            patient_name = patient.get("full_name", "Patient")
            
            # Construire le message selon la raison
            messages = {
                RejectionReason.INSUFFICIENT_DATA: {
                    "title": "Besoin d'informations supplémentaires",
                    "message": f"Bonjour {patient_name}, votre médecin {doctor_name} a examiné votre cas mais a besoin de plus d'informations pour établir un protocole adapté."
                },
                RejectionReason.NEEDS_MORE_EVALUATION: {
                    "title": "Évaluation complémentaire nécessaire",
                    "message": f"Bonjour {patient_name}, le Dr {doctor_name} recommande une évaluation plus approfondie de votre situation avant de proposer un protocole."
                },
                RejectionReason.COMPLEX_CASE: {
                    "title": "Cas nécessitant une attention particulière",
                    "message": f"Bonjour {patient_name}, le Dr {doctor_name} a identifié que votre cas nécessite une approche spécifique qui sera discutée lors de votre prochaine consultation."
                },
                RejectionReason.NEEDS_SPECIALIZED_ATTENTION: {
                    "title": "Orientation vers un spécialiste",
                    "message": f"Bonjour {patient_name}, le Dr {doctor_name} estime que votre situation nécessite l'avis d'un spécialiste."
                },
                RejectionReason.TECHNICAL_ERROR: {
                    "title": "Erreur technique",
                    "message": f"Bonjour {patient_name}, une erreur technique est survenue lors de la génération de votre protocole. Le Dr {doctor_name} vous invite à réessayer."
                },
                RejectionReason.OTHER: {
                    "title": "Protocole non validé",
                    "message": f"Bonjour {patient_name}, le Dr {doctor_name} n'a pas validé le protocole généré pour votre cas."
                }
            }
            
            # Message par défaut
            message_info = messages.get(
                rejection_data.reason,
                messages[RejectionReason.OTHER]
            )
            
            # Ajouter les recommandations
            recommendations_text = ""
            if rejection_data.recommendations:
                recommendations_text = "\n\nRecommandations :\n• " + "\n• ".join(rejection_data.recommendations)
            
            # Ajouter la date de reprise
            retry_info = ""
            if rejection_data.suggested_retry_days > 0:
                retry_date = datetime.utcnow() + timedelta(days=rejection_data.suggested_retry_days)
                retry_info = f"\n\n📅 Vous pourrez refaire le questionnaire à partir du {retry_date.strftime('%d/%m/%Y')}."
            
            # Message final
            full_message = (
                f"{message_info['message']}\n\n"
                f"💡 Raison : {rejection_data.detailed_reason or rejection_data.reason.value}\n"
                f"{recommendations_text}"
                f"{retry_info}\n\n"
                f"Pour toute question, contactez directement votre médecin."
            )
            
            # Créer la notification
            notification = RejectionNotification(
                recipient_id=patient_id,
                title=message_info['title'],
                message=full_message,
                metadata={
                    "protocol_id": protocol_id,
                    "rejection_reason": rejection_data.reason.value,
                    "doctor_name": doctor_name,
                    "doctor_notes": rejection_data.doctor_notes,
                    "suggested_retry_days": rejection_data.suggested_retry_days,
                    "can_retry_date": (datetime.utcnow() + timedelta(days=rejection_data.suggested_retry_days)).isoformat()
                }
            )
            
            # Insérer dans la base de données
            result = await notification_collection.insert_one(notification.dict())
            
            print(f"✅ Notification de rejet envoyée à {patient_name}")
            return True
            
        except Exception as e:
            print(f"❌ Erreur envoi notification rejet: {e}")
            return False
    
    async def send_protocol_validated_notification(
        self,
        patient_id: str,
        protocol_id: str,
        protocol_title: str,
        doctor_name: str
    ) -> bool:
        """Notification pour protocole validé"""
        try:
            notification = {
                "recipient_id": patient_id,
                "recipient_type": "patient",
                "type": "protocol_validated",
                "title": "🎉 Protocole validé !",
                "message": f"Bonjour, le Dr {doctor_name} a validé votre protocole '{protocol_title}'. Vous pouvez maintenant commencer votre suivi.",
                "metadata": {
                    "protocol_id": protocol_id,
                    "protocol_title": protocol_title,
                    "doctor_name": doctor_name
                },
                "read": False,
                "created_at": datetime.utcnow()
            }
            
            await notification_collection.insert_one(notification)
            return True
            
        except Exception as e:
            print(f"❌ Erreur notification validation: {e}")
            return False
    
    async def get_patient_notifications(
        self,
        patient_id: str,
        limit: int = 20,
        unread_only: bool = False
    ) -> List[Dict]:
        """Récupère les notifications d'un patient"""
        try:
            query = {"recipient_id": patient_id, "recipient_type": "patient"}
            if unread_only:
                query["read"] = False
            
            cursor = notification_collection.find(query).sort("created_at", -1).limit(limit)
            notifications = await cursor.to_list(length=limit)
            
            # Formater les notifications
            formatted = []
            for notif in notifications:
                notif_dict = dict(notif)
                notif_dict["id"] = str(notif_dict["_id"])
                del notif_dict["_id"]
                formatted.append(notif_dict)
            
            return formatted
            
        except Exception as e:
            print(f"❌ Erreur récupération notifications: {e}")
            return []
    
    async def mark_notification_as_read(self, notification_id: str) -> bool:
        """Marque une notification comme lue"""
        try:
            result = await notification_collection.update_one(
                {"_id": ObjectId(notification_id)},
                {"$set": {"read": True, "read_at": datetime.utcnow()}}
            )
            return result.modified_count > 0
        except Exception as e:
            print(f"❌ Erreur marquer notification comme lue: {e}")
            return False

# Instance globale
notification_service = NotificationService()