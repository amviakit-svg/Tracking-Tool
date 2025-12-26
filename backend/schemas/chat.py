from pydantic import BaseModel
from typing import List, Optional
from datetime import datetime

class MessageBase(BaseModel):
    content: str
    group_id: int

class MessageCreate(MessageBase):
    pass

class MessageResponse(MessageBase):
    id: int
    sender_id: int
    created_at: datetime
    sender_name: str # Helper for frontend
    
    class Config:
        from_attributes = True

class ChatGroupBase(BaseModel):
    name: Optional[str] = None
    type: str

class ChatGroupCreate(ChatGroupBase):
    member_ids: List[int]

class ChatGroupResponse(ChatGroupBase):
    id: int
    created_at: datetime
    # last_message: Optional[MessageResponse]
    
    class Config:
        from_attributes = True
