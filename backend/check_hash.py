import sqlite3
conn=sqlite3.connect(r'C:\Users\peter\OneDrive\Desktop\civiceye_reporting\backend\civic_eye.db')
cursor=conn.cursor()
cursor.execute("SELECT password_hash FROM users WHERE email='staff2@civiceye.com'")
print(cursor.fetchone()[0])
conn.close()
