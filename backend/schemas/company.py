from pydantic import BaseModel
from typing import Optional, List
import datetime

class CompanyBase(BaseModel):
    name: str
    description: Optional[str] = None

class CompanyCreate(CompanyBase):
    pass

class MeetingSummary(BaseModel):
    id: int
    name: str
    created_at: Optional[datetime.datetime] = None
    
    class Config:
        from_attributes = True

class CompanyResponse(CompanyBase):
    id: int
    owner_id: int
    meetings: List[MeetingSummary] = []

    class Config:
        from_attributes = True
