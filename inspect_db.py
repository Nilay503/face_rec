import os
import pymongo
from dotenv import load_dotenv
load_dotenv()

MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
client = pymongo.MongoClient(MONGO_URI)
db = client["faceid_app"]

print("--- RECENT ROOMS INSPECT ---")
rooms = list(db.rooms.find().sort("created_at", -1).limit(3))
for r in rooms:
    photos = r.get("photos", [])
    print(f"Room: {r.get('event_name')} ({r['room_id']})")
    print(f"  Count: {len(photos)}")
    if photos:
        print(f"  First Photo: {photos[0]}")

print("\n--- RECENT USERS INSPECT ---")
users = list(db.users.find().sort("registered_at", -1).limit(3))
for u in users:
    print(f"User: {u.get('name')} ({u['user_id']}) - Has Embedding: {u.get('embedding') is not None}")
