from datetime import date

from pydantic import BaseModel


class PatientProfileUpdate(BaseModel):
    date_of_birth: date | None = None
    gender: str | None = None
    phone: str | None = None
    address: str | None = None
    blood_group: str | None = None
    emergency_contact: str | None = None


class PatientProfileResponse(BaseModel):
    id: int
    user_id: int
    date_of_birth: date | None = None
    gender: str | None = None
    phone: str | None = None
    address: str | None = None
    blood_group: str | None = None
    emergency_contact: str | None = None

    class Config:
        orm_mode = True
