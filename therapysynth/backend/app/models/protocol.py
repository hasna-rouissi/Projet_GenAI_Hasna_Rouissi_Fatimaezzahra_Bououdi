# app/models/protocol.py - VERSION COMPLÈTE AVEC REJET
from pydantic import BaseModel, Field
from typing import List, Dict, Optional, Any
from datetime import datetime
from enum import Enum
from bson import ObjectId

# === ENUMS ===
class ProtocolStatus(str, Enum):
    PENDING = "pending"
    VALIDATED = "validated"
    ACTIVE = "active"
    COMPLETED = "completed"
    REJECTED = "rejected"

class ActivityStatus(str, Enum):
    NOT_STARTED = "not_started"
    IN_PROGRESS = "in_progress"
    COMPLETED = "completed"
    SKIPPED = "skipped"

class DifficultyLevel(str, Enum):
    EASY = "facile"
    MEDIUM = "moyen"
    HARD = "difficile"

class RejectionReason(str, Enum):
    INSUFFICIENT_DATA = "insufficient_data"
    NEEDS_MORE_EVALUATION = "needs_more_evaluation"
    COMPLEX_CASE = "complex_case"
    NEEDS_SPECIALIZED_ATTENTION = "needs_specialized_attention"
    TECHNICAL_ERROR = "technical_error"
    OTHER = "other"

# === MODÈLE REJET ===
class ProtocolRejection(BaseModel):
    """Modèle pour le rejet d'un protocole"""
    protocol_id: str
    doctor_id: str
    reason: RejectionReason
    detailed_reason: Optional[str] = None
    recommendations: List[str] = []
    doctor_notes: Optional[str] = None
    suggested_retry_days: int = 3
    created_at: datetime = Field(default_factory=datetime.utcnow)
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat(),
            ObjectId: lambda v: str(v)
        }

# === MODÈLE NOTIFICATION REJET ===
class RejectionNotification(BaseModel):
    """Notification envoyée au patient lors du rejet"""
    recipient_id: str
    recipient_type: str = "patient"
    type: str = "protocol_rejected"
    title: str = "Protocole rejeté"
    message: str
    metadata: Dict[str, Any] = {}
    priority: str = "high"
    read: bool = False
    created_at: datetime = Field(default_factory=datetime.utcnow)

# === MODÈLES EXISTANTS (avec ajouts) ===
class ActivityBase(BaseModel):
    id: str
    title: str
    description: str
    instructions: str
    frequency: str
    duration_minutes: int
    difficulty_level: DifficultyLevel = DifficultyLevel.MEDIUM
    materials_needed: List[str] = []
    success_criteria: str = ""

class Activity(ActivityBase):
    status: ActivityStatus = ActivityStatus.NOT_STARTED
    completed: bool = False
    completed_at: Optional[datetime] = None
    notes: Optional[str] = None
    time_spent_minutes: Optional[int] = None

class Module(BaseModel):
    id: str
    week: int
    title: str
    description: str
    learning_objectives: List[str] = []
    activities: List[Activity] = []
    key_concepts: List[str] = []
    common_challenges: List[str] = []

class ProtocolContent(BaseModel):
    title: str
    description: str
    duration_weeks: int
    overall_objectives: List[str]
    modules: List[Module]
    therapeutic_techniques: List[str]
    progress_monitoring: str
    safety_considerations: str
    ai_metadata: Dict[str, Any]

class ProtocolBase(BaseModel):
    title: str
    description: str
    severity: str
    score: int

class ProtocolCreate(ProtocolBase):
    patient_id: str
    questionnaire_data: Dict[str, Any]
    severity: str
    score: int

# === MODÈLE MISE À JOUR AVEC REJET ===
class ProtocolUpdate(BaseModel):
    title: Optional[str] = None
    description: Optional[str] = None
    content: Optional[Dict[str, Any]] = None
    status: Optional[ProtocolStatus] = None
    feedback: Optional[str] = None
    rejection_reason: Optional[str] = None
    doctor_notes: Optional[str] = None

# === MODÈLE COMPLET PROTOCOLE ===
class ProtocolResponse(BaseModel):
    id: str = Field(alias="_id")
    patient_id: str
    patient_name: str
    patient_email: Optional[str] = None
    patient_age: Optional[int] = None
    patient_gender: Optional[str] = None
    patient_symptoms: Optional[str] = None
    
    doctor_id: str
    doctor_name: str
    doctor_specialization: Optional[str] = ""
    
    # Informations du questionnaire
    questionnaire_type: str
    score: int
    severity: str
    
    # Contenu
    title: str
    description: str
    content: Dict[str, Any]
    
    # Statut et dates
    status: ProtocolStatus
    created_at: datetime
    validated_at: Optional[datetime] = None
    rejected_at: Optional[datetime] = None
    rejection_reason: Optional[str] = None
    rejection_details: Optional[Dict[str, Any]] = None
    doctor_notes: Optional[str] = None
    started_at: Optional[datetime] = None
    completed_at: Optional[datetime] = None
    
    # Progression
    progress_percentage: float
    completed_activities: int
    total_activities: int
    duration_weeks: int = 8
    current_week: int = 1
    
    # Métadonnées
    generated_by: str
    doctor_modified: bool
    updated_at: Optional[datetime] = None
    feedback: Optional[str] = ""
    llm_model: Optional[str] = "none"
    
    # Flags
    requires_retry: bool = False
    retry_suggested_date: Optional[datetime] = None
    can_retry_now: bool = False

    class Config:
        from_attributes = True
        populate_by_name = True
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

# === REQUÊTE REJET ===
class ProtocolRejectRequest(BaseModel):
    """Requête pour rejeter un protocole"""
    reason: RejectionReason
    detailed_reason: Optional[str] = None
    doctor_notes: Optional[str] = None
    recommendations: List[str] = []
    suggested_retry_days: int = 3
    
    class Config:
        schema_extra = {
            "example": {
                "reason": "needs_more_evaluation",
                "detailed_reason": "Les symptômes rapportés nécessitent une évaluation plus approfondie",
                "doctor_notes": "Veuillez refaire le questionnaire après 3 jours de repos",
                "recommendations": [
                    "Reprendre le questionnaire dans 3 jours",
                    "Consulter un spécialiste si les symptômes persistent"
                ],
                "suggested_retry_days": 3
            }
        }

# === RÉPONSE REJET ===
class ProtocolRejectResponse(BaseModel):
    """Réponse après rejet d'un protocole"""
    success: bool
    message: str
    protocol_id: str
    patient_notified: bool
    next_recommendation: str
    rejection_record_id: Optional[str] = None
    
    class Config:
        schema_extra = {
            "example": {
                "success": True,
                "message": "Protocole rejeté avec succès",
                "protocol_id": "1234567890abcdef",
                "patient_notified": True,
                "next_recommendation": "Patient invité à refaire questionnaire dans 3 jours",
                "rejection_record_id": "abcdef1234567890"
            }
        }

# === MODÈLE POUR AFFICHAGE INTERFACE ===
class ProtocolForDisplay(BaseModel):
    """Format simplifié pour l'affichage dans l'interface"""
    id: str
    title: str
    description: str
    status: ProtocolStatus
    severity: str
    score: int
    created_at: datetime
    doctor_name: str
    patient_name: str
    rejection_info: Optional[Dict[str, Any]] = None
    can_retry: bool = False
    
    class Config:
        json_encoders = {
            datetime: lambda v: v.isoformat()
        }

from pydantic import BaseModel
from typing import Optional
from datetime import datetime

class ActivityCompletion(BaseModel):
    """Modèle pour la complétion d'activité"""
    activity_id: str
    completed_at: Optional[datetime] = None
    notes: Optional[str] = None
    time_spent: Optional[int] = None
    mood_before: Optional[int] = None
    mood_after: Optional[int] = None
    skipped: bool = False