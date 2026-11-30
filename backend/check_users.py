from sqlalchemy import text

from app.database.database import engine


with engine.connect() as conn:

    users = conn.execute(
        text("""
            SELECT
                id,
                full_name,
                email,
                role
            FROM users
            ORDER BY id
        """)
    ).fetchall()

    print("\n========== USERS ==========\n")

    for user in users:
        print(
            f"ID: {user.id} | "
            f"Name: {user.full_name} | "
            f"Email: {user.email} | "
            f"Role: {user.role}"
        )

    print("\n===========================\n")