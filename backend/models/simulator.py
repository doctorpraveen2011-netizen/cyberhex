import os
import sqlite3
import random
import json
from datetime import datetime, timedelta
from faker import Faker
from backend.database.db import get_db_connection

fake = Faker('en_IN')

# Define hot zones with bounding boxes for ATM seeding
HOT_ZONES = {
    "Delhi NCR": {"lat_range": (28.45, 28.75), "lng_range": (77.00, 77.30), "state": "Delhi"},
    "Mewat / Alwar": {"lat_range": (27.80, 28.10), "lng_range": (76.80, 77.10), "state": "Haryana"},
    "Jamtara / Ranchi": {"lat_range": (23.90, 24.30), "lng_range": (86.30, 86.85), "state": "Jharkhand"},
    "Bengaluru": {"lat_range": (12.85, 13.05), "lng_range": (77.50, 77.70), "state": "Karnataka"},
    "Mumbai": {"lat_range": (18.90, 19.20), "lng_range": (72.80, 73.00), "state": "Maharashtra"}
}

INDIAN_BANKS = ["State Bank of India", "HDFC Bank", "ICICI Bank", "Punjab National Bank", "Axis Bank", "Canara Bank", "Bank of Baroda", "Yes Bank"]
CRIME_CATEGORIES = ["Phishing / Vishing", "Sextortion", "Part-Time Job Scam", "Crypto Investment Fraud", "Lottery Scam"]

SCAM_NARRATIVES = {
    "Phishing / Vishing": [
        "Complainant received a phone call from a person claiming to be SBI manager. He requested OTP to update KYC, immediately after which ₹{amount} was debited.",
        "Complainant got an SMS stating electricity supply will be disconnected tonight unless bill paid at link. Entered HDFC netbanking credentials, lost ₹{amount}.",
        "Fraudulent caller claimed victim's credit card reward points are expiring. Shared credit card details and OTP, transaction done on Axis bank for ₹{amount}."
    ],
    "Sextortion": [
        "Received a video call on WhatsApp from an unknown number. A recorded clip of the victim was used to blackmail him. Transferred ₹{amount} to avoid exposure.",
        "Complainant was blackmailed by a person posing as police officer from Delhi claiming his obscene video was leaked. Paid ₹{amount} to settle the case."
    ],
    "Part-Time Job Scam": [
        "Received WhatsApp message offering home part-time job reviewing hotels on Google Maps. Asked to deposit security funds, lost ₹{amount} in subsequent levels.",
        "Victim joined a Telegram channel offering part-time job rating movies. Stolen amount ₹{amount} through multiple deposit transactions."
    ],
    "Crypto Investment Fraud": [
        "Victim joined a stock market tips group on WhatsApp. Deposited ₹{amount} on a fake trading platform for crypto and IPO investment, platform locked withdrawals.",
        "Lured by high returns on Bitcoin arbitrage. Registered on fake website and transferred ₹{amount}. Customer support demanded more commission to release funds."
    ],
    "Lottery Scam": [
        "Received a letter claiming KBC lottery win of ₹25 Lakhs. Demanded processing fee and GST registration charges. Deposited ₹{amount} in Punjab National Bank.",
        "Phishing link offering free iPhones on spinning wheel. Paid custom clearance fee of ₹{amount} to receive lottery gift."
    ]
}

# State pathways to simulate transaction laundering corridors
STATE_PATHWAYS = {
    ("Delhi", "Delhi"): ["Delhi"],
    ("Delhi", "Haryana"): ["Delhi", "Haryana"],
    ("Delhi", "Jharkhand"): ["Delhi", "Uttar Pradesh", "Bihar", "Jharkhand"],
    ("Delhi", "Karnataka"): ["Delhi", "Rajasthan", "Madhya Pradesh", "Maharashtra", "Karnataka"],
    ("Delhi", "Maharashtra"): ["Delhi", "Rajasthan", "Gujarat", "Maharashtra"],
    
    ("Karnataka", "Delhi"): ["Karnataka", "Maharashtra", "Madhya Pradesh", "Delhi"],
    ("Karnataka", "Haryana"): ["Karnataka", "Maharashtra", "Madhya Pradesh", "Rajasthan", "Haryana"],
    ("Karnataka", "Jharkhand"): ["Karnataka", "Andhra Pradesh", "Odisha", "West Bengal", "Jharkhand"],
    ("Karnataka", "Karnataka"): ["Karnataka"],
    ("Karnataka", "Maharashtra"): ["Karnataka", "Maharashtra"],
    
    ("Maharashtra", "Delhi"): ["Maharashtra", "Madhya Pradesh", "Uttar Pradesh", "Delhi"],
    ("Maharashtra", "Haryana"): ["Maharashtra", "Gujarat", "Rajasthan", "Haryana"],
    ("Maharashtra", "Jharkhand"): ["Maharashtra", "Chhattisgarh", "Odisha", "Jharkhand"],
    ("Maharashtra", "Karnataka"): ["Maharashtra", "Karnataka"],
    ("Maharashtra", "Maharashtra"): ["Maharashtra"],
    
    ("Jharkhand", "Delhi"): ["Jharkhand", "Bihar", "Uttar Pradesh", "Delhi"],
    ("Jharkhand", "Haryana"): ["Jharkhand", "Bihar", "Uttar Pradesh", "Haryana"],
    ("Jharkhand", "Jharkhand"): ["Jharkhand"],
    ("Jharkhand", "Karnataka"): ["Jharkhand", "Odisha", "Andhra Pradesh", "Karnataka"],
    ("Jharkhand", "Maharashtra"): ["Jharkhand", "Chhattisgarh", "Maharashtra"]
}

# Static Pools of suspect mule accounts to establish real-world graph connections
random.seed(42)  # Fixed seed for consistent pools
MULE_POOL_L1 = [f"{random.randint(1000000000, 9999999999)}" for _ in range(30)]
MULE_POOL_L2 = [f"{random.randint(1000000000, 9999999999)}" for _ in range(60)]
random.seed(None)  # Reset seed for dynamic simulation runtime

def get_corridor(v_state, a_state):
    key = (v_state, a_state)
    if key not in STATE_PATHWAYS:
        if v_state != a_state:
            return [v_state, "Madhya Pradesh", a_state]
        return [v_state]
    return STATE_PATHWAYS[key]

def seed_atms():
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT COUNT(*) FROM atms")
    if cursor.fetchone()[0] > 0:
        conn.close()
        return

    print("Seeding ATMs across key regions...")
    atm_counter = 1
    for region, coords in HOT_ZONES.items():
        for i in range(1, 11):
            atm_id = f"ATM-{region[:3].upper()}-{atm_counter:03d}"
            bank = random.choice(INDIAN_BANKS)
            lat = random.uniform(coords["lat_range"][0], coords["lat_range"][1])
            lng = random.uniform(coords["lng_range"][0], coords["lng_range"][1])
            loc_name = f"{bank} ATM, {fake.city() if random.random() > 0.5 else region} Branch"
            
            base_risk = 0.6 if "Mewat" in region or "Jamtara" in region else 0.2
            risk_score = min(1.0, base_risk + random.uniform(0.0, 0.3))
            
            cursor.execute("""
                INSERT INTO atms (atm_id, location_name, bank_name, lat, lng, risk_score, status)
                VALUES (?, ?, ?, ?, ?, ?, 'Normal')
            """, (atm_id, loc_name, bank, lat, lng, risk_score))
            atm_counter += 1
            
    conn.commit()
    conn.close()

def generate_multi_hop_network(conn, complaint_id, victim_bank, target_account, amount, comp_time):
    cursor = conn.cursor()
    
    # 1. Fetch or create L1 Mule
    l1_holder = fake.name()
    l1_bank = random.choice(INDIAN_BANKS)
    dormancy = random.choice(["Active", "Active", "Active", "Dormant"])
    velocity = round(random.uniform(2.0, 45.0), 1)
    
    cursor.execute("SELECT bank_name, holder_name FROM mule_accounts WHERE account_number = ?", (target_account,))
    row = cursor.fetchone()
    if row:
        l1_bank = row[0]
        l1_holder = row[1]
    else:
        cursor.execute("""
            INSERT OR IGNORE INTO mule_accounts (account_number, holder_name, bank_name, tier, status, balance, dormancy_status, transacted_velocity_mins)
            VALUES (?, ?, ?, 1, 'Active', ?, ?, ?)
        """, (target_account, l1_holder, l1_bank, amount, dormancy, velocity))
    
    # Add Transaction: Victim -> L1 Mule
    cursor.execute("""
        INSERT INTO transactions (complaint_id, from_account, to_account, amount, timestamp, type)
        VALUES (?, 'VICTIM_ACCOUNT', ?, ?, ?, 'TRANSFER')
    """, (complaint_id, target_account, amount, comp_time.isoformat()))
    
    # Syndicate region selection
    if random.random() < 0.3:
        region = "Mewat / Alwar"
    elif random.random() < 0.5:
        region = "Jamtara / Ranchi"
    else:
        region = random.choice(list(HOT_ZONES.keys()))
        
    cursor.execute("SELECT id, location_name, lat, lng FROM atms")
    all_atms = [dict(row) for row in cursor.fetchall()]
    
    # Filter ATMs in region
    atms_in_region = []
    for atm in all_atms:
        loc = atm['location_name']
        if (region == "Delhi NCR" and ("Delhi" in loc or "NCR" in loc)) or \
           (region == "Mewat / Alwar" and ("Mewat" in loc or "Alwar" in loc)) or \
           (region == "Jamtara / Ranchi" and ("Jamtara" in loc or "Ranchi" in loc)) or \
           (region == "Bengaluru" and "Bengaluru" in loc) or \
           (region == "Mumbai" and "Mumbai" in loc) or \
           (region == "Other" and not any(k in loc for k in ["Delhi", "NCR", "Mewat", "Alwar", "Jamtara", "Ranchi", "Bengaluru", "Mumbai"])):
            atms_in_region.append(atm)
            
    if not atms_in_region:
        atms_in_region = all_atms
        
    # Layer 2 Mule Accounts (selected from pool to build connections)
    num_l2 = random.choice([1, 2])
    remaining_funds = amount
    l2_accounts = []
    
    for i in range(num_l2):
        l2_acc_num = random.choice(MULE_POOL_L2)
        while l2_acc_num == target_account:
            l2_acc_num = random.choice(MULE_POOL_L2)
            
        l2_holder = fake.name()
        l2_bank = random.choice(INDIAN_BANKS)
        l2_amount = remaining_funds if i == num_l2 - 1 else round(remaining_funds * random.uniform(0.4, 0.6), 2)
        remaining_funds -= l2_amount
        
        dormancy = random.choice(["Active", "Active", "Dormant"])
        velocity = round(random.uniform(2.0, 35.0), 1)
        
        cursor.execute("SELECT bank_name, holder_name FROM mule_accounts WHERE account_number = ?", (l2_acc_num,))
        l2_row = cursor.fetchone()
        if l2_row:
            l2_bank = l2_row[0]
            l2_holder = l2_row[1]
        else:
            cursor.execute("""
                INSERT OR IGNORE INTO mule_accounts (account_number, holder_name, bank_name, tier, status, balance, dormancy_status, transacted_velocity_mins)
                VALUES (?, ?, ?, 2, 'Active', ?, ?, ?)
            """, (l2_acc_num, l2_holder, l2_bank, l2_amount, dormancy, velocity))
            
        l2_accounts.append((l2_acc_num, l2_amount))
        
        tx_time = comp_time + timedelta(minutes=random.randint(5, 20))
        cursor.execute("""
            INSERT INTO transactions (complaint_id, from_account, to_account, amount, timestamp, type)
            VALUES (?, ?, ?, ?, ?, 'TRANSFER')
        """, (complaint_id, target_account, l2_acc_num, l2_amount, tx_time.isoformat()))

    # L2 Mules withdraw at ATMs
    for l2_acc, l2_amt in l2_accounts:
        # Deterministic ATM mapping so a given L2 mule card transacts at a regular ATM location
        atm_idx = sum(ord(c) for c in l2_acc) % len(atms_in_region)
        selected_atm = atms_in_region[atm_idx]
        
        withdrawal_time = comp_time + timedelta(minutes=random.randint(25, 60))
        
        cursor.execute("""
            INSERT INTO transactions (complaint_id, from_account, to_account, amount, timestamp, type, atm_id)
            VALUES (?, ?, 'ATM_CASH_OUT', ?, ?, 'WITHDRAWAL', ?)
        """, (complaint_id, l2_acc, l2_amt, withdrawal_time.isoformat(), selected_atm["id"]))
        
    return selected_atm["id"], HOT_ZONES[region]["state"]

def seed_complaints(count=200):
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT COUNT(*) FROM complaints")
    if cursor.fetchone()[0] > 0:
        conn.close()
        return

    print(f"Generating {count} historical complaints with narratives...")
    start_date = datetime.now() - timedelta(days=30)
    
    for i in range(count):
        complaint_num = f"NCRP-{datetime.now().year}-{100000 + i}"
        category = random.choice(CRIME_CATEGORIES)
        victim_name = fake.name()
        victim_phone = f"+91 {random.randint(6000000000, 9999999999)}"
        
        # Victim location
        v_region = random.choice(list(HOT_ZONES.keys()))
        v_coords = HOT_ZONES[v_region]
        victim_lat = random.uniform(v_coords["lat_range"][0], v_coords["lat_range"][1])
        victim_lng = random.uniform(v_coords["lng_range"][0], v_coords["lng_range"][1])
        victim_location = f"{fake.street_name()}, {v_region}"
        victim_state = v_coords["state"]
        
        amount = round(random.uniform(5000, 250000), 2)
        source_bank = random.choice(INDIAN_BANKS)
        
        # Pick L1 target account from static pool
        target_account = random.choice(MULE_POOL_L1)
        
        # Create narrative from templates
        template = random.choice(SCAM_NARRATIVES[category])
        narrative = template.format(amount=int(amount))
        
        days_offset = random.randint(0, 30)
        hours_offset = random.randint(0, 23)
        minutes_offset = random.randint(0, 59)
        comp_time = start_date + timedelta(days=days_offset, hours=hours_offset, minutes=minutes_offset)
        
        cursor.execute("""
            INSERT INTO complaints (complaint_num, category, victim_name, victim_phone, victim_location, victim_lat, victim_lng, amount, source_bank, target_account, timestamp, status, narrative)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
        """, (complaint_num, category, victim_name, victim_phone, victim_location, victim_lat, victim_lng, amount, source_bank, target_account, comp_time.isoformat(), narrative))
        
        complaint_id = cursor.lastrowid
        
        # Generate network and fetch exit ATM + exit state
        actual_atm_id, exit_state = generate_multi_hop_network(conn, complaint_id, source_bank, target_account, amount, comp_time)
        
        # Determine geospatial laundering corridor path
        corridor = get_corridor(victim_state, exit_state)
        corridor_json = json.dumps(corridor)
        
        # Categorize MO based on keywords
        mo_group = "Uncategorized Pattern"
        if any(keyword in narrative.lower() for keyword in ["kyc", "otp", "bill", "reward"]):
            mo_group = "Auto-Discovered: KYC Phishing V2"
        elif any(keyword in narrative.lower() for keyword in ["whatsapp", "obscene", "video"]):
            mo_group = "Auto-Discovered: Social-Media Sextortion"
        elif any(keyword in narrative.lower() for keyword in ["job", "review", "google", "hotel"]):
            mo_group = "Auto-Discovered: Rating/Task Task-Fraud"
        elif any(keyword in narrative.lower() for keyword in ["stock", "tips", "bitcoin", "crypto"]):
            mo_group = "Auto-Discovered: Arbitrage Investment Leak"
            
        time_win = random.choice(["15-30 mins", "30-60 mins", "1-2 hours"])
        cursor.execute("""
            UPDATE complaints 
            SET status = 'Resolved', predicted_atm_id = ?, prediction_confidence = ?, prediction_time_window = ?, discovered_mo = ?, corridor_path = ?
            WHERE id = ?
        """, (actual_atm_id, round(random.uniform(0.75, 0.95), 2), time_win, mo_group, corridor_json, complaint_id))
        
    conn.commit()
    conn.close()

def generate_live_complaint():
    """Generates a single active pending complaint with narrative using the mule pool."""
    conn = get_db_connection()
    cursor = conn.cursor()
    
    cursor.execute("SELECT MAX(id) FROM complaints")
    max_id = cursor.fetchone()[0] or 0
    complaint_num = f"NCRP-{datetime.now().year}-{100000 + max_id + 1}"
    
    category = random.choice(CRIME_CATEGORIES)
    victim_name = fake.name()
    victim_phone = f"+91 {random.randint(6000000000, 9999999999)}"
    
    # Pick a random region for victim
    v_region = random.choice(list(HOT_ZONES.keys()))
    v_coords = HOT_ZONES[v_region]
    victim_lat = random.uniform(v_coords["lat_range"][0], v_coords["lat_range"][1])
    victim_lng = random.uniform(v_coords["lng_range"][0], v_coords["lng_range"][1])
    victim_location = f"{fake.street_name()}, {v_region}"
    
    amount = round(random.uniform(10000, 300000), 2)
    source_bank = random.choice(INDIAN_BANKS)
    
    # Pick target L1 account from static pool
    target_account = random.choice(MULE_POOL_L1)
    timestamp = datetime.now().isoformat()
    
    template = random.choice(SCAM_NARRATIVES[category])
    narrative = template.format(amount=int(amount))
    
    cursor.execute("""
        INSERT INTO complaints (complaint_num, category, victim_name, victim_phone, victim_location, victim_lat, victim_lng, amount, source_bank, target_account, timestamp, status, narrative)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'Pending', ?)
    """, (complaint_num, category, victim_name, victim_phone, victim_location, victim_lat, victim_lng, amount, source_bank, target_account, timestamp, narrative))
    
    complaint_id = cursor.lastrowid
    
    # L1 Mule record
    l1_holder = fake.name()
    l1_bank = random.choice(INDIAN_BANKS)
    dormancy = random.choice(["Active", "Active", "Active", "Dormant"])
    velocity = round(random.uniform(2.0, 45.0), 1)
    
    cursor.execute("SELECT bank_name, holder_name FROM mule_accounts WHERE account_number = ?", (target_account,))
    row = cursor.fetchone()
    if row:
        l1_bank = row[0]
        l1_holder = row[1]
    else:
        cursor.execute("""
            INSERT OR IGNORE INTO mule_accounts (account_number, holder_name, bank_name, tier, status, balance, dormancy_status, transacted_velocity_mins)
            VALUES (?, ?, ?, 1, 'Active', ?, ?, ?)
        """, (target_account, l1_holder, l1_bank, amount, dormancy, velocity))
    
    # Tx: Victim -> L1 Mule
    cursor.execute("""
        INSERT INTO transactions (complaint_id, from_account, to_account, amount, timestamp, type)
        VALUES (?, 'VICTIM_ACCOUNT', ?, ?, ?, 'TRANSFER')
    """, (complaint_id, target_account, amount, timestamp))
    
    # Create L2 routing hops from pool
    num_l2 = random.choice([1, 2])
    remaining_funds = amount
    
    for i in range(num_l2):
        l2_acc_num = random.choice(MULE_POOL_L2)
        while l2_acc_num == target_account:
            l2_acc_num = random.choice(MULE_POOL_L2)
            
        l2_holder = fake.name()
        l2_bank = random.choice(INDIAN_BANKS)
        l2_amount = remaining_funds if i == num_l2 - 1 else round(remaining_funds * random.uniform(0.4, 0.6), 2)
        remaining_funds -= l2_amount
        
        dormancy = random.choice(["Active", "Active", "Dormant"])
        velocity = round(random.uniform(2.0, 35.0), 1)
        
        cursor.execute("SELECT bank_name, holder_name FROM mule_accounts WHERE account_number = ?", (l2_acc_num,))
        l2_row = cursor.fetchone()
        if l2_row:
            l2_bank = l2_row[0]
            l2_holder = l2_row[1]
        else:
            cursor.execute("""
                INSERT OR IGNORE INTO mule_accounts (account_number, holder_name, bank_name, tier, status, balance, dormancy_status, transacted_velocity_mins)
                VALUES (?, ?, ?, 2, 'Active', ?, ?, ?)
            """, (l2_acc_num, l2_holder, l2_bank, l2_amount, dormancy, velocity))
        
        tx_time = datetime.now() + timedelta(minutes=random.randint(1, 5))
        cursor.execute("""
            INSERT INTO transactions (complaint_id, from_account, to_account, amount, timestamp, type)
            VALUES (?, ?, ?, ?, ?, 'TRANSFER')
        """, (complaint_id, target_account, l2_acc_num, l2_amount, tx_time.isoformat()))
        
    conn.commit()
    conn.close()
    
    print(f"Generated new live complaint: {complaint_num}")
    return complaint_id

if __name__ == "__main__":
    from backend.database.db import init_db
    init_db()
    seed_atms()
    seed_complaints(100)
    print("Database seeded.")
