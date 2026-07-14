import sqlite3
from passlib.context import CryptContext

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")

def run():
    conn = sqlite3.connect('civic_eye.db')
    cursor = conn.cursor()
    
    # 1. Ensure staff4 exists or we can just delete it and recreate it to be safe
    cursor.execute("DELETE FROM users WHERE email = 'staff4@civiceye.com'")
    
    # Get a department ID
    cursor.execute("SELECT id FROM departments LIMIT 1")
    dept = cursor.fetchone()
    if not dept:
        print("No department found.")
        return
    dept_id = dept[0]
    
    import uuid
    new_id = str(uuid.uuid4())
    hashed_pw = pwd_context.hash('staff123')
    
    cursor.execute("""
        INSERT INTO users (id, email, password_hash, full_name, role, department_id, is_active, created_at, updated_at)
        VALUES (?, ?, ?, ?, ?, ?, 1, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
    """, (new_id, 'staff4@civiceye.com', hashed_pw, 'Staff Four', 'department_staff', dept_id))
    
    conn.commit()
    conn.close()
    print("Successfully created staff4@civiceye.com with password 'staff123'")

if __name__ == '__main__':
    run()
