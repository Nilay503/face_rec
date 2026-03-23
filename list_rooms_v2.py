from pymongo import MongoClient
import os

client = MongoClient("mongodb://localhost:27017")
db = client["faceid_app"]
rooms_col = db["rooms"]

print("Listing ALL rooms in 'rooms' collection:")
rooms = list(rooms_col.find())
print(f"Total rooms: {len(rooms)}")
for r in rooms:
    photos = r.get("photos", [])
    print(f"- '{r.get('event_name')}' ID: '{r.get('room_id')}' -> {len(photos)} photos")
