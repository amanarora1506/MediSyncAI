from datetime import datetime

from pydantic import BaseModel


class AppointmentCreate(BaseModel):
    doctor_id: int
    appointment_time: datetime


class AppointmentResponse(BaseModel):
    id: int
    reference_id: str
    patient_id: int
    doctor_id: int
    appointment_time: datetime
    status: str
    created_at: datetime

    class Config:
        orm_mode = True

class MyAppointmentResponse(BaseModel):
    id: int
    reference_id: str
    doctor_id: int
    appointment_time: datetime
    status: str
    created_at: datetime

    class Config:
        orm_mode = True