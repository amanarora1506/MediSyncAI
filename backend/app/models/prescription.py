
from sqlalchemy import Column, Integer, String, DateTime, ForeignKey, Text, func
from sqlalchemy.orm import relationship

from app.database.database import Base


class Prescription(Base):
    __tablename__ = "prescriptions"

    id = Column(Integer, primary_key=True, index=True)
    filename = Column(String, nullable=False)
    filepath = Column(String, nullable=False)
    uploaded_at = Column(DateTime, server_default=func.now())

    uploaded_by = Column(Integer, ForeignKey("users.id"), nullable=False)
    patient_id = Column(Integer, ForeignKey("patient_profiles.id"), nullable=False)
    doctor_id = Column(Integer, ForeignKey("doctor_profiles.id"), nullable=True)
    medical_record_id = Column(Integer, ForeignKey("medical_records.id"), nullable=True)
    source = Column(String, nullable=False, default="patient_scan")

    general_instructions = Column(Text, nullable=True)

    uploader = relationship("User", foreign_keys=[uploaded_by], back_populates="uploaded_prescriptions")
    patient = relationship("PatientProfile", foreign_keys=[patient_id])
    doctor = relationship("DoctorProfile", foreign_keys=[doctor_id])
    medical_record = relationship("MedicalRecord", back_populates="prescriptions")
    summary_record = relationship("PrescriptionSummary", back_populates="prescription", uselist=False, cascade="all, delete-orphan")
    medicines = relationship("PrescriptionMedicine", back_populates="prescription", cascade="all, delete-orphan")
