from pydantic import BaseModel
from typing import List, Optional, Any, Dict
from datetime import datetime

class MeetingColumnBase(BaseModel):
    name: str
    type: str = "text" # text, date, select, etc.
    options: Optional[List[str]] = None
    order_index: int

class MeetingColumnCreate(MeetingColumnBase):
    pass

class MeetingColumnResponse(MeetingColumnBase):
    id: int
    meeting_id: int
    class Config:
        from_attributes = True

class MeetingRowBase(BaseModel):
    data: Dict[str, Any]

class MeetingRowCreate(MeetingRowBase):
    pass

class MeetingRowResponse(MeetingRowBase):
    id: int
    meeting_id: int
    created_at: datetime
    class Config:
        from_attributes = True

class MeetingBase(BaseModel):
    name: str
    company_id: int

class MeetingCreate(MeetingBase):
    # Optional: Initial columns to create default format
    pass

class MeetingSyncData(BaseModel):
    data: List[List[Any]] # precise array of arrays from jspreadsheet

class MeetingResponse(MeetingBase):
    id: int
    created_at: datetime
    columns: List[MeetingColumnResponse] = []
    # rows: List[MeetingRowResponse] = [] # Don't always load rows for list view
    
    class Config:
        from_attributes = True

class MeetingDetailResponse(MeetingResponse):
    rows: List[MeetingRowResponse] = []
