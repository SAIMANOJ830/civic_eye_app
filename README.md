# Civic-Eye

An AI-powered smart city hazard reporting SaaS platform. Civic-Eye enables citizens to report infrastructure hazards (potholes, garbage, broken streetlights) and intelligently routes them to the correct municipal departments using an automated AI triage pipeline.

## Features
- **Citizen Portal**: Seamlessly submit photographic evidence of hazards with GPS auto-detection.
- **AI Triage**: Automatically categorizes hazards, calculates severity (1-100), and flags duplicate reports.
- **Department Dashboard**: Role-based access for municipal staff to manage assigned tasks and update status.
- **Admin Analytics**: Real-time heatmaps and KPIs to monitor city-wide hazard resolution.
- **Smart Routing**: Instantly routes issues to the correct department (e.g., Potholes -> Roads Dept).

## Tech Stack
- **Frontend**: React 19, Vite, Tailwind CSS (v4), Recharts, React Leaflet
- **Backend**: FastAPI, SQLAlchemy (async), PostgreSQL (dev: SQLite), Python 3.11
- **AI Pipeline**: YOLOv8 structure + OpenCV fallback heuristics, Perceptual Image Hashing
- **Storage**: Cloudinary (Production), Local Disk (Dev)

## Local Setup

### Backend
1. `cd backend`
2. `python -m venv venv`
3. `source venv/bin/activate` (or `venv\Scripts\activate` on Windows)
4. `pip install -r requirements.txt`
5. `uvicorn app.main:app --reload`

### Frontend
1. `cd frontend`
2. `npm install`
3. `npm run dev`

## Production Deployment
The application is fully containerized and production-ready.

### Environment Variables
Configure the following in `.env` for production:
- `DATABASE_URL` (PostgreSQL)
- `APP_ENV=production`
- `SECRET_KEY`
- `CLOUDINARY_CLOUD_NAME`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`
- Frontend: `VITE_API_BASE_URL`

### Backend (Render, Railway, Fly.io)
Deploy using the provided `Dockerfile`. The startup command is automatically configured to bind to the dynamic `$PORT`.

### Frontend (Vercel, Netlify)
Connect the `frontend` directory to your hosting provider. The build command is `npm run build` and the output directory is `dist`.

## AI Features
- **Hazard Classification**: Analyzes images for visual cues (edge density, hue variance) to categorize issues.
- **Duplicate Detection**: Uses Perceptual Hashing (aHash) to identify identical images from different users to prevent spam.
- **Severity Scoring**: Analyzes inherent hazard risk, NLP keyword matches in descriptions, and duplicate volume to assign a 1-100 score.
