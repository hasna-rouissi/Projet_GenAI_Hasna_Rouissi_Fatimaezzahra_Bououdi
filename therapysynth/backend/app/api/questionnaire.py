from fastapi import APIRouter, Depends
from app.services.questionnaire_service import generate_questionnaire

router = APIRouter(prefix="/questionnaire")

@router.get("/")
def get_patient_questionnaire(current_user=Depends(get_current_user)):
    return generate_questionnaire(
        current_user.symptoms,
        vector_store
    )
