
from app.database.database import SessionLocal
from app.models.prescription import Prescription
from app.ai.embedding_service import generate_embedding
from app.ai.vector_store import save_vector


PRESCRIPTION_ID = 1


def main():
    db = SessionLocal()

    try:
        prescription = (
            db.query(Prescription)
            .filter(Prescription.id == PRESCRIPTION_ID)
            .first()
        )

        if not prescription:
            raise ValueError("Prescription ID 1 not found.")

        if not prescription.medicines:
            raise ValueError("No extracted medicines found.")

        text_parts = []

        for medicine in prescription.medicines:
            text_parts.append(
                f"Medicine: {medicine.medicine_name}\n"
                f"Dosage: {medicine.dosage or ''}\n"
                f"Frequency: {medicine.frequency or ''}\n"
                f"Duration: {medicine.duration or ''}\n"
                f"Instructions: {medicine.instructions or ''}"
            )

        prescription_text = "\n\n".join(text_parts)

        print("Patient Profile ID:", prescription.patient_id)
        print("Prescription ID:", prescription.id)
        print("Generating embedding...")

        embedding = generate_embedding(
            prescription_text,
            task_type="RETRIEVAL_DOCUMENT",
        )

        save_vector(
            embedding=embedding,
            metadata={
                "patient_id": prescription.patient_id,
                "prescription_id": prescription.id,
                "text": prescription_text,
            },
        )

        print("Indexing process completed.")

    except Exception as exc:
        print("INDEXING ERROR:", repr(exc))

    finally:
        db.close()


if __name__ == "__main__":
    main()
