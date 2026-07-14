import sqlite3
from passlib.context import CryptContext
from fastapi.testclient import TestClient
import sys
import os

sys.path.insert(0, r"C:\iomp\backend")
from app.main import app

client = TestClient(app)

# Check DB natively
conn = sqlite3.connect("civic_eye.db")
cursor = conn.cursor()
cursor.execute("SELECT password_hash, is_active FROM users WHERE email='staff1@civiceye.com'")
row = cursor.fetchone()
print(f"[DB ALIGNMENT] staff1@civiceye.com Hash: {row[0]}, Active: {row[1]}")

pwd_context = CryptContext(schemes=["bcrypt"], deprecated="auto")
is_valid = pwd_context.verify("password", row[0])
print(f"[AUTH LOGIC] Passlib verification result: {is_valid}")
conn.close()

# Test Login Route
print("\n[ROUTE TEST] Simulating direct backend login route...")
response = client.post("/auth/login", json={"email": "staff1@civiceye.com", "password": "password"})
print(f"Status: {response.status_code}")
if response.status_code == 200:
    print(f"Token received: {response.json().get('access_token')[:20]}...")
else:
    print(f"Error: {response.text}")
