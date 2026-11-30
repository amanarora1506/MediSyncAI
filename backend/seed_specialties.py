from app.database.database import SessionLocal
from app.database.seed import seed_specialties
from app.models.specialty import Specialty


if __name__ == "__main__":
    with SessionLocal() as db:
        seed_specialties(db)

        specialties = db.query(Specialty).order_by(Specialty.id).all()
        for specialty in specialties:
            print(f"{specialty.id} | {specialty.name}")