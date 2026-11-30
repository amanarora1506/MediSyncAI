
from app.ai.embedding_service import generate_embedding
from app.ai.vector_store import search_vectors

query = "What medicines and dosages are listed in my prescription?"

embedding = generate_embedding(
    query,
    task_type="RETRIEVAL_QUERY"
)

print("========== PATIENT 4 ==========")

results = search_vectors(
    embedding,
    patient_id=4,
    top_k=5
)

for result in results:
    print(result["metadata"])

print("\n========== PATIENT 20 ==========")

print(search_vectors(
    embedding,
    patient_id=20,
    top_k=5
))

print("\n========== PATIENT 999 ==========")

print(search_vectors(
    embedding,
    patient_id=999,
    top_k=5
))
