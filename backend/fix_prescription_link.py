
import sqlite3
import shutil
from pathlib import Path

db_path = Path("medisync.db")

# 1. Create database backup
backup_path = Path("medisync_backup_before_fix.db")
shutil.copy2(db_path, backup_path)

print("Backup created:", backup_path)

conn = sqlite3.connect(str(db_path))

try:
    cursor = conn.cursor()

    # 2. Verify the existing record
    cursor.execute("""
        SELECT id, uploaded_by, patient_id, source
        FROM prescriptions
        WHERE id = 1
    """)

    record = cursor.fetchone()
    print("Before correction:", record)

    if not record:
        raise Exception("Prescription ID 1 not found")

    if record[1] != 5 or record[2] != 5 or record[3] != "patient_scan":
        raise Exception("Record does not match expected values. No update made.")

    # 3. Verify patient profile
    cursor.execute("""
        SELECT id FROM patient_profiles
        WHERE id = 4 AND user_id = 5
    """)

    if not cursor.fetchone():
        raise Exception("Patient profile verification failed")

    # 4. Correct only this prescription
    cursor.execute("""
        UPDATE prescriptions
        SET patient_id = 4
        WHERE id = 1
          AND uploaded_by = 5
          AND patient_id = 5
    """)

    if cursor.rowcount != 1:
        raise Exception("Expected exactly one row to update")

    conn.commit()

    # 5. Verify correction
    cursor.execute("""
        SELECT id, uploaded_by, patient_id, source
        FROM prescriptions
        WHERE id = 1
    """)

    print("After correction:", cursor.fetchone())
    print("SUCCESS: Prescription linked to PatientProfile ID 4")

except Exception as e:
    conn.rollback()
    print("ERROR:", e)

finally:
    conn.close()
