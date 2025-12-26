from fastapi import APIRouter, Depends, HTTPException, WebSocket, WebSocketDisconnect
from sqlalchemy.orm import Session
from typing import List, Dict
import json
from datetime import datetime

from database import get_db
from models import chat as models
from models import user as user_models
from schemas import chat as schemas
from routers.users import get_current_user

router = APIRouter(
    prefix="/chat",
    tags=["chat"],
)

# --- WebSocket Manager ---
class ConnectionManager:
    def __init__(self):
        # Store active connections: user_id -> WebSocket
        self.active_connections: Dict[int, WebSocket] = {}

    async def connect(self, websocket: WebSocket, user_id: int):
        await websocket.accept()
        self.active_connections[user_id] = websocket

    def disconnect(self, user_id: int):
        if user_id in self.active_connections:
            del self.active_connections[user_id]

    async def send_personal_message(self, message: str, user_id: int):
        if user_id in self.active_connections:
            await self.active_connections[user_id].send_text(message)
    
    async def broadcast_to_group(self, message: str, group_member_ids: List[int]):
         for member_id in group_member_ids:
             if member_id in self.active_connections:
                 await self.active_connections[member_id].send_text(message)

manager = ConnectionManager()

# --- HTTP Endpoints ---

@router.post("/groups", response_model=schemas.ChatGroupResponse)
def create_group(group: schemas.ChatGroupCreate, db: Session = Depends(get_db), current_user: user_models.User = Depends(get_current_user)):
    # Create Group
    new_group = models.ChatGroup(
        name=group.name,
        type=group.type
    )
    db.add(new_group)
    db.commit()
    db.refresh(new_group)
    
    # Add Self
    member_ids = set(group.member_ids)
    member_ids.add(current_user.id)
    
    for uid in member_ids:
        member = models.GroupMember(group_id=new_group.id, user_id=uid)
        db.add(member)
    
    db.commit()
    return new_group

@router.get("/groups", response_model=List[schemas.ChatGroupResponse])
def get_my_groups(db: Session = Depends(get_db), current_user: user_models.User = Depends(get_current_user)):
    # Query groups where user is a member
    # SQLA query is a bit complex for Many-to-Many via association object
    memberships = db.query(models.GroupMember).filter(models.GroupMember.user_id == current_user.id).all()
    groups = [m.group for m in memberships]
    return groups

@router.get("/groups/{group_id}/messages", response_model=List[schemas.MessageResponse])
def get_messages(group_id: int, db: Session = Depends(get_db), current_user: user_models.User = Depends(get_current_user)):
    # Check membership
    membership = db.query(models.GroupMember).filter(models.GroupMember.group_id == group_id, models.GroupMember.user_id == current_user.id).first()
    if not membership:
        raise HTTPException(status_code=403, detail="Not a member of this group")
        
    messages = db.query(models.Message).filter(models.Message.group_id == group_id).order_by(models.Message.created_at.asc()).all()
    
    # Enrich with sender name (or handle in schema with a validator if lazy loading works)
    # For simplicity, returning simplified objects
    result = []
    for msg in messages:
        result.append({
            "id": msg.id,
            "content": msg.content,
            "group_id": msg.group_id,
            "sender_id": msg.sender_id,
            "created_at": msg.created_at,
            "sender_name": msg.sender.username if msg.sender else "Unknown"
        })
    return result

# --- WebSocket Endpoint ---

@router.websocket("/ws/{user_id}")
async def websocket_endpoint(websocket: WebSocket, user_id: int, db: Session = Depends(get_db)):
    # Note: verify_token in WS headers is tricky, often passed as query param or generic ticket.
    # For prototype, we trust the path param `user_id` BUT this is insecure. 
    # TODO: Validate token sent in first message or query param.
    
    await manager.connect(websocket, user_id)
    try:
        while True:
            data = await websocket.receive_text()
            message_data = json.loads(data)
            # Expect: { "group_id": 1, "content": "encrypted_string" }
            
            group_id = message_data.get("group_id")
            content = message_data.get("content")
            
            if group_id and content:
                # 1. Save to DB
                # Need a new DB session for async context? FastAPI dependency injection works in WS? 
                # Yes, but check thread safety. creating a simpler manual insert might be safer if `db` dependency fails.
                # Actually, `db` dependency works in WS endpoint.
                
                new_msg = models.Message(
                    group_id=group_id,
                    sender_id=user_id,
                    content=content
                )
                db.add(new_msg)
                db.commit()
                db.refresh(new_msg)
                
                # 2. Broadcast to Group Members
                # Get members
                members = db.query(models.GroupMember).filter(models.GroupMember.group_id == group_id).all()
                member_ids = [m.user_id for m in members]
                
                # Construct Payload
                payload = json.dumps({
                    "type": "new_message",
                    "message": {
                        "id": new_msg.id,
                        "content": new_msg.content,
                        "group_id": new_msg.group_id,
                        "sender_id": new_msg.sender_id,
                        "created_at": new_msg.created_at.isoformat(),
                         # We'd technically need sender name here too
                         "sender_name": "User " + str(user_id) # Simplify for now
                    }
                })
                
                await manager.broadcast_to_group(payload, member_ids)

    except WebSocketDisconnect:
        manager.disconnect(user_id)
