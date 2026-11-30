import os
from typing import List

from dotenv import load_dotenv
from google import genai
from pydantic import BaseModel, Field
import time


load_dotenv()

client = genai.Client(
    api_key=os.getenv("GEMINI_API_KEY")
)


MODEL_NAME = "gemini-3.5-flash-lite"



class MedicineExtraction(BaseModel):
    medicine_name: str = Field(
        description="The medicine name exactly as confidently read from the prescription."
    )

    dosage: str = Field(
        description="The dosage of the medicine, if present."
    )

    frequency: str = Field(
        description="How often the medicine should be taken, if present."
    )

    duration: str = Field(
        description="How long the medicine should be taken, if present."
    )

    instructions: str = Field(
        description="Additional instructions written for this medicine, if present."
    )

    confidence_score: float = Field(
        description="Confidence from 0.0 to 1.0 in correctly reading this medicine."
    )


class PrescriptionExtraction(BaseModel):
    medicines: List[MedicineExtraction] = Field(
        description="All medicines that can be identified from the prescription."
    )

    general_instructions: str = Field(
        description="Other prescription instructions that are not specific to one medicine."
    )


def summarize_file(filepath: str, prompt: str) -> str:
    uploaded_file = client.files.upload(file=filepath)

    response = client.models.generate_content(
        model=MODEL_NAME,
        contents=[uploaded_file, prompt],
    )

    print("\n========== RESPONSE ==========")
    print(response)
    print("==============================")

    try:
        print("TEXT:", response.text)
    except Exception as e:
        print("TEXT ERROR:", e)

    return response.text



def extract_prescription(filepath: str) -> PrescriptionExtraction:
    uploaded_file = client.files.upload(file=filepath)

    prompt = """
Analyze this prescription image/document carefully.

Extract every medicine that can be identified:
- medicine name
- dosage
- frequency
- duration
- medicine-specific instructions
- confidence score between 0.0 and 1.0

IMPORTANT:
- Never invent or guess medicine details.
- If handwriting is unclear, use a lower confidence score.
- Only extract information supported by the prescription.
- Use empty strings for missing or unclear fields.
- Do not provide medical advice or diagnosis.
- Extract general instructions separately.
- Return only the requested structured information.
"""

    config = {
        "response_mime_type": "application/json",
        "response_schema": PrescriptionExtraction.model_json_schema(),
    }

    for attempt in range(4):
        try:
            response = client.models.generate_content(
                model=MODEL_NAME,
                contents=[uploaded_file, prompt],
                config=config,
            )

            if not response.text:
                raise ValueError("Gemini returned an empty response.")

            extraction = PrescriptionExtraction.model_validate_json(
                response.text
            )

            print("Prescription extraction successful.")
            return extraction

        except Exception as exc:
            error_text = str(exc).lower()

            status_code = (
                getattr(exc, "code", None)
                or getattr(exc, "status_code", None)
            )

            temporary_error = (
                status_code in (429, 500, 502, 503, 504)
                or any(code in error_text for code in (
                    "429", "500", "502", "503", "504",
                    "unavailable", "resource exhausted",
                    "deadline exceeded", "timeout"
                ))
            )

            if not temporary_error or attempt == 3:
                print("GEMINI EXTRACTION ERROR:", repr(exc))
                raise

            delay = 2 ** (attempt + 1)

            print(
                f"Gemini temporarily unavailable. "
                f"Retry {attempt + 1}/3 after {delay} seconds."
            )

            time.sleep(delay)

    raise RuntimeError("Prescription extraction failed after retries.")
