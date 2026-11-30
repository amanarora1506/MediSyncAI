from sqlalchemy import text

from app.database.database import engine


def migrate():
    with engine.begin() as conn:

        print("\n========== PRESCRIPTION FK MIGRATION ==========\n")

        # --------------------------------------------------
        # 1. Check existing prescription data
        # --------------------------------------------------

        prescriptions = conn.execute(
            text("""
                SELECT id, patient_id, doctor_id
                FROM prescriptions
                ORDER BY id
            """)
        ).fetchall()

        print(f"Found {len(prescriptions)} prescription(s).\n")

        # --------------------------------------------------
        # 2. Validate patient mappings
        # --------------------------------------------------

        for prescription in prescriptions:

            prescription_id = prescription.id
            patient_user_id = prescription.patient_id
            doctor_user_id = prescription.doctor_id

            if patient_user_id is not None:

                patient_profile = conn.execute(
                    text("""
                        SELECT id
                        FROM patient_profiles
                        WHERE user_id = :user_id
                    """),
                    {"user_id": patient_user_id},
                ).fetchone()

                if not patient_profile:
                    raise RuntimeError(
                        f"STOPPED: Prescription {prescription_id} "
                        f"has patient user_id={patient_user_id}, "
                        f"but no patient_profile exists."
                    )

            # --------------------------------------------------
            # 3. Validate doctor mapping
            # --------------------------------------------------

            if doctor_user_id is not None:

                doctor_profile = conn.execute(
                    text("""
                        SELECT id
                        FROM doctor_profiles
                        WHERE user_id = :user_id
                    """),
                    {"user_id": doctor_user_id},
                ).fetchone()

                if not doctor_profile:
                    raise RuntimeError(
                        f"STOPPED: Prescription {prescription_id} "
                        f"has doctor user_id={doctor_user_id}, "
                        f"but no doctor_profile exists."
                    )

        print("All existing prescription mappings are valid.")
        print("No data has been changed yet.\n")

        # --------------------------------------------------
        # 4. Convert patient_id
        # --------------------------------------------------

        for prescription in prescriptions:

            if prescription.patient_id is not None:

                patient_profile = conn.execute(
                    text("""
                        SELECT id
                        FROM patient_profiles
                        WHERE user_id = :user_id
                    """),
                    {"user_id": prescription.patient_id},
                ).fetchone()

                conn.execute(
                    text("""
                        UPDATE prescriptions
                        SET patient_id = :profile_id
                        WHERE id = :prescription_id
                    """),
                    {
                        "profile_id": patient_profile.id,
                        "prescription_id": prescription.id,
                    },
                )

        # --------------------------------------------------
        # 5. Convert doctor_id
        # --------------------------------------------------

        for prescription in prescriptions:

            if prescription.doctor_id is not None:

                doctor_profile = conn.execute(
                    text("""
                        SELECT id
                        FROM doctor_profiles
                        WHERE user_id = :user_id
                    """),
                    {"user_id": prescription.doctor_id},
                ).fetchone()

                conn.execute(
                    text("""
                        UPDATE prescriptions
                        SET doctor_id = :profile_id
                        WHERE id = :prescription_id
                    """),
                    {
                        "profile_id": doctor_profile.id,
                        "prescription_id": prescription.id,
                    },
                )

        print("Prescription patient/doctor IDs converted successfully.")

        # --------------------------------------------------
        # 6. Drop old foreign keys
        # --------------------------------------------------

        conn.execute(
            text("""
                ALTER TABLE prescriptions
                DROP CONSTRAINT IF EXISTS prescriptions_patient_id_fkey
            """)
        )

        conn.execute(
            text("""
                ALTER TABLE prescriptions
                DROP CONSTRAINT IF EXISTS prescriptions_doctor_id_fkey
            """)
        )

        # --------------------------------------------------
        # 7. Add new foreign keys
        # --------------------------------------------------

        conn.execute(
            text("""
                ALTER TABLE prescriptions
                ADD CONSTRAINT prescriptions_patient_id_fkey
                FOREIGN KEY (patient_id)
                REFERENCES patient_profiles(id)
            """)
        )

        conn.execute(
            text("""
                ALTER TABLE prescriptions
                ADD CONSTRAINT prescriptions_doctor_id_fkey
                FOREIGN KEY (doctor_id)
                REFERENCES doctor_profiles(id)
            """)
        )

        print("New foreign keys added successfully.")

        print("\n========== MIGRATION COMPLETED ==========\n")


if __name__ == "__main__":
    migrate()