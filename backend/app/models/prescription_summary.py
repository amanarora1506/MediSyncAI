from sqlalchemy import Column, Integer, Text, DateTime, ForeignKey, func
from sqlalchemy.orm import relationship

from app.database.database import Base


class PrescriptionSummary(Base):
    __tablename__ = "prescription_summaries"

    id = Column(
        Integer,
        primary_key=True,
        index=True,
    )

    prescription_id = Column(
        Integer,
        ForeignKey("prescriptions.id"),
        unique=True,
        nullable=False,
    )

    summary = Column(
        Text,
        nullable=False,
    )

    created_at = Column(
        DateTime,
        server_default=func.now(),
    )

    prescription = relationship(
        "Prescription",
        back_populates="summary_record",
    )