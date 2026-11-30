from sqlalchemy import inspect

from app.database.database import engine


inspector = inspect(engine)

print("\n========== FOREIGN KEY CHECK ==========\n")

tables = [
    "prescriptions",
    "appointments",
    "medical_records",
    "doctor_profiles",
    "patient_profiles",
    "prescription_medicines",
]

for table in tables:
    print(f"\n--- {table} ---")

    foreign_keys = inspector.get_foreign_keys(table)

    if not foreign_keys:
        print("No foreign keys found.")
        continue

    for fk in foreign_keys:
        columns = fk.get("constrained_columns")
        referred_table = fk.get("referred_table")
        referred_columns = fk.get("referred_columns")

        print(
            f"{columns} -> "
            f"{referred_table}.{referred_columns}"
        )

print("\n========================================\n")