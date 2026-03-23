from pymongo import MongoClient
import os

client = MongoClient("mongodb://localhost:27017")
db = client["faceid_app"]
rooms_col = db["rooms"]

print("Listing all room IDs:")
rooms = list(rooms_col.find())
for r in rooms:
    print(f"- '{r.get('event_name')}' ID: '{r.get('room_id')}' (Photos: {len(r.get('photos', []))})")
