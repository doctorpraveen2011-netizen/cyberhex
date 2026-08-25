import os
import sys
import subprocess

def check_dependencies():
    print("Checking system dependencies...")
    try:
        import fastapi
        import uvicorn
        import sklearn
        import pandas
        import numpy
        import faker
        print("All required Python packages are available.")
    except ImportError as e:
        print(f"Missing dependency: {e.name}. Attempting automated installation...")
        try:
            subprocess.check_call([sys.executable, "-m", "pip", "install", e.name])
        except Exception as install_err:
            print(f"Failed to automatically install {e.name}. Please install manually using: pip install {e.name}")
            sys.exit(1)

def main():
    check_dependencies()
    
    # Add project root to python path to prevent import errors
    project_root = os.path.dirname(os.path.abspath(__file__))
    sys.path.insert(0, project_root)
    
    # Initialize and seed database if it doesn't exist
    from backend.database.db import init_db
    from backend.models.simulator import seed_atms, seed_complaints
    from backend.models.ml_engine import train_models
    
    print("\n=======================================================")
    print("      CYBERCRIME LOCATOR - AI/ML PREDICTIVE SOC")
    print("=======================================================")
    
    print("Initializing SQLite Database...")
    init_db()
    
    print("Seeding geographic ATM distributions...")
    seed_atms()
    
    print("Simulating historical NCRP fraud complaint trails...")
    seed_complaints(200)
    
    print("Training Random Forest Classifier on historical crime features...")
    train_models()
    
    print("\nStarting Web Application Server on port 8000")
    print("Open http://localhost:8000 on this computer or use your LAN IP on another device.")
    print("Press Ctrl+C to terminate the process.\n")
    
    import uvicorn
    uvicorn.run("backend.main:app", host="0.0.0.0", port=8000, reload=True)

if __name__ == "__main__":
    main()
