from pydantic import BaseModel, EmailStr
from typing import Optional

class UserBase(BaseModel):
    username: str
    email: EmailStr
    full_name: str
    designation: Optional[str] = None
    company_name: Optional[str] = None
    phone_number: Optional[str] = None

class UserCreate(UserBase):
    password: str
    confirm_password: str

class UserUpdate(UserBase):
    password: Optional[str] = None
    confirm_password: Optional[str] = None
    
class UserLogin(BaseModel):
    username: str
    password: str

class UserResponse(UserBase):
    id: int
    is_active: bool
    is_superuser: bool
    profile_image: Optional[str] = None

    class Config:
        from_attributes = True
