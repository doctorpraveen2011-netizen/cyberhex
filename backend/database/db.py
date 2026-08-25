import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(os.path.abspath(__file__)), "cybercrime.db")

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def init_db():
    # Self-healing: If DB exists but is missing new webhooks table, delete it to re-create cleanly
    if os.path.exists(DB_PATH):
        try:
            conn = sqlite3.connect(DB_PATH)
            cursor = conn.cursor()
            cursor.execute("SELECT id FROM webhooks LIMIT 1")
            conn.close()
        except sqlite3.OperationalError:
            try:
                conn.close()
            except Exception:
                pass
            print("Old database schema detected (missing webhooks). Resetting database for advanced features...")
            try:
                os.remove(DB_PATH)
            except Exception as e:
                print(f"Warning: Could not remove old database file: {e}")

    conn = get_db_connection()
    cursor = conn.cursor()
    
    # 1. ATMs table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS atms (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            atm_id TEXT UNIQUE,
            location_name TEXT,
            bank_name TEXT,
            lat REAL,
            lng REAL,
            risk_score REAL DEFAULT 0.0,
            status TEXT DEFAULT 'Normal'
        )
    """)
    
    # 2. Mule Accounts table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS mule_accounts (
            account_number TEXT PRIMARY KEY,
            holder_name TEXT,
            bank_name TEXT,
            tier INTEGER,
            status TEXT DEFAULT 'Active',
            balance REAL,
            mule_score REAL DEFAULT 0.0,
            dormancy_status TEXT DEFAULT 'Active',
            transacted_velocity_mins REAL DEFAULT 0.0
        )
    """)
    
    # 3. Complaints table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS complaints (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            complaint_num TEXT UNIQUE,
            category TEXT,
            victim_name TEXT,
            victim_phone TEXT,
            victim_location TEXT,
            victim_lat REAL,
            victim_lng REAL,
            amount REAL,
            source_bank TEXT,
            target_account TEXT,
            timestamp TEXT,
            status TEXT DEFAULT 'Pending',
            predicted_atm_id INTEGER,
            prediction_confidence REAL DEFAULT 0.0,
            prediction_time_window TEXT,
            narrative TEXT,                -- Raw complaint description for NLP
            discovered_mo TEXT,            -- Auto-discovered MO category from NLP
            corridor_path TEXT,            -- State routing sequence JSON string
            FOREIGN KEY (predicted_atm_id) REFERENCES atms (id),
            FOREIGN KEY (target_account) REFERENCES mule_accounts (account_number)
        )
    """)
    
    # 4. Transactions table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS transactions (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            complaint_id INTEGER,
            from_account TEXT,
            to_account TEXT,
            amount REAL,
            timestamp TEXT,
            type TEXT,
            atm_id INTEGER,
            FOREIGN KEY (complaint_id) REFERENCES complaints (id),
            FOREIGN KEY (atm_id) REFERENCES atms (id)
        )
    """)
    
    # 5. Alerts table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS alerts (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            complaint_id INTEGER,
            atm_id INTEGER,
            type TEXT,
            sent_to TEXT,
            message TEXT,
            timestamp TEXT,
            status TEXT DEFAULT 'Sent',
            FOREIGN KEY (complaint_id) REFERENCES complaints (id),
            FOREIGN KEY (atm_id) REFERENCES atms (id)
        )
    """)
    
    # 6. Webhooks table
    cursor.execute("""
        CREATE TABLE IF NOT EXISTS webhooks (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            url TEXT UNIQUE,
            event_type TEXT,
            status TEXT DEFAULT 'Active',
            created_at TEXT
        )
    """)
    
    conn.commit()
    conn.close()

if __name__ == "__main__":
    init_db()
    print("Database initialized successfully at:", DB_PATH)
