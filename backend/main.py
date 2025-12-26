from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from database import engine, Base # Import database

from routers import auth, users, companies, meetings, chat, calendar, trash
from models import company, meeting, chat as chat_model, calendar as calendar_model # Import models

# Create Tables
Base.metadata.create_all(bind=engine)

from fastapi.staticfiles import StaticFiles
import os

# Create static dir if not exists
os.makedirs("static/images", exist_ok=True)

app = FastAPI(title="Tracking Tool API")

app.mount("/static", StaticFiles(directory="static"), name="static")

# Allow frontend to communicate with backend
# Allow any localhost port (Vite sometimes switches ports)
origins = [
    "http://localhost:5173",
    "http://localhost:5174",
    "http://localhost:5175",
    "http://localhost:5176",
    "http://localhost:3000",
]

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"], # For dev, allow all to avoid port issues
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(auth.router)
app.include_router(users.router)
app.include_router(companies.router)
app.include_router(meetings.router)
app.include_router(chat.router)
app.include_router(trash.router)
app.include_router(calendar.router)

@app.get("/")
def read_root():
    return {"message": "Tracking Tool API is running"}
