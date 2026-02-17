# app/routes/protocol_routes.py - VERSION CORRIGÉE ET ORGANISÉE
from fastapi import APIRouter, Depends, HTTPException, Body, Query 
from typing import List, Dict, Any, Optional
from datetime import datetime
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.rag.questionnaire_rag import rag_system
from app.dependencies.auth import get_current_user, get_current_patient
from app.services.protocol_service import protocol_service
from app.models.protocol import ProtocolUpdate, ActivityCompletion
from app.db.database import protocol_collection, patient_collection, doctor_collection, get_database
import os

router = APIRouter(
    prefix="/protocols",
    tags=["Protocols"]
)

# ==================== UTILITY FUNCTIONS ====================

def format_protocol_for_patient_interface(protocol: Dict[str, Any]) -> Dict[str, Any]:
    """Formate le protocole pour l'interface patient"""
    content = protocol.get("content", {})
    
    formatted = {
        "protocol_id": protocol.get("id"),
        "title": content.get("title", protocol.get("title", "")),
        "description": content.get("description", protocol.get("description", "")),
        "status": protocol.get("status"),
        "severity": protocol.get("severity"),
        "score": protocol.get("score"),
        "duration_weeks": content.get("duration_weeks", protocol.get("duration_weeks", 8)),
        "progress_percentage": protocol.get("progress_percentage", 0),
        "current_week": protocol.get("current_week", 1),
        "created_at": protocol.get("created_at"),
        "validated_at": protocol.get("validated_at"),
        "started_at": protocol.get("started_at"),
        "doctor_name": protocol.get("doctor_name", "Médecin"),
        "modules": []
    }
    
    # Organiser les modules par semaine
    for module in content.get("modules", []):
        formatted_module = {
            "week": module.get("week", 1),
            "title": module.get("title", ""),
            "description": module.get("description", ""),
            "id": module.get("id", f"week_{module.get('week', 1)}"),
            "activities": []
        }
        
        # Formater chaque activité
        for activity in module.get("activities", []):
            checkbox_activity = {
                "id": activity.get("id", ""),
                "checkbox_id": f"check_{activity.get('id', '')}",
                "title": activity.get("title", ""),
                "description": activity.get("description", ""),
                "instructions": activity.get("instructions", activity.get("description", "")),
                "frequency": activity.get("frequency", "quotidien"),
                "duration": f"{activity.get('duration_minutes', 15)} min" if activity.get("duration_minutes") else None,
                "difficulty": activity.get("difficulty_level", "moyen"),
                "completed": activity.get("completed", False),
                "status": activity.get("status", "not_started"),
                "materials": activity.get("materials_needed", []),
                "success_criteria": activity.get("success_criteria", ""),
                "notes": ""
            }
            formatted_module["activities"].append(checkbox_activity)
        
        formatted["modules"].append(formatted_module)
    
    return formatted

def format_protocol_for_doctor_review(protocol: Dict[str, Any]) -> Dict[str, Any]:
    """Formate le protocole pour la revue par le médecin"""
    return {
        "id": protocol.get("id"),
        "patient_id": protocol.get("patient_id"),
        "patient_name": protocol.get("patient_name"),
        "patient_age": protocol.get("patient_age"),
        "patient_symptoms": protocol.get("patient_symptoms", []),
        "doctor_name": protocol.get("doctor_name"),
        "title": protocol.get("title"),
        "description": protocol.get("description"),
        "status": protocol.get("status"),
        "severity": protocol.get("severity"),
        "score": protocol.get("score"),
        "questionnaire_type": protocol.get("questionnaire_type"),
        "duration_weeks": protocol.get("duration_weeks"),
        "total_activities": protocol.get("total_activities"),
        "generated_by": protocol.get("generated_by"),
        "created_at": protocol.get("created_at"),
        "content_preview": {
            "modules_count": len(protocol.get("content", {}).get("modules", [])),
            "total_activities": protocol.get("total_activities", 0),
            "techniques": protocol.get("content", {}).get("therapeutic_techniques", []),
            "objectives": protocol.get("content", {}).get("overall_objectives", [])
        },
        "content": protocol.get("content", {})
    }

def format_protocol_summary_for_patient(protocol: Dict[str, Any]) -> Dict[str, Any]:
    """Formate un résumé du protocole pour le patient"""
    return {
        "id": protocol.get("id"),
        "title": protocol.get("title", "Protocole en attente"),
        "status": protocol.get("status"),
        "severity": protocol.get("severity", "modéré"),
        "score": protocol.get("score", 0),
        "created_at": protocol.get("created_at"),
        "duration_weeks": protocol.get("duration_weeks", 8),
        "doctor_name": protocol.get("doctor_name", "Médecin"),
        "message": {
            "pending": "En attente de validation par votre médecin",
            "validated": "Prêt à démarrer",
            "active": "En cours",
            "completed": "Terminé",
            "rejected": "Rejeté par votre médecin"
        }.get(protocol.get("status", "pending"), "En attente")
    }

# ==================== ENDPOINTS PATIENT ====================

@router.get("/me")
async def get_my_protocols(
    current_user: Dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Récupère les protocoles du patient connecté"""
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    try:
        print(f"📥 Récupération protocoles pour patient: {current_user['sub']}")
        
        cursor = db.protocols.find({
            "patient_id": current_user["sub"],
            "status": {"$in": ["validated", "active", "completed"]}
        }).sort("created_at", -1)
        
        protocols = await cursor.to_list(length=None)
        
        # Formater les protocoles
        formatted_protocols = []
        for protocol in protocols:
            protocol_dict = dict(protocol)
            protocol_dict["id"] = str(protocol_dict["_id"])
            del protocol_dict["_id"]
            
            # Convertir les ObjectId en strings
            for key, value in protocol_dict.items():
                if isinstance(value, ObjectId):
                    protocol_dict[key] = str(value)
            
            formatted_protocols.append(protocol_dict)
        
        return formatted_protocols
        
    except Exception as e:
        print(f"❌ Erreur récupération protocoles: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/me/pending")
async def get_my_pending_protocols(
    current_user: Dict = Depends(get_current_user)
):
    """Récupère les protocoles en attente du patient"""
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    try:
        cursor = protocol_collection.find({
            "patient_id": current_user["sub"],
            "status": "pending"
        }).sort("created_at", -1)
        
        protocols = await cursor.to_list(length=10)
        
        # Formater
        formatted = []
        for protocol in protocols:
            protocol_dict = dict(protocol)
            protocol_dict["id"] = str(protocol_dict["_id"])
            del protocol_dict["_id"]
            formatted.append(format_protocol_summary_for_patient(protocol_dict))
        
        return {
            "success": True,
            "count": len(protocols),
            "protocols": formatted,
            "message": f"Vous avez {len(protocols)} protocole(s) en attente" if protocols else "Aucun protocole en attente"
        }
        
    except Exception as e:
        print(f"❌ Erreur récupération protocoles en attente: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.get("/me/active")
async def get_my_active_protocol(
    current_user: Dict = Depends(get_current_user)
):
    """Récupère le protocole actif du patient"""
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    try:
        protocol = await protocol_collection.find_one({
            "patient_id": current_user["sub"],
            "status": {"$in": ["active", "validated"]}
        })
        
        if not protocol:
            raise HTTPException(
                status_code=404, 
                detail="Aucun protocole actif ou validé."
            )
        
        protocol_formatted = protocol_service._format_protocol_response(protocol)
        protocol_formatted["formatted_for_patient"] = format_protocol_for_patient_interface(protocol_formatted)
        
        return {
            "success": True,
            "protocol": protocol_formatted
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.get("/me/{protocol_id}")
async def get_my_protocol_details(
    protocol_id: str,
    current_user: Dict = Depends(get_current_user)
):
    """Récupère les détails d'un protocole spécifique"""
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    try:
        protocol_doc = await protocol_collection.find_one({"_id": ObjectId(protocol_id)})
        
        if not protocol_doc:
            raise HTTPException(status_code=404, detail="Protocole non trouvé")
        
        if protocol_doc.get("patient_id") != current_user["sub"]:
            raise HTTPException(status_code=403, detail="Accès non autorisé")
        
        if protocol_doc.get("status") not in ["validated", "active", "completed"]:
            raise HTTPException(
                status_code=403, 
                detail=f"Protocole non validé. Statut: {protocol_doc.get('status', 'inconnu')}"
            )
        
        protocol = protocol_service._format_protocol_response(protocol_doc)
        protocol["formatted_for_patient"] = format_protocol_for_patient_interface(protocol)
        
        return {
            "success": True,
            "protocol": protocol
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.post("/me/{protocol_id}/start")
async def start_protocol(
    protocol_id: str,
    current_user: Dict = Depends(get_current_user)
):
    """Démarre un protocole validé"""
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    try:
        protocol = await protocol_collection.find_one({
            "_id": ObjectId(protocol_id),
            "patient_id": current_user["sub"],
            "status": "validated"
        })
        
        if not protocol:
            raise HTTPException(
                status_code=400, 
                detail="Impossible de démarrer ce protocole."
            )
        
        result = await protocol_service.start_protocol(protocol_id, current_user["sub"])
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.post("/me/{protocol_id}/complete-activity")
async def complete_activity(
    protocol_id: str,
    activity_data: dict,
    current_user: Dict = Depends(get_current_user)
):
    """Marque une activité comme complétée"""
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    try:
        protocol = await protocol_collection.find_one({
            "_id": ObjectId(protocol_id),
            "patient_id": current_user["sub"],
            "status": {"$in": ["active", "validated"]}
        })
        
        if not protocol:
            raise HTTPException(
                status_code=400, 
                detail="Impossible de compléter une activité sur ce protocole."
            )
        
        result = await protocol_service.complete_activity(
            protocol_id, 
            current_user["sub"], 
            activity_data.dict()
        )
        
        return {
            "success": True,
            "activity_completed": activity_data.activity_id,
            "progress": result.get("progress", {})
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.get("/me/{protocol_id}/progress")
async def get_protocol_progress(
    protocol_id: str,
    current_user: Dict = Depends(get_current_user)
):
    """Récupère la progression d'un protocole"""
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    try:
        protocol = await protocol_collection.find_one({
            "_id": ObjectId(protocol_id),
            "patient_id": current_user["sub"],
            "status": {"$in": ["validated", "active", "completed"]}
        })
        
        if not protocol:
            raise HTTPException(
                status_code=403, 
                detail="Accès non autorisé"
            )
        
        progress = await protocol_service.get_protocol_progress(protocol_id, current_user["sub"])
        return {
            "success": True,
            "progress": progress
        }
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

# ==================== ENDPOINTS MÉDECIN ====================

@router.get("/doctor/pending")
async def get_doctor_pending_protocols(
    current_user: Dict = Depends(get_current_user)
):
    """Récupère les protocoles en attente pour le médecin"""
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    try:
        doctor_id = current_user.get("sub")
        protocols = await protocol_service.get_doctor_pending_protocols(doctor_id)
        
        formatted_protocols = [format_protocol_for_doctor_review(p) for p in protocols]
        
        return {
            "success": True,
            "doctor_id": doctor_id,
            "count": len(protocols),
            "protocols": formatted_protocols
        }
        
    except Exception as e:
        print(f"❌ Erreur /protocols/doctor/pending: {e}")
        raise HTTPException(status_code=500, detail=f"Erreur serveur: {str(e)}")

@router.get("/doctor/all")
async def get_all_doctor_protocols(
    current_user: Dict = Depends(get_current_user),
    status: Optional[str] = None
):
    """Récupère tous les protocoles des patients d'un médecin"""
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    try:
        patients_cursor = patient_collection.find({
            "doctor_id": ObjectId(current_user["sub"])
        })
        patients = await patients_cursor.to_list(length=100)
        
        if not patients:
            return {
                "success": True,
                "count": 0,
                "protocols": []
            }
        
        patient_ids = [str(p["_id"]) for p in patients]
        
        query = {"patient_id": {"$in": patient_ids}}
        if status:
            query["status"] = status
        
        cursor = protocol_collection.find(query)
        protocols_docs = await cursor.sort("created_at", -1).to_list(length=100)
        
        protocols = [protocol_service._format_protocol_response(p) for p in protocols_docs]
        
        stats = {
            "total": len(protocols),
            "pending": len([p for p in protocols if p.get("status") == "pending"]),
            "validated": len([p for p in protocols if p.get("status") == "validated"]),
            "active": len([p for p in protocols if p.get("status") == "active"]),
            "completed": len([p for p in protocols if p.get("status") == "completed"]),
            "rejected": len([p for p in protocols if p.get("status") == "rejected"])
        }
        
        return {
            "success": True,
            "doctor_id": current_user["sub"],
            "statistics": stats,
            "count": len(protocols),
            "protocols": protocols
        }
        
    except Exception as e:
        print(f"❌ Erreur récupération tous protocoles médecin: {str(e)}")
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.get("/doctor/{protocol_id}")
async def get_protocol_details(
    protocol_id: str,
    current_user: Dict = Depends(get_current_user)
):
    """Récupère les détails d'un protocole spécifique (médecin)"""
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    try:
        protocol = await protocol_service.get_protocol_by_id(protocol_id)
        
        if not protocol:
            raise HTTPException(status_code=404, detail="Protocole non trouvé")
        
        patient = await patient_collection.find_one({
            "_id": ObjectId(protocol["patient_id"]),
            "doctor_id": ObjectId(current_user["sub"])
        })
        
        if not patient:
            raise HTTPException(status_code=403, detail="Accès non autorisé")
        
        protocol["patient_details"] = {
            "full_name": patient.get("full_name"),
            "age": patient.get("age"),
            "email": patient.get("email"),
            "symptoms": patient.get("symptoms", []),
            "registration_date": patient.get("created_at")
        }
        
        protocol["formatted_for_doctor"] = format_protocol_for_doctor_review(protocol)
        
        return {
            "success": True,
            "protocol": protocol
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.put("/doctor/{protocol_id}")
async def update_protocol(
    protocol_id: str,
    updates: ProtocolUpdate,
    current_user: Dict = Depends(get_current_user)
):
    """Met à jour un protocole (médecin)"""
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    try:
        protocol = await protocol_collection.find_one({"_id": ObjectId(protocol_id)})
        if not protocol:
            raise HTTPException(status_code=404, detail="Protocole non trouvé")
        
        patient = await patient_collection.find_one({
            "_id": ObjectId(protocol["patient_id"]),
            "doctor_id": ObjectId(current_user["sub"])
        })
        
        if not patient:
            raise HTTPException(status_code=403, detail="Accès non autorisé")
        
        result = await protocol_service.update_protocol(
            protocol_id, 
            updates.dict(exclude_unset=True)
        )
        
        return result
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.post("/doctor/{protocol_id}/validate")
async def validate_protocol(
    protocol_id: str,
    feedback: str = Body("", embed=True),
    current_user: Dict = Depends(get_current_user)
):
    """Valide un protocole"""
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    try:
        result = await protocol_service.validate_protocol(
            protocol_id, 
            current_user["sub"], 
            feedback
        )
        
        # Notifier le patient
        try:
            protocol = await protocol_collection.find_one({"_id": ObjectId(protocol_id)})
            if protocol:
                await patient_collection.update_one(
                    {"_id": ObjectId(protocol["patient_id"])},
                    {"$set": {"has_new_protocol": True}}
                )
        except Exception as notify_error:
            print(f"⚠️  Erreur notification patient: {notify_error}")
        
        return result
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.post("/doctor/{protocol_id}/reject")
async def reject_protocol(
    protocol_id: str,
    feedback: str = Body("", embed=True),
    current_user: Dict = Depends(get_current_user)
):
    """Rejette un protocole"""
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    try:
        protocol = await protocol_collection.find_one({"_id": ObjectId(protocol_id)})
        if not protocol:
            raise HTTPException(status_code=404, detail="Protocole non trouvé")
        
        patient = await patient_collection.find_one({
            "_id": ObjectId(protocol["patient_id"]),
            "doctor_id": ObjectId(current_user["sub"])
        })
        
        if not patient:
            raise HTTPException(status_code=403, detail="Accès non autorisé")
        
        updates = {
            "status": "rejected",
            "doctor_feedback": feedback,
            "rejected_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        await protocol_collection.update_one(
            {"_id": ObjectId(protocol_id)},
            {"$set": updates}
        )
        
        return {
            "success": True,
            "message": "Protocole rejeté",
            "protocol_id": protocol_id,
            "feedback": feedback
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.get("/doctor/patients/{patient_id}/protocols")
async def get_patient_protocols_history(
    patient_id: str,
    current_user: Dict = Depends(get_current_user)
):
    """Récupère l'historique des protocoles d'un patient"""
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    try:
        patient = await patient_collection.find_one({
            "_id": ObjectId(patient_id),
            "doctor_id": ObjectId(current_user["sub"])
        })
        
        if not patient:
            raise HTTPException(status_code=403, detail="Accès non autorisé à ce patient")
        
        protocols = await protocol_service.get_patient_protocols(patient_id)
        
        stats = {
            "total": len(protocols),
            "by_status": {
                "pending": len([p for p in protocols if p.get("status") == "pending"]),
                "validated": len([p for p in protocols if p.get("status") == "validated"]),
                "active": len([p for p in protocols if p.get("status") == "active"]),
                "completed": len([p for p in protocols if p.get("status") == "completed"]),
                "rejected": len([p for p in protocols if p.get("status") == "rejected"])
            },
            "average_score": 0,
            "most_common_severity": ""
        }
        
        if protocols:
            scores = [p.get("score", 0) for p in protocols if p.get("score") is not None]
            if scores:
                stats["average_score"] = sum(scores) / len(scores)
            
            severities = [p.get("severity", "") for p in protocols if p.get("severity")]
            if severities:
                from collections import Counter
                stats["most_common_severity"] = Counter(severities).most_common(1)[0][0]
        
        return {
            "success": True,
            "patient": {
                "id": patient_id,
                "name": patient.get("full_name"),
                "age": patient.get("age"),
                "symptoms": patient.get("symptoms", [])
            },
            "statistics": stats,
            "protocols": protocols
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

# ==================== ENDPOINTS GÉNÉRAUX ====================

@router.get("/{protocol_id}")
async def get_protocol_by_id(
    protocol_id: str,
    current_user: Dict = Depends(get_current_user)
):
    """Récupère un protocole par son ID"""
    try:
        protocol = await protocol_service.get_protocol_by_id(protocol_id)
        
        if not protocol:
            raise HTTPException(status_code=404, detail="Protocole non trouvé")
        
        if current_user.get("role") == "patient":
            if protocol.get("patient_id") != current_user["sub"]:
                raise HTTPException(status_code=403, detail="Accès non autorisé")
            
            if protocol.get("status") not in ["validated", "active", "completed"]:
                raise HTTPException(status_code=403, detail="Accès non autorisé (protocole non validé)")
        
        elif current_user.get("role") == "doctor":
            patient = await patient_collection.find_one({
                "_id": ObjectId(protocol["patient_id"]),
                "doctor_id": ObjectId(current_user["sub"])
            })
            if not patient:
                raise HTTPException(status_code=403, detail="Accès non autorisé")
        
        return {
            "success": True,
            "protocol": protocol
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.get("/debug/all")
async def get_all_protocols_debug(
    current_user: Dict = Depends(get_current_user),
    limit: int = 20
):
    """Endpoint de debug (développement seulement)"""
    if os.getenv("ENVIRONMENT") != "development":
        raise HTTPException(status_code=403, detail="Accès réservé au développement")
    
    try:
        cursor = protocol_collection.find({})
        protocols_docs = await cursor.sort("created_at", -1).limit(limit).to_list(length=limit)
        
        protocols = [protocol_service._format_protocol_response(p) for p in protocols_docs]
        
        status_counts = {}
        for p in protocols:
            status = p.get("status", "unknown")
            status_counts[status] = status_counts.get(status, 0) + 1
        
        return {
            "success": True,
            "count": len(protocols),
            "status_counts": status_counts,
            "protocols": protocols
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")



# Dans protocol_routes.py - AJOUTEZ CES ROUTES

@router.post("/admin/fix-doctor-ids")
async def admin_fix_doctor_ids():
    """Route admin pour corriger les doctor_id"""
    result = await protocol_service.fix_all_doctor_ids_in_protocols()
    return result

@router.get("/doctor/debug-match")
async def doctor_debug_match(
    current_user: Dict = Depends(get_current_user)
):
    """Debug : Vérifie la correspondance doctor_id"""
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    result = await protocol_service.debug_doctor_protocols(current_user["sub"])
    return result

# Dans protocol_routes.py - AJOUTEZ CES ROUTES

@router.get("/diagnostic/gemini")
async def diagnostic_gemini_ai():
    """Diagnostic de Gemini AI"""
    result = await protocol_service.diagnostic_gemini()
    return result

@router.post("/test/gemini")
async def test_gemini_ai(
    patient_id: str = Body(...),
    current_user: Dict = Depends(get_current_user)
):
    """Test direct de Gemini AI"""
    try:
        # Récupérer le patient
        patient = await patient_collection.find_one({"_id": ObjectId(patient_id)})
        if not patient:
            raise HTTPException(status_code=404, detail="Patient non trouvé")
        
        # Données de test
        test_questionnaire = {
            "total_score": 16,
            "questionnaire_type": "PHQ-9",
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
            ]
        }
        
        # Créer le protocole avec Gemini
        protocol = await protocol_service.create_protocol_from_questionnaire(
            patient_id=patient_id,
            questionnaire_data=test_questionnaire
        )
        
        return {
            "success": True,
            "message": "Gemini test réussi",
            "protocol": {
                "id": protocol.get("id"),
                "title": protocol.get("title"),
                "ai_generated": protocol.get("ai_generated"),
                "model_used": protocol.get("model_used"),
                "modules": len(protocol.get("content", {}).get("modules", [])),
                "activities": protocol.get("total_activities")
            }
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Test Gemini échoué: {str(e)}")
# ==================== ROUTE NOTIFICATIONS (spécifique aux protocoles) ====================

@router.get("/notifications/patient")
async def get_patient_protocol_notifications(
    current_user: Dict = Depends(get_current_user)
):
    """Récupère les notifications du patient liées aux protocoles"""
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    try:
        notifications = []
        
        # Vérifier les protocoles en attente
        pending_count = await protocol_collection.count_documents({
            "patient_id": current_user["sub"],
            "status": "pending"
        })
        
        if pending_count > 0:
            notifications.append({
                "type": "pending_protocol",
                "message": f"⏳ {pending_count} protocole(s) en attente de validation",
                "count": pending_count
            })
        
        # Vérifier les protocoles validés non démarrés
        validated_count = await protocol_collection.count_documents({
            "patient_id": current_user["sub"],
            "status": "validated",
            "started_at": None
        })
        
        if validated_count > 0:
            notifications.append({
                "type": "new_protocol",
                "message": f"🎉 {validated_count} nouveau(x) protocole(s) disponible(s)",
                "count": validated_count,
                "action": "Voir mes protocoles"
            })
        
        return {
            "notifications": notifications,
            "total": len(notifications)
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    

# Dans app/routes/protocol_routes.py - AJOUTER CES ROUTES

from app.services.rejection_service import rejection_service
from app.models.protocol import ProtocolRejectRequest, ProtocolRejectResponse

# ==================== ROUTES REJET ====================

@router.post("/doctor/{protocol_id}/reject", response_model=ProtocolRejectResponse)
async def reject_protocol(
    protocol_id: str,
    rejection_request: ProtocolRejectRequest,
    current_user: Dict = Depends(get_current_user)
):
    """
    Rejette un protocole généré par l'IA
    
    Raisons possibles:
    - insufficient_data: Données insuffisantes pour établir un diagnostic
    - needs_more_evaluation: Besoin d'évaluation complémentaire
    - complex_case: Cas complexe nécessitant une approche spécifique
    - needs_specialized_attention: Orientation vers un spécialiste nécessaire
    - technical_error: Erreur technique dans la génération
    - other: Autre raison
    """
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    try:
        print(f"🔄 Rejet du protocole {protocol_id} par le Dr {current_user['sub']}")
        
        # Vérifier que le protocole existe et appartient au médecin
        protocol = await protocol_collection.find_one({"_id": ObjectId(protocol_id)})
        if not protocol:
            raise HTTPException(status_code=404, detail="Protocole non trouvé")
        
        if protocol.get("doctor_id") != current_user["sub"]:
            raise HTTPException(status_code=403, detail="Accès non autorisé à ce protocole")
        
        if protocol.get("status") != "pending":
            raise HTTPException(
                status_code=400,
                detail=f"Le protocole doit être en attente (status actuel: {protocol.get('status')})"
            )
        
        # Appeler le service de rejet
        result = await rejection_service.reject_protocol(
            protocol_id=protocol_id,
            doctor_id=current_user["sub"],
            rejection_request=rejection_request
        )
        
        return result
        
    except HTTPException:
        raise
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
    except Exception as e:
        print(f"❌ Erreur rejet protocole: {e}")
        raise HTTPException(status_code=500, detail=f"Erreur lors du rejet: {str(e)}")

@router.get("/doctor/rejections/history")
async def get_rejection_history(
    current_user: Dict = Depends(get_current_user),
    limit: int = Query(50, ge=1, le=100)
):
    """Récupère l'historique des rejets pour un médecin"""
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    try:
        rejections = await rejection_service.get_rejection_history(
            doctor_id=current_user["sub"],
            limit=limit
        )
        
        return {
            "success": True,
            "count": len(rejections),
            "rejections": rejections
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.get("/doctor/rejections/statistics")
async def get_rejection_statistics(
    current_user: Dict = Depends(get_current_user),
    days: int = Query(30, ge=1, le=365)
):
    """Récupère les statistiques de rejet pour un médecin"""
    if current_user.get("role") != "doctor":
        raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
    
    try:
        stats = await rejection_service.get_rejection_statistics(
            doctor_id=current_user["sub"],
            days=days
        )
        
        return {
            "success": True,
            "statistics": stats
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.get("/patient/{protocol_id}/can-retry")
async def check_can_retry_questionnaire(
    protocol_id: str,
    current_user: Dict = Depends(get_current_user)
):
    """Vérifie si un patient peut refaire le questionnaire après rejet"""
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    try:
        # Vérifier que le protocole appartient au patient
        protocol = await protocol_collection.find_one({
            "_id": ObjectId(protocol_id),
            "patient_id": current_user["sub"]
        })
        
        if not protocol:
            raise HTTPException(status_code=404, detail="Protocole non trouvé")
        
        if protocol.get("status") != "rejected":
            raise HTTPException(
                status_code=400,
                detail="Ce protocole n'a pas été rejeté"
            )
        
        result = await rejection_service.can_patient_retry_questionnaire(
            patient_id=current_user["sub"],
            protocol_id=protocol_id
        )
        
        return {
            "success": True,
            "can_retry": result.get("can_retry", False),
            "retry_info": result
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.get("/patient/notifications/rejections")
async def get_rejection_notifications(
    current_user: Dict = Depends(get_current_user),
    unread_only: bool = Query(False),
    limit: int = Query(20, ge=1, le=50)
):
    """Récupère les notifications de rejet pour un patient"""
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    try:
        from app.services.notification_service import notification_service
        
        notifications = await notification_service.get_patient_notifications(
            patient_id=current_user["sub"],
            limit=limit,
            unread_only=unread_only
        )
        
        # Filtrer les notifications de rejet
        rejection_notifications = [
            n for n in notifications 
            if n.get("type") in ["protocol_rejected", "protocol_created"]
        ]
        
        return {
            "success": True,
            "count": len(rejection_notifications),
            "notifications": rejection_notifications
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")

@router.post("/patient/notifications/{notification_id}/read")
async def mark_notification_as_read(
    notification_id: str,
    current_user: Dict = Depends(get_current_user)
):
    """Marque une notification comme lue"""
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    try:
        from app.services.notification_service import notification_service
        
        # Vérifier que la notification appartient au patient
        notification = await notification_collection.find_one({
            "_id": ObjectId(notification_id),
            "recipient_id": current_user["sub"]
        })
        
        if not notification:
            raise HTTPException(status_code=404, detail="Notification non trouvée")
        
        success = await notification_service.mark_notification_as_read(notification_id)
        
        return {
            "success": success,
            "message": "Notification marquée comme lue" if success else "Échec"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"Erreur: {str(e)}")