
from datetime import datetime
from pydantic import BaseModel, ConfigDict
from typing import List, Optional


class PrescriptionResponse(BaseModel):
    id: int
    filename: str
    filepath: str
    uploaded_at: datetime
    uploaded_by: int

    model_config = ConfigDict(from_attributes=True)


class PrescriptionUploadResponse(BaseModel):
    filename: str
    filepath: str
    message: str


class PrescriptionSummaryResponse(BaseModel):
    summary: str


class PrescriptionMedicineResponse(BaseModel):
    medicine_name: str
    dosage: Optional[str] = None
    frequency: Optional[str] = None
    duration: Optional[str] = None
    instructions: Optional[str] = None
    confidence_score: Optional[float] = None

    model_config = ConfigDict(from_attributes=True)


class MyPrescriptionResponse(BaseModel):
    id: int
    filename: str
    created_at: datetime
    medicines: List[PrescriptionMedicineResponse] = []
    general_instructions: Optional[str] = None

    model_config = ConfigDict(from_attributes=True)
