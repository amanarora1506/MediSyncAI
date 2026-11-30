from sqlalchemy import Column, Integer, String
from sqlalchemy.orm import relationship

from app.database.database import Base


class Specialty(Base):
    __tablename__ = "specialties"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    name = Column(
        String,
        unique=True,
        nullable=False,
    )

    description = Column(
        String,
        nullable=True,
    )

    doctors = relationship(
        "DoctorProfile",
        back_populates="specialty",
    )