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


class MedicalRecord(Base):
    __tablename__ = "medical_records"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    patient_id = Column(
        Integer,
        ForeignKey("patient_profiles.id"),
        nullable=False,
    )

    appointment_id = Column(
        Integer,
        ForeignKey("appointments.id"),
        nullable=True,
    )

    record_type = Column(
        String,
        nullable=False,
    )

    title = Column(
        String,
        nullable=True,
    )

    diagnosis = Column(
        Text,
        nullable=True,
    )

    symptoms = Column(
        Text,
        nullable=True,
    )

    doctor_notes = Column(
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

    updated_at = Column(
        DateTime,
        server_default=func.now(),
        onupdate=func.now(),
    )

    patient = relationship(
        "PatientProfile",
        back_populates="medical_records",
    )

    appointment = relationship(
        "Appointment",
        back_populates="medical_record",
    )

    prescriptions = relationship(
        "Prescription",
        back_populates="medical_record",
    )