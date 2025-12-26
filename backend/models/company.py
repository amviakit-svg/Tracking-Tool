from sqlalchemy import Column, Integer, String, ForeignKey
from sqlalchemy.orm import relationship
from database import Base

class Company(Base):
    __tablename__ = "companies"

    id = Column(Integer, primary_key=True, index=True)
    name = Column(String, index=True)
    description = Column(String, nullable=True)
    
    # Relationship to user who created it? Or just global?
    # Requirement: "User ever use have its own dashboard... any other user cannot see... without permission"
    # Implies companies might be per-user or require permissions.
    # For now, let's link to Owner (User).
    owner_id = Column(Integer, ForeignKey("users.id"))
    
    owner = relationship("User", backref="companies")
