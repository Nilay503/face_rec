# Face Recognition (Face ID) Project

A comprehensive face recognition system featuring a Python (DeepFace) backend and a modern React frontend.

## Features

- **Organizer Dashboard:** Manage events and view photo galleries.
- **Face Identification:** Automatically group photos by identified faces.
- **User Registration:** Quick registration with face biometric capture.
- **Cloud Migration:** Easy migration of local data to cloud storage.

## Technology Stack

- **Backend:** Python, MongoDB, DeepFace, API with JWT authentication.
- **Frontend:** React, TypeScript, Tailwind CSS, Vite.

## Setup

### Backend
1. Install dependencies: `pip install -r requirements.txt`
2. Configure `.env` with `MONGO_URI` and other credentials.
3. Run the API: `python api.py`

### Frontend
1. Navigate to `frontend/`.
2. Install dependencies: `npm install`
3. Run in development mode: `npm run dev`

## Recent Improvements
- Cleaned up redundant diagnostic scripts.
- Optimized database indexing for photos.
- Integrated JWT authentication for organizers.
