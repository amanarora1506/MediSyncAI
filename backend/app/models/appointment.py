from sqlalchemy import (
    Column,
    Integer,
    String,
    DateTime,
    ForeignKey,
    Text,
    func,
)
from sqlalchemy.orm import relationship

from app.database.database import Base


class Appointment(Base):
    __tablename__ = "appointments"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    reference_id = Column(
        String,
        unique=True,
        index=True,
        nullable=False,
    )

    patient_id = Column(
        Integer,
        ForeignKey("patient_profiles.id"),
        nullable=False,
    )

    doctor_id = Column(
        Integer,
        ForeignKey("doctor_profiles.id"),
        nullable=False,
    )

    specialty_id = Column(
        Integer,
        ForeignKey("specialties.id"),
        nullable=True,
    )

    appointment_time = Column(
        DateTime,
        nullable=False,
    )

    status = Column(
        String,
        nullable=False,
        default="scheduled",
    )

    reason = Column(
        Text,
        nullable=True,
    )

    notes = Column(
        Text,
        nullable=True,
    )

    created_at = Column(
        DateTime,
        server_default=func.now(),
    )

    patient = relationship(
        "PatientProfile",
        back_populates="appointments",
    )

    doctor = relationship(
        "DoctorProfile",
        back_populates="appointments",
    )

    specialty = relationship(
        "Specialty",
    )

    medical_record = relationship(
        "MedicalRecord",
        back_populates="appointment",
        uselist=False,
    )