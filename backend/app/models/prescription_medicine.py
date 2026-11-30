from sqlalchemy import Column, Integer, String, Float, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship

from app.database.database import Base


class PrescriptionMedicine(Base):
    __tablename__ = "prescription_medicines"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    prescription_id = Column(
        Integer,
        ForeignKey("prescriptions.id"),
        nullable=False,
    )

    medicine_name = Column(
        String,
        nullable=False,
    )

    generic_name = Column(
        String,
        nullable=True,
    )

    dosage = Column(
        String,
        nullable=True,
    )

    frequency = Column(
        String,
        nullable=True,
    )

    duration = Column(
        String,
        nullable=True,
    )

    instructions = Column(
        String,
        nullable=True,
    )

    confidence_score = Column(
        Float,
        nullable=True,
    )

    created_at = Column(
        DateTime,
        server_default=func.now(),
    )

    prescription = relationship(
        "Prescription",
        back_populates="medicines",
    )