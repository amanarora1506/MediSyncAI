from app.ai.gemini_client import extract_prescription


TEST_FILE = "uploads/precription1.jpg"


result = extract_prescription(TEST_FILE)

print("\n========== STRUCTURED RESULT ==========")

for medicine in result.medicines:
    print("\nMedicine:", medicine.medicine_name)
    print("Dosage:", medicine.dosage)
    print("Frequency:", medicine.frequency)
    print("Duration:", medicine.duration)
    print("Instructions:", medicine.instructions)
    print("Confidence:", medicine.confidence_score)

print("\nGeneral Instructions:")
print(result.general_instructions)

print("========================================")