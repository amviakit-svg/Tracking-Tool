from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List
import datetime

from database import get_db
from models import meeting as models
from models import company as company_models
from schemas import meeting as schemas
from routers.users import get_current_user
from models.user import User

router = APIRouter(
    prefix="/trash",
    tags=["trash"],
)

@router.get("/meetings", response_model=List[schemas.MeetingResponse])
def get_trash_meetings(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Get meetings owned by user that are deleted
    meetings = db.query(models.Meeting).join(models.Meeting.company).filter(
        company_models.Company.owner_id == current_user.id,
        models.Meeting.is_deleted == 1
    ).all()
    return meetings

@router.post("/meetings/{meeting_id}/restore")
def restore_meeting(meeting_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
        
    if meeting.company.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    meeting.is_deleted = 0
    meeting.deleted_at = None
    db.commit()
    return {"message": "Meeting restored"}

@router.delete("/meetings/{meeting_id}")
def permanently_delete_meeting(meeting_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
        
    if meeting.company.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    db.delete(meeting)
    db.commit()
    return {"message": "Meeting permanently deleted"}
