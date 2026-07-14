import sqlite3
conn=sqlite3.connect('civic_eye.db')
cursor=conn.cursor()
cursor.execute("SELECT u.email, d.name FROM users u JOIN departments d ON u.department_id = d.id WHERE u.role='department_staff'")
print(*cursor.fetchall(), sep='\n')
conn.close()
