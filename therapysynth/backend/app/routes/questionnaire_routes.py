# app/routes/questionnaire_routes.py - VERSION CORRIGÉE
from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from typing import Dict, List, Any
from pydantic import BaseModel
from datetime import datetime
from bson import ObjectId
from app.dependencies.auth import get_current_user
from app.services.questionnaire_service import questionnaire_service
from app.services.protocol_service import protocol_service
from app.db.database import patient_collection, questionnaire_collection
from app.rag.questionnaire_rag import rag_system

router = APIRouter(
    prefix="/questionnaire",
    tags=["Questionnaire"]
)

# ==================== MODELS ====================

class QuestionnaireSubmission(BaseModel):
    """Modèle pour la soumission de questionnaire"""
    answers: List[Dict[str, Any]]

class AnswerItem(BaseModel):
    """Un item de réponse de questionnaire"""
    id: int
    text: str
    answer: int

# ==================== ROUTES ====================

@router.get("/me")
async def get_patient_questionnaire(
    current_user: Dict = Depends(get_current_user)
):
    """
    Récupère un questionnaire personnalisé pour le patient connecté
    """
    try:
        if current_user.get("role") != "patient":
            raise HTTPException(status_code=403, detail="Accès réservé aux patients")
        
        patient_id = current_user.get("sub")
        if not patient_id:
            raise HTTPException(status_code=400, detail="ID patient manquant")
        
        # Récupérer le patient
        patient = await patient_collection.find_one({"_id": ObjectId(patient_id)})
        if not patient:
            raise HTTPException(status_code=404, detail="Patient non trouvé")
        
        # Récupérer les symptômes
        symptoms = patient.get("symptoms", [])
        if isinstance(symptoms, str):
            if ", " in symptoms:
                symptoms = [s.strip() for s in symptoms.split(", ")]
            elif "," in symptoms:
                symptoms = [s.strip() for s in symptoms.split(",")]
            else:
                symptoms = [symptoms]
        
        # Générer le questionnaire
        questionnaire = questionnaire_service.generate_questionnaire_for_patient(symptoms)
        
        # Ajouter des métadonnées
        questionnaire["patient_id"] = patient_id
        questionnaire["patient_name"] = patient.get("full_name", "Patient")
        questionnaire["generated_at"] = datetime.utcnow().isoformat()
        
        print(f"📄 Questionnaire généré pour patient {patient_id}: {questionnaire.get('type')}")
        
        return questionnaire
        
    except Exception as e:
        print(f"❌ Erreur génération questionnaire: {e}")
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.post("/submit")
async def submit_questionnaire_responses(
    answers: List[Dict[str, Any]],
    current_user: Dict = Depends(get_current_user)
):
    """
    Soumet les réponses du questionnaire et génère automatiquement un protocole
    VERSION CORRIGÉE - utilise questionnaire_service.submit_questionnaire()
    """
    try:
        print(f"📥 SOU MISSION QUESTIONNAIRE POUR PATIENT: {current_user['sub']}")
        print(f"   📋 Nombre de réponses: {len(answers)}")
        
        if current_user.get("role") != "patient":
            raise HTTPException(status_code=403, detail="Accès réservé aux patients")
        
        # ⭐⭐ CORRECTION: Utiliser la méthode du service
        result = await questionnaire_service.submit_questionnaire(
            patient_id=current_user["sub"],
            answers=answers
        )
        
        if result.get("success"):
            print(f"✅ Questionnaire soumis avec succès!")
            print(f"   📊 Score: {result.get('score')}")
            print(f"   🆔 Protocole ID: {result.get('protocol_id')}")
            
            # Format plus propre pour la réponse
            formatted_result = {
                "success": True,
                "message": result.get("message"),
                "data": {
                    "questionnaire_id": result.get("questionnaire_id"),
                    "protocol_id": result.get("protocol_id"),
                    "score": result.get("score"),
                    "severity": result.get("severity"),
                    "questionnaire_type": result.get("questionnaire_type"),
                    "timestamp": datetime.utcnow().isoformat()
                },
                "next_steps": {
                    "patient": "Votre médecin va examiner votre protocole",
                    "doctor": "Un nouveau protocole est en attente de validation"
                }
            }
            
            return formatted_result
        else:
            print(f"❌ Erreur soumission: {result.get('message')}")
            raise HTTPException(
                status_code=400, 
                detail=result.get("message", "Erreur lors de la soumission")
            )
            
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ ERREUR CRITIQUE soumission: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.get("/history")
async def get_questionnaire_history(
    current_user: Dict = Depends(get_current_user)
):
    """
    Récupère l'historique des questionnaires du patient depuis MongoDB
    """
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    try:
        patient_id = current_user["sub"]
        
        # Récupérer l'historique depuis MongoDB
        cursor = questionnaire_collection.find({"patient_id": patient_id})
        cursor.sort("created_at", -1).limit(10)
        
        history = []
        async for questionnaire in cursor:
            history.append({
                "id": str(questionnaire.get("_id")),
                "date": questionnaire.get("created_at").isoformat() if isinstance(questionnaire.get("created_at"), datetime) else questionnaire.get("created_at"),
                "type": questionnaire.get("questionnaire_type", "PHQ-9"),
                "score": questionnaire.get("total_score", 0),
                "question_count": len(questionnaire.get("questions", []))
            })
        
        return {
            "patient_id": patient_id,
            "count": len(history),
            "history": history
        }
        
    except Exception as e:
        print(f"❌ Erreur récupération historique: {e}")
        return {
            "patient_id": current_user["sub"],
            "count": 0,
            "history": [],
            "message": "Système d'historique en développement"
        }

# ==================== ROUTES DE TEST ET DEBUG ====================

@router.post("/test")
async def test_questionnaire_generation(
    symptoms_data: Dict[str, Any]
):
    """
    Teste la génération de questionnaire avec des symptômes
    """
    try:
        symptoms = symptoms_data.get("symptoms", [])
        
        if not symptoms:
            raise HTTPException(status_code=400, detail="Symptômes requis")
        
        questionnaire = questionnaire_service.generate_questionnaire_for_patient(symptoms)
        
        return {
            "symptoms": symptoms,
            "questionnaire": questionnaire,
            "type_recommended": questionnaire.get("type", "PHQ-9"),
            "rag_used": questionnaire.get("rag_based", False)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.post("/debug/create-protocol")
async def debug_create_protocol(
    patient_id: str,
    score: int = 16,
    current_user: Dict = Depends(get_current_user)
):
    """
    Route de debug pour créer un protocole de test
    (Accès limité au développement)
    """
    try:
        print(f"🧪 DEBUG: Création protocole test pour patient {patient_id}")
        
        # Récupérer le patient
        patient = await patient_collection.find_one({"_id": ObjectId(patient_id)})
        if not patient:
            return {"success": False, "message": f"Patient {patient_id} non trouvé"}
        
        doctor_id = patient.get("doctor_id")
        patient_name = patient.get("full_name", "Patient")
        
        print(f"   👤 Patient: {patient_name}")
        print(f"   👨‍⚕️ Doctor ID: {doctor_id}")
        
        # Données questionnaire fictives
        questionnaire_data = {
            "total_score": score,
            "questions": [
                {"id": 1, "text": "Q1", "answer": 2},
                {"id": 2, "text": "Q2", "answer": 2},
                {"id": 3, "text": "Q3", "answer": 1},
                {"id": 4, "text": "Q4", "answer": 2},
                {"id": 5, "text": "Q5", "answer": 1},
                {"id": 6, "text": "Q6", "answer": 2},
                {"id": 7, "text": "Q7", "answer": 1},
                {"id": 8, "text": "Q8", "answer": 1},
                {"id": 9, "text": "Q9", "answer": 0}
            ],
            "questionnaire_type": "PHQ-9",
            "_id": ObjectId()
        }
        
        # Créer le protocole
        protocol = await protocol_service.create_protocol_from_questionnaire(
            patient_id=patient_id,
            questionnaire_data=questionnaire_data
        )
        
        return {
            "success": True,
            "message": "Protocole test créé",
            "patient": {
                "id": patient_id,
                "name": patient_name,
                "doctor_id": str(doctor_id) if doctor_id else None
            },
            "protocol": {
                "id": protocol.get("id"),
                "status": protocol.get("status"),
                "doctor_id": protocol.get("doctor_id"),
                "title": protocol.get("title"),
                "score": protocol.get("score")
            },
            "test_score": score
        }
        
    except Exception as e:
        print(f"❌ Erreur debug: {e}")
        import traceback
        traceback.print_exc()
        return {"success": False, "error": str(e)}

@router.get("/stats/{patient_id}")
async def get_patient_questionnaire_stats(
    patient_id: str,
    current_user: Dict = Depends(get_current_user)
):
    """
    Récupère les statistiques des questionnaires d'un patient
    (Accès médecin ou patient lui-même)
    """
    try:
        # Vérification des permissions
        if current_user.get("role") == "patient" and current_user["sub"] != patient_id:
            raise HTTPException(status_code=403, detail="Accès non autorisé")
        
        # Récupérer tous les questionnaires du patient
        cursor = questionnaire_collection.find({"patient_id": patient_id})
        
        questionnaires = []
        async for q in cursor:
            questionnaires.append(q)
        
        if not questionnaires:
            return {
                "patient_id": patient_id,
                "questionnaire_count": 0,
                "average_score": 0,
                "trend": "stable"
            }
        
        # Calculer les statistiques
        scores = [q.get("total_score", 0) for q in questionnaires]
        types = [q.get("questionnaire_type", "unknown") for q in questionnaires]
        
        # Trouver le type le plus fréquent
        from collections import Counter
        most_common_type = Counter(types).most_common(1)[0][0] if types else "unknown"
        
        # Calculer la tendance
        if len(questionnaires) >= 2:
            recent_score = questionnaires[0].get("total_score", 0)
            older_score = questionnaires[-1].get("total_score", 0)
            if recent_score < older_score:
                trend = "amélioration"
            elif recent_score > older_score:
                trend = "aggravation"
            else:
                trend = "stable"
        else:
            trend = "insuffisant de données"
        
        return {
            "patient_id": patient_id,
            "questionnaire_count": len(questionnaires),
            "average_score": sum(scores) / len(scores) if scores else 0,
            "highest_score": max(scores) if scores else 0,
            "lowest_score": min(scores) if scores else 0,
            "most_common_type": most_common_type,
            "trend": trend,
            "last_submission": questionnaires[0].get("created_at").isoformat() if isinstance(questionnaires[0].get("created_at"), datetime) else None
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")