import os
import pymongo
from dotenv import load_dotenv
load_dotenv()
client = pymongo.MongoClient(os.getenv("MONGO_URI", "mongodb://localhost:27017"))
db = client["faceid_app"]
for r in db.rooms.find().sort("created_at", -1).limit(5):
    p = r.get("photos", [])
    print(f"Room: {r.get('event_name')} | ID: {r['room_id']} | Photos: {len(p)}")
    if p: print(f"  URL: {p[0].get('url')}")
