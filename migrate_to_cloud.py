import os
import boto3
import pymongo
from pathlib import Path
from dotenv import load_dotenv

load_dotenv()

# Cloud Config
CLOUD_ACCESS_KEY = os.getenv("CLOUD_ACCESS_KEY")
CLOUD_SECRET_KEY = os.getenv("CLOUD_SECRET_KEY")
CLOUD_ENDPOINT_URL = os.getenv("CLOUD_ENDPOINT_URL")
CLOUD_BUCKET_NAME = os.getenv("CLOUD_BUCKET_NAME")
CLOUD_PUBLIC_DOMAIN = os.getenv("CLOUD_PUBLIC_DOMAIN", "http://localhost:8000/photo")

if not all([CLOUD_ACCESS_KEY, CLOUD_SECRET_KEY, CLOUD_BUCKET_NAME]):
    print("❌ Error: Cloud credentials missing in .env")
    print("Please set CLOUD_ACCESS_KEY, CLOUD_SECRET_KEY, and CLOUD_BUCKET_NAME")
    exit(1)

# DB Config
MONGO_URI = os.getenv("MONGO_URI", "mongodb://localhost:27017")
client = pymongo.MongoClient(MONGO_URI)
db = client["faceid_app"]
users_col = db["users"]
rooms_col = db["rooms"]

# S3 Client
s3 = boto3.client(
    's3',
    endpoint_url=CLOUD_ENDPOINT_URL,
    aws_access_key_id=CLOUD_ACCESS_KEY,
    aws_secret_access_key=CLOUD_SECRET_KEY
)

def upload_file(local_path, cloud_name):
    print(f"Uploading {local_path} -> {cloud_name}...")
    try:
        s3.upload_file(
            Filename=local_path,
            Bucket=CLOUD_BUCKET_NAME,
            Key=cloud_name,
            ExtraArgs={'ContentType': 'image/jpeg'}
        )
        return f"{CLOUD_PUBLIC_DOMAIN}/{cloud_name}"
    except Exception as e:
        print(f"  ❌ Failed: {e}")
        return None

def migrate():
    print("--- Starting Cloud Migration ---")

    # 1. Migrate User Selfies
    print("\nChecking Users...")
    for user in users_col.find():
        if "photo_url" in user and user["photo_url"].startswith("http"):
             if "localhost" not in user["photo_url"]:
                print(f"  Skipping {user['name']} (already in cloud)")
                continue

        local_path = user.get("photo_path")
        if local_path and os.path.exists(local_path):
            filename = os.path.basename(local_path)
            cloud_name = f"faces/{filename}"
            url = upload_file(local_path, cloud_name)
            if url:
                users_col.update_one({"user_id": user["user_id"]}, {"$set": {"photo_url": url}})
                print(f"  ✅ Updated {user['name']}")

    # 2. Migrate Room Photos
    print("\nChecking Rooms...")
    for room in rooms_col.find():
        room_id = room["room_id"]
        photos = room.get("photos", [])
        updated_photos = []
        needs_update = False

        for photo in photos:
            local_path = photo.get("path")
            stored_url = photo.get("url", "")
            
            if stored_url.startswith("http") and "localhost" not in stored_url:
                updated_photos.append(photo)
                continue

            if local_path and os.path.exists(local_path):
                filename = photo.get("filename")
                cloud_name = f"{room_id}/{filename}"
                url = upload_file(local_path, cloud_name)
                if url:
                    photo["url"] = url
                    needs_update = True
                updated_photos.append(photo)
            else:
                updated_photos.append(photo)

        if needs_update:
            rooms_col.update_one({"room_id": room_id}, {"$set": {"photos": updated_photos}})
            print(f"  ✅ Updated Room: {room.get('event_name')}")

    print("\n--- Migration Complete! ---")

if __name__ == "__main__":
    migrate()
