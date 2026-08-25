import os
import sqlite3
import json
import urllib.request
from datetime import datetime
from backend.database.db import get_db_connection

def trigger_alerts(complaint_id, prediction):
    """
    Generates actionable alerts for LEAs, banks, and I4C and writes them to the DB.
    Also queries registered webhooks from the DB, dispatches live REST HTTP calls,
    and returns a delivery log trace.
    """
    conn = get_db_connection()
    cursor = conn.cursor()
    
    # Fetch complaint details
    cursor.execute("""
        SELECT complaint_num, category, amount, target_account, source_bank, timestamp 
        FROM complaints WHERE id = ?
    """, (complaint_id,))
    comp_row = cursor.fetchone()
    
    if not comp_row:
        conn.close()
        return []
        
    comp = dict(comp_row)
    
    atm_id = prediction["atm_id"]
    atm_loc = prediction["location_name"]
    atm_bank = prediction["bank_name"]
    confidence = prediction["confidence"]
    time_window = prediction["time_window"]
    
    # Determine the responsible State LEA
    lea_target = "I4C Central Cyber Control"
    if "Delhi" in atm_loc or "NCR" in atm_loc:
        lea_target = "Delhi Police Cyber Cell (South District)"
    elif "Mewat" in atm_loc or "Alwar" in atm_loc:
        lea_target = "Haryana Police Cyber Crime Unit (Nuh/Mewat)"
    elif "Jamtara" in atm_loc or "Ranchi" in atm_loc:
        lea_target = "Jharkhand CID Cyber Crime Division"
    elif "Bengaluru" in atm_loc:
        lea_target = "Karnataka CID Cyber Crime Unit (Bengaluru)"
    elif "Mumbai" in atm_loc:
        lea_target = "Maharashtra Police Cyber Cell (Mumbai)"
        
    timestamp_str = datetime.now().isoformat()
    
    alerts_to_create = [
        # 1. LEA Dispatch Alert
        {
            "type": "LEA_DISPATCH",
            "sent_to": lea_target,
            "message": f"[PROACTIVE ALERT] Cybercrime complaint {comp['complaint_num']} ({comp['category']}, ₹{comp['amount']}) is predicted to cash-out at {atm_loc} ({atm_bank}) within {time_window}. Confidence: {confidence*100}%. Action recommended: Dispatch local police patrol unit to monitor ATM."
        },
        # 2. Bank Alert
        {
            "type": "BANK_WARN",
            "sent_to": f"{atm_bank} Fraud Risk Management Desk",
            "message": f"[MULE EXIT ALERT] Flagged funds from {comp['complaint_num']} routing to {atm_bank} ATM at {atm_loc}. Associated Mule Account: {comp['target_account']}. Action recommended: Freeze withdrawal capability on target card."
        },
        # 3. I4C National Dashboard alert
        {
            "type": "I4C_ALERT",
            "sent_to": "I4C Citizen Financial Cyber Fraud Reporting System",
            "message": f"[NATIONAL PORTAL SYNC] Multi-hop transaction alert. Stolen funds split from {comp['source_bank']} account into mule network. Predicted withdrawal node: {atm_id}. Automated fund blocking initiated."
        }
    ]
    
    dispatched_logs = []
    
    # Fetch active webhooks from database
    try:
        cursor.execute("SELECT url, event_type FROM webhooks WHERE status = 'Active'")
        webhooks = [dict(row) for row in cursor.fetchall()]
    except sqlite3.OperationalError:
        webhooks = []
    
    for alert in alerts_to_create:
        cursor.execute("""
            INSERT INTO alerts (complaint_id, atm_id, type, sent_to, message, timestamp, status)
            VALUES (?, ?, ?, ?, ?, ?, 'Sent')
        """, (complaint_id, atm_id, alert["type"], alert["sent_to"], alert["message"], timestamp_str))
        
        alert_id = cursor.lastrowid
        
        # Standard simulated channel outputs
        if alert["type"] == "LEA_DISPATCH":
            sms_log = {
                "channel": "SMS Gateway",
                "recipient": "+91 98100XXXXX (Duty Officer)",
                "payload": f"SMS sent to {alert['sent_to']}: {alert['message']}",
                "status": "Delivered",
                "timestamp": timestamp_str
            }
            dispatched_logs.append(sms_log)
        elif alert["type"] == "BANK_WARN":
            email_log = {
                "channel": "SMTP Server (Bank VPN)",
                "recipient": f"fraud-response@{atm_bank.lower().replace(' ', '')}.com",
                "payload": f"MIME-Email dispatched to {alert['sent_to']}\nSubject: Urgent: Cybercrime Mule Exit Warning\nBody: {alert['message']}",
                "status": "Sent (SSL Handshake OK)",
                "timestamp": timestamp_str
            }
            dispatched_logs.append(email_log)
        else:
            api_log = {
                "channel": "HTTPS Webhook (CFCFRMS API)",
                "recipient": "https://api.cfcfrms.gov.in/v2/alerts",
                "payload": f"POST request with payload: {{'alert_id': {alert_id}, 'complaint': '{comp['complaint_num']}', 'action': 'BLOCK_FUNDS', 'exit_atm': '{atm_id}'}}",
                "status": "Response HTTP 202 (Accepted)",
                "timestamp": timestamp_str
            }
            dispatched_logs.append(api_log)
            
        # Fire active webhooks for this event type
        for wh in webhooks:
            url = wh["url"]
            ev_type = wh["event_type"]
            
            if ev_type == "ALL" or ev_type == alert["type"]:
                payload = {
                    "event": alert["type"],
                    "alert_id": alert_id,
                    "complaint_num": comp["complaint_num"],
                    "atm_id": atm_id,
                    "location": atm_loc,
                    "bank": atm_bank,
                    "time_window": time_window,
                    "confidence": confidence,
                    "timestamp": timestamp_str
                }
                
                try:
                    req_data = json.dumps(payload).encode('utf-8')
                    req = urllib.request.Request(
                        url, 
                        data=req_data,
                        headers={'Content-Type': 'application/json', 'User-Agent': 'Cybercrime-SOC-AlertEngine/1.0'}
                    )
                    # Use a very short timeout so we don't block the simulator
                    with urllib.request.urlopen(req, timeout=0.8) as response:
                        status_code = response.getcode()
                        webhook_log = {
                            "channel": f"Webhook REST Hook ({ev_type})",
                            "recipient": url,
                            "payload": json.dumps(payload),
                            "status": f"HTTP {status_code} OK (Live dispatch successful)",
                            "timestamp": timestamp_str
                        }
                except Exception as ex:
                    # Graceful fallback: log the connection error but do not raise it
                    webhook_log = {
                        "channel": f"Webhook REST Hook ({ev_type})",
                        "recipient": url,
                        "payload": json.dumps(payload),
                        "status": f"HTTP Failed: {str(ex)[:60]} (Offline simulation fallback)",
                        "timestamp": timestamp_str
                    }
                dispatched_logs.append(webhook_log)
            
    conn.commit()
    conn.close()
    
    return dispatched_logs
