from pydantic import BaseModel, EmailStr
from typing import Optional


class PatientCreate(BaseModel):
    full_name: str
    email: EmailStr
    password: str
    age: int
    symptoms: Optional[str] = None
    doctor_id: str   # patient affecté à un seul médecin


class PatientLogin(BaseModel):
    email: EmailStr
    password: str
