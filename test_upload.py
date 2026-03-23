import requests
import uuid

# Test Registration
print("Testing /register...")
with open("api.py", "rb") as f:
    res = requests.post("http://localhost:8000/register", data={"name": "Test"}, files={"photo": f})
print("/register:", res.status_code, res.text)

# Test Organizer creation and room upload
print("Testing /rooms/ photos...")
res = requests.post("http://localhost:8000/organizer/signup", data={"name":"a","email":f"{uuid.uuid4()}@a.com","password":"a"})
token = res.json()["token"]

res = requests.post("http://localhost:8000/rooms", headers={"Authorization": f"Bearer {token}"}, data={"event_name": "Test Room"})
room_id = res.json()["room_id"]

with open("api.py", "rb") as f:
    res = requests.post(f"http://localhost:8000/rooms/{room_id}/photos", headers={"Authorization": f"Bearer {token}"}, files=[("photos", f)])
print("/rooms/.../photos:", res.status_code, res.text)
