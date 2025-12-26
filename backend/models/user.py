from sqlalchemy import Column, Integer, String, Boolean
from database import Base

class User(Base):
    __tablename__ = "users"

    id = Column(Integer, primary_key=True, index=True)
    username = Column(String, unique=True, index=True)
    email = Column(String, unique=True, index=True)
    hashed_password = Column(String)
    
    # Profile Details
    full_name = Column(String)
    designation = Column(String, nullable=True)
    company_name = Column(String, nullable=True)
    phone_number = Column(String, nullable=True)
    profile_image = Column(String, nullable=True)
    
    # Status
    is_active = Column(Boolean, default=False) # False = Pending Admin Approval
    is_superuser = Column(Boolean, default=False)
