from fastapi import FastAPI, HTTPException, UploadFile, File, Form, Depends
from typing import List
from fastapi.middleware.cors import CORSMiddleware
from fastapi.security import HTTPBearer, HTTPAuthorizationCredentials
import pymongo
import os
import uuid
import shutil
from datetime import datetime, timedelta
from pathlib import Path
from dotenv import load_dotenv
from passlib.context import CryptContext
from jose import JWTError, jwt
import boto3
import asyncio
import numpy as np
from concurrent.futures import ThreadPoolExecutor
import zipfile
import io
from fastapi.responses import StreamingResponse

load_dotenv()

app = FastAPI(title="FaceID Gallery API")

# ==========================================
# CORS
# ==========================================
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.middleware("http")
async def log_requests(request, call_next):
    start_time = datetime.now()
    print(f"🚀 Incoming {request.method} {request.url.path}")
    response = await call_next(request)
    duration = datetime.now() - start_time
    print(f"✅ Finished {request.method} {request.url.path} in {duration.total_seconds():.2f}s")
    return response

# ==========================================
# Auth setup
# ==========================================
SECRET_KEY = os.getenv("SECRET_KEY", "supersecretkey-change-in-production")
ALGORITHM = "HS256"
ACCESS_TOKEN_EXPIRE_HOURS = 48

pwd_context = CryptContext(schemes=["sha256_crypt"], deprecated="auto")
bearer_scheme = HTTPBearer()

def hash_password(password: str) -> str:
    return pwd_context.hash(password)

def verify_password(plain: str, hashed: str) -> bool:
    return pwd_context.verify(plain, hashed)

def create_token(data: dict) -> str:
    payload = data.copy()
    payload["exp"] = datetime.utcnow() + timedelta(hours=ACCESS_TOKEN_EXPIRE_HOURS)
    return jwt.encode(payload, SECRET_KEY, algorithm=ALGORITHM)

def get_current_organizer(credentials: HTTPAuthorizationCredentials = Depends(bearer_scheme)):
    try:
        payload = jwt.decode(credentials.credentials, SECRET_KEY, algorithms=[ALGORITHM])
        organizer_id = payload.get("sub")
        if not organizer_id:
            raise HTTPException(status_code=401, detail="Invalid token")
        return organizer_id
    except JWTError:
        raise HTTPException(status_code=401, detail="Invalid or expired token")

# ==========================================
# Database
# ==========================================
try:
    mongo_client = pymongo.MongoClient(os.getenv("MONGO_URI", "mongodb://localhost:27017"))
    db = mongo_client["faceid_app"]
    users_col = db["users"]          # Attendees who registered their face
    organizers_col = db["organizers"]  # Organizers who create rooms
    rooms_col = db["rooms"]          # Event rooms
    print("✅ Connected to MongoDB!")
except Exception as e:
    print(f"❌ MongoDB connection failed: {e}")

# Upload directories
UPLOAD_DIR = Path("uploads")
KNOWN_FACES_DIR = Path("known_faces")
UPLOAD_DIR.mkdir(exist_ok=True)
KNOWN_FACES_DIR.mkdir(exist_ok=True)

# ==========================================
# Cloud Storage Setup (Optional)
# ==========================================
CLOUD_ACCESS_KEY = os.getenv("CLOUD_ACCESS_KEY")
CLOUD_SECRET_KEY = os.getenv("CLOUD_SECRET_KEY")
CLOUD_ENDPOINT_URL = os.getenv("CLOUD_ENDPOINT_URL")
CLOUD_BUCKET_NAME = os.getenv("CLOUD_BUCKET_NAME")
CLOUD_PUBLIC_DOMAIN = os.getenv("CLOUD_PUBLIC_DOMAIN", "http://localhost:8000/photo")

s3_client = None
if CLOUD_ACCESS_KEY and CLOUD_SECRET_KEY:
    try:
        s3_client = boto3.client(
            's3',
            endpoint_url=CLOUD_ENDPOINT_URL,
            aws_access_key_id=CLOUD_ACCESS_KEY,
            aws_secret_access_key=CLOUD_SECRET_KEY
        )
        print("☁️ Cloud Storage initialized!")
    except Exception as e:
        print(f"❌ Cloud Storage failed: {e}")

def upload_to_cloud(local_path: str, cloud_name: str) -> str:
    """Uploads file to cloud and returns URL. Fallbacks to local URL if no cloud setup."""
    if not s3_client or not CLOUD_BUCKET_NAME:
        # Local fallback URL
        return f"{CLOUD_PUBLIC_DOMAIN}/{cloud_name}"
    
    try:
        s3_client.upload_file(
            Filename=local_path,
            Bucket=CLOUD_BUCKET_NAME,
            Key=cloud_name,
            ExtraArgs={'ContentType': 'image/jpeg'}
        )
        return f"{CLOUD_PUBLIC_DOMAIN}/{cloud_name}"
    except Exception as e:
        print(f"❌ Cloud upload failed: {e}")
        return f"{CLOUD_PUBLIC_DOMAIN}/{cloud_name}"

# ==========================================
# Performance & Model Warmup
# ==========================================
# Removed heavy warmup for stability
# @app.on_event("startup")

def get_embeddings(image_path):
    """Helper to get ALL face embeddings, sorted by face size (largest first)"""
    try:
        from deepface import DeepFace
        objs = DeepFace.represent(
            img_path=image_path,
            model_name="ArcFace",
            detector_backend="retinaface",
            enforce_detection=False
        )
        if objs:
            # Sort by face area (width * height) descending to get most prominent faces first
            # Each obj has a 'facial_area' dict: {'x': 0, 'y': 0, 'w': 100, 'h': 100}
            objs.sort(key=lambda x: x.get("facial_area", {}).get("w", 0) * x.get("facial_area", {}).get("h", 0), reverse=True)
            return [obj["embedding"] for obj in objs if "embedding" in obj]
    except Exception as e:
        print(f"⚠️ Embedding failed for {image_path}: {e}")
    return []

def cosine_similarity(v1, v2):
    if v1 is None or v2 is None: return 0
    v1 = np.array(v1)
    v2 = np.array(v2)
    return np.dot(v1, v2) / (np.linalg.norm(v1) * np.linalg.norm(v2))


# ==========================================
# ORGANIZER AUTH
# ==========================================

@app.post("/organizer/signup")
async def organizer_signup(
    name: str = Form(...),
    email: str = Form(...),
    password: str = Form(...)
):
    print(f"📝 Signing up organizer: {email}")
    if organizers_col.find_one({"email": email}):
        print(f"❌ Email exists: {email}")
        raise HTTPException(status_code=400, detail="Email already registered")

    organizer_id = str(uuid.uuid4())
    organizers_col.insert_one({
        "organizer_id": organizer_id,
        "name": name,
        "email": email,
        "password_hash": hash_password(password),
        "created_at": datetime.now(),
    })
    token = create_token({"sub": organizer_id, "name": name})
    print(f"🎉 Signup successful for {email}")
    return {"token": token, "name": name, "organizer_id": organizer_id}


@app.post("/organizer/login")
async def organizer_login(
    email: str = Form(...),
    password: str = Form(...)
):
    organizer = organizers_col.find_one({"email": email})
    if not organizer or not verify_password(password, organizer["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_token({"sub": organizer["organizer_id"], "name": organizer["name"]})
    return {"token": token, "name": organizer["name"], "organizer_id": organizer["organizer_id"]}


@app.get("/organizer/me")
async def get_organizer_profile(organizer_id: str = Depends(get_current_organizer)):
    organizer = organizers_col.find_one({"organizer_id": organizer_id})
    if not organizer:
        raise HTTPException(status_code=404, detail="Organizer not found")
    return {"organizer_id": organizer_id, "name": organizer["name"], "email": organizer["email"]}


# ==========================================
# ROOMS (Organizer only)
# ==========================================

@app.post("/rooms")
async def create_room(
    event_name: str = Form(...),
    organizer_id: str = Depends(get_current_organizer)
):
    room_id = str(uuid.uuid4())
    room_dir = UPLOAD_DIR / room_id
    room_dir.mkdir(exist_ok=True)

    rooms_col.insert_one({
        "room_id": room_id,
        "organizer_id": organizer_id,
        "event_name": event_name,
        "photos": [],
        "created_at": datetime.now(),
    })
    return {"room_id": room_id, "event_name": event_name, "message": "Room created!"}


@app.get("/rooms")
async def list_my_rooms(organizer_id: str = Depends(get_current_organizer)):
    rooms = list(rooms_col.find({"organizer_id": organizer_id}, {"_id": 0}))
    return {"rooms": rooms}


@app.get("/rooms/{room_id}")
async def get_room(room_id: str):
    room = rooms_col.find_one({"room_id": room_id}, {"_id": 0})
    if not room:
        raise HTTPException(status_code=404, detail="Room not found")
    
    # Inject fallback URLs for older photos missing the 'url' field
    photos = room.get("photos", [])
    for photo in photos:
        if not photo.get("url"):
            photo["url"] = f"{CLOUD_PUBLIC_DOMAIN}/{room_id}/{photo.get('filename','')}"
            
    return room


@app.post("/rooms/{room_id}/photos")
async def upload_photos_to_room(
    room_id: str,
    photos: List[UploadFile] = File(...),
    organizer_id: str = Depends(get_current_organizer)
):
    room = rooms_col.find_one({"room_id": room_id, "organizer_id": organizer_id})
    if not room:
        raise HTTPException(status_code=404, detail="Room not found or unauthorized")

    room_dir = UPLOAD_DIR / room_id
    room_dir.mkdir(exist_ok=True)

    saved = []
    for photo in photos:
        filename = f"{uuid.uuid4()}_{photo.filename}"
        local_filepath = str(room_dir / filename)
        
        # Save locally first
        with open(local_filepath, "wb") as f:
            shutil.copyfileobj(photo.file, f)
            
        # Upload to cloud
        cloud_name = f"{room_id}/{filename}"
        public_url = upload_to_cloud(local_filepath, cloud_name)
        
        # Index ALL Faces in Photo
        embeddings = get_embeddings(local_filepath)
        
        saved.append({
            "filename": filename, 
            "path": local_filepath,
            "url": public_url,
            "embeddings": embeddings
        })

    rooms_col.update_one(
        {"room_id": room_id},
        {"$push": {"photos": {"$each": saved}}}
    )
    return {"message": f"Uploaded {len(saved)} photos", "count": len(saved)}


# ==========================================
# ATTENDEE REGISTRATION
# ==========================================

@app.post("/register")
async def register_user(
    name: str = Form(...),
    photo: UploadFile = File(...)
):
    user_id = str(uuid.uuid4())
    photo_path = str(KNOWN_FACES_DIR / f"{user_id}.jpg")

    with open(photo_path, "wb") as f:
        shutil.copyfileobj(photo.file, f)

    # Upload to cloud
    cloud_name = f"faces/{user_id}.jpg"
    public_url = upload_to_cloud(photo_path, cloud_name)
    
    # Index Selfie (Register with one face embedding)
    embeddings = get_embeddings(photo_path)
    embedding = embeddings[0] if embeddings else None

    users_col.insert_one({
        "user_id": user_id,
        "name": name,
        "photo_path": photo_path,
        "photo_url": public_url,
        "embedding": embedding,
        "registered_at": datetime.now(),
        "photos": []
    })
    print(f"✅ Registered: {name} → {user_id}")
    return {"user_id": user_id, "name": name, "message": "Registered successfully!"}


# ==========================================
# ROOM GALLERY — Face match for attendee
# ==========================================

@app.get("/rooms/{room_id}/gallery/{user_id}")
async def get_gallery(room_id: str, user_id: str):
    # Get room
    print(f"DEBUG: Requested Room ID: '{room_id}' (len: {len(room_id)})")
    room = rooms_col.find_one({"room_id": room_id})
    if not room:
        # Check if maybe it's a whitespace issue
        room = rooms_col.find_one({"room_id": room_id.strip()})
        if room:
            print(f"⚠️ Found room after stripping whitespace: '{room_id.strip()}'")
        else:
            print(f"❌ Room NOT found even after strip: '{room_id}'")
            raise HTTPException(status_code=404, detail="Room not found")

    # Get attendee
    user = users_col.find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User ID not found. Please register first.")

    user_photo_path = user["photo_path"]
    if not os.path.exists(user_photo_path):
        raise HTTPException(status_code=404, detail="User selfie not found on server")

    room_photos = room.get("photos", [])
    print(f"🔍 Searching gallery in Room '{room.get('event_name')}' ({room_id}) - {len(room_photos)} photos available.")
    
    if not room_photos:
        return {"matched_photos": [], "total_checked": 0, "event_name": room["event_name"]}

    # Run performance matching
    try:
        from deepface import DeepFace
        
        # Get user embedding
        user_embedding = user.get("embedding")
        if not user_embedding:
            user_embedding = get_embedding(user_photo_path)

        def check_match(photo_record):
            filename = photo_record.get('filename', 'unknown')
            
            # 1. Try embedding match (Fast - handles multiple faces)
            stored_embeddings = photo_record.get("embeddings") # New format
            if not stored_embeddings:
                legacy_embedding = photo_record.get("embedding") # Old format
                stored_embeddings = [legacy_embedding] if legacy_embedding else []
            
            if stored_embeddings and user_embedding:
                best_sim = 0
                for emb in stored_embeddings:
                    sim = cosine_similarity(user_embedding, emb)
                    best_sim = max(best_sim, sim)
                
                print(f"  ⚡ Fast Match [{filename}]: Max Sim={best_sim:.4f}")
                # ArcFace threshold: 0.40 similarity is much more inclusive for challenging shots
                # (Default ArcFace distance 0.68 => similarity 0.32)
                if best_sim > 0.40: 
                    return True
                return False
            
            # 2. Fallback to DeepFace.verify (Slow but robust)
            # This is rarely reached now if embeddings are indexed correctly
            photo_path = photo_record.get("path", "")
            if os.path.exists(photo_path):
                try:
                    print(f"  🐢 Slow Match Fallback [{filename}] (ArcFace)")
                    res = DeepFace.verify(
                        img1_path=user_photo_path,
                        img2_path=photo_path,
                        model_name="ArcFace",
                        detector_backend="retinaface",
                        enforce_detection=False,
                        silent=True
                    )
                    dist = res.get("distance", 1.0)
                    # Relaxed distance for better robustness
                    verified = res.get("verified", False) and dist <= 0.45
                    print(f"    -> Result: {verified} (dist: {dist:.4f})")
                    return verified
                except Exception as e:
                    print(f"    -> Error: {e}")
                    return False
            return False

        def run_sync_match():
            matched_list = []
            print(f"--- Starting Sync Match for User: {user_id} ---")
            for photo_record in room_photos:
                filename = photo_record.get('filename', 'unknown')
                if check_match(photo_record):
                    print(f"  ⭐ MATCH CONFIRMED: {filename}")
                    stored_url = photo_record.get("url")
                    if not stored_url:
                        stored_url = f"{CLOUD_PUBLIC_DOMAIN}/{room_id}/{photo_record.get('filename','')}"
                    
                    matched_list.append({
                        "filename": photo_record.get("filename", ""),
                        "url": stored_url,
                    })
            print(f"--- Sync Match Complete: Found {len(matched_list)} photos ---")
            return matched_list

        # Run the entire loop in a single executor thread for safety
        loop = asyncio.get_event_loop()
        matched = await loop.run_in_executor(None, run_sync_match)

        return {
            "matched_photos": matched,
            "total_checked": len(room_photos),
            "event_name": room["event_name"]
        }

    except ImportError:
        raise HTTPException(
            status_code=500,
            detail="Face recognition library (deepface) not installed. Run: pip install deepface"
        )


@app.get("/rooms/{room_id}/gallery/{user_id}/download")
async def download_all_gallery(room_id: str, user_id: str):
    # This reuses the matching logic to find which photos to zip
    res = await get_gallery(room_id, user_id)
    matched_photos = res.get("matched_photos", [])
    
    if not matched_photos:
        raise HTTPException(status_code=404, detail="No matched photos to download")

    room = rooms_col.find_one({"room_id": room_id})
    room_photos = room.get("photos", [])
    
    # Create zip in memory
    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "a", zipfile.ZIP_DEFLATED, False) as zip_file:
        for matched in matched_photos:
            # Find the local path from the room_photos list
            photo_record = next((p for p in room_photos if p["filename"] == matched["filename"]), None)
            if photo_record and os.path.exists(photo_record["path"]):
                zip_file.write(photo_record["path"], matched["filename"])

    zip_buffer.seek(0)
    return StreamingResponse(
        zip_buffer, 
        media_type="application/x-zip-compressed",
        headers={"Content-Disposition": f"attachment; filename=gallery_{room_id}_{user_id}.zip"}
    )


@app.get("/gallery/{user_id}/download")
async def download_all_global(user_id: str):
    # This searches across ALL rooms
    user = users_col.find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
        
    all_rooms = list(rooms_col.find({}))
    all_matched = []
    
    # We'll run the matching logic for each room
    # (In production, you'd cache these results)
    for room in all_rooms:
        room_id = room["room_id"]
        try:
            res = await get_gallery(room_id, user_id)
            matched = res.get("matched_photos", [])
            for m in matched:
                # Find local path
                photo_record = next((p for p in room.get("photos", []) if p["filename"] == m["filename"]), None)
                if photo_record:
                    all_matched.append(photo_record)
        except:
            continue

    if not all_matched:
        raise HTTPException(status_code=404, detail="No matched photos found across any event")

    zip_buffer = io.BytesIO()
    with zipfile.ZipFile(zip_buffer, "a", zipfile.ZIP_DEFLATED, False) as zip_file:
        for photo in all_matched:
            if os.path.exists(photo["path"]):
                zip_file.write(photo["path"], f"{photo['filename']}")

    zip_buffer.seek(0)
    return StreamingResponse(
        zip_buffer, 
        media_type="application/x-zip-compressed",
        headers={"Content-Disposition": f"attachment; filename=gallery_global_{user_id}.zip"}
    )


# ==========================================
# GLOBAL GALLERY — All offline processed photos
# ==========================================
@app.get("/get-photos/{user_id}")
async def get_all_photos(user_id: str):
    user = users_col.find_one({"user_id": user_id})
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return {"photos": user.get("photos", [])}


# ==========================================
# SERVE UPLOADED PHOTOS
# ==========================================
from fastapi.staticfiles import StaticFiles
app.mount("/photo", StaticFiles(directory=str(UPLOAD_DIR)), name="photos")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run("api:app", host="0.0.0.0", port=8000, reload=True)