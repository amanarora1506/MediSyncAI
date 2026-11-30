from uuid import uuid4
from typing import Literal

from fastapi import APIRouter, Depends, HTTPException, status
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.appointment import Appointment
from app.models.doctor import DoctorProfile
from app.models.patient import PatientProfile
from app.schemas.appointment import AppointmentCreate, AppointmentResponse
from app.utils.auth import get_current_user
from app.models.user import User
from app.routes.notifications import create_notification


router = APIRouter(
    prefix="/appointments",
    tags=["Appointments"],
)


class AppointmentStatusUpdate(BaseModel):
    status: Literal["confirmed", "rejected", "completed", "cancelled"]


@router.post(
    "/book",
    response_model=AppointmentResponse,
    status_code=status.HTTP_201_CREATED,
)
def book_appointment(
    appointment_in: AppointmentCreate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Only patients can book appointments.
    if current_user.role != "patient":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only patients can book appointments",
        )

    patient = (
        db.query(PatientProfile)
        .filter(PatientProfile.user_id == current_user.id)
        .first()
    )
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found",
        )

    doctor = (
        db.query(DoctorProfile)
        .filter(DoctorProfile.id == appointment_in.doctor_id)
        .first()
    )
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor not found",
        )

    reference_id = f"MSAI-{uuid4().hex[:10].upper()}"
    appointment = Appointment(
        patient_id=patient.id,
        doctor_id=doctor.id,
        appointment_time=appointment_in.appointment_time,
        status="scheduled",
        reference_id=reference_id,
    )

    db.add(appointment)
    db.flush()

    create_notification(
        db=db,
        user_id=doctor.user_id,
        title="New appointment request",
        message="A patient has booked an appointment with you. Please review the request.",
        notification_type="appointment",
        related_id=appointment.id,
    )

    db.commit()
    db.refresh(appointment)
    return appointment


@router.get("/my")
def get_my_appointments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    # Existing patient appointment-history endpoint.
    if current_user.role != "patient":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only patients can view their appointments",
        )

    patient = (
        db.query(PatientProfile)
        .filter(PatientProfile.user_id == current_user.id)
        .first()
    )
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient profile not found",
        )

    appointments = (
        db.query(Appointment)
        .filter(Appointment.patient_id == patient.id)
        .order_by(Appointment.appointment_time.desc())
        .all()
    )

    return [
        {
            "appointment_id": appointment.id,
            "reference_id": appointment.reference_id,
            "doctor_id": appointment.doctor_id,
            "appointment_time": appointment.appointment_time,
            "status": appointment.status,
        }
        for appointment in appointments
    ]


@router.get("/doctor/my")
def get_doctor_appointments(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return appointments belonging only to the logged-in doctor."""
    if current_user.role != "doctor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors can view this appointment list",
        )

    doctor = (
        db.query(DoctorProfile)
        .filter(DoctorProfile.user_id == current_user.id)
        .first()
    )
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor profile not found",
        )

    appointments = (
        db.query(Appointment)
        .filter(Appointment.doctor_id == doctor.id)
        .order_by(Appointment.appointment_time.asc())
        .all()
    )

    return [
        {
            "appointment_id": appointment.id,
            "reference_id": appointment.reference_id,
            "patient_id": appointment.patient_id,
            "appointment_time": appointment.appointment_time,
            "status": appointment.status,
            "reason": appointment.reason,
            "notes": appointment.notes,
            "created_at": appointment.created_at,
        }
        for appointment in appointments
    ]


@router.patch("/{appointment_id}/doctor-status")
def update_doctor_appointment_status(
    appointment_id: int,
    status_in: AppointmentStatusUpdate,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Allow only valid one-way status transitions for the authenticated doctor's appointments."""
    if current_user.role != "doctor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors can update appointment status",
        )

    doctor = (
        db.query(DoctorProfile)
        .filter(DoctorProfile.user_id == current_user.id)
        .first()
    )
    if not doctor:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Doctor profile not found",
        )

    appointment = (
        db.query(Appointment)
        .filter(
            Appointment.id == appointment_id,
            Appointment.doctor_id == doctor.id,
        )
        .first()
    )
    if not appointment:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Appointment not found for this doctor",
        )

    # Allowed workflow:
    # scheduled -> confirmed | rejected | cancelled
    # confirmed -> completed | cancelled
    # rejected/completed/cancelled -> no further transitions
    allowed_transitions = {
        "scheduled": {"confirmed", "rejected", "cancelled"},
        "confirmed": {"completed", "cancelled"},
        "rejected": set(),
        "completed": set(),
        "cancelled": set(),
    }

    current_status = appointment.status
    requested_status = status_in.status

    if requested_status not in allowed_transitions.get(current_status, set()):
        raise HTTPException(
            status_code=status.HTTP_409_CONFLICT,
            detail=(
                f"Cannot change appointment status from '{current_status}' "
                f"to '{requested_status}'."
            ),
        )

    appointment.status = requested_status
    patient = (
        db.query(PatientProfile)
        .filter(PatientProfile.id == appointment.patient_id)
        .first()
    )
    if patient:
        status_label = requested_status.replace("_", " ").title()
        create_notification(
            db=db,
            user_id=patient.user_id,
            title=f"Appointment {status_label}",
            message=f"Your doctor has updated your appointment status to {status_label.lower()}.",
            notification_type="appointment",
            related_id=appointment.id,
        )
    db.commit()
    db.refresh(appointment)

    return {
        "message": "Appointment status updated successfully",
        "appointment_id": appointment.id,
        "reference_id": appointment.reference_id,
        "status": appointment.status,
    }
