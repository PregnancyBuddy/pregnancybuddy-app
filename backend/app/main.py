"""Entry point of the API: creates the FastAPI app and includes the routers.

Every feature has its own router in app/routers/. Only add one
app.include_router(...) line here per new router.
"""
from fastapi import Depends, FastAPI
from sqlalchemy import text
from sqlalchemy.orm import Session

from app.database import get_db
from app.routers import planning

app = FastAPI(title="PregnancyBuddy API")
app.include_router(planning.router)


@app.get("/health")
def health():
    """Check that the API is running."""
    return {"status": "ok"}


@app.get("/health/db")
def health_db(db: Session = Depends(get_db)):
    """Check that the API can reach the database."""
    db.execute(text("SELECT 1"))
    return {"database": "ok"}
