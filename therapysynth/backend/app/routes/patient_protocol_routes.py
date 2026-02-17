from fastapi import APIRouter, Depends, HTTPException
from typing import List, Dict
from app.dependencies.auth import get_current_user
from app.db.database import protocol_collection, patient_collection
from bson import ObjectId
from datetime import datetime

router = APIRouter(
    prefix="/protocols",
    tags=["Patient Protocols"]
)

@router.get("/me")
async def get_my_protocols(
    current_user: Dict = Depends(get_current_user)
):
    """
    Récupère tous les protocoles du patient connecté
    """
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    # Protocoles fictifs pour la démo
    return [
        {
            "id": "proto_20241222_125500",
            "patient_id": current_user["sub"],
            "patient_name": "Marie Dubois",
            "doctor_name": "Dr. Smith",
            "title": "Protocole Dépression - Modéré",
            "description": "Plan personnalisé basé sur votre score PHQ-9: 11",
            "status": "pending",
            "severity": "modéré",
            "score": 11,
            "created_at": "2024-12-22T12:55:00Z",
            "content": {
                "modules": [
                    {
                        "week": 1,
                        "title": "Psychoéducation",
                        "activities": [
                            "Tenir un journal des pensées",
                            "Lecture sur la dépression"
                        ]
                    },
                    {
                        "week": 2,
                        "title": "Activation comportementale",
                        "activities": [
                            "Planifier 3 activités plaisantes",
                            "Sortie sociale hebdomadaire"
                        ]
                    }
                ]
            }
        }
    ]

@router.get("/me/active")
async def get_active_protocol(
    current_user: Dict = Depends(get_current_user)
):
    """
    Récupère le protocole actif du patient
    """
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    # Chercher un protocole validé
    protocol = await protocol_collection.find_one({
        "patient_id": current_user["sub"],
        "status": {"$in": ["validated", "active"]}
    })
    
    if protocol:
        protocol["id"] = str(protocol["_id"])
        return protocol
    
    # Fallback fictif
    return {
        "id": "proto_active_123",
        "patient_id": current_user["sub"],
        "patient_name": "Marie Dubois",
        "doctor_name": "Dr. Smith",
        "title": "Protocole Actif - Dépression",
        "description": "En cours de suivi",
        "status": "validated",
        "severity": "modéré",
        "score": 11,
        "created_at": datetime.utcnow().isoformat(),
        "started_at": datetime.utcnow().isoformat(),
        "progress": 25,
        "content": {
            "duration_weeks": 8,
            "modules": [
                {
                    "week": 1,
                    "title": "Introduction",
                    "status": "completed",
                    "activities": [
                        {"id": "act1", "title": "Journal pensées", "completed": True},
                        {"id": "act2", "title": "Lecture éducative", "completed": True}
                    ]
                },
                {
                    "week": 2,
                    "title": "Activation",
                    "status": "in_progress",
                    "activities": [
                        {"id": "act3", "title": "Planification activités", "completed": True},
                        {"id": "act4", "title": "Exercice respiration", "completed": False}
                    ]
                }
            ]
        }
    }

@router.post("/me/{protocol_id}/start")
async def start_protocol(
    protocol_id: str,
    current_user: Dict = Depends(get_current_user)
):
    """
    Démarre un protocole validé
    """
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    # Simuler le démarrage
    return {
        "success": True,
        "message": f"Protocole {protocol_id} démarré avec succès",
        "protocol_id": protocol_id,
        "started_at": datetime.utcnow().isoformat(),
        "status": "active"
    }

@router.post("/me/{protocol_id}/complete-activity")
async def complete_activity(
    protocol_id: str,
    activity_data: Dict,
    current_user: Dict = Depends(get_current_user)
):
    """
    Marque une activité comme complétée
    """
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    return {
        "success": True,
        "message": "Activité complétée",
        "protocol_id": protocol_id,
        "activity": activity_data,
        "completed_at": datetime.utcnow().isoformat(),
        "progress_increment": 10
    }

@router.get("/me/{protocol_id}/progress")
async def get_protocol_progress(
    protocol_id: str,
    current_user: Dict = Depends(get_current_user)
):
    """
    Récupère la progression d'un protocole
    """
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    return {
        "protocol_id": protocol_id,
        "patient_id": current_user["sub"],
        "overall_progress": 35,
        "completed_modules": 1,
        "total_modules": 4,
        "completed_activities": 3,
        "total_activities": 12,
        "last_activity": datetime.utcnow().isoformat(),
        "next_deadline": "2024-12-29T00:00:00Z"
    }