
from typing import List

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.user import User
from app.schemas.user import PatientResponse
from app.utils.auth import get_current_user

router = APIRouter(prefix="/users", tags=["Users"])


# Get all patients
@router.get("/patients", response_model=List[PatientResponse])
def get_patients(db: Session = Depends(get_db)):
    patients = db.query(User).filter(User.role == "patient").all()

    return [
        PatientResponse(
            id=p.id,
            name=p.full_name,
            email=p.email
        )
        for p in patients
    ]


# Get currently logged-in user's profile
@router.get("/me")
def get_my_profile(
    current_user: User = Depends(get_current_user)
):
    return {
        "id": current_user.id,
        "full_name": current_user.full_name,
        "email": current_user.email,
        "role": current_user.role,
    }
