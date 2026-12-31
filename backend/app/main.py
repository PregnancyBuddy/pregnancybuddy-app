"""Entry point of the API: creates the FastAPI app and includes the routers.

Every feature has its own router in app/routers/. Only add one
app.include_router(...) line here per new router.
"""
import os

from fastapi import Depends, FastAPI
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.routers import (
    admin,
    auth,
    buddies,
    calendar,
    chat,
    devices,
    follow_links,
    health_settings,
    help_requests,
    medical_appointments,
    notifications,
    planning,
    pregnancies,
    tasks,
)

app = FastAPI(title="PregnancyBuddy API")

# CORS: which web origins may call the API (Expo web runs on localhost:8081).
# Native apps on a phone do not need CORS. Override with CORS_ORIGINS in .env (comma-separated).
cors_origins = os.environ.get("CORS_ORIGINS", "http://localhost:8081,http://localhost:19006")
app.add_middleware(
    CORSMiddleware,
    allow_origins=[origin.strip() for origin in cors_origins.split(",") if origin.strip()],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(planning.router)
app.include_router(tasks.router)
app.include_router(pregnancies.router)
app.include_router(calendar.router)
app.include_router(buddies.router)
app.include_router(follow_links.router)
app.include_router(devices.router)
app.include_router(help_requests.router)
app.include_router(chat.router)
app.include_router(health_settings.router)
app.include_router(medical_appointments.router)
app.include_router(notifications.router)
app.include_router(auth.router)
app.include_router(admin.router)


@app.get("/health")
def health():
    """Check that the API is running."""
    return {"status": "ok"}


@app.get("/health/db")
def health_db(db: Session = Depends(get_db)):
    """Check that the API can reach the database."""
    db.execute(text("SELECT 1"))
    return {"database": "ok"}
