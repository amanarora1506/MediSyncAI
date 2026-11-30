from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.ai.rag_service import (
    StructuredAIAnswer,
    answer_medical_question,
)
from app.utils.auth import get_current_user
from app.models.user import User
from app.models.patient import PatientProfile
from app.database.database import get_db


router = APIRouter(
    prefix="/ai",
    tags=["AI Assistant"],
)


class AIQuestionRequest(BaseModel):
    question: str


@router.post(
    "/ask",
    response_model=StructuredAIAnswer,
)
def ask_ai(
    request: AIQuestionRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "patient":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only patients can use the AI assistant",
        )

    if not request.question.strip():
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Question cannot be empty",
        )

    patient_profile = (
        db.query(PatientProfile)
        .filter(PatientProfile.user_id == current_user.id)
        .first()
    )

    if not patient_profile:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found",
        )

    try:
        return answer_medical_question(
            question=request.question,
            patient_id=patient_profile.id,
            db=db,
        )

    except Exception as exc:
        print("AI ASSISTANT ERROR:", repr(exc))

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="AI assistant failed. Please try again.",
        ) from exc
