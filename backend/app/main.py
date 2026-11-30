
import os
import re

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.database.database import Base, engine, SessionLocal
from app.database.seed import seed_specialties

from app.models.user import User
from app.models.prescription import Prescription
from app.models.prescription_summary import PrescriptionSummary
from app.models.prescription_medicine import PrescriptionMedicine
from app.models.specialty import Specialty
from app.models.patient import PatientProfile
from app.models.doctor import DoctorProfile
from app.models.appointment import Appointment
from app.models.medical_record import MedicalRecord
from app.models.notification import Notification

from app.routes import appointments
from app.routes import doctors

from app.routes.auth import router as auth_router
from app.routes.prescription import router as prescription_router
from app.routes.users import router as users_router
from app.routes.ai import router as ai_router
from app.routes.patients import router as patients_router
from app.routes.notifications import router as notifications_router


# ============================================================
# CREATE DATABASE TABLES
# ============================================================

Base.metadata.create_all(bind=engine)
with SessionLocal() as db:
    seed_specialties(db)


# ============================================================
# FASTAPI APP
# ============================================================

app = FastAPI(
    title="MediSync AI API",
    version="1.0.0",
)


# ============================================================
# CORS CONFIGURATION
# ============================================================

configured_origins = os.getenv("CORS_ORIGINS")
if configured_origins:
    allowed_origins = [
        origin.strip().rstrip("/")
        for origin in configured_origins.split(",")
        if origin.strip()
    ]
    allowed_origins = [
        origin if re.match(r"^https?://", origin, re.IGNORECASE) else f"https://{origin}"
        for origin in allowed_origins
    ]
else:
    allowed_origins = [
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ]

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ============================================================
# ROUTES
# ============================================================

app.include_router(auth_router)
app.include_router(prescription_router)
app.include_router(users_router)
app.include_router(ai_router)
app.include_router(doctors.router)
app.include_router(appointments.router)
app.include_router(patients_router)
app.include_router(notifications_router)


# ============================================================
# ROOT ENDPOINT
# ============================================================

@app.get("/")
def read_root():
    return {
        "message": "Welcome to MediSync AI API"
    }


@app.get("/health", tags=["health"])
def health_check():
    return {"status": "ok"}
