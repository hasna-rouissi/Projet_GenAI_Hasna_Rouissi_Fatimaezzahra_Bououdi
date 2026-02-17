from pydantic import BaseModel
from typing import Optional

class ProtocolCreate(BaseModel):
    patient_id: str
    doctor_id: str
    protocol_text: str
    generated_by: str
    status: str  # pinned / approved / rejected
