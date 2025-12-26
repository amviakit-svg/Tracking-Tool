from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import user as models
from schemas import user as schemas
from utils import security
from fastapi.security import OAuth2PasswordBearer

router = APIRouter(
    prefix="/users",
    tags=["users"],
)

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="auth/token")

def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)):
    payload = security.verify_token(token) # Need to implement verify_token in security.py
    if not payload:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Could not validate credentials",
            headers={"WWW-Authenticate": "Bearer"},
        )
    username: str = payload.get("sub")
    user = db.query(models.User).filter(models.User.username == username).first()
    if user is None:
        raise HTTPException(status_code=404, detail="User not found")
    return user

def get_current_active_superuser(current_user: models.User = Depends(get_current_user)):
    if not current_user.is_superuser:
        raise HTTPException(status_code=400, detail="The user doesn't have enough privileges")
    return current_user

@router.get("/me", response_model=schemas.UserResponse)
def read_users_me(current_user: models.User = Depends(get_current_user)):
    return current_user

@router.put("/me", response_model=schemas.UserResponse)
def update_user_me(user_update: schemas.UserUpdate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    # Verify password if provided
    if user_update.password:
        if user_update.password != user_update.confirm_password:
             raise HTTPException(status_code=400, detail="Passwords do not match")
        current_user.hashed_password = security.get_password_hash(user_update.password)
        
    current_user.full_name = user_update.full_name
    current_user.designation = user_update.designation
    current_user.company_name = user_update.company_name
    current_user.phone_number = user_update.phone_number
    
    db.commit()
    db.refresh(current_user)
    return current_user

@router.get("/", response_model=List[schemas.UserResponse])
def read_users(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_user)):
    users = db.query(models.User).offset(skip).limit(limit).all()
    return users

@router.put("/{user_id}", response_model=schemas.UserResponse)
def update_user(user_id: int, user_update: schemas.UserCreate, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_active_superuser)):
    # Note: Using UserCreate schema for updates might require making password optional or separate schema
    # For now, let's assume admin edits details.
    
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
        
    db_user.full_name = user_update.full_name
    db_user.designation = user_update.designation
    db_user.company_name = user_update.company_name
    db_user.phone_number = user_update.phone_number
    # db_user.is_active = user_update.is_active # Need a field for this in update schema
    
    db.commit()
    db.refresh(db_user)
    return db_user

@router.put("/{user_id}/approve", response_model=schemas.UserResponse)
def approve_user(user_id: int, db: Session = Depends(get_db), current_user: models.User = Depends(get_current_active_superuser)):
    db_user = db.query(models.User).filter(models.User.id == user_id).first()
    if not db_user:
        raise HTTPException(status_code=404, detail="User not found")
    
    db_user.is_active = True
    db.commit()
    db.refresh(db_user)
    db_user.is_active = True
    db.commit()
    db.refresh(db_user)
    return db_user

import shutil
import os
from fastapi import UploadFile, File

@router.post("/me/image")
async def upload_profile_image(file: UploadFile = File(...), current_user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    # Create directory if not exists
    os.makedirs("static/images", exist_ok=True)
    
    # Save file
    file_extension = file.filename.split(".")[-1]
    filename = f"user_{current_user.id}.{file_extension}"
    file_path = f"static/images/{filename}"
    
    with open(file_path, "wb") as buffer:
        shutil.copyfileobj(file.file, buffer)
        
    # Update user profile_image path
    # Store relative path for frontend to access via /static/images/...
    # Frontend URL = http://localhost:8000/static/images/user_ID.ext
    relative_path = f"/static/images/{filename}"
    
    current_user.profile_image = relative_path
    db.commit()
    db.refresh(current_user)
    
    return {"filename": relative_path}

