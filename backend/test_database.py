from sqlalchemy import inspect

from app.database.database import Base, engine

# Import all models so SQLAlchemy knows about every table.
from app.models.user import User
from app.models.prescription import Prescription
from app.models.prescription_summary import PrescriptionSummary
from app.models.prescription_medicine import PrescriptionMedicine
from app.models.specialty import Specialty
from app.models.patient import PatientProfile
from app.models.doctor import DoctorProfile
from app.models.appointment import Appointment
from app.models.medical_record import MedicalRecord

Base.metadata.create_all(bind=engine)

inspector = inspect(engine)

tables = inspector.get_table_names()

print("\nDatabase tables:\n")

for table in tables:
    print(f"- {table}")

print("\nChecking required tables:\n")

required_tables = [
    "users",
    "prescriptions",
    "prescription_summaries",
    "prescription_medicines",
    "specialties",
    "patient_profiles",
    "doctor_profiles",
    "appointments",
    "medical_records",
]

for table in required_tables:
    if table in tables:
        print(f"OK: {table}")
    else:
        print(f"MISSING: {table}")

print("\nChecking prescription columns:\n")

columns = inspector.get_columns("prescriptions")
column_names = {column["name"] for column in columns}

required_columns = [
    "id",
    "filename",
    "filepath",
    "uploaded_at",
    "uploaded_by",
    "patient_id",
    "doctor_id",
    "medical_record_id",
]

for column in required_columns:
    if column in column_names:
        print(f"OK: prescriptions.{column}")
    else:
        print(f"MISSING: prescriptions.{column}")