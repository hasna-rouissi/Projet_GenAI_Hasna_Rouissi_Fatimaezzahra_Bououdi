# backend/app/api/notifications.py - Créez ce fichier s'il n'existe pas
from fastapi import APIRouter

router = APIRouter()

@router.get("/me")
async def get_patient_notifications():
    return {
        "notifications": [],
        "unread_count": 0,
        "total_count": 0,
        "message": "Système de notifications en développement"
    }

@router.get("/doctors/me")
async def get_doctor_notifications():
    return {
        "notifications": [],
        "unread_count": 0,
        "total_count": 0,
        "message": "Notifications médecin bientôt disponibles"
    }

@router.get("/test")
async def test_notifications():
    return {
        "success": True,
        "message": "Endpoint notifications fonctionnel"
    }