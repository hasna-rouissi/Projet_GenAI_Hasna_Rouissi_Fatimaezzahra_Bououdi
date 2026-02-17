from pydantic import BaseModel
from typing import List


class Question(BaseModel):
    question: str


class QuestionnaireResponse(BaseModel):
    patient_id: str
    questions: List[Question]
