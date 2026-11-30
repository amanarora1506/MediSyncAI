import os
import re
import time
from datetime import datetime
from typing import List, Literal, Optional

from dotenv import load_dotenv
from google import genai
from pydantic import BaseModel, Field
from sqlalchemy.orm import Session

from app.ai.embedding_service import generate_embedding
from app.ai.vector_store import search_vectors
from app.models.prescription import Prescription

load_dotenv()
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))
MODEL_NAME = "gemini-3.5-flash-lite"
MAX_RETRIES = 3
RETRY_DELAYS = [2, 4]
RETRYABLE_STATUS_CODES = {429, 500, 502, 503, 504}


class AIAnswerSection(BaseModel):
    heading: str = Field(description="Short heading for this section.")
    items: List[str] = Field(description="Clear, concise points supported by the supplied medical records.")


class AIAnswerContent(BaseModel):
    category: Literal[
        "medicines", "instructions", "medical_history",
        "prescription_details", "general_record_question"
    ] = Field(description="The category that best matches the patient's question.")
    title: str = Field(description="A short title for the answer.")
    answer: str = Field(description="A direct, patient-friendly answer.")
    sections: List[AIAnswerSection] = Field(description="Relevant organised details.")
    missing_information: List[str] = Field(description="Important requested details absent from the supplied records.")
    used_prescription_ids: List[int] = Field(
        description="Only prescription IDs whose supplied text directly supports the answer. Empty if none."
    )


class AISource(BaseModel):
    prescription_id: int
    filename: Optional[str] = None
    uploaded_at: Optional[str] = None
    source: Optional[str] = None


class StructuredAIAnswer(BaseModel):
    question: str
    category: str
    title: str
    answer: str
    sections: List[AIAnswerSection]
    sources: List[AISource]
    missing_information: List[str]
    safety_note: str = (
        "This answer summarises your saved medical records. It is not a diagnosis "
        "or a replacement for advice from your doctor."
    )


def retry_api_call(api_function, *args, **kwargs):
    """Retry temporary Gemini API failures, up to three attempts."""
    for attempt in range(MAX_RETRIES):
        try:
            return api_function(*args, **kwargs)
        except Exception as error:
            status_code = getattr(error, "code", None)
            if status_code is None:
                status_code = getattr(error, "status_code", None)
            if status_code is None:
                error_text = str(error)
                status_code = next(
                    (code for code in RETRYABLE_STATUS_CODES if str(code) in error_text),
                    None,
                )
            if status_code not in RETRYABLE_STATUS_CODES or attempt == MAX_RETRIES - 1:
                raise
            delay = RETRY_DELAYS[attempt]
            print(
                f"Temporary Gemini API error: {status_code}. Retrying in {delay} seconds "
                f"(attempt {attempt + 2}/{MAX_RETRIES})..."
            )
            time.sleep(delay)


def _source_timestamp(value) -> Optional[str]:
    if value is None:
        return None
    if isinstance(value, datetime):
        return value.isoformat()
    return str(value)


def _build_sources(db: Session, patient_id: int, prescription_ids: List[int]) -> List[AISource]:
    """Resolve only selected IDs to trusted database source details."""
    if not prescription_ids:
        return []
    ordered_ids = list(dict.fromkeys(prescription_ids))
    prescriptions = (
        db.query(Prescription)
        .filter(
            Prescription.patient_id == patient_id,
            Prescription.id.in_(ordered_ids),
        )
        .all()
    )
    by_id = {prescription.id: prescription for prescription in prescriptions}
    sources = []
    for prescription_id in ordered_ids:
        prescription = by_id.get(prescription_id)
        if prescription is None:
            continue
        sources.append(
            AISource(
                prescription_id=prescription.id,
                filename=prescription.filename,
                uploaded_at=_source_timestamp(prescription.uploaded_at),
                source=prescription.source,
            )
        )
    return sources


def _requested_prescription_id(question: str) -> Optional[int]:
    match = re.search(
        r"\bprescription\s*(?:id|no\.?|number|#)\s*[:#-]?\s*(\d+)\b",
        question,
        flags=re.IGNORECASE,
    )
    return int(match.group(1)) if match else None


def answer_medical_question(question: str, patient_id: int, db: Session) -> dict:
    """Answer from this patient's retrieved records and attach only supporting sources."""
    if not question or not question.strip():
        raise ValueError("Question cannot be empty.")

    query_embedding = retry_api_call(
        generate_embedding, question, task_type="RETRIEVAL_QUERY"
    )
    results = search_vectors(query_embedding, patient_id=patient_id, top_k=5)
    requested_id = _requested_prescription_id(question)

    context_parts = []
    retrieved_prescription_ids = []
    for result in results or []:
        metadata = result.get("metadata", {})
        prescription_id = metadata.get("prescription_id")
        record_text = (metadata.get("text") or "").strip()
        if prescription_id is None or not record_text:
            continue
        try:
            prescription_id = int(prescription_id)
        except (TypeError, ValueError):
            continue
        # If the user names a prescription, exclude every other prescription.
        if requested_id is not None and prescription_id != requested_id:
            continue
        if prescription_id not in retrieved_prescription_ids:
            retrieved_prescription_ids.append(prescription_id)
        context_parts.append(
            f"Prescription ID: {prescription_id}\nMedical record text:\n{record_text}"
        )

    if not context_parts:
        if requested_id is not None:
            title = f"Prescription ID {requested_id} not found in indexed records"
            answer = f"I could not find readable indexed information for Prescription ID {requested_id} in your records."
            missing = [f"No readable indexed record for Prescription ID {requested_id} was found for this question."]
        else:
            title = "No matching medical records found"
            answer = "I could not find relevant information in your saved medical records."
            missing = ["There are no relevant indexed records available for this question."]
        return StructuredAIAnswer(
            question=question,
            category="general_record_question",
            title=title,
            answer=answer,
            sections=[],
            sources=[],
            missing_information=missing,
        ).model_dump()

    context = "\n\n---\n\n".join(context_parts)
    prompt = f"""
You are MediSync AI, an assistant that explains a patient's own saved medical records.
Use ONLY the medical-record context below.

MEDICAL RECORD CONTEXT:
{context}

PATIENT QUESTION:
{question}

STRICT RULES:
- Do not invent, infer, or assume facts not explicitly in the context.
- Do not diagnose or assess whether a medicine is suitable.
- Do not recommend starting, stopping, changing, or adjusting medicines or dosages.
- If requested information is absent, say so in missing_information.
- Keep medicine names, dosage, frequency, duration, and instructions faithful to the record.
- If instructions from different prescriptions appear inconsistent, show them separately
  and identify their prescription IDs. Do not choose which is correct.
- Do not combine details from different prescriptions as if they came from one prescription.
- Every factual statement must be supported by the supplied context.
- used_prescription_ids must contain ONLY IDs whose supplied text directly supports the answer.
- Do not include records merely because they appeared in context.
- If the question names a prescription ID, answer only from that prescription's context
  and include only that ID in used_prescription_ids if it supports the answer.
- If no supplied record supports the answer, return an empty used_prescription_ids list.
- Never guess or create prescription IDs.
- Use patient-friendly language and select the most suitable category.
"""
    config = {
        "response_mime_type": "application/json",
        "response_schema": AIAnswerContent.model_json_schema(),
    }
    response = retry_api_call(
        client.models.generate_content,
        model=MODEL_NAME,
        contents=prompt,
        config=config,
    )
    if not response.text:
        raise ValueError("Gemini returned an empty response.")

    answer_content = AIAnswerContent.model_validate_json(response.text)

    # Gemini's IDs must be a subset of IDs actually retrieved for this patient.
    allowed_ids = set(retrieved_prescription_ids)
    selected_ids = []
    for value in answer_content.used_prescription_ids:
        try:
            value = int(value)
        except (TypeError, ValueError):
            continue
        if value in allowed_ids and value not in selected_ids:
            selected_ids.append(value)

    # Never show unrelated source cards for an explicitly named prescription.
    if requested_id is not None:
        selected_ids = [requested_id] if requested_id in selected_ids else []

    sources = _build_sources(db, patient_id, selected_ids)
    return StructuredAIAnswer(
        question=question,
        category=answer_content.category,
        title=answer_content.title,
        answer=answer_content.answer,
        sections=answer_content.sections,
        sources=sources,
        missing_information=answer_content.missing_information,
    ).model_dump()


if __name__ == "__main__":
    print("MediSyncAI RAG service module loaded.")
