
from app.database.database import SessionLocal
from app.models.prescription import Prescription

db = SessionLocal()

try:
    prescriptions = db.query(Prescription).all()

    print("\n========== PRESCRIPTION DIAGNOSTIC ==========")

    for prescription in prescriptions:
        medicines = prescription.medicines

        print(f"\nPrescription ID: {prescription.id}")
        print(f"Patient ID: {prescription.patient_id}")
        print(f"Medicine Count: {len(medicines)}")

        for medicine in medicines:
            print(
                f"  - {medicine.medicine_name} | "
                f"Dosage: {medicine.dosage}"
            )

    print("\n=============================================")

finally:
    db.close()
