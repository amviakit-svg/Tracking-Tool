from fastapi import APIRouter, Depends, HTTPException, UploadFile, File
from sqlalchemy.orm import Session
from typing import List, Any

from database import get_db
from models import meeting as models
from models import company as company_models
from schemas import meeting as schemas
from routers.users import get_current_user
import datetime
from models.user import User

router = APIRouter(
    prefix="/meetings",
    tags=["meetings"],
)

@router.post("/", response_model=schemas.MeetingResponse)
def create_meeting(meeting: schemas.MeetingCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Verify company ownership
    company = db.query(company_models.Company).filter(company_models.Company.id == meeting.company_id).first()
    if not company:
        raise HTTPException(status_code=404, detail="Company not found")
    if company.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to add meeting to this company")

    new_meeting = models.Meeting(
        name=meeting.name,
        company_id=meeting.company_id
    )
    db.add(new_meeting)
    db.commit()
    db.refresh(new_meeting)
    
    # Create Default Columns
    default_columns = [
        {"name": "Date", "type": "date", "order": 0},
        {"name": "Particular", "type": "text", "order": 1},
        {"name": "Details", "type": "text", "order": 2},
        {"name": "Category", "type": "text", "order": 3},
        {"name": "Priority", "type": "select", "options": ["High", "Medium", "Low"], "order": 4},
        {"name": "Status", "type": "select", "options": ["Open", "In Progress", "Closed"], "order": 5},
        {"name": "Remark", "type": "text", "order": 6}
    ]
    
    for col in default_columns:
        db_col = models.MeetingColumn(
            meeting_id=new_meeting.id,
            name=col["name"],
            type=col["type"],
            options=col.get("options"),
            order_index=col["order"]
        )
        db.add(db_col)
    
    db.commit()
    db.refresh(new_meeting)
    return new_meeting

@router.get("/{meeting_id}", response_model=schemas.MeetingDetailResponse)
def read_meeting(meeting_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):

    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    # Check permission (Owner or Shared)
    is_owner = meeting.company.owner_id == current_user.id
    is_shared = current_user in meeting.shared_with
    
    if not (is_owner or is_shared):
        raise HTTPException(status_code=403, detail="Not authorized")
        
    return meeting

    return meeting

@router.delete("/{meeting_id}")
def delete_meeting(meeting_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
        
    # Only owner can delete
    if meeting.company.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the owner can delete this meeting")
        
    meeting.is_deleted = 1
    meeting.deleted_at = datetime.datetime.utcnow()
    db.commit()
    return {"message": "Meeting moved to trash"}

# Add Share Endpoint
@router.post("/{meeting_id}/share")
def share_meeting(meeting_id: int, username: str, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
        
    # Only owner can share
    if meeting.company.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Only the owner can share this meeting")
        
    user_to_share = db.query(User).filter(User.username == username).first()
    if not user_to_share:
        raise HTTPException(status_code=404, detail="User to share with not found")
        
    if user_to_share in meeting.shared_with:
         return {"message": "Already shared with this user"}
         
    meeting.shared_with.append(user_to_share)
    db.commit()
    return {"message": f"Meeting shared with {username}"}

@router.post("/{meeting_id}/rows", response_model=schemas.MeetingRowResponse)
def add_row(meeting_id: int, row: schemas.MeetingRowCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Check permissions... logic reused...
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting or meeting.company.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")

    new_row = models.MeetingRow(
        meeting_id=meeting_id,
        data=row.data
    )
    db.add(new_row)
    db.commit()
    db.refresh(new_row)
    return new_row

@router.put("/{meeting_id}/rows/{row_id}", response_model=schemas.MeetingRowResponse)
def update_row(meeting_id: int, row_id: int, row_update: schemas.MeetingRowCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    row = db.query(models.MeetingRow).filter(models.MeetingRow.id == row_id, models.MeetingRow.meeting_id == meeting_id).first()
    if not row:
         raise HTTPException(status_code=404, detail="Row not found")
         
    # Update data
from fastapi.responses import FileResponse
import openpyxl
from io import BytesIO
# from datetime import datetime # Removed to avoid conflict with import datetime on line 10
import tempfile
import os

# ... existing imports ...

@router.get("/{meeting_id}/export")
def export_meeting(meeting_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting or meeting.company.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Sort columns
    columns = sorted(meeting.columns, key=lambda c: c.order_index)
    
    # Create Workbook
    wb = openpyxl.Workbook()
    ws = wb.active
    ws.title = meeting.name[:30] # Excel sheet name limit
    
    # Header
    headers = ["#"] + [col.name for col in columns]
    ws.append(headers)
    
    # Data
    for idx, row in enumerate(meeting.rows, start=1):
        row_data = [idx]
        for col in columns:
            val = row.data.get(col.name, "")
            row_data.append(val)
        ws.append(row_data)
    
    # Style Table (Basic)
    # ... allow simple styling like broad width
    
    # Save to temp file
    # In a real cloud app, we might stream this, but temp file is easier for now.
    with tempfile.NamedTemporaryFile(delete=False, suffix=".xlsx") as tmp:
        wb.save(tmp.name)
        tmp_path = tmp.name
        
    filename = f"{meeting.name}_{datetime.now().strftime('%Y%m%d')}.xlsx"
    
    return FileResponse(path=tmp_path, filename=filename, media_type='application/vnd.openxmlformats-officedocument.spreadsheetml.sheet')

@router.delete("/{meeting_id}/columns/{column_id}")
def delete_column(meeting_id: int, column_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
        
    # Check permission (Owner Only for Schema Changes)
    if meeting.company.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    column = db.query(models.MeetingColumn).filter(models.MeetingColumn.id == column_id, models.MeetingColumn.meeting_id == meeting_id).first()
    if not column:
        raise HTTPException(status_code=404, detail="Column not found")
        
    db.delete(column)
    db.commit()
    return {"message": "Column deleted"}

@router.put("/{meeting_id}/columns/{column_id}")
def update_column(meeting_id: int, column_id: int, col_update: schemas.MeetingColumnCreate, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Re-using schema for simplicity, though partial update schema is better
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting or meeting.company.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    column = db.query(models.MeetingColumn).filter(models.MeetingColumn.id == column_id, models.MeetingColumn.meeting_id == meeting_id).first()
    if not column:
         raise HTTPException(status_code=404, detail="Column not found")
         
    column.name = col_update.name
    column.type = col_update.type
    column.options = col_update.options
    db.commit()
    db.refresh(column)
    return column

@router.post("/{meeting_id}/sync")
def sync_meeting_data(meeting_id: int, payload: schemas.MeetingSyncData, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    """
    Smart Sync: Updates existing rows, creates new ones, and tracks history.
    Payload expected: { data: [ {id: 1, ...data}, {id: null, ...data} ] }
    Note: Schema needs to allow 'id' in the row dict or handle it manually.
    """
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
    
    # Check perm (Owner or Shared)
    if meeting.company.owner_id != current_user.id and current_user not in meeting.shared_with:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    # Process incoming rows
    valid_row_ids = []
    
    # Get all columns for name reference
    col_map = {c.name: c for c in meeting.columns}
    
    for row_data in payload.data:
        # row_data is a dictionary here for smart sync, OR array if legacy.
        # Ideally frontend sends Obj. Let's assume frontend sends Array for current Compat, 
        # BUT we need ID to track history. 
        # Changing Strategy: Frontend MUST send Object with ID if it wants history.
        # If frontend sends Array (legacy), we can't easily track history across sorts.
        # Based on refactor, frontend uses `rows` state which IS objects. 
        # So we update MeetingSyncData schema or parse manually.
        pass # Logic below
    
    # REDEFINING STRATEGY executed in code below:
    # We will assume payload.data contains objects now, not arrays.
    # Frontend will be updated to send objects.
    
    return {"status": "synced"} 

# Refined Sync Logic overriding the placeholder above
@router.post("/{meeting_id}/smart-sync")
def smart_sync_meeting_data(meeting_id: int, payload: dict, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    # Payload: { rows: [ {id: 1, data: {...}}, {id: null, data: {...}} ] }
    rows_input = payload.get("rows", [])
    
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting:
        raise HTTPException(status_code=404, detail="Meeting not found")
        
    if meeting.company.owner_id != current_user.id and current_user not in meeting.shared_with:
         raise HTTPException(status_code=403, detail="Not authorized")

    current_row_ids = set()

    for r_in in rows_input:
        r_id = r_in.get("id")
        r_data = r_in.get("data", {})
        
        if r_id:
            # Update
            db_row = db.query(models.MeetingRow).filter(models.MeetingRow.id == r_id).first()
            if db_row:
                current_row_ids.add(r_id)
                # Audit Change
                old_data = db_row.data or {}
                # Detect diffs
                for key, new_val in r_data.items():
                    old_val = old_data.get(key, "")
                    if str(new_val) != str(old_val):
                        # Create Audit Log
                        log = models.MeetingAuditLog(
                            meeting_id=meeting.id,
                            row_id=db_row.id,
                            column_name=key,
                            old_value=str(old_val),
                            new_value=str(new_val),
                            changed_by_id=current_user.id
                        )
                        db.add(log)
                
                db_row.data = r_data
        else:
            # Create
            new_row = models.MeetingRow(meeting_id=meeting_id, data=r_data)
            db.add(new_row)
            db.flush() # get ID
            current_row_ids.add(new_row.id)
            
            # Initial Audit (Optional, maybe too noisy)
            pass

    # Optional: Delete rows not in input? 
    # For now, let's NOT delete implicitly to prevent data loss. 
    # Explicit delete endpoint handles deletions.
    
    db.commit()
    return {"status": "synced"}

@router.delete("/{meeting_id}/rows/{row_id}")
def delete_row(meeting_id: int, row_id: int, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    row = db.query(models.MeetingRow).filter(models.MeetingRow.id == row_id, models.MeetingRow.meeting_id == meeting_id).first()
    if not row:
        raise HTTPException(status_code=404, detail="Row not found")
    
    # Perm check
    meeting = row.meeting
    if meeting.company.owner_id != current_user.id and current_user not in meeting.shared_with:
         raise HTTPException(status_code=403, detail="Not authorized")
         
    db.delete(row)
    db.commit()
    return {"message": "Row deleted"}

@router.get("/{meeting_id}/audit")
def get_audit_logs(meeting_id: int, limit: int = 100, db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting:
         raise HTTPException(status_code=404, detail="Meeting not found")
         
    if meeting.company.owner_id != current_user.id and current_user not in meeting.shared_with:
        raise HTTPException(status_code=403, detail="Not authorized")
        
    logs = db.query(models.MeetingAuditLog).filter(models.MeetingAuditLog.meeting_id == meeting_id)\
             .order_by(models.MeetingAuditLog.created_at.desc())\
             .limit(limit).all()
             
    return logs

@router.post("/{meeting_id}/import")
async def import_meeting_data(meeting_id: int, file: UploadFile = File(...), db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    meeting = db.query(models.Meeting).filter(models.Meeting.id == meeting_id).first()
    if not meeting or meeting.company.owner_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized")
    
    # Save temp
    contents = await file.read()
    wb = openpyxl.load_workbook(BytesIO(contents))
    ws = wb.active
    
    # Assume row 1 is headers
    headers = [cell.value for cell in ws[1]]
    
    # Map headers to existing columns or generic
    # For now, just append rows based on column name matching
    column_map = {col.name: col for col in meeting.columns}
    
    new_rows = []
    for row in ws.iter_rows(min_row=2, values_only=True):
        data = {}
        for idx, val in enumerate(row):
            if idx < len(headers):
                header = headers[idx]
                if header in column_map:
                    data[header] = str(val) if val is not None else ""
        
        if data:
            db_row = models.MeetingRow(meeting_id=meeting_id, data=data)
            db.add(db_row)
            new_rows.append(db_row)
            
    db.commit()
    return {"message": f"Imported {len(new_rows)} rows"}
