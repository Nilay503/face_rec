from pymongo import MongoClient
import os
from dotenv import load_dotenv

load_dotenv()
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
client = MongoClient(MONGO_URI)
db = client["faceid_app"]

# Collection names from api.py
users_col = db["users"]
rooms_col = db["rooms"]

users = list(users_col.find())
print(f"Total Users in 'users' collection: {len(users)}")
for u in users:
    print(f"User: {u.get('name')} ({u.get('user_id')})")
    photos = u.get('photos', [])
    print(f"  - Photos matched: {len(photos)}")
    for p in photos:
        print(f"    -> {p.get('high_res_url')}")

rooms = list(rooms_col.find())
print(f"\nTotal Rooms in 'rooms' collection: {len(rooms)}")
for r in rooms:
    print(f"Room: {r.get('event_name')} ({r.get('room_id')})")
    print(f"  - Photos uploaded: {len(r.get('photos', []))}")
