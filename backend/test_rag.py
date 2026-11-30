from app.ai.rag_service import answer_medical_question


question = "What medicines were prescribed to me?"

answer = answer_medical_question(
    question=question,
    patient_id=20,
)

print("\n========== RAG ANSWER ==========")
print(answer)
print("================================")