from sqlalchemy import Column, Integer, String, ForeignKey, JSON, DateTime
from sqlalchemy.orm import relationship
from database import Base
import datetime

class Meeting(Base):
    __tablename__ = "meetings"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True) # e.g., "Weekly Sync"
    company_id = Column(Integer, ForeignKey("companies.id"))
    created_at = Column(DateTime, default=datetime.datetime.utcnow)
    is_deleted = Column(Integer, default=0) # 0=Active, 1=Deleted (Using Integer for SQLite Bool support safety)
    deleted_at = Column(DateTime, nullable=True)
    
    # Relationships
    company = relationship("models.company.Company", backref="meetings")
    columns = relationship("MeetingColumn", backref="meeting", cascade="all, delete-orphan")
    rows = relationship("MeetingRow", backref="meeting", cascade="all, delete-orphan")
    shared_with = relationship("models.user.User", secondary="meeting_shares", backref="shared_meetings")

# Association Table for Sharing
class MeetingShare(Base):
    __tablename__ = "meeting_shares"
    meeting_id = Column(Integer, ForeignKey("meetings.id"), primary_key=True)
    user_id = Column(Integer, ForeignKey("users.id"), primary_key=True)

class MeetingColumn(Base):
    __tablename__ = "meeting_columns"
    
    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id"))
    name = Column(String) # e.g., "Status", "Date"
    type = Column(String) # "text", "date", "select", "number"
    options = Column(JSON, nullable=True) # For Select type: ["Open", "Closed"]
    order_index = Column(Integer)

class MeetingRow(Base):
    __tablename__ = "meeting_rows"
    
    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id"))
    data = Column(JSON) # {"Column Name": "Value", "Status": "Open"} - Storing as JSON for flexibility
    created_at = Column(DateTime, default=datetime.datetime.utcnow)

class MeetingAuditLog(Base):
    __tablename__ = "meeting_audit_logs"
    
    id = Column(Integer, primary_key=True, index=True)
    meeting_id = Column(Integer, ForeignKey("meetings.id"))
    row_id = Column(Integer) # Logical tracking
    column_name = Column(String)
    old_value = Column(String, nullable=True)
    new_value = Column(String, nullable=True)
    changed_by_id = Column(Integer, ForeignKey("users.id"))
    changed_at = Column(DateTime, default=datetime.datetime.utcnow)
    
    # Relationships
    user = relationship("models.user.User")
    meeting = relationship("Meeting", backref="audit_logs")
