from pydantic import BaseModel, EmailStr, Field, validator
from typing import List, Optional, Dict, Any
from datetime import datetime
import re

class PatientCreate(BaseModel):
    full_name: str = Field(..., min_length=2, max_length=100, description="Nom complet du patient")
    email: EmailStr = Field(..., description="Email valide du patient")
    password: str = Field(..., min_length=6, description="Mot de passe d'au moins 6 caractères")
    age: int = Field(..., ge=18, le=100, description="Âge entre 18 et 100 ans")
    symptoms: List[str] = Field(
        default=[],
        description="Liste des symptômes du patient",
        example=["tristesse", "fatigue", "insomnie"]
    )
    doctor_id: Optional[str] = Field(None, description="ID du médecin référent")
    
    @validator('full_name')
    def validate_full_name(cls, v):
        if not re.match(r'^[a-zA-ZÀ-ÿ\s\-]{2,100}$', v):
            raise ValueError('Le nom doit contenir uniquement des lettres, espaces et tirets')
        return v.title()
    
    @validator('symptoms', each_item=True)
    def validate_symptoms(cls, v):
        if len(v) < 2:
            raise ValueError('Chaque symptôme doit avoir au moins 2 caractères')
        return v.lower()
    
    class Config:
        json_schema_extra = {
            "example": {
                "full_name": "Marie Dubois",
                "email": "marie.dubois@example.com",
                "password": "securepassword123",
                "age": 32,
                "symptoms": ["tristesse", "fatigue", "insomnie"],
                "doctor_id": "65f1a2b3c4d5e6f7890a1b2c"
            }
        }

class PatientLogin(BaseModel):
    email: EmailStr
    password: str
    
    class Config:
        json_schema_extra = {
            "example": {
                "email": "marie.dubois@example.com",
                "password": "securepassword123"
            }
        }

class PatientResponse(BaseModel):
    id: str
    full_name: str
    email: str
    age: int
    symptoms: List[str]
    doctor_id: Optional[str] = None
    created_at: datetime
    
    class Config:
        from_attributes = True
        json_schema_extra = {
            "example": {
                "id": "507f1f77bcf86cd799439011",
                "full_name": "Marie Dubois",
                "email": "marie.dubois@example.com",
                "age": 32,
                "symptoms": ["tristesse", "fatigue"],
                "doctor_id": "65f1a2b3c4d5e6f7890a1b2c",
                "created_at": "2024-01-01T12:00:00Z"
            }
        }

class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"
    
    class Config:
        json_schema_extra = {
            "example": {
                "access_token": "eyJ0eXAiOiJKV1QiLCJhbGciOiJIUzI1NiJ9...",
                "token_type": "bearer"
            }
        }