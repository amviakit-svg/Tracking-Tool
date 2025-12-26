from sqlalchemy import Column, Integer, String, ForeignKey, DateTime, Boolean
from sqlalchemy.orm import relationship
from datetime import datetime
from database import Base

class Event(Base):
    __tablename__ = "events"

    id = Column(Integer, primary_key=True, index=True)
    title = Column(String, index=True)
    description = Column(String, nullable=True)
    start_time = Column(DateTime, index=True)
    end_time = Column(DateTime)
    all_day = Column(Boolean, default=False)
    color = Column(String, default="#3b82f6") # Default primary blue
    location = Column(String, nullable=True)
    
    user_id = Column(Integer, ForeignKey("users.id"))
    
    owner = relationship("User")
