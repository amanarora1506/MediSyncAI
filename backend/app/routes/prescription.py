import os



import uuid



from typing import List







from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status



from fastapi.responses import FileResponse



from sqlalchemy.orm import Session, joinedload







from app.ai.gemini_client import summarize_file, extract_prescription



from app.database.database import get_db



from app.models.prescription import Prescription



from app.models.prescription_summary import PrescriptionSummary



from app.models.prescription_medicine import PrescriptionMedicine



from app.models.user import User



from app.models.patient import PatientProfile



from app.models.doctor import DoctorProfile



from app.ai.embedding_service import generate_embedding



from app.ai.vector_store import save_vector



from app.schemas.prescription import (



    PrescriptionResponse,



    PrescriptionUploadResponse,



    PrescriptionSummaryResponse,



    MyPrescriptionResponse,



    PrescriptionMedicineResponse,



)



from app.utils.auth import get_current_user
from app.routes.notifications import create_notification











router = APIRouter(prefix="/prescriptions", tags=["Prescriptions"])







SUMMARY_PROMPT = (



    "Summarize this prescription in simple, patient-friendly language. "



    "Include the medicines, dosage, and instructions if present. "



    "Do not invent missing medicine names, dosages, or instructions."



)







BACKEND_DIR = os.path.dirname(



    os.path.dirname(os.path.dirname(os.path.abspath(__file__)))



)



UPLOAD_DIR = os.getenv("UPLOAD_DIR", os.path.join(BACKEND_DIR, "uploads"))



ALLOWED_EXTENSIONS = {".pdf", ".jpg", ".jpeg", ".png"}











# ---------------------------------------------------------------------



# HELPERS



# ---------------------------------------------------------------------







def get_patient_profile(db: Session, user_id: int) -> PatientProfile:



    """Resolve a User ID to its PatientProfile ID."""



    profile = (



        db.query(PatientProfile)



        .filter(PatientProfile.user_id == user_id)



        .first()



    )



    if not profile:



        raise HTTPException(



            status_code=status.HTTP_404_NOT_FOUND,



            detail="Patient profile not found for this user",



        )



    return profile











def get_doctor_profile(db: Session, user_id: int) -> DoctorProfile:



    """Resolve a User ID to its DoctorProfile ID."""



    profile = (



        db.query(DoctorProfile)



        .filter(DoctorProfile.user_id == user_id)



        .first()



    )



    if not profile:



        raise HTTPException(



            status_code=status.HTTP_404_NOT_FOUND,



            detail="Doctor profile not found for this user",



        )



    return profile











def validate_upload_file(file: UploadFile) -> str:



    if not file.filename:



        raise HTTPException(



            status_code=status.HTTP_400_BAD_REQUEST,



            detail="File name is missing",



        )







    extension = os.path.splitext(file.filename)[1].lower()



    if extension not in ALLOWED_EXTENSIONS:



        raise HTTPException(



            status_code=status.HTTP_400_BAD_REQUEST,



            detail="Only PDF, JPG, JPEG, and PNG files are allowed",



        )



    return extension











def get_prescription_or_404(db: Session, prescription_id: int) -> Prescription:



    prescription = (



        db.query(Prescription)



        .options(



            joinedload(Prescription.medicines),



            joinedload(Prescription.summary_record),



        )



        .filter(Prescription.id == prescription_id)



        .first()



    )



    if not prescription:



        raise HTTPException(



            status_code=status.HTTP_404_NOT_FOUND,



            detail="Prescription not found",



        )



    return prescription











def ensure_prescription_access(



    db: Session,



    prescription: Prescription,



    current_user: User,



) -> None:



    """Allow only the owning patient or the associated doctor."""



    if current_user.role == "patient":



        patient_profile = get_patient_profile(db, current_user.id)



        if prescription.patient_id != patient_profile.id:



            raise HTTPException(



                status_code=status.HTTP_403_FORBIDDEN,



                detail="You can only access your own prescriptions",



            )



        return







    if current_user.role == "doctor":



        doctor_profile = get_doctor_profile(db, current_user.id)



        if prescription.doctor_id != doctor_profile.id:



            raise HTTPException(



                status_code=status.HTTP_403_FORBIDDEN,



                detail="You can only access prescriptions associated with you",



            )



        return







    raise HTTPException(



        status_code=status.HTTP_403_FORBIDDEN,



        detail="You are not allowed to access this prescription",



    )











# ---------------------------------------------------------------------



# DOCTOR UPLOADS A PRESCRIPTION FOR A PATIENT



# patient_id in the API is a users.id. The DB FK stores patient_profiles.id.



# ---------------------------------------------------------------------









@router.post("/upload", response_model=PrescriptionUploadResponse)

def upload_prescription(

    patient_id: int = Form(...),

    file: UploadFile = File(...),

    current_user: User = Depends(get_current_user),

    db: Session = Depends(get_db),

):

    if current_user.role != "doctor":

        raise HTTPException(

            status_code=status.HTTP_403_FORBIDDEN,

            detail="Only doctors can upload prescriptions",

        )



    patient = (

        db.query(User)

        .filter(

            User.id == patient_id,

            User.role == "patient"

        )

        .first()

    )



    if not patient:

        raise HTTPException(

            status_code=status.HTTP_404_NOT_FOUND,

            detail="Patient not found",

        )



    patient_profile = get_patient_profile(db, patient.id)

    doctor_profile = get_doctor_profile(db, current_user.id)



    extension = validate_upload_file(file)



    os.makedirs(UPLOAD_DIR, exist_ok=True)



    stored_filename = f"{uuid.uuid4().hex}{extension}"

    filepath = os.path.join(UPLOAD_DIR, stored_filename)



    try:

        with open(filepath, "wb") as buffer:

            buffer.write(file.file.read())



        # Create prescription

        prescription = Prescription(

            filename=file.filename,

            filepath=filepath,

            uploaded_by=current_user.id,

            patient_id=patient_profile.id,

            doctor_id=doctor_profile.id,

            source="doctor_upload",

        )



        db.add(prescription)

        db.flush()



        # Extract prescription using Gemini OCR

        extraction = extract_prescription(filepath)



        # Save extracted medicines in database

        for medicine in extraction.medicines:

            medicine_record = PrescriptionMedicine(

                prescription_id=prescription.id,

                medicine_name=medicine.medicine_name,

                dosage=medicine.dosage,

                frequency=medicine.frequency,

                duration=medicine.duration,

                instructions=medicine.instructions,

                confidence_score=(

                    float(medicine.confidence_score)

                    if medicine.confidence_score is not None

                    else None

                ),

            )



            db.add(medicine_record)



        create_notification(
            db=db,
            user_id=patient.id,
            title="New prescription uploaded",
            message="Your doctor has uploaded a new prescription to your MediSyncAI account.",
            notification_type="prescription",
            related_id=prescription.id,
        )



        db.commit()

        db.refresh(prescription)



        print(

            f"Prescription {prescription.id} "

            "saved successfully."

        )



        # Automatic FAISS indexing

        try:

            text_parts = []



            for medicine in extraction.medicines:

                medicine_text = (

                    f"Medicine: {medicine.medicine_name}\n"

                    f"Dosage: {medicine.dosage}\n"

                    f"Frequency: {medicine.frequency}\n"

                    f"Duration: {medicine.duration}\n"

                    f"Instructions: {medicine.instructions}"

                )



                text_parts.append(medicine_text)



            if extraction.general_instructions:

                text_parts.append(

                    "General Instructions: "

                    + extraction.general_instructions

                )



            prescription_text = "\n\n".join(text_parts)



            if prescription_text.strip():

                embedding = generate_embedding(

                    prescription_text,

                    task_type="RETRIEVAL_DOCUMENT",

                )



                save_vector(

                    embedding=embedding,

                    metadata={

                        "patient_id": patient_profile.id,

                        "prescription_id": prescription.id,

                        "text": prescription_text,

                    },

                )



                print(

                    f"Prescription {prescription.id} "

                    "indexed successfully."

                )

            else:

                print(

                    f"No extractable text for prescription "

                    f"{prescription.id}."

                )



        except Exception as indexing_error:

            print(

                "VECTOR INDEXING ERROR:",

                repr(indexing_error)

            )



        return PrescriptionUploadResponse(

            filename=prescription.filename,

            filepath=prescription.filepath,

            message="Prescription uploaded, scanned and saved successfully",

        )



    except Exception as exc:
        db.rollback()
    
        if os.path.exists(filepath):
            os.remove(filepath)
    
        print("PRESCRIPTION SCAN ERROR:", repr(exc))
    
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
    
        if temporary_error:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail="AI scanning service is temporarily unavailable. Please try again shortly.",
            ) from exc
    
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Prescription scanning failed. Please try again.",
        ) from exc
    
    
    
    finally:

        file.file.close()











# ---------------------------------------------------------------------



# PATIENT SCANS THEIR OWN PRESCRIPTION



# ---------------------------------------------------------------------







@router.post("/scan")



def scan_prescription(



    file: UploadFile = File(...),



    current_user: User = Depends(get_current_user),



    db: Session = Depends(get_db),



):



    if current_user.role != "patient":



        raise HTTPException(



            status_code=status.HTTP_403_FORBIDDEN,



            detail="Only patients can scan prescriptions",



        )







    patient_profile = get_patient_profile(db, current_user.id)



    extension = validate_upload_file(file)







    os.makedirs(UPLOAD_DIR, exist_ok=True)



    stored_filename = f"{uuid.uuid4().hex}{extension}"



    filepath = os.path.join(UPLOAD_DIR, stored_filename)







    try:



        with open(filepath, "wb") as buffer:



            buffer.write(file.file.read())







        prescription = Prescription(



            filename=file.filename,



            filepath=filepath,



            uploaded_by=current_user.id,       # users.id



            patient_id=patient_profile.id,     # patient_profiles.id



            doctor_id=None,



            source="patient_scan",



        )



        db.add(prescription)



        db.flush()







        extraction = extract_prescription(filepath)







        for medicine in extraction.medicines:



            medicine_record = PrescriptionMedicine(



                prescription_id=prescription.id,



                medicine_name=medicine.medicine_name,



                dosage=medicine.dosage,



                frequency=medicine.frequency,



                duration=medicine.duration,



                instructions=medicine.instructions,



                confidence_score=(



                    float(medicine.confidence_score)



                    if medicine.confidence_score is not None



                    else None



                ),



            )



            db.add(medicine_record)







        db.commit()



        db.refresh(prescription)



        # --------------------------------------------------

        # INDEX PRESCRIPTION IN FAISS VECTOR STORE

        # --------------------------------------------------

        try:

            text_parts = []



            for medicine in extraction.medicines:

                medicine_text = (

                    f"Medicine: {medicine.medicine_name}\n"

                    f"Dosage: {medicine.dosage}\n"

                    f"Frequency: {medicine.frequency}\n"

                    f"Duration: {medicine.duration}\n"

                    f"Instructions: {medicine.instructions}"

                )

                text_parts.append(medicine_text)



            if extraction.general_instructions:

                text_parts.append(

                    "General Instructions: "

                    + extraction.general_instructions

                )



            prescription_text = "\n\n".join(text_parts)



            if prescription_text.strip():

                embedding = generate_embedding(

                    prescription_text,

                    task_type="RETRIEVAL_DOCUMENT",

                )



                save_vector(

                    embedding=embedding,

                    metadata={

                        "patient_id": patient_profile.id,

                        "prescription_id": prescription.id,

                        "text": prescription_text,

                    },

                )

                print(

                    f"Prescription {prescription.id} indexed successfully."

                )

            else:

                print(

                    f"No extractable text for prescription {prescription.id}; "

                    "skipping vector indexing."

                )



        except Exception as indexing_error:

            # Keep the saved prescription even if vector indexing fails.

            print("VECTOR INDEXING ERROR:", repr(indexing_error))









        return {



            "prescription_id": prescription.id,



            "filename": prescription.filename,



            "medicines": [



                {



                    "medicine_name": medicine.medicine_name,



                    "dosage": medicine.dosage,



                    "frequency": medicine.frequency,



                    "duration": medicine.duration,



                    "instructions": medicine.instructions,



                    "confidence_score": medicine.confidence_score,



                }



                for medicine in prescription.medicines



            ],



            "general_instructions": extraction.general_instructions,



            "message": "Prescription scanned and saved successfully",



        }







    except HTTPException:



        db.rollback()



        if os.path.exists(filepath):



            os.remove(filepath)



        raise



    except Exception as exc:

        db.rollback()

        if os.path.exists(filepath):
            os.remove(filepath)

        print("PRESCRIPTION SCAN ERROR:", repr(exc))

        error_text = str(exc).lower()
        error_status = (
            getattr(exc, "code", None)
            or getattr(exc, "status_code", None)
        )

        temporary_error = (
            error_status in (429, 500, 502, 503, 504)
            or any(
                marker in error_text
                for marker in (
                    "429", "500", "502", "503", "504",
                    "unavailable", "resource exhausted",
                    "deadline exceeded", "timeout",
                )
            )
        )

        if temporary_error:
            raise HTTPException(
                status_code=status.HTTP_503_SERVICE_UNAVAILABLE,
                detail=(
                    "AI scanning service is temporarily unavailable. "
                    "Please try again shortly."
                ),
            ) from exc

        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Prescription scanning failed. Please try again.",
        ) from exc



    finally:



        file.file.close()











# ---------------------------------------------------------------------



# GET ALL PRESCRIPTIONS (doctor-only endpoint)



# ---------------------------------------------------------------------







@router.get("", response_model=List[PrescriptionResponse])
def get_prescriptions(
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "doctor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors can access this endpoint",
        )

    doctor_profile = get_doctor_profile(db, current_user.id)

    # A doctor can list only prescriptions assigned to their profile.
    return (
        db.query(Prescription)
        .filter(Prescription.doctor_id == doctor_profile.id)
        .order_by(Prescription.uploaded_at.desc())
        .all()
    )


# ---------------------------------------------------------------------
# PATIENT PRESCRIPTION HISTORY



# ---------------------------------------------------------------------







@router.get("/my", response_model=List[MyPrescriptionResponse])



def get_my_prescriptions(



    current_user: User = Depends(get_current_user),



    db: Session = Depends(get_db),



):



    if current_user.role != "patient":



        raise HTTPException(



            status_code=status.HTTP_403_FORBIDDEN,



            detail="Only patients can view their own prescriptions",



        )







    patient_profile = get_patient_profile(db, current_user.id)







    prescriptions = (



        db.query(Prescription)



        .options(joinedload(Prescription.medicines))



        .filter(Prescription.patient_id == patient_profile.id)



        .order_by(Prescription.uploaded_at.desc())



        .all()



    )







    return [



        MyPrescriptionResponse(



            id=prescription.id,



            filename=prescription.filename,



            created_at=prescription.uploaded_at,



            medicines=[



                PrescriptionMedicineResponse(



                    medicine_name=medicine.medicine_name,



                    dosage=medicine.dosage,



                    frequency=medicine.frequency,



                    duration=medicine.duration,



                    instructions=medicine.instructions,



                    confidence_score=medicine.confidence_score,



                )



                for medicine in prescription.medicines



            ],



        )



        for prescription in prescriptions



    ]











# ---------------------------------------------------------------------



# DOCTOR VIEWS A PATIENT'S PRESCRIPTION HISTORY



# patient_id in the URL is a users.id.



# ---------------------------------------------------------------------







@router.get("/patient/{patient_id}", response_model=List[PrescriptionResponse])
def get_patient_prescriptions(
    patient_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if current_user.role != "doctor":
        raise HTTPException(
            status_code=status.HTTP_403_FORBIDDEN,
            detail="Only doctors can view patient prescription history",
        )

    patient = (
        db.query(User)
        .filter(User.id == patient_id, User.role == "patient")
        .first()
    )
    if not patient:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Patient not found",
        )

    patient_profile = get_patient_profile(db, patient.id)
    doctor_profile = get_doctor_profile(db, current_user.id)

    # Return only this doctor's prescriptions for the requested patient.
    return (
        db.query(Prescription)
        .filter(
            Prescription.patient_id == patient_profile.id,
            Prescription.doctor_id == doctor_profile.id,
        )
        .order_by(Prescription.uploaded_at.desc())
        .all()
    )


# ---------------------------------------------------------------------
# VIEW PRESCRIPTION FILE



# ---------------------------------------------------------------------







@router.get("/view/{id}")



def view_prescription(



    id: int,



    current_user: User = Depends(get_current_user),



    db: Session = Depends(get_db),



):



    prescription = get_prescription_or_404(db, id)



    ensure_prescription_access(db, prescription, current_user)







    if not os.path.isfile(prescription.filepath):



        raise HTTPException(



            status_code=status.HTTP_404_NOT_FOUND,



            detail="Prescription file is missing from storage",



        )







    return FileResponse(



        prescription.filepath,



        filename=prescription.filename,



    )











# ---------------------------------------------------------------------



# AI PRESCRIPTION SUMMARY



# ---------------------------------------------------------------------







@router.post("/{id}/summary", response_model=PrescriptionSummaryResponse)



def summarize_prescription(



    id: int,



    current_user: User = Depends(get_current_user),



    db: Session = Depends(get_db),



):



    prescription = get_prescription_or_404(db, id)



    ensure_prescription_access(db, prescription, current_user)







    existing = (



        db.query(PrescriptionSummary)



        .filter(PrescriptionSummary.prescription_id == id)



        .first()



    )



    if existing:



        return PrescriptionSummaryResponse(summary=existing.summary)







    if not os.path.isfile(prescription.filepath):



        raise HTTPException(



            status_code=status.HTTP_404_NOT_FOUND,



            detail="Prescription file is missing from storage",



        )







    try:



        summary = summarize_file(prescription.filepath, SUMMARY_PROMPT)



        if not summary:



            raise ValueError("The AI service returned an empty summary")







        db.add(



            PrescriptionSummary(



                prescription_id=id,



                summary=summary,



            )



        )



        db.commit()







        return PrescriptionSummaryResponse(summary=summary)







    except Exception as exc:



        db.rollback()



        print("PRESCRIPTION SUMMARY ERROR:", repr(exc))



        raise HTTPException(



            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,



            detail="Could not generate prescription summary",



        ) from exc











# ---------------------------------------------------------------------



# DOWNLOAD PRESCRIPTION



# ---------------------------------------------------------------------







@router.get("/download/{id}")



def download_prescription(



    id: int,



    current_user: User = Depends(get_current_user),



    db: Session = Depends(get_db),



):



    prescription = get_prescription_or_404(db, id)



    ensure_prescription_access(db, prescription, current_user)







    if not os.path.isfile(prescription.filepath):



        raise HTTPException(



            status_code=status.HTTP_404_NOT_FOUND,



            detail="Prescription file is missing from storage",



        )







    return FileResponse(



        prescription.filepath,



        filename=prescription.filename,



        content_disposition_type="attachment",



    )
