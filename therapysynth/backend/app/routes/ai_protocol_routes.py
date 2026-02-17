from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from typing import Dict, List
from app.dependencies.auth import get_current_user
from app.services.protocol_service import protocol_service
from app.services.ai_protocol_generator import ai_protocol_generator
from bson import ObjectId
import json

router = APIRouter(
    prefix="/ai/protocols",
    tags=["AI Protocols"]
)

@router.post("/generate")
async def generate_ai_protocol(
    data: Dict,
    current_user: Dict = Depends(get_current_user)
):
    """
    Génère un protocole avec IA (pour médecin)
    """
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    try:
        patient_id = data.get("patient_id")
        questionnaire_data = data.get("questionnaire_data", {})
        
        if not patient_id:
            raise HTTPException(status_code=400, detail="patient_id requis")
        
        protocol = await protocol_service.generate_ai_protocol(patient_id, questionnaire_data)
        
        return {
            "success": True,
            "protocol": protocol,
            "message": "Protocole généré avec IA"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur génération IA: {str(e)}")

@router.post("/{protocol_id}/ai-validate")
async def ai_validate_protocol(
    protocol_id: str,
    data: Dict,
    current_user: Dict = Depends(get_current_user)
):
    """
    Valide un protocole avec assistance IA
    """
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    try:
        feedback = data.get("feedback", "")
        
        result = await protocol_service.validate_protocol_with_ai(
            protocol_id=protocol_id,
            doctor_id=current_user["sub"],
            feedback=feedback
        )
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur validation IA: {str(e)}")

@router.post("/test-generation")
async def test_ai_generation(
    test_data: Dict,
    current_user: Dict = Depends(get_current_user)
):
    """
    Teste la génération IA (pour développement)
    """
    # Autoriser patients et médecins pour les tests
    try:
        patient_info = {
            "full_name": test_data.get("patient_name", "Test Patient"),
            "age": test_data.get("age", 30),
            "symptoms": test_data.get("symptoms", ["tristesse", "fatigue"]),
            "_id": "test_id"
        }
        
        questionnaire_results = {
            "type": test_data.get("questionnaire_type", "PHQ-9"),
            "answers": test_data.get("answers", {"1": 2, "2": 3}),
            "score": test_data.get("score", 11),
            "severity": test_data.get("severity", "modéré")
        }
        
        protocol = await ai_protocol_generator.generate_personalized_protocol(
            patient_info=patient_info,
            questionnaire_results=questionnaire_results,
            severity=questionnaire_results["severity"],
            score=questionnaire_results["score"]
        )
        
        return {
            "test": True,
            "protocol": protocol,
            "prompt_used": "Généré pour test"
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur test IA: {str(e)}")