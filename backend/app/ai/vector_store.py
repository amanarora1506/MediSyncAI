import os
import pickle

import faiss
import numpy as np


VECTOR_STORE_DIR = os.getenv("VECTOR_STORE_DIR", "vector_store")
INDEX_PATH = os.path.join(VECTOR_STORE_DIR, "medical_records.index")
METADATA_PATH = os.path.join(VECTOR_STORE_DIR, "metadata.pkl")


def save_vector(
    embedding: list[float],
    metadata: dict,
):
    """
    Save a medical-record embedding into FAISS.

    A record is uniquely identified using:
    patient_id + prescription_id

    If the same record is already indexed, it will not
    be added again.
    """

    os.makedirs(VECTOR_STORE_DIR, exist_ok=True)

    patient_id = metadata.get("patient_id")
    prescription_id = metadata.get("prescription_id")

    if patient_id is None or prescription_id is None:
        raise ValueError(
            "Metadata must contain patient_id and prescription_id."
        )

    # Load existing metadata first.
    if os.path.exists(METADATA_PATH):
        with open(METADATA_PATH, "rb") as file:
            metadata_list = pickle.load(file)
    else:
        metadata_list = []

    # Check whether this record is already indexed.
    for existing_metadata in metadata_list:
        if (
            existing_metadata.get("patient_id") == patient_id
            and existing_metadata.get("prescription_id") == prescription_id
        ):
            print(
                f"Vector already exists for "
                f"patient {patient_id}, "
                f"prescription {prescription_id}. Skipping."
            )
            return

    vector = np.array([embedding], dtype="float32")

    if os.path.exists(INDEX_PATH):
        index = faiss.read_index(INDEX_PATH)
    else:
        dimension = len(embedding)
        index = faiss.IndexFlatL2(dimension)

    index.add(vector)

    faiss.write_index(index, INDEX_PATH)

    metadata_list.append(metadata)

    with open(METADATA_PATH, "wb") as file:
        pickle.dump(metadata_list, file)

    print(
        f"Vector saved for "
        f"patient {patient_id}, "
        f"prescription {prescription_id}."
    )

def search_vectors(
    query_embedding: list[float],
    patient_id: int,
    top_k: int = 5,
):
    """
    Search FAISS for semantically similar medical records
    belonging only to the requested patient.
    """

    if not os.path.exists(INDEX_PATH):
        return []

    if not os.path.exists(METADATA_PATH):
        return []

    index = faiss.read_index(INDEX_PATH)

    if index.ntotal == 0:
        return []

    query_vector = np.array(
        [query_embedding],
        dtype="float32",
    )

    distances, indices = index.search(
        query_vector,
        index.ntotal,
    )

    with open(METADATA_PATH, "rb") as file:
        metadata_list = pickle.load(file)

    results = []

    for distance, index_id in zip(
        distances[0],
        indices[0],
    ):
        if index_id < 0:
            continue

        metadata = metadata_list[index_id]

        # IMPORTANT:
        # Only return records belonging to this patient.
        if metadata.get("patient_id") != patient_id:
            continue

        results.append(
            {
                "distance": float(distance),
                "metadata": metadata,
            }
        )

        if len(results) >= top_k:
            break

    return results