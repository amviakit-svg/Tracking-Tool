from sqlalchemy.orm import Session
from database import SessionLocal, engine
from models import user as models
from utils import security

def create_superuser():
    db = SessionLocal()
    
    username = "admin"
    email = "admin@example.com"
    password = "adminpassword" # User should change this!
    
    existing_user = db.query(models.User).filter(models.User.username == username).first()
    if existing_user:
        print("Admin user already exists.")
        return

    hashed_password = security.get_password_hash(password)
    
    admin_user = models.User(
        username=username,
        email=email,
        hashed_password=hashed_password,
        full_name="System Administrator",
        is_active=True,
        is_superuser=True
    )
    
    db.add(admin_user)
    db.commit()
    print(f"Superuser created! Username: {username}, Password: {password}")
    db.close()

if __name__ == "__main__":
    create_superuser()
