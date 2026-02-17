from fastapi import APIRouter, HTTPException, Depends
from typing import List, Optional
from bson import ObjectId
from datetime import datetime

from app.schemas.doctor_schema import DoctorCreate, DoctorLogin
from app.dependencies.auth import get_current_user
from app.db.database import doctor_collection, patient_collection, get_database
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.utils.jwt import create_access_token

router = APIRouter(prefix="/doctors", tags=["Doctors"])


# =========================
# Ajouter un médecin
# =========================
@router.post("/add")
async def add_doctor(doctor: DoctorCreate):
    existing = await doctor_collection.find_one({"email": doctor.email})
    if existing:
        raise HTTPException(status_code=400, detail="Doctor already exists")

    await doctor_collection.insert_one(doctor.dict())

    return {"message": "Doctor added successfully"}


# =========================
# Login médecin - CORRIGÉ
# =========================
@router.post("/login")
async def login_doctor(credentials: DoctorLogin):
    doctor = await doctor_collection.find_one({
        "email": credentials.email,
        "password": credentials.password
    })

    if not doctor:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    # Créer le token JWT
    token = create_access_token({
        "sub": str(doctor["_id"]),
        "role": "doctor"
    })

    return {
        "access_token": token,
        "token_type": "bearer",
        "doctor": {
            "id": str(doctor["_id"]),
            "full_name": doctor["full_name"],
            "email": doctor["email"],
            "specialty": doctor["specialty"]
        }
    }
##########################
from typing import List, Optional
from fastapi import APIRouter, Depends, HTTPException, Query
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase

from app.dependencies.auth import get_current_user
from app.db.database import get_database
from app.models.protocol import ProtocolResponse, ProtocolStatus


# Dépendance pour obtenir le médecin courant
async def get_current_doctor(
    current_user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Récupère les données complètes du médecin"""
    if current_user.get("role") != "doctor":
        raise HTTPException(
            status_code=403,
            detail="Accès réservé aux médecins"
        )
    
    doctor_id = current_user.get("sub")
    doctor = await db.doctors.find_one({"_id": ObjectId(doctor_id)})
    
    if not doctor:
        raise HTTPException(status_code=404, detail="Médecin non trouvé")
    
    doctor["_id"] = str(doctor["_id"])
    return doctor

@router.get("/protocols/pending", response_model=List[ProtocolResponse])
async def get_pending_protocols(
    doctor: dict = Depends(get_current_doctor),
    db: AsyncIOMotorDatabase = Depends(get_database),
    limit: int = Query(20, ge=1, le=100),
    skip: int = Query(0, ge=0)
):
    """Récupère les protocoles en attente de validation"""
    print(f"👨‍⚕️ Récupération protocoles en attente pour médecin: {doctor['_id']}")
    
    try:
        # Trouver les protocoles assignés à ce médecin et en attente
        cursor = db.protocols.find({
            "doctor_id": doctor["_id"],
            "status": "pending"
        }).sort("created_at", -1).skip(skip).limit(limit)
        
        protocols = await cursor.to_list(length=limit)
        
        print(f"   📋 {len(protocols)} protocole(s) en attente")
        
        # Fonction de nettoyage
        def clean_protocol(protocol):
            if "_id" in protocol:
                protocol["id"] = str(protocol["_id"])
                del protocol["_id"]
            return protocol
        
        cleaned_protocols = [clean_protocol(p) for p in protocols]
        return cleaned_protocols
        
    except Exception as e:
        print(f"❌ Erreur: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/protocols/{protocol_id}/validate")
async def validate_protocol(
    protocol_id: str,
    feedback: Optional[str] = None,
    doctor: dict = Depends(get_current_doctor),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Valide un protocole"""
    print(f"✅ Validation protocole {protocol_id} par médecin {doctor['_id']}")
    
    try:
        # Vérifier que le protocole existe et est assigné à ce médecin
        protocol = await db.protocols.find_one({
            "_id": ObjectId(protocol_id),
            "doctor_id": doctor["_id"]
        })
        
        if not protocol:
            raise HTTPException(status_code=404, detail="Protocole non trouvé")
        
        if protocol.get("status") != "pending":
            raise HTTPException(status_code=400, detail="Ce protocole n'est pas en attente de validation")
        
        # Mettre à jour le protocole
        update_data = {
            "status": "validated",
            "validated_at": datetime.utcnow(),
            "doctor_modified": True if feedback else False,
            "updated_at": datetime.utcnow()
        }
        
        if feedback:
            update_data["feedback"] = feedback
        
        result = await db.protocols.update_one(
            {"_id": ObjectId(protocol_id)},
            {"$set": update_data}
        )
        
        if result.modified_count == 0:
            raise HTTPException(status_code=500, detail="Échec de la validation")
        
        print(f"   ✅ Protocole {protocol_id} validé avec succès")
        
        # Notifier le patient (vous pouvez ajouter une notification ici)
        patient_id = protocol.get("patient_id")
        await db.patients.update_one(
            {"_id": ObjectId(patient_id)},
            {"$set": {"has_new_protocol": True}}
        )
        
        return {"message": "Protocole validé avec succès", "protocol_id": protocol_id}
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Erreur validation: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/protocols/{protocol_id}/reject")
async def reject_protocol(
    protocol_id: str,
    reason: str,
    doctor: dict = Depends(get_current_doctor),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Rejette un protocole"""
    print(f"❌ Rejet protocole {protocol_id} par médecin {doctor['_id']}")
    
    try:
        protocol = await db.protocols.find_one({
            "_id": ObjectId(protocol_id),
            "doctor_id": doctor["_id"]
        })
        
        if not protocol:
            raise HTTPException(status_code=404, detail="Protocole non trouvé")
        
        if protocol.get("status") != "pending":
            raise HTTPException(status_code=400, detail="Ce protocole n'est pas en attente")
        
        # Marquer comme rejeté
        result = await db.protocols.update_one(
            {"_id": ObjectId(protocol_id)},
            {"$set": {
                "status": "rejected",
                "feedback": reason,
                "updated_at": datetime.utcnow()
            }}
        )
        
        if result.modified_count == 0:
            raise HTTPException(status_code=500, detail="Échec du rejet")
        
        print(f"   ❌ Protocole {protocol_id} rejeté")
        
        return {"message": "Protocole rejeté", "protocol_id": protocol_id}
        
    except Exception as e:
        print(f"❌ Erreur rejet: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/patients/{patient_id}/protocols", response_model=List[ProtocolResponse])
async def get_patient_protocols(
    patient_id: str,
    doctor: dict = Depends(get_current_doctor),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Récupère tous les protocoles d'un patient spécifique"""
    try:
        print(f"👨‍⚕️ Récupération protocoles patient {patient_id} pour médecin {doctor['_id']}")
        
        # CORRECTION: Convertir les IDs en ObjectId
        try:
            patient_object_id = ObjectId(patient_id)
            doctor_object_id = ObjectId(doctor["_id"])
        except Exception as e:
            print(f"❌ Erreur conversion ObjectId: {e}")
            raise HTTPException(status_code=400, detail="Format ID invalide")
        
        # Vérifier que le patient est assigné à ce médecin
        patient = await db.patients.find_one({
            "_id": patient_object_id,
            "doctor_id": doctor_object_id
        })
        
        if not patient:
            print(f"❌ Patient {patient_id} non trouvé ou non assigné au médecin {doctor['_id']}")
            raise HTTPException(status_code=404, detail="Patient non trouvé ou non assigné")
        
        print(f"✅ Patient trouvé: {patient.get('full_name')}")
        
        # Récupérer les protocoles - CORRECTION: utiliser patient_id comme string
        cursor = db.protocols.find({
            "patient_id": patient_id  # Laisser comme string car dans la base c'est probablement une string
        }).sort("created_at", -1)
        
        protocols = await cursor.to_list(length=None)
        print(f"📊 {len(protocols)} protocole(s) trouvé(s) pour patient {patient_id}")
        
        if protocols:
            print("Protocoles trouvés:")
            for p in protocols:
                print(f"  - {p.get('title')} (Status: {p.get('status')}, Score: {p.get('score')})")
                print(f"    Patient ID dans protocole: {p.get('patient_id')}")
                print(f"    Type patient_id: {type(p.get('patient_id'))}")
        else:
            print("⚠️ Aucun protocole trouvé dans la base")
        
        # Nettoyer les protocoles
        def clean_protocol(p):
            if "_id" in p:
                p["id"] = str(p["_id"])
                del p["_id"]
            
            # Convertir tous les ObjectId en strings
            for key, value in p.items():
                if isinstance(value, ObjectId):
                    p[key] = str(value)
            
            # Ajouter des informations manquantes si besoin
            if "score" not in p and patient.get("last_score"):
                p["score"] = patient.get("last_score")
            
            return p
        
        cleaned_protocols = [clean_protocol(p) for p in protocols]
        
        return cleaned_protocols
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Erreur récupération protocoles: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
    
# =========================
# ROUTES PROTÉGÉES - PATIENTS
# =========================

@router.get("/patients")
async def get_doctor_patients(
    current_user: dict = Depends(get_current_user)
):
    """Récupère les patients assignés au médecin"""
    try:
        print(f"📋 Récupération patients pour médecin: {current_user.get('sub')}")
        
        if current_user.get("role") != "doctor":
            raise HTTPException(status_code=403, detail="Accès réservé aux médecins")
        
        doctor_id = current_user.get("sub")
        print(f"   Doctor ID: {doctor_id}")
        
        # Trouver les patients assignés à ce médecin
        patients_cursor = patient_collection.find({
            "doctor_id": ObjectId(doctor_id)
        })
        
        patients = await patients_cursor.to_list(length=100)
        print(f"   📊 {len(patients)} patients trouvés")
        
        # Formater la réponse
        formatted_patients = []
        for patient in patients:
            patient_data = {
                "id": str(patient["_id"]),
                "full_name": patient.get("full_name", ""),
                "email": patient.get("email", ""),
                "age": patient.get("age", ""),
                "symptoms": patient.get("symptoms", []),
                "last_score": patient.get("last_score", 0),
                "last_activity": patient.get("last_activity"),
                "registration_date": patient.get("created_at"),
                "status": "needs_attention" if patient.get("last_score", 0) >= 20 else "active"
            }
            
            # Convertir les symptômes si c'est une string
            if isinstance(patient_data["symptoms"], str):
                if ", " in patient_data["symptoms"]:
                    patient_data["symptoms"] = [s.strip() for s in patient_data["symptoms"].split(", ")]
                elif "," in patient_data["symptoms"]:
                    patient_data["symptoms"] = [s.strip() for s in patient_data["symptoms"].split(",")]
                else:
                    patient_data["symptoms"] = [patient_data["symptoms"]]
            
            formatted_patients.append(patient_data)
        
        return {"patients": formatted_patients}
        
    except Exception as e:
        print(f"❌ Erreur récupération patients: {e}")
        import traceback
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
    

# Dans doctor_routes.py - AJOUTEZ CETTE ROUTE APRÈS LA DERNIÈRE ROUTE EXISTANTE

@router.get("/patients/{patient_id}")
async def get_patient_details(
    patient_id: str,
    doctor: dict = Depends(get_current_doctor),
    db: AsyncIOMotorDatabase = Depends(get_database)
):
    """Récupère les détails d'un patient spécifique"""
    try:
        print(f"👨‍⚕️ Récupération détails patient {patient_id} pour médecin {doctor['_id']}")
        
        # Vérifier que le patient est assigné à ce médecin
        patient = await db.patients.find_one({
            "_id": ObjectId(patient_id),
            "doctor_id": ObjectId(doctor["_id"])
        })
        
        if not patient:
            raise HTTPException(status_code=404, detail="Patient non trouvé ou non assigné")
        
        # Récupérer les protocoles actifs
        active_protocols = await db.protocols.find({
            "patient_id": str(patient["_id"]),
            "status": {"$in": ["active", "validated"]}
        }).to_list(length=5)
        
        # Formater les protocoles
        formatted_protocols = []
        for protocol in active_protocols:
            protocol_dict = dict(protocol)
            protocol_dict["id"] = str(protocol_dict["_id"])
            del protocol_dict["_id"]
            
            # Convertir les ObjectId en strings
            for key, value in protocol_dict.items():
                if isinstance(value, ObjectId):
                    protocol_dict[key] = str(value)
            
            # Calculer la progression
            content = protocol_dict.get("content", {})
            modules = content.get("modules", [])
            total_activities = sum(len(m.get("activities", [])) for m in modules)
            
            if total_activities > 0:
                completed_activities = sum(
                    1 for m in modules 
                    for a in m.get("activities", []) 
                    if a.get("completed") == True
                )
                progress_percentage = (completed_activities / total_activities * 100)
                
                # Ajouter la progression au protocole
                protocol_dict["progress"] = {
                    "total_activities": total_activities,
                    "completed_activities": completed_activities,
                    "percentage": round(progress_percentage, 1),
                    "completed_weeks": len([m for m in modules if all(
                        a.get("completed") == True for a in m.get("activities", [])
                    )])
                }
            
            formatted_protocols.append(protocol_dict)
        
        # Formater les données du patient
        patient_data = {
            "id": str(patient["_id"]),
            "full_name": patient.get("full_name", ""),
            "email": patient.get("email", ""),
            "age": patient.get("age", ""),
            "symptoms": patient.get("symptoms", []),
            "last_score": patient.get("last_score", 0),
            "last_activity": patient.get("last_activity"),
            "created_at": patient.get("created_at"),
            "doctor_id": str(patient.get("doctor_id")),
            "active_protocols": formatted_protocols,
            "has_active_protocol": len(formatted_protocols) > 0
        }
        
        # Convertir les symptômes si c'est une string
        if isinstance(patient_data["symptoms"], str):
            if ", " in patient_data["symptoms"]:
                patient_data["symptoms"] = [s.strip() for s in patient_data["symptoms"].split(", ")]
            elif "," in patient_data["symptoms"]:
                patient_data["symptoms"] = [s.strip() for s in patient_data["symptoms"].split(",")]
            else:
                patient_data["symptoms"] = [patient_data["symptoms"]]
        
        return {
            "success": True,
            "patient": patient_data
        }
        
    except HTTPException:
        raise
    except Exception as e:
        print(f"❌ Erreur récupération détails patient: {e}")
        raise HTTPException(status_code=500, detail=str(e))
    

# Dans doctor_routes.py - AJOUTER CETTE ROUTE

@router.get("/protocols/all")
async def get_all_doctor_protocols(
    doctor: dict = Depends(get_current_doctor),
    db: AsyncIOMotorDatabase = Depends(get_database),
    status: Optional[str] = None,
    limit: int = Query(100, ge=1, le=500),
    skip: int = Query(0, ge=0)
):
    """Récupère tous les protocoles des patients du médecin"""
    try:
        print(f"👨‍⚕️ Récupération tous les protocoles pour médecin: {doctor['_id']}")
        
        # Récupérer les patients du médecin
        patients = await db.patients.find({
            "doctor_id": ObjectId(doctor["_id"])
        }).to_list(length=100)
        
        if not patients:
            return {
                "success": True,
                "protocols": [],
                "count": 0,
                "statistics": {}
            }
        
        patient_ids = [str(p["_id"]) for p in patients]
        
        # Construire la requête
        query = {"patient_id": {"$in": patient_ids}}
        if status:
            query["status"] = status
        
        # Récupérer les protocoles
        cursor = db.protocols.find(query)
        protocols = await cursor.sort("created_at", -1).skip(skip).limit(limit).to_list(length=limit)
        
        # Nettoyer les protocoles
        def clean_protocol(p):
            if "_id" in p:
                p["id"] = str(p["_id"])
                del p["_id"]
            return p
        
        cleaned_protocols = [clean_protocol(p) for p in protocols]
        
        # Statistiques
        stats = {
            "total": len(cleaned_protocols),
            "pending": len([p for p in cleaned_protocols if p.get("status") == "pending"]),
            "validated": len([p for p in cleaned_protocols if p.get("status") == "validated"]),
            "active": len([p for p in cleaned_protocols if p.get("status") == "active"]),
            "completed": len([p for p in cleaned_protocols if p.get("status") == "completed"]),
            "rejected": len([p for p in cleaned_protocols if p.get("status") == "rejected"])
        }
        
        print(f"✅ {len(cleaned_protocols)} protocole(s) trouvé(s)")
        
        return {
            "success": True,
            "doctor_id": doctor["_id"],
            "protocols": cleaned_protocols,
            "count": len(cleaned_protocols),
            "statistics": stats
        }
        
    except Exception as e:
        print(f"❌ Erreur récupération tous protocoles: {e}")
        raise HTTPException(status_code=500, detail=str(e))