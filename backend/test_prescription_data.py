from app.database.database import SessionLocal
from app.models.prescription import Prescription
from app.models.prescription_medicine import PrescriptionMedicine


db = SessionLocal()

try:
    prescription_id = 21

    prescription = (
        db.query(Prescription)
        .filter(Prescription.id == prescription_id)
        .first()
    )

    if not prescription:
        print("Prescription not found.")
    else:
        print("\n========== PRESCRIPTION ==========")
        print("ID:", prescription.id)
        print("Filename:", prescription.filename)
        print("Patient ID:", prescription.patient_id)
        print("Doctor ID:", prescription.doctor_id)

        medicines = (
            db.query(PrescriptionMedicine)
            .filter(
                PrescriptionMedicine.prescription_id == prescription_id
            )
            .all()
        )

        print("\n========== MEDICINES ==========")

        if not medicines:
            print("No medicines found.")
        else:
            for medicine in medicines:
                print("\nMedicine:", medicine.medicine_name)
                print("Dosage:", medicine.dosage)
                print("Frequency:", medicine.frequency)
                print("Duration:", medicine.duration)
                print("Instructions:", medicine.instructions)
                print("Confidence:", medicine.confidence_score)

        print("\n================================")

finally:
    db.close()