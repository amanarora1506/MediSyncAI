from app.ai.embedding_service import generate_embedding
from app.ai.vector_store import save_vector, search_vectors


medical_text = """
Prescription ID: 21

Medicines:
- Tab Sizodon Plus
  Frequency: 1 tablet in the morning, 1 tablet at night
  Duration: 6 months

- Tab Qutipin
  Dosage: 200mg
  Frequency: 1 tablet at night
  Duration: 6 months

- Tab Ativan (Lorazepam)
  Dosage: 2mg
  Frequency: 1 tablet at night
  Duration: 6 months

- Tab Rivotril (Clonazepam)
  Dosage: 0.5mg
  Frequency: 1 tablet at night
  Duration: 6 months

- Tab SERTA
  Dosage: 50mg
  Frequency: 1 tablet at night
  Duration: 6 months
"""

embedding = generate_embedding(medical_text)

save_vector(
    embedding,
    {
        "patient_id": 20,
        "prescription_id": 21,
        "text": medical_text,
    },
)

print("Vector saved successfully.")


query = "What medicines were prescribed to me?"

query_embedding = generate_embedding(query)

results = search_vectors(
    query_embedding,
    patient_id=20,
    top_k=3,
)
print("\n========== SEARCH RESULTS ==========")

for result in results:
    print("\nDistance:", result["distance"])
    print("Patient ID:", result["metadata"]["patient_id"])
    print("Prescription ID:", result["metadata"]["prescription_id"])

print("\n====================================")