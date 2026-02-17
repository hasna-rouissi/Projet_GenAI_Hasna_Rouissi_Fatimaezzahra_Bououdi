from fastapi import APIRouter, HTTPException
from app.schemas.doctor_schema import DoctorLogin
from app.db.database import db

router = APIRouter(prefix="/doctor", tags=["Doctor"])

doctor_collection = db["doctors"]
protocol_collection = db["protocols"]

@router.post("/login")
async def doctor_login(data: DoctorLogin):
    doctor = await doctor_collection.find_one({
        "email": data.email,
        "password": data.password
    })

    if not doctor:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    return {"doctor_id": str(doctor["_id"])}
from fastapi import APIRouter, Depends, HTTPException
from typing import List, Dict
from app.dependencies.auth import get_current_user
from app.db.database import protocol_collection, patient_collection
from bson import ObjectId
from datetime import datetime

router = APIRouter(
    prefix="/doctor/protocols",
    tags=["Doctor Protocols"]
)

@router.get("/pending")
async def get_pending_protocols(
    current_user: Dict = Depends(get_current_user)
):
    """
    Récupère les protocoles en attente de validation
    """
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    # Protocoles fictifs en attente
    return [
        {
            "id": "proto_20241222_125500",
            "patient_id": "694890836848d7bee7050ac2",
            "patient_name": "Marie Dubois",
            "doctor_id": current_user["sub"],
            "doctor_name": "Dr. Smith",
            "title": "Protocole Dépression - Modéré",
            "description": "Score PHQ-9: 11, Sévérité: modéré",
            "status": "pending",
            "severity": "modéré",
            "score": 11,
            "questionnaire_type": "PHQ-9",
            "created_at": "2024-12-22T12:55:00Z",
            "content": {
                "generated_by": "ai",
                "modules": [
                    {
                        "week": 1,
                        "title": "Psychoéducation sur la dépression",
                        "activities": [
                            "Journal des pensées quotidien",
                            "Lecture: Comprendre la dépression"
                        ]
                    },
                    {
                        "week": 2,
                        "title": "Activation comportementale",
                        "activities": [
                            "Planifier des activités plaisantes",
                            "Sortie sociale minimum 1x/semaine"
                        ]
                    }
                ]
            },
            "ai_analysis": {
                "confidence_score": 0.85,
                "key_findings": ["Bonne structure", "Adapté au score"]
            }
        }
    ]

@router.post("/validate")
async def validate_protocol(
    validation_data: Dict,
    current_user: Dict = Depends(get_current_user)
):
    """
    Valide ou rejette un protocole
    """
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    protocol_id = validation_data.get("protocol_id")
    status = validation_data.get("status", "validated")
    feedback = validation_data.get("feedback", "")
    
    # Simulation de validation
    return {
        "success": True,
        "message": f"Protocole {protocol_id} {status}",
        "protocol_id": protocol_id,
        "status": status,
        "feedback": feedback,
        "validated_at": datetime.utcnow().isoformat(),
        "validated_by": current_user["sub"],
        "patient_notified": True
    }

@router.get("/patient/{patient_id}")
async def get_patient_protocols(
    patient_id: str,
    current_user: Dict = Depends(get_current_user)
):
    """
    Récupère tous les protocoles d'un patient spécifique
    """
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    # Simulation
    return [
        {
            "id": "proto_001",
            "patient_id": patient_id,
            "patient_name": "Marie Dubois",
            "title": "Protocole Dépression - Modéré",
            "status": "pending",
            "score": 11,
            "created_at": "2024-12-22T12:00:00Z"
        },
        {
            "id": "proto_002",
            "patient_id": patient_id,
            "patient_name": "Marie Dubois",
            "title": "Protocole Suivi - Léger",
            "status": "completed",
            "score": 6,
            "created_at": "2024-11-15T10:00:00Z",
            "completed_at": "2024-12-01T14:00:00Z"
        }
    ]

@router.post("/generate/{patient_id}")
async def generate_protocol_for_patient(
    patient_id: str,
    questionnaire_data: Dict,
    current_user: Dict = Depends(get_current_user)
):
    """
    Génère un nouveau protocole pour un patient
    """
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    # Simulation de génération
    new_protocol_id = f"proto_{datetime.now().strftime('%Y%m%d_%H%M%S')}"
    
    return {
        "success": True,
        "message": "Protocole généré avec succès",
        "protocol_id": new_protocol_id,
        "patient_id": patient_id,
        "doctor_id": current_user["sub"],
        "title": f"Protocole {questionnaire_data.get('severity', 'Personnalisé')}",
        "status": "pending",
        "generated_at": datetime.utcnow().isoformat(),
        "content_preview": {
            "modules": 4,
            "duration_weeks": 8,
            "techniques": ["TCC", "Mindfulness", "Activation"]
        }
    }

@router.get("/overview")
async def get_doctor_overview(
    current_user: Dict = Depends(get_current_user)
):
    """
    Vue d'ensemble pour le médecin
    """
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    return {
        "doctor_id": current_user["sub"],
        "statistics": {
            "total_patients": 12,
            "active_protocols": 8,
            "pending_validations": 3,
            "completed_this_month": 5
        },
        "recent_activity": [
            {
                "patient": "Marie Dubois",
                "action": "Questionnaire soumis",
                "time": "Il y a 2 heures",
                "score": 11
            },
            {
                "patient": "Jean Dupont",
                "action": "Protocole validé",
                "time": "Hier",
                "protocol": "Anxiété - Léger"
            }
        ]
    }