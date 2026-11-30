
from app.ai.embedding_service import generate_embedding
from app.ai.vector_store import search_vectors

query = "What medicines were prescribed to me?"

query_embedding = generate_embedding(
    query,
    task_type="RETRIEVAL_QUERY"
)

print("\n========== PATIENT 20 SEARCH ==========")

results_20 = search_vectors(
    query_embedding,
    patient_id=20,
    top_k=5,
)

for result in results_20:
    metadata = result["metadata"]
    print(
        f"Patient ID: {metadata['patient_id']} | "
        f"Prescription ID: {metadata['prescription_id']} | "
        f"Distance: {result['distance']}"
    )

print("\n========== PATIENT 999 SEARCH ==========")

results_999 = search_vectors(
    query_embedding,
    patient_id=999,
    top_k=5,
)

for result in results_999:
    metadata = result["metadata"]
    print(
        f"Patient ID: {metadata['patient_id']} | "
        f"Prescription ID: {metadata['prescription_id']} | "
        f"Distance: {result['distance']}"
    )

# Security assertions
assert all(
    r["metadata"]["patient_id"] == 20 for r in results_20
), "Patient 20 received another patient's data!"

assert all(
    r["metadata"]["patient_id"] == 999 for r in results_999
), "Patient 999 received another patient's data!"

print("\nPATIENT ISOLATION TEST PASSED")
