import requests

url = "http://localhost:8000/auth/register"

rejected_numbers = [
    "1234567890",
    "5432109876",
    "987654321",
    "98765432101",
    "abc9876543",
    "98-76543210",
    "98 76543210",
    "+919876543210"
]

accepted_numbers = [
    "9876543210",
    "9123456789",
    "8765432109",
    "7654321098"
]

print("--- Testing Rejected Numbers ---")
for num in rejected_numbers:
    payload = {
        "email": f"test_{num}@example.com",
        "password": "password123",
        "full_name": "Test User",
        "phone": num
    }
    try:
        response = requests.post(url, json=payload)
        print(f"[{num}] Expected Reject, Got: {response.status_code}")
        assert response.status_code in [400, 422], f"Failed to reject {num}"
    except Exception as e:
        print(f"Error on {num}: {e}")

print("\n--- Testing Accepted Numbers ---")
for num in accepted_numbers:
    payload = {
        "email": f"test_{num}@example.com",
        "password": "password123",
        "full_name": "Test User",
        "phone": num
    }
    try:
        response = requests.post(url, json=payload)
        print(f"[{num}] Expected Accept, Got: {response.status_code}")
        assert response.status_code == 201, f"Failed to accept {num}, Error: {response.text}"
    except Exception as e:
        print(f"Error on {num}: {e}")
