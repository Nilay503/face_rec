from pymongo import MongoClient
import os
from deepface import DeepFace

client = MongoClient("mongodb://localhost:27017")
db = client["faceid_app"]
users_col = db["users"]
rooms_col = db["rooms"]

# Find Nilay robustly
user = users_col.find_one({"name": {"$regex": "Nilay", "$options": "i"}})
if not user:
    print("User NILAY NOT FOUND even with regex!")
    exit()

print(f"DEBUG: Found user {user['name']} with ID {user['user_id']}")

# Find any room that actually has photos
room = rooms_col.find_one({"photos.10": {"$exists": True}})
if not room:
    print("No room with more than 10 photos found!")
    exit()
print(f"DEBUG: Selected room '{room['event_name']}' ({room['room_id']}) with {len(room['photos'])} photos")

user_photo = user["photo_path"]
print(f"User selfie path: {user_photo}")
print(f"Selfie Exists: {os.path.exists(user_photo)}")

if not os.path.exists(user_photo):
    print("CRITICAL: Selfie file missing on disk!")
    exit()

room_photos = room.get("photos", [])
print(f"Room has {len(room_photos)} photos.")

for idx, photo_record in enumerate(room_photos):
    photo_path = photo_record["path"]
    print(f"Checking Photo {idx+1}: {photo_path} (Exists: {os.path.exists(photo_path)})")
    
    try:
        # We try 2 models to be sure
        for model in ["VGG-Face", "Facenet"]:
            res = DeepFace.verify(
                img1_path=user_photo,
                img2_path=photo_path,
                model_name=model,
                enforce_detection=False,
                silent=True
            )
            print(f"  [{model}] Verified: {res['verified']} (Dist: {res['distance']:.4f}, Thresh: {res['threshold']})")
    except Exception as e:
        print(f"  ❌ Error: {e}")
