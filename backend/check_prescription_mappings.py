from sqlalchemy import text

from app.database.database import engine


with engine.connect() as conn:

    rows = conn.execute(
        text("""
            SELECT
                p.id AS prescription_id,
                p.patient_id,
                pu.full_name AS patient_name,
                pp.id AS patient_profile_id,
                p.doctor_id,
                du.full_name AS doctor_name,
                dp.id AS doctor_profile_id
            FROM prescriptions p

            LEFT JOIN users pu
                ON p.patient_id = pu.id

            LEFT JOIN patient_profiles pp
                ON pp.user_id = pu.id

            LEFT JOIN users du
                ON p.doctor_id = du.id

            LEFT JOIN doctor_profiles dp
                ON dp.user_id = du.id

            ORDER BY p.id
        """)
    ).fetchall()

    print("\n========== PRESCRIPTION MAPPINGS ==========\n")

    for row in rows:
        print(
            f"Prescription {row.prescription_id} | "
            f"Patient User ID: {row.patient_id} | "
            f"Patient: {row.patient_name} | "
            f"Patient Profile ID: {row.patient_profile_id} | "
            f"Doctor User ID: {row.doctor_id} | "
            f"Doctor: {row.doctor_name} | "
            f"Doctor Profile ID: {row.doctor_profile_id}"
        )

    print("\n============================================\n")