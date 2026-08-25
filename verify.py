import os
import sys
import unittest

# Adjust path to import project modules
project_root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, project_root)

class TestCybercrimeLocator(unittest.TestCase):
    
    @classmethod
    def setUpClass(cls):
        # Initialize and seed database for testing
        from backend.database.db import init_db
        from backend.models.simulator import seed_atms, seed_complaints
        from backend.models.ml_engine import train_models
        
        init_db()
        seed_atms()
        seed_complaints(50) # Seed a smaller set for testing
        train_models()

    def test_database_tables_exist(self):
        """Verify all tables exist and are seeded in the database."""
        from backend.database.db import get_db_connection
        conn = get_db_connection()
        cursor = conn.cursor()
        
        # Check pre-seeded tables
        seeded_tables = ['atms', 'mule_accounts', 'complaints', 'transactions']
        for table in seeded_tables:
            cursor.execute(f"SELECT count(*) FROM sqlite_master WHERE type='table' AND name='{table}'")
            exists = cursor.fetchone()[0]
            self.assertEqual(exists, 1, f"Table {table} does not exist.")
            
            cursor.execute(f"SELECT count(*) FROM {table}")
            count = cursor.fetchone()[0]
            self.assertGreater(count, 0, f"Table {table} has no rows seeded.")
            
        # For alerts, just check that the table exists (it is populated dynamically)
        cursor.execute("SELECT count(*) FROM sqlite_master WHERE type='table' AND name='alerts'")
        self.assertEqual(cursor.fetchone()[0], 1, "Table alerts does not exist.")
            
        conn.close()

    def test_ml_engine_prediction(self):
        """Verify the ML engine produces valid predictions."""
        from backend.database.db import get_db_connection
        from backend.models.ml_engine import predict_withdrawal_location
        
        conn = get_db_connection()
        cursor = conn.cursor()
        # Find a pending complaint or create one
        cursor.execute("SELECT id FROM complaints WHERE status = 'Pending' LIMIT 1")
        row = cursor.fetchone()
        
        # If no pending complaint, create one manually
        if not row:
            from backend.models.simulator import generate_live_complaint
            complaint_id = generate_live_complaint()
        else:
            complaint_id = row[0]
            
        conn.close()
        
        prediction = predict_withdrawal_location(complaint_id)
        
        self.assertIsNotNone(prediction, "ML Engine returned None prediction.")
        self.assertIn("atm_id", prediction)
        self.assertIn("location_name", prediction)
        self.assertIn("confidence", prediction)
        self.assertIn("time_window", prediction)
        self.assertGreaterEqual(prediction["confidence"], 0.0)
        self.assertLessEqual(prediction["confidence"], 1.0)

    def test_notification_alerts(self):
        """Verify notification alerts are correctly inserted into DB."""
        from backend.database.db import get_db_connection
        from backend.utils.notifications import trigger_alerts
        
        # Dummy prediction and complaint id
        prediction = {
            "atm_id": 1,
            "location_name": "Test ATM Delhi",
            "bank_name": "HDFC Bank",
            "confidence": 0.85,
            "time_window": "15-30 mins"
        }
        
        logs = trigger_alerts(1, prediction)
        self.assertEqual(len(logs), 3, "Expected 3 delivery logs (SMS, Email, API).")
        
        # Check database for alerts
        conn = get_db_connection()
        cursor = conn.cursor()
        cursor.execute("SELECT COUNT(*) FROM alerts WHERE complaint_id = 1")
        alert_count = cursor.fetchone()[0]
        conn.close()
        
        self.assertGreaterEqual(alert_count, 3, "Alerts were not written to database.")

    def test_api_endpoints(self):
        """Verify backend FastAPI routes return 200 and correct JSON structures."""
        from fastapi.testclient import TestClient
        from backend.main import app
        
        client = TestClient(app)
        
        # 1. Test stats API
        response = client.get("/api/stats")
        self.assertEqual(response.status_code, 200)
        stats = response.json()
        self.assertIn("total_complaints", stats)
        self.assertIn("blocked_funds_inr", stats)
        self.assertIn("prevention_rate_pct", stats)
        
        # 2. Test complaints API
        response = client.get("/api/complaints")
        self.assertEqual(response.status_code, 200)
        self.assertIsInstance(response.json(), list)
        
        # 3. Test hotspots API (DBSCAN)
        response = client.get("/api/hotspots")
        self.assertEqual(response.status_code, 200)
        self.assertIsInstance(response.json(), list)
        
        # 4. Test network graph API
        response = client.get("/api/complaints/1/network")
        self.assertEqual(response.status_code, 200)
        graph = response.json()
        self.assertIn("nodes", graph)
        self.assertIn("edges", graph)
        
        # 5. Test police units API
        response = client.get("/api/police-units")
        self.assertEqual(response.status_code, 200)
        units = response.json()
        self.assertIsInstance(units, list)
        self.assertGreater(len(units), 0)
        self.assertIn("lat", units[0])
        self.assertIn("lng", units[0])
        
        # 6. Test chatbot query API
        response = client.post("/api/chatbot/query", json={"bot_type": "officer", "message": "/hotspots"})
        self.assertEqual(response.status_code, 200)
        chat_res = response.json()
        self.assertIn("sender", chat_res)
        self.assertIn("text", chat_res)
        self.assertEqual(chat_res["sender"], "Officer Bot")

        # 7. Test GNN communities (syndicates) API
        response = client.get("/api/syndicates")
        self.assertEqual(response.status_code, 200)
        self.assertIsInstance(response.json(), dict)
        
        # 8. Test printable case dossier (evidence brief) API
        response = client.get("/api/complaints/1/evidence")
        self.assertEqual(response.status_code, 200)
        evidence = response.json()
        self.assertIn("complaint_num", evidence)
        self.assertIn("evidence_markdown", evidence)
        
        # 9. Test dynamic webhooks CRUD API
        # Register a webhook
        wh_payload = {"url": "https://api.testdomain.com/v1/alerts", "event_type": "ALL"}
        response = client.post("/api/webhooks", json=wh_payload)
        self.assertEqual(response.status_code, 200)
        self.assertIn("registered", response.json()["message"])
        
        # List webhooks
        response = client.get("/api/webhooks")
        self.assertEqual(response.status_code, 200)
        webhooks = response.json()
        self.assertGreater(len(webhooks), 0)
        wh_id = webhooks[0]["id"]
        
        # Test webhook ping
        response = client.post(f"/api/webhooks/test?id={wh_id}")
        self.assertEqual(response.status_code, 200)
        
        # Delete webhook
        response = client.delete(f"/api/webhooks/{wh_id}")
        self.assertEqual(response.status_code, 200)

if __name__ == "__main__":
    print("Running automated verification tests...")
    unittest.main()
