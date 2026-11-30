from app.ai.embedding_service import generate_embedding


text = """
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


embedding = generate_embedding(text)


print("\n========== EMBEDDING TEST ==========")

print("Embedding generated successfully.")
print("Vector type:", type(embedding))
print("Vector dimensions:", len(embedding))

print("\nFirst 10 values:")
print(embedding[:10])

print("====================================")