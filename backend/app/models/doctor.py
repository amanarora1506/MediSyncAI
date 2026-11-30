from sqlalchemy import Column, Integer, ForeignKey, String
from sqlalchemy.orm import relationship

from app.database.database import Base


class DoctorProfile(Base):
    __tablename__ = "doctor_profiles"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    user_id = Column(
        Integer,
        ForeignKey("users.id"),
        unique=True,
        nullable=False,
    )

    specialty_id = Column(
        Integer,
        ForeignKey("specialties.id"),
        nullable=False,
    )

    qualification = Column(
        String,
        nullable=True,
    )

    experience_years = Column(
        Integer,
        nullable=True,
    )

    registration_number = Column(
        String,
        nullable=True,
    )

    clinic_name = Column(
        String,
        nullable=True,
    )

    clinic_address = Column(
        String,
        nullable=True,
    )

    phone = Column(
        String,
        nullable=True,
    )

    user = relationship(
        "User",
        back_populates="doctor_profile",
    )

    specialty = relationship(
        "Specialty",
        back_populates="doctors",
    )

    appointments = relationship(
        "Appointment",
        back_populates="doctor",
    )