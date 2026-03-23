import requests
import uuid
import os

API = "http://localhost:8000"
PHOTO_1 = r"E:\test photos\IMG20251222200759.jpg"
PHOTO_2 = r"E:\test photos\IMG20251230210356.jpg"

print("--- STARTING E2E TEST ---")

try:
    # 1. Organizer Signup
    email = f"org_{uuid.uuid4()}@test.com"
    print(f"User: {email}")
    res = requests.post(f"{API}/organizer/signup", data={"name": "E2E Org", "email": email, "password": "pass"})
    res.raise_for_status()
    token = res.json()["token"]
    print("✅ Organizer Registration OK")

    # 2. Create Room
    headers = {"Authorization": f"Bearer {token}"}
    res = requests.post(f"{API}/rooms", headers=headers, data={"event_name": "E2E Test Event"})
    res.raise_for_status()
    room_id = res.json()["room_id"]
    print(f"✅ Room Created: {room_id}")

    # 3. Upload Event Photos
    with open(PHOTO_1, "rb") as f1, open(PHOTO_2, "rb") as f2:
        files = [
            ("photos", (os.path.basename(PHOTO_1), f1, "image/jpeg")),
            ("photos", (os.path.basename(PHOTO_2), f2, "image/jpeg"))
        ]
        res = requests.post(f"{API}/rooms/{room_id}/photos", headers=headers, files=files)
        res.raise_for_status()
        print(f"✅ Uploaded Photos: {res.json()['count']} photos added to room")

    # 4. Register Attendee
    with open(PHOTO_1, "rb") as f1:
        res = requests.post(f"{API}/register", data={"name": "E2E Attendee"}, files={"photo": f1})
        res.raise_for_status()
        user_id = res.json()["user_id"]
        print(f"✅ Attendee Registered: {user_id}")

    # 5. Check Room Gallery Match
    print("🔍 Running DeepFace matching...")
    res = requests.get(f"{API}/rooms/{room_id}/gallery/{user_id}")
    res.raise_for_status()
    
    data = res.json()
    matched = data.get("matched_photos", [])
    
    if len(matched) > 0:
        print(f"🎉 SUCCESS! Found {len(matched)} matching photos out of {data['total_checked']} checked!")
        for m in matched:
            print("   -> Match URL:", m["url"])
    else:
        print(f"❌ FAILED. 0 matches found out of {data['total_checked']} checked.")
        
except Exception as e:
    print(f"❌ TEST FAILED with exception: {e}")
    if hasattr(e, "response") and e.response is not None:
        print("Response:", e.response.text)
