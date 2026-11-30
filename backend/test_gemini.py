from app.ai.rag_service import client

MODEL_NAME = "gemini-3.5-flash-lite"

print("Testing model:", MODEL_NAME)

try:
    response = client.models.generate_content(
        model=MODEL_NAME,
        contents="Reply with exactly: Gemini is working."
    )

    print("SUCCESS:", response.text)

except Exception as e:
    print("GEMINI ERROR:", repr(e))