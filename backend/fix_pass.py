import sqlite3
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
password_hash = pwd_context.hash("password")

def fix_db(path):
    try:
        conn = sqlite3.connect(path)
        cursor = conn.cursor()
        cursor.execute("UPDATE users SET password_hash = ?, is_active = 1 WHERE role = 'department_staff'", (password_hash,))
        conn.commit()
        conn.close()
        print(f"Fixed {path}")
    except Exception as e:
        print(f"Skipped {path}: {e}")

fix_db(r"C:\iomp\backend\civic_eye.db")
fix_db(r"C:\Users\peter\OneDrive\Desktop\civiceye_reporting\backend\civic_eye.db")

print(f"Updated all department staff passwords to: {password_hash}")
