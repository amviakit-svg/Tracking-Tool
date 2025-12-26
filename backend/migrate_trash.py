from sqlalchemy import create_engine, text
from database import SQLALCHEMY_DATABASE_URL

def migrate():
    engine = create_engine(SQLALCHEMY_DATABASE_URL)
    with engine.connect() as conn:
        try:
            conn.execute(text("ALTER TABLE meetings ADD COLUMN is_deleted INTEGER DEFAULT 0"))
            print("Added is_deleted column")
        except Exception as e:
            print(f"Skipped is_deleted: {e}")
            
        try:
            conn.execute(text("ALTER TABLE meetings ADD COLUMN deleted_at DATETIME"))
            print("Added deleted_at column")
        except Exception as e:
            print(f"Skipped deleted_at: {e}")

if __name__ == "__main__":
    migrate()
