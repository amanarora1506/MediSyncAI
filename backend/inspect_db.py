
import sqlite3

conn = sqlite3.connect("medisync.db")
conn.row_factory = sqlite3.Row

cursor = conn.cursor()

cursor.execute("""
SELECT
    pp.id AS profile_id,
    pp.user_id,
    u.email,
    u.role
FROM patient_profiles pp
JOIN users u ON u.id = pp.user_id
WHERE pp.id IN (4, 5)
""")

for row in cursor.fetchall():
    print(dict(row))

conn.close()
