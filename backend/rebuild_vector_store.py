
import os
import pickle
import shutil
from datetime import datetime

import faiss
import numpy as np

from app.ai.embedding_service import generate_embedding
from app.database.database import SessionLocal
from app.models.prescription import Prescription


VECTOR_STORE_DIR = "vector_store"
INDEX_PATH = os.path.join(VECTOR_STORE_DIR, "medical_records.index")
METADATA_PATH = os.path.join(VECTOR_STORE_DIR, "metadata.pkl")


def build_prescription_text(prescription):
    lines = [
        f"Prescription ID: {prescription.id}",
        "",
        "Medicines:",
    ]

    for medicine in prescription.medicines:
        if not medicine.medicine_name:
            continue

        lines.append(f"- {medicine.medicine_name}")

        if medicine.dosage:
            lines.append(f"  Dosage: {medicine.dosage}")

        if medicine.frequency:
            lines.append(f"  Frequency: {medicine.frequency}")

        if medicine.duration:
            lines.append(f"  Duration: {medicine.duration}")

        if medicine.instructions:
            lines.append(f"  Instructions: {medicine.instructions}")

    return "\n".join(lines)


def rebuild_vector_store():
    os.makedirs(VECTOR_STORE_DIR, exist_ok=True)

    db = SessionLocal()

    try:
        prescriptions = (
            db.query(Prescription)
            .filter(Prescription.patient_id.isnot(None))
            .all()
        )

        metadata_list = []
        embeddings = []

        for prescription in prescriptions:
            text = build_prescription_text(prescription)

            medicine_lines = [
                line for line in text.splitlines()
                if line.startswith("- ")
            ]

            if not medicine_lines:
                print(
                    f"Skipping empty prescription: "
                    f"{prescription.id}"
                )
                continue

            embedding = generate_embedding(
                text,
                task_type="RETRIEVAL_DOCUMENT",
            )

            embeddings.append(embedding)

            metadata_list.append({
                "patient_id": prescription.patient_id,
                "prescription_id": prescription.id,
                "text": text,
            })

            print(
                f"Prepared prescription {prescription.id} "
                f"for patient {prescription.patient_id}"
            )

        if not embeddings:
            print("No valid prescriptions found. Existing index preserved.")
            return

        vectors = np.asarray(embeddings, dtype="float32")

        if vectors.ndim != 2 or not np.isfinite(vectors).all():
            raise ValueError("Invalid embedding data.")

        if len(vectors) != len(metadata_list):
            raise ValueError("Embedding and metadata count mismatch.")

        index = faiss.IndexFlatL2(vectors.shape[1])
        index.add(vectors)

        if index.ntotal != len(metadata_list):
            raise ValueError("FAISS and metadata count mismatch.")

        # Backup existing files before replacement.
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")

        for path in (INDEX_PATH, METADATA_PATH):
            if os.path.exists(path):
                backup_path = f"{path}.{timestamp}.bak"
                shutil.copy2(path, backup_path)
                print(f"Backup created: {backup_path}")

        # Write temporary files first.
        temp_index = INDEX_PATH + ".tmp"
        temp_metadata = METADATA_PATH + ".tmp"

        faiss.write_index(index, temp_index)

        with open(temp_metadata, "wb") as file:
            pickle.dump(metadata_list, file)

        # Replace existing files.
        os.replace(temp_index, INDEX_PATH)
        os.replace(temp_metadata, METADATA_PATH)

        print("\n========== REBUILD COMPLETE ==========")
        print("Valid prescriptions indexed:", len(metadata_list))
        print("FAISS vectors:", index.ntotal)
        print("Vector dimensions:", vectors.shape[1])
        print("======================================")

    finally:
        db.close()


if __name__ == "__main__":
    rebuild_vector_store()
