import os
import pymongo
from pathlib import Path
from dotenv import load_dotenv
from deepface import DeepFace
import numpy as np

load_dotenv()

# DB Config
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
client = pymongo.MongoClient(MONGO_URI)
db = client["faceid_app"]
users_col = db["users"]
rooms_col = db["rooms"]

def get_embeddings(image_path):
    """Helper to get ALL face embeddings, sorted by face size (largest first)"""
    try:
        objs = DeepFace.represent(
            img_path=image_path,
            model_name="ArcFace",
            detector_backend="retinaface",
            enforce_detection=False
        )
        if objs:
            # Sort by face size descending
            objs.sort(key=lambda x: x.get("facial_area", {}).get("w", 0) * x.get("facial_area", {}).get("h", 0), reverse=True)
            return [obj["embedding"] for obj in objs if "embedding" in obj]
    except Exception as e:
        print(f"⚠️ Embedding failed for {image_path}: {e}")
    return []

def run_indexing():
    print("--- Starting Face Indexing Catch-up ---")

    # 1. Index All Users (Force)
    print("\nRe-indexing All Users...")
    for user in users_col.find():
        path = user.get("photo_path")
        if path and os.path.exists(path):
            print(f"Indexing selfie for {user['name']}...")
            embs = get_embeddings(path)
            if embs:
                users_col.update_one({"user_id": user["user_id"]}, {"$set": {"embedding": embs[0]}})
                print(f"  ✅ Indexed!")

    # 2. Index Room Photos (Force)
    print("\nRe-indexing All Room Photos...")
    for room in rooms_col.find():
        photos = room.get("photos", [])
        needs_update = False
        
        print(f"Room: {room['event_name']} ({len(photos)} photos)")
        for photo in photos:
            path = photo.get("path")
            if path and os.path.exists(path):
                print(f"  Indexing {os.path.basename(path)}...")
                embs = get_embeddings(path)
                photo["embeddings"] = embs # Store all detected faces
                needs_update = True
        
        if needs_update:
            rooms_col.update_one({"room_id": room["room_id"]}, {"$set": {"photos": photos}})
            print(f"  ✅ Room Updated!")

    print("\n--- Indexing Complete! ---")

if __name__ == "__main__":
    run_indexing()
