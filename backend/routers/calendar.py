from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from typing import List
from datetime import datetime

from database import get_db
from models import calendar as models
from models import user as user_models
from schemas import calendar as schemas
from routers.users import get_current_user

router = APIRouter(
    prefix="/calendar",
    tags=["calendar"],
)

@router.post("/events", response_model=schemas.EventResponse)
def create_event(event: schemas.EventCreate, db: Session = Depends(get_db), current_user: user_models.User = Depends(get_current_user)):
    new_event = models.Event(
        title=event.title,
        description=event.description,
        start_time=event.start_time,
        end_time=event.end_time,
        all_day=event.all_day,
        color=event.color,
        location=event.location,
        user_id=current_user.id
    )
    db.add(new_event)
    db.commit()
    db.refresh(new_event)
    return new_event

@router.get("/events", response_model=List[schemas.EventResponse])
def read_events(start: datetime = None, end: datetime = None, db: Session = Depends(get_db), current_user: user_models.User = Depends(get_current_user)):
    query = db.query(models.Event).filter(models.Event.user_id == current_user.id)
    
    if start:
        query = query.filter(models.Event.end_time >= start)
    if end:
        query = query.filter(models.Event.start_time <= end)
        
    return query.all()

@router.delete("/events/{event_id}")
def delete_event(event_id: int, db: Session = Depends(get_db), current_user: user_models.User = Depends(get_current_user)):
    event = db.query(models.Event).filter(models.Event.id == event_id, models.Event.user_id == current_user.id).first()
    if not event:
        raise HTTPException(status_code=404, detail="Event not found")
    
    db.delete(event)
    db.commit()
    return {"message": "Event deleted"}
