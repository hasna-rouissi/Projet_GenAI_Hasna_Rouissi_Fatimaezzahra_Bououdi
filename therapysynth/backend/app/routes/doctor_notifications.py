# app/routes/doctor_notifications.py
from fastapi import APIRouter, Depends, HTTPException, status
from app.services.notification_service import notification_service
from app.middleware.auth import get_current_user
from app.models.user import User

router = APIRouter(prefix="/doctors/notifications", tags=["doctors notifications"])

@router.get("/")
async def get_doctor_notifications(
    current_user: User = Depends(get_current_user)
):
    """
    Récupérer les notifications spécifiques aux médecins
    """
    try:
        # Vérifier que l'utilisateur est un médecin
        if current_user.role != "doctor":
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Accès réservé aux médecins"
            )
        
        # Pour l'instant, utiliser le même service
        notifications = await notification_service.get_patient_notifications(str(current_user.id))
        
        # Filtrer pour ne garder que les notifications pertinentes pour les médecins
        doctor_notifications = [
            n for n in notifications 
            if n.get("type") in ["new_protocol", "protocol_validated", "patient_message"]
        ]
        
        return {
            "notifications": doctor_notifications,
            "unread_count": len([n for n in doctor_notifications if not n.get("read", False)])
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur: {str(e)}"
        )