import unittest

from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker

from app.database.database import Base
from app.database.seed import SPECIALTIES, seed_specialties
from app.models.specialty import Specialty


class SpecialtySeedTests(unittest.TestCase):
    def test_seed_specialties_is_idempotent(self):
        engine = create_engine("sqlite:///:memory:")
        Base.metadata.create_all(bind=engine)
        test_session = sessionmaker(bind=engine)

        with test_session() as db:
            seed_specialties(db)
            first_count = db.query(Specialty).count()

            seed_specialties(db)
            second_count = db.query(Specialty).count()

            self.assertEqual(first_count, len(SPECIALTIES))
            self.assertEqual(second_count, len(SPECIALTIES))

        engine.dispose()
