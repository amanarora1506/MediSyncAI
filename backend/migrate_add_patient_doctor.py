"""
One-time migration: adds patient_id, doctor_id, and medical_record_id
columns to the existing prescriptions table.

Base.metadata.create_all() only creates tables that don't exist yet.
It does NOT add new columns to an existing table.

Run from the backend/ directory:

    python migrate_add_patient_doctor.py

Safe to run multiple times: it checks whether each column already
exists before attempting to add it.
"""

import sqlite3

from app.database.database import SQLALCHEMY_DATABASE_URL


DB_PATH = SQLALCHEMY_DATABASE_URL.replace("sqlite:///", "")


def add_column_if_missing(cursor, column_name, foreign_key_table):
    cursor.execute("PRAGMA table_info(prescriptions)")

    existing_columns = {
        row[1] for row in cursor.fetchall()
    }

    if column_name in existing_columns:
        print(f"Column '{column_name}' already exists, skipping.")
        return

    cursor.execute(
        f"ALTER TABLE prescriptions ADD COLUMN {column_name} INTEGER "
        f"REFERENCES {foreign_key_table}(id)"
    )

    print(f"Added column '{column_name}'.")


def main():
    conn = sqlite3.connect(DB_PATH)

    try:
        cursor = conn.cursor()

        add_column_if_missing(
            cursor,
            "patient_id",
            "users",
        )

        add_column_if_missing(
            cursor,
            "doctor_id",
            "users",
        )

        add_column_if_missing(
            cursor,
            "medical_record_id",
            "medical_records",
        )

        conn.commit()

        print("Database migration completed successfully.")

    finally:
        conn.close()


if __name__ == "__main__":
    main()