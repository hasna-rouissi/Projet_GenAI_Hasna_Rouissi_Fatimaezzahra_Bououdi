from pydantic import BaseModel, EmailStr
from typing import Optional
from datetime import datetime
from bson import ObjectId

class Patient(BaseModel):
    id: Optional[str]
    first_name: str
    last_name: str
    email: EmailStr
    hashed_password: str

    age: Optional[int] = None
    profession: Optional[str] = None
    category: str  # depression, anxiety, etc
    medical_history: Optional[str] = None

    assigned_doctor_id: Optional[str] = None

    created_at: datetime = datetime.utcnow()
