import requests

# Test using a dummy image (just passing the best.pt file as an image should yield 0 detections and low confidence)
url = 'http://127.0.0.1:8000/api/ai/health'
try:
    print("Health:", requests.get(url).json())
except Exception as e:
    print("Health error:", e)

url = 'http://127.0.0.1:8000/complaints/analyze'
files = {'image': open('weights/best.pt', 'rb')}
headers = {'Authorization': 'Bearer test'} # The route has no auth on /complaints/analyze, but wait, submit_complaint does. /complaints/analyze is public?

try:
    res = requests.post(url, files=files)
    print("Status:", res.status_code)
    print("Result:", res.json())
except Exception as e:
    print("Error:", e)
