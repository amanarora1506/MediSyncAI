from app.database.database import SessionLocal
from app.models.specialty import Specialty


SPECIALTIES = [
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
]


def seed_specialties():
    db = SessionLocal()

    try:
        for name, description in SPECIALTIES:
            existing = (
                db.query(Specialty)
                .filter(Specialty.name == name)
                .first()
            )

            if not existing:
                db.add(
                    Specialty(
                        name=name,
                        description=description,
                    )
                )

        db.commit()

        print("Specialties seeded successfully.")

        specialties = (
            db.query(Specialty)
            .order_by(Specialty.id)
            .all()
        )

        for specialty in specialties:
            print(
                f"{specialty.id} | "
                f"{specialty.name}"
            )

    finally:
        db.close()


if __name__ == "__main__":
    seed_specialties()