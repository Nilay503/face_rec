import os
import uuid
import face_recognition
import boto3
import pymongo
from datetime import datetime
from dotenv import load_dotenv

# ==========================================
# 1. SETUP & CONFIGURATION
# ==========================================
print("Loading configurations...")
load_dotenv()

# Setup Cloud Storage (S3/Cloudflare R2)
s3_client = boto3.client(
    's3',
    endpoint_url=os.getenv('CLOUD_ENDPOINT_URL'),
    aws_access_key_id=os.getenv('CLOUD_ACCESS_KEY'),
    aws_secret_access_key=os.getenv('CLOUD_SECRET_KEY')
)
BUCKET_NAME = os.getenv('CLOUD_BUCKET_NAME')
# Replace this with your actual public cloud domain
PUBLIC_CLOUD_DOMAIN = "https://pub-your-custom-domain.r2.dev" 

# Setup MongoDB
mongo_client = pymongo.MongoClient(os.getenv('MONGO_URI'))
db = mongo_client["faceid_app"]
users_collection = db["users"]

# Folder Paths
REFERENCE_PHOTO = "known_faces/my_profile.jpg"
EVENT_FOLDER = "event_photos"


# ==========================================
# 2. HELPER FUNCTIONS
# ==========================================
def upload_to_cloud(local_filepath, cloud_filename):
    """Uploads a file to cloud storage and returns the public URL."""
    print(f"   -> Uploading {cloud_filename} to cloud...")
    try:
        s3_client.upload_file(
            Filename=local_filepath,
            Bucket=BUCKET_NAME,
            Key=cloud_filename,
            ExtraArgs={'ContentType': 'image/jpeg'}
        )
        return f"{PUBLIC_CLOUD_DOMAIN}/{cloud_filename}"
    except Exception as e:
        print(f"   ❌ Cloud upload failed: {e}")
        return None

def save_to_database(user_id, face_encoding, photo_url):
    """Saves or updates the user profile in MongoDB."""
    print("   -> Saving to MongoDB...")
    
    # Check if this user already exists in the database
    existing_user = users_collection.find_one({"user_id": user_id})
    
    new_photo_record = {
        "high_res_url": photo_url,
        "thumbnail_url": photo_url, # In a production app, upload a compressed version here
        "uploaded_at": datetime.now()
    }
    
    if existing_user:
        # User exists: Just push the new photo into their array
        users_collection.update_one(
            {"user_id": user_id},
            {"$push": {"photos": new_photo_record}}
        )
    else:
        # New User: Create their full profile
        gallery_link = f"https://yourwebsite.com/gallery/{user_id}"
        user_profile = {
            "user_id": user_id,
            "gallery_url": gallery_link,
            "face_encoding": face_encoding.tolist(), # Convert numpy array to standard Python list for MongoDB
            "photos": [new_photo_record],
            "created_at": datetime.now()
        }
        users_collection.insert_one(user_profile)


# ==========================================
# 3. MAIN PROCESSING ENGINE
# ==========================================
def process_event():
    print("\n--- Starting Face Recognition Engine ---")
    
    # Load the reference face
    print("Loading reference face...")
    reference_image = face_recognition.load_image_file(REFERENCE_PHOTO)
    reference_encoding = face_recognition.face_encodings(reference_image)[0]
    
    # We generate one User ID for this reference face
    # In a fully automated app, the AI would generate a new ID for every *new* face it sees
    my_user_id = str(uuid.uuid4())
    
    print(f"Scanning photos in '{EVENT_FOLDER}'...\n")
    
    # Loop through every photo in the folder
    for filename in os.listdir(EVENT_FOLDER):
        if filename.lower().endswith((".jpg", ".jpeg", ".png")):
            filepath = os.path.join(EVENT_FOLDER, filename)
            
            # Find faces in the event photo
            test_image = face_recognition.load_image_file(filepath)
            test_encodings = face_recognition.face_encodings(test_image)
            
            match_found = False
            
            # Compare faces with a more robust tolerance for glasses/lighting
            # face_recognition uses Euclidean distance. Smaller = more strict.
            # Default is 0.6. We can use 0.50 or 0.55 for better balance.
            for face_encoding in test_encodings:
                matches = face_recognition.compare_faces([reference_encoding], face_encoding, tolerance=0.55)
                
                if matches[0]:
                    match_found = True
                    break 
                    
            if match_found:
                print(f"✅ Match found in: {filename}")
                
                # 1. Upload to Cloud
                cloud_filename = f"user_{my_user_id}/{filename}"
                public_url = upload_to_cloud(filepath, cloud_filename)
                
                # 2. Save to Database
                if public_url:
                    save_to_database(my_user_id, reference_encoding, public_url)
                    
            else:
                print(f"❌ No match in: {filename}")

    print("\n--- Processing Complete! ---")
    print(f"Your React Gallery URL will be: https://yourwebsite.com/gallery/{my_user_id}")

# Run the engine
if __name__ == "__main__":
    process_event()