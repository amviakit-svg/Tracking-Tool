from fastapi import APIRouter, Depends, HTTPException, status
from sqlalchemy.orm import Session
from typing import List

from database import get_db
from models import company as models
from schemas import company as schemas
from routers.users import get_current_user
from models.user import User

router = APIRouter(
    prefix="/companies",
    tags=["companies"],
)

@router.post("/", response_model=schemas.CompanyResponse)
def create_company(company: schemas.CompanyCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    new_company = models.Company(
        name=company.name,
        description=company.description,
        owner_id=current_user.id
    )
    db.add(new_company)
    db.commit()
    db.refresh(new_company)
    return new_company

@router.get("/", response_model=List[schemas.CompanyResponse])
def read_companies(skip: int = 0, limit: int = 100, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Filter by owner? Or allow seeing all? 
    # Spec: "user ever use have its own dashboard... anyother user cannot see... without the permission"
    # So we should filter by owner_id.
    companies = db.query(models.Company).filter(models.Company.owner_id == current_user.id).offset(skip).limit(limit).all()
    return companies
