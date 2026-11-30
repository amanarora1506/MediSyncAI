from sqlalchemy import Column, Integer, String, DateTime, Boolean, func
from sqlalchemy.orm import relationship

from app.database.database import Base


class User(Base):
    __tablename__ = "users"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    full_name = Column(
        String,
        nullable=False,
    )

    email = Column(
        String,
        unique=True,
        index=True,
        nullable=False,
    )

    password_hash = Column(
        String,
        nullable=False,
    )

    role = Column(
        String,
        nullable=False,
    )

    is_active = Column(
        Boolean,
        default=True,
        nullable=False,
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

    # --------------------------------------------------
    # PRESCRIPTIONS UPLOADED BY USER
    # --------------------------------------------------

    uploaded_prescriptions = relationship(
        "Prescription",
        foreign_keys="Prescription.uploaded_by",
        back_populates="uploader",
    )

    # --------------------------------------------------
    # PATIENT PROFILE
    # --------------------------------------------------

    patient_profile = relationship(
        "PatientProfile",
        back_populates="user",
        uselist=False,
    )

    # --------------------------------------------------
    # DOCTOR PROFILE
    # --------------------------------------------------

    doctor_profile = relationship(
        "DoctorProfile",
        back_populates="user",
        uselist=False,
    )