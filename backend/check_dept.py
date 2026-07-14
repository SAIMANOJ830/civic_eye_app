import sqlite3
conn = sqlite3.connect('civic_eye.db')
cursor = conn.cursor()
cursor.execute("SELECT department_id FROM users WHERE email='staff4@civiceye.com'")
print("staff4 dept:", cursor.fetchone())
cursor.execute("SELECT COUNT(*) FROM complaints WHERE department_id = (SELECT department_id FROM users WHERE email='staff4@civiceye.com')")
print("complaints for dept:", cursor.fetchone())
conn.close()
