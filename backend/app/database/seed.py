from sqlalchemy.orm import Session

from app.models.specialty import Specialty


SPECIALTIES = (
    ("General Physician", "General health and common medical conditions"),
    ("Orthopedics", "Bones, joints, muscles, and injuries"),
    ("Neurology", "Brain, nerves, and nervous system"),
    ("Cardiology", "Heart and cardiovascular conditions"),
    ("ENT", "Ear, nose, throat, and related conditions"),
    ("Dermatology", "Skin, hair, and nail conditions"),
    ("Gastroenterology", "Digestive system and gastrointestinal conditions"),
    ("Pulmonology", "Lungs and respiratory conditions"),
    ("Psychiatry", "Mental health and psychiatric conditions"),
    ("Ophthalmology", "Eyes and vision"),
    ("Gynecology", "Women's reproductive health"),
    ("Urology", "Urinary system and men's reproductive health"),
)


def seed_specialties(db: Session) -> None:
    existing_names = {
        name for (name,) in db.query(Specialty.name).all()
    }

    missing_specialties = [
        Specialty(name=name, description=description)
        for name, description in SPECIALTIES
        if name not in existing_names
    ]

    if missing_specialties:
        db.add_all(missing_specialties)
        db.commit()
