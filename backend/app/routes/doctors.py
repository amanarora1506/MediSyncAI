from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session

from app.database.database import get_db
from app.models.appointment import Appointment
from app.models.doctor import DoctorProfile
from app.models.patient import PatientProfile
from app.models.prescription import Prescription
from app.models.specialty import Specialty
from app.models.user import User
from app.utils.auth import get_current_user


router = APIRouter(
    prefix="/doctors",
    tags=["Doctors"],
)


def _get_current_doctor(current_user: User, db: Session) -> DoctorProfile:
    if current_user.role != "doctor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors can access this resource",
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
    return doctor


@router.get("/specialties")
def get_specialties(db: Session = Depends(get_db)):
    specialties = db.query(Specialty).all()
    return [
        {
            "id": specialty.id,
            "name": specialty.name,
            "description": specialty.description,
        }
        for specialty in specialties
    ]


@router.get("/specialty/{specialty_id}")
def get_doctors_by_specialty(
    specialty_id: int,
    db: Session = Depends(get_db),
):
    specialty = (
        db.query(Specialty)
        .filter(Specialty.id == specialty_id)
        .first()
    )
    if not specialty:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Specialty not found",
        )

    doctors = (
        db.query(DoctorProfile)
        .join(User, DoctorProfile.user_id == User.id)
        .filter(DoctorProfile.specialty_id == specialty_id)
        .all()
    )

    return [
        {
            "doctor_id": doctor.id,
            "user_id": doctor.user_id,
            "name": doctor.user.full_name,
            "email": doctor.user.email,
            "specialty": doctor.specialty.name,
            "qualification": doctor.qualification,
            "experience_years": doctor.experience_years,
        }
        for doctor in doctors
    ]


@router.get("/me")
def get_my_doctor_profile(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """Return the authenticated doctor's own profile."""
    doctor = _get_current_doctor(current_user, db)
    return {
        "doctor_id": doctor.id,
        "user_id": doctor.user_id,
        "name": current_user.full_name,
        "email": current_user.email,
        "phone": doctor.phone,
        "specialty_id": doctor.specialty_id,
        "specialty": doctor.specialty.name if doctor.specialty else None,
        "qualification": doctor.qualification,
        "experience_years": doctor.experience_years,
        "registration_number": doctor.registration_number,
        "clinic_name": doctor.clinic_name,
        "clinic_address": doctor.clinic_address,
    }


@router.get("/patients")
def get_assigned_patients(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Return distinct patients who have at least one appointment with this doctor.
    A doctor cannot retrieve patients assigned to another doctor.
    """
    doctor = _get_current_doctor(current_user, db)

    patients = (
        db.query(PatientProfile)
        .join(Appointment, Appointment.patient_id == PatientProfile.id)
        .filter(Appointment.doctor_id == doctor.id)
        .all()
    )

    # Remove duplicates while preserving query order.
    unique_patients = {patient.id: patient for patient in patients}

    response = []
    for patient in unique_patients.values():
        patient_appointments = (
            db.query(Appointment)
            .filter(
                Appointment.doctor_id == doctor.id,
                Appointment.patient_id == patient.id,
            )
            .order_by(Appointment.appointment_time.desc())
            .all()
        )

        response.append(
            {
                "patient_id": patient.id,
                "user_id": patient.user_id,
                "name": patient.user.full_name if patient.user else None,
                "email": patient.user.email if patient.user else None,
                "phone": patient.phone,
                "date_of_birth": patient.date_of_birth,
                "gender": patient.gender,
                "blood_group": patient.blood_group,
                "address": patient.address,
                "appointments_count": len(patient_appointments),
                "latest_appointment": (
                    patient_appointments[0].appointment_time
                    if patient_appointments
                    else None
                ),
            }
        )

    return response


@router.get("/patients/{patient_id}/prescriptions")
def get_assigned_patient_prescriptions(
    patient_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    """
    Return prescription metadata only when the patient has an appointment
    with the authenticated doctor. File system paths are never exposed.

    For doctor-uploaded prescriptions, include the uploading doctor's name
    and specialty. For patient-uploaded records, identify the patient as the
    uploader; the original prescriber's identity is not inferred from the file.
    """
    doctor = _get_current_doctor(current_user, db)

    patient = (
        db.query(PatientProfile)
        .join(Appointment, Appointment.patient_id == PatientProfile.id)
        .filter(
            PatientProfile.id == patient_id,
            Appointment.doctor_id == doctor.id,
        )
        .first()
    )
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found or not assigned to this doctor",
        )

    prescriptions = (
        db.query(Prescription)
        .filter(Prescription.patient_id == patient_id)
        .order_by(Prescription.uploaded_at.desc())
        .all()
    )

    # Resolve the uploader's doctor profile for doctor-uploaded records.
    doctor_ids = {
        prescription.doctor_id
        for prescription in prescriptions
        if prescription.doctor_id is not None
    }
    doctor_profiles = {}
    if doctor_ids:
        doctor_profiles = {
            profile.id: profile
            for profile in db.query(DoctorProfile)
            .filter(DoctorProfile.id.in_(doctor_ids))
            .all()
        }

    response = []
    for prescription in prescriptions:
        uploader_name = None
        uploader_role = None
        uploader_specialty = None

        if prescription.source == "doctor_upload" and prescription.doctor_id:
            uploader_profile = doctor_profiles.get(prescription.doctor_id)
            if uploader_profile:
                uploader_name = (
                    uploader_profile.user.full_name
                    if uploader_profile.user
                    else None
                )
                uploader_specialty = (
                    uploader_profile.specialty.name
                    if uploader_profile.specialty
                    else None
                )
                uploader_role = "doctor"
        elif prescription.source == "patient_scan":
            uploader_name = patient.user.full_name if patient.user else None
            uploader_role = "patient"

        response.append(
            {
                "prescription_id": prescription.id,
                "filename": prescription.filename,
                "uploaded_at": prescription.uploaded_at,
                "uploaded_by": prescription.uploaded_by,
                "uploaded_by_name": uploader_name,
                "uploaded_by_role": uploader_role,
                "uploaded_by_specialty": uploader_specialty,
                "doctor_id": prescription.doctor_id,
                "source": prescription.source,
                "general_instructions": prescription.general_instructions,
                "medical_record_id": prescription.medical_record_id,
            }
        )

    return response
