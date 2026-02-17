# app/core/dependencies.py
from fastapi import Depends, HTTPException, status
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
from app.core.security import decode_token
from app.db.database import get_database
from motor.motor_asyncio import AsyncIOMotorDatabase
from bson import ObjectId
from typing import Dict, Any

security = HTTPBearer()

async def get_current_user(
    credentials: HTTPAuthorizationCredentials = Depends(security)
) -> Dict:
    """
    Récupère l'utilisateur courant à partir du token JWT
    """
    if credentials is None:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Token manquant",
            headers={"WWW-Authenticate": "Bearer"},
        )
    
    token = credentials.credentials
    
    try:
        payload = decode_token(token)
        
        # Vérifier les champs requis
        if "sub" not in payload:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token invalide: champ 'sub' manquant",
            )
        
        # Vérifier l'expiration
        if "exp" not in payload:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Token invalide: champ 'exp' manquant",
            )
        
        # Retourner les données utilisateur
        return {
            "sub": payload["sub"],
            "email": payload.get("email", ""),
            "role": payload.get("role", "patient")
        }
        
    except ValueError as e:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail=f"Token invalide: {str(e)}",
            headers={"WWW-Authenticate": "Bearer"},
        )

async def get_current_patient(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
) -> Dict[str, Any]:
    """Récupère les données complètes du patient à partir de l'utilisateur courant"""
    
    # Vérifier que l'utilisateur est bien un patient
    if current_user.get("role") != "patient":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès réservé aux patients"
        )
    
    # Rechercher le patient dans la base de données
    patient_id = current_user.get("sub")
    if not patient_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Identifiant utilisateur manquant"
        )
    
    # Récupérer le patient depuis MongoDB
    patient = await db.patients.find_one({"_id": ObjectId(patient_id)})
    
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient non trouvé"
        )
    
    # Convertir ObjectId en string pour le retour
    patient["_id"] = str(patient["_id"])
    
    return patient

async def get_current_doctor(
    current_user: Dict[str, Any] = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_database)
) -> Dict[str, Any]:
    """Récupère les données complètes du médecin à partir de l'utilisateur courant"""
    
    # Vérifier que l'utilisateur est bien un médecin
    if current_user.get("role") != "doctor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Accès réservé aux médecins"
        )
    
    # Rechercher le médecin dans la base de données
    doctor_id = current_user.get("sub")
    if not doctor_id:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Identifiant utilisateur manquant"
        )
    
    # Récupérer le médecin depuis MongoDB
    doctor = await db.doctors.find_one({"_id": ObjectId(doctor_id)})
    
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Médecin non trouvé"
        )
    
    # Convertir ObjectId en string pour le retour
    doctor["_id"] = str(doctor["_id"])
    
    return doctor