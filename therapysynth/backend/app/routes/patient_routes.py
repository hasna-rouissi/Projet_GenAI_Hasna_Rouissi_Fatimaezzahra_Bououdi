from fastapi import APIRouter, HTTPException, Depends
from typing import List, Optional
from datetime import datetime
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.schemas.patient_schema import PatientCreate, PatientLogin
from app.dependencies.auth import get_current_user
from app.db.database import patient_collection, doctor_collection, get_database
from app.utils.jwt import create_access_token
from app.models.protocol import ProtocolResponse

router = APIRouter(prefix="/patients", tags=["Patients"])

# =========================
# ROUTES PUBLIQUES
# =========================

@router.post("/register")
async def register_patient(patient: PatientCreate):
    existing = await patient_collection.find_one({"email": patient.email})
    if existing:
        raise HTTPException(status_code=400, detail="Patient already exists")

    new_patient = {
        "full_name": patient.full_name,
        "email": patient.email,
        "password": patient.password,
        "age": patient.age,
        "symptoms": patient.symptoms,
        "doctor_id": ObjectId(patient.doctor_id) if patient.doctor_id else None,
        "created_at": datetime.utcnow(),
        "last_activity": datetime.utcnow()
    }

    result = await patient_collection.insert_one(new_patient)
    
    # Créer un token pour la connexion automatique
    token = create_access_token({
        "sub": str(result.inserted_id),
        "role": "patient"
    })

    return {
        "message": "Patient registered successfully",
        "access_token": token,
        "token_type": "bearer",
        "patient": {
            "id": str(result.inserted_id),
            "full_name": patient.full_name,
            "email": patient.email
        }
    }

@router.post("/login")
async def login_patient(data: PatientLogin):
    patient = await patient_collection.find_one({"email": data.email})

    if not patient or patient["password"] != data.password:
        raise HTTPException(status_code=401, detail="Invalid credentials")

    token = create_access_token({
        "sub": str(patient["_id"]),
        "role": "patient"
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "patient": {
            "id": str(patient["_id"]),
            "full_name": patient.get("full_name"),
            "email": patient.get("email"),
            "age": patient.get("age")
        }
    }

# =========================
# ROUTES PROTÉGÉES
# =========================

async def get_current_patient(
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Récupère les données complètes du patient"""
    if current_user.get("role") != "patient":
        raise HTTPException(status_code=403, detail="Accès réservé aux patients")
    
    patient_id = current_user.get("sub")
    patient = await db.patients.find_one({"_id": ObjectId(patient_id)})
    
    if not patient:
        raise HTTPException(status_code=404, detail="Patient non trouvé")
    
    return patient

@router.get("/me")
async def get_patient_profile(
    patient: dict = Depends(get_current_patient)
):
    """Récupère le profil du patient connecté"""
    try:
        # Convertir tous les ObjectId en strings
        patient_id = str(patient["_id"])
        doctor_id = patient.get("doctor_id")
        
        # Préparer la réponse
        response = {
            "id": patient_id,
            "full_name": patient.get("full_name", ""),
            "email": patient.get("email", ""),
            "age": patient.get("age", ""),
            "symptoms": patient.get("symptoms", []),
            "last_score": patient.get("last_score", 0),
            "last_activity": patient.get("last_activity"),
            "created_at": patient.get("created_at"),
            "has_new_protocol": patient.get("has_new_protocol", False)
        }
        
        # Ajouter le doctor_id seulement s'il existe et le convertir en string
        if doctor_id:
            response["doctor_id"] = str(doctor_id)
        else:
            response["doctor_id"] = None
            
        # Convertir les symptômes si c'est une string
        if isinstance(response["symptoms"], str):
            if ", " in response["symptoms"]:
                response["symptoms"] = [s.strip() for s in response["symptoms"].split(", ")]
            elif "," in response["symptoms"]:
                response["symptoms"] = [s.strip() for s in response["symptoms"].split(",")]
            else:
                response["symptoms"] = [response["symptoms"]]
        
        # Convertir les dates en string si nécessaire
        if response["last_activity"] and isinstance(response["last_activity"], datetime):
            response["last_activity"] = response["last_activity"].isoformat()
            
        if response["created_at"] and isinstance(response["created_at"], datetime):
            response["created_at"] = response["created_at"].isoformat()
        
        return response
        
    except Exception as e:
        print(f"❌ Erreur dans /patients/me: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/protocols/active")
async def get_active_protocols(
    patient: dict = Depends(get_current_patient),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Récupère les protocoles actifs du patient"""
    try:
        print(f"📥 Récupération protocoles pour patient: {str(patient['_id'])}")
        
        cursor = db.protocols.find({
            "patient_id": str(patient["_id"]),
            "status": {"$in": ["validated", "active"]}
        }).sort("created_at", -1)
        
        protocols = await cursor.to_list(length=None)
        
        print(f"   📋 {len(protocols)} protocole(s) trouvé(s)")
        
        # Fonction pour nettoyer un document MongoDB
        def clean_document(doc):
            if doc is None:
                return None
            
            cleaned = {}
            for key, value in doc.items():
                if isinstance(value, ObjectId):
                    cleaned[key] = str(value)
                elif isinstance(value, dict):
                    cleaned[key] = clean_document(value)
                elif isinstance(value, list):
                    cleaned[key] = [
                        clean_document(item) if isinstance(item, dict) else 
                        (str(item) if isinstance(item, ObjectId) else item)
                        for item in value
                    ]
                elif isinstance(value, datetime):
                    cleaned[key] = value.isoformat()
                else:
                    cleaned[key] = value
            return cleaned
        
        cleaned_protocols = []
        for p in protocols:
            cleaned = clean_document(p)
            cleaned_protocols.append(cleaned)
        
        # Marquer que le patient a vu ses nouveaux protocoles
        await db.patients.update_one(
            {"_id": patient["_id"]},
            {"$set": {"has_new_protocol": False}}
        )
        
        return cleaned_protocols
        
    except Exception as e:
        print(f"❌ Erreur récupération protocoles: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
# APRÈS la fonction get_active_protocols, AJOUTEZ :

@router.get("/protocols")
async def get_all_patient_protocols(
    patient: dict = Depends(get_current_patient),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Récupère TOUS les protocoles du patient (actifs + rejetés + validés)"""
    try:
        print(f"📥 Récupération TOUS les protocoles pour patient: {str(patient['_id'])}")
        
        # Chercher TOUS les protocoles, pas seulement actifs
        cursor = db.protocols.find({
            "patient_id": str(patient["_id"])
        }).sort("created_at", -1)
        
        protocols = await cursor.to_list(length=None)
        
        print(f"   📋 {len(protocols)} protocole(s) trouvé(s) (tous status)")
        
        # Afficher les status pour debug
        for p in protocols:
            print(f"   - {p.get('title', 'Sans titre')}: {p.get('status', 'unknown')}")
        
        # Utiliser la même fonction de nettoyage que get_active_protocols
        def clean_document(doc):
            if doc is None:
                return None
            
            cleaned = {}
            for key, value in doc.items():
                if isinstance(value, ObjectId):
                    cleaned[key] = str(value)
                elif isinstance(value, dict):
                    cleaned[key] = clean_document(value)
                elif isinstance(value, list):
                    cleaned[key] = [
                        clean_document(item) if isinstance(item, dict) else 
                        (str(item) if isinstance(item, ObjectId) else item)
                        for item in value
                    ]
                elif isinstance(value, datetime):
                    cleaned[key] = value.isoformat()
                else:
                    cleaned[key] = value
            return cleaned
        
        cleaned_protocols = []
        for p in protocols:
            cleaned = clean_document(p)
            cleaned_protocols.append(cleaned)
        
        return cleaned_protocols
        
    except Exception as e:
        print(f"❌ Erreur récupération tous les protocoles: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
    
@router.get("/protocols/rejected")
async def get_rejected_protocols(
    patient: dict = Depends(get_current_patient),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Récupère uniquement les protocoles rejetés du patient"""
    try:
        print(f"📥 Récupération protocoles REJETÉS pour patient: {str(patient['_id'])}")
        
        cursor = db.protocols.find({
            "patient_id": str(patient["_id"]),
            "status": "rejected"
        }).sort("rejected_at", -1)
        
        protocols = await cursor.to_list(length=None)
        
        print(f"   ❌ {len(protocols)} protocole(s) rejeté(s) trouvé(s)")
        
        # Même fonction de nettoyage
        def clean_document(doc):
            if doc is None:
                return None
            
            cleaned = {}
            for key, value in doc.items():
                if isinstance(value, ObjectId):
                    cleaned[key] = str(value)
                elif isinstance(value, dict):
                    cleaned[key] = clean_document(value)
                elif isinstance(value, list):
                    cleaned[key] = [
                        clean_document(item) if isinstance(item, dict) else 
                        (str(item) if isinstance(item, ObjectId) else item)
                        for item in value
                    ]
                elif isinstance(value, datetime):
                    cleaned[key] = value.isoformat()
                else:
                    cleaned[key] = value
            return cleaned
        
        cleaned_protocols = []
        for p in protocols:
            cleaned = clean_document(p)
            cleaned_protocols.append(cleaned)
        
        return cleaned_protocols
        
    except Exception as e:
        print(f"❌ Erreur récupération protocoles rejetés: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
    
@router.post("/protocols/{protocol_id}/start")
async def start_protocol(
    protocol_id: str,
    patient: dict = Depends(get_current_patient),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Démarre un protocole validé"""
    try:
        # Vérifier que le protocole appartient au patient et est validé
        protocol = await db.protocols.find_one({
            "_id": ObjectId(protocol_id),
            "patient_id": str(patient["_id"]),
            "status": "validated"
        })
        
        if not protocol:
            raise HTTPException(status_code=404, detail="Protocole non trouvé ou non validé")
        
        # Marquer comme actif
        await db.protocols.update_one(
            {"_id": ObjectId(protocol_id)},
            {"$set": {
                "status": "active",
                "started_at": datetime.utcnow(),
                "updated_at": datetime.utcnow()
            }}
        )
        
        return {"message": "Protocole démarré", "protocol_id": protocol_id}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/activities/{activity_id}/complete")
async def complete_activity(
    activity_id: str,
    notes: Optional[str] = None,
    time_spent_minutes: Optional[int] = None,
    patient: dict = Depends(get_current_patient),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Marque une activité comme complétée"""
    try:
        # Trouver le protocole contenant cette activité
        protocol = await db.protocols.find_one({
            "patient_id": str(patient["_id"]),
            "status": "active",
            "content.modules.activities.id": activity_id
        })
        
        if not protocol:
            raise HTTPException(status_code=404, detail="Activité non trouvée")
        
        # Mettre à jour l'activité dans le contenu
        updated = False
        content = protocol.get("content", {})
        
        for module in content.get("modules", []):
            for activity in module.get("activities", []):
                if activity.get("id") == activity_id:
                    activity["completed"] = True
                    activity["status"] = "completed"
                    activity["completed_at"] = datetime.utcnow().isoformat()
                    if notes:
                        activity["notes"] = notes
                    if time_spent_minutes:
                        activity["time_spent_minutes"] = time_spent_minutes
                    updated = True
                    break
            if updated:
                break
        
        # Calculer la progression
        total_activities = sum(len(m.get("activities", [])) for m in content.get("modules", []))
        completed_activities = sum(
            1 for m in content.get("modules", []) 
            for a in m.get("activities", []) 
            if a.get("completed")
        )
        
        progress_percentage = (completed_activities / total_activities * 100) if total_activities > 0 else 0
        
        # Mettre à jour le protocole
        await db.protocols.update_one(
            {"_id": protocol["_id"]},
            {
                "$set": {
                    "content": content,
                    "completed_activities": completed_activities,
                    "progress_percentage": progress_percentage,
                    "updated_at": datetime.utcnow()
                }
            }
        )
        
        return {"message": "Activité complétée", "activity_id": activity_id}
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    
