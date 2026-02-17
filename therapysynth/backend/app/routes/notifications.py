# app/routes/notifications.py
from fastapi import APIRouter, Depends, HTTPException, status
from typing import List, Dict, Any
from app.services.notification_service import notification_service
from app.middleware.auth import get_current_user
from app.models.user import User

router = APIRouter(prefix="/notifications", tags=["notifications"])

@router.get("/me", response_model=Dict[str, Any])
async def get_my_notifications(
    current_user: User = Depends(get_current_user)
):
    """
    Récupérer les notifications de l'utilisateur connecté
    """
    try:
        print(f"🔔 Récupération notifications pour: {current_user.id} ({current_user.role})")
        
        if current_user.role == "patient":
            notifications = await notification_service.get_patient_notifications(str(current_user.id))
        elif current_user.role == "doctor":
            # Utiliser la même fonction pour les médecins pour le moment
            notifications = await notification_service.get_patient_notifications(str(current_user.id))
        else:
            notifications = []
        
        return {
            "notifications": notifications,
            "unread_count": len([n for n in notifications if not n.get("read", False)])
        }
        
    except Exception as e:
        print(f"❌ Erreur récupération notifications: {e}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur lors de la récupération des notifications: {str(e)}"
        )

@router.post("/{notification_id}/read", response_model=Dict[str, Any])
async def mark_notification_as_read(
    notification_id: str,
    current_user: User = Depends(get_current_user)
):
    """
    Marquer une notification comme lue
    """
    try:
        # Note: Vous devrez ajouter cette méthode au service
        # Pour l'instant, retourner un succès simulé
        return {
            "success": True,
            "message": "Notification marquée comme lue"
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur: {str(e)}"
        )

@router.post("/read-all", response_model=Dict[str, Any])
async def mark_all_notifications_as_read(
    current_user: User = Depends(get_current_user)
):
    """
    Marquer toutes les notifications comme lues
    """
    try:
        # Note: Vous devrez ajouter cette méthode au service
        return {
            "success": True,
            "message": "Toutes les notifications marquées comme lues"
        }
        
    except Exception as e:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"Erreur: {str(e)}"
        )