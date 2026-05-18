import os
import sqlite3
from datetime import datetime, timedelta
import numpy as np

DB_DIR = os.path.dirname(__file__)
DB_PATH = os.path.join(DB_DIR, 'abhonet.db')

def init_db():
    if not os.path.exists(DB_DIR):
        os.makedirs(DB_DIR)

    conn = sqlite3.connect(DB_PATH)
    cursor = conn.cursor()

    # Create battery_logs table
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS battery_logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        voltage REAL NOT NULL,
        current REAL NOT NULL,
        temperature REAL NOT NULL,
        cycle INTEGER NOT NULL,
        soh REAL NOT NULL,
        soc REAL NOT NULL,
        risk_level TEXT NOT NULL,
        severity_score REAL NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP
    )
    ''')

    # Create recommendations_log table
    cursor.execute('''
    CREATE TABLE IF NOT EXISTS recommendations_log (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        log_id INTEGER NOT NULL,
        title TEXT NOT NULL,
        category TEXT NOT NULL,
        priority TEXT NOT NULL,
        description TEXT NOT NULL,
        timestamp DATETIME DEFAULT CURRENT_TIMESTAMP,
        FOREIGN KEY(log_id) REFERENCES battery_logs(id)
    )
    ''')

    # Seed some historical logs if empty
    cursor.execute('SELECT COUNT(*) FROM battery_logs')
    count = cursor.fetchone()[0]

    if count == 0:
        print("Seeding database with historical battery logs...")
        
        # Generate 100 historical records (e.g., spanning 20 days, simulating degradation)
        start_time = datetime.now() - timedelta(days=20)
        
        for i in range(100):
            timestamp = start_time + timedelta(hours=i * 4)
            # Battery ages over the 100 records
            cycle = 1 + (i // 10)
            soh = 0.98 - (i * 0.0008) # SOH goes down from 98% to 90%
            
            # Simulate a discharge profile
            # SoC goes from 90% down to 20%, then jumps back up (charging cycles)
            soc_val = 0.90 - ((i % 12) * 0.06)
            if soc_val < 0.2:
                soc_val = 0.90
                
            voltage = 4.15 - (0.5 * (1 - soc_val)) - (0.01 * cycle)
            
            # Current (discharging mostly, occasionally positive for charging)
            current = -1.8 if soc_val > 0.3 else 1.5
            
            # Temperature increases with usage
            temperature = 25.0 + (3.0 * (1 - soc_val)) + np.random.normal(0, 0.5)
            
            # Risk Level
            if temperature > 42.0:
                risk_level = "Warning"
                severity_score = 25.0
            else:
                risk_level = "Stable"
                severity_score = 5.0
                
            cursor.execute('''
            INSERT INTO battery_logs (voltage, current, temperature, cycle, soh, soc, risk_level, severity_score, timestamp)
            VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)
            ''', (voltage, current, temperature, cycle, soh, soc_val, risk_level, severity_score, timestamp.strftime('%Y-%m-%d %H:%M:%S')))
            
            # Get the inserted log id
            log_id = cursor.lastrowid
            
            # Add general recommendation occasionally
            if risk_level == "Warning":
                cursor.execute('''
                INSERT INTO recommendations_log (log_id, title, category, priority, description, timestamp)
                VALUES (?, ?, ?, ?, ?, ?)
                ''', (log_id, 'Elevated Thermal Alert', 'cooling', 'medium', 
                      f'Battery temperature reached {temperature:.1f}°C. Intelligent BMS cooling speed increased.', 
                      timestamp.strftime('%Y-%m-%d %H:%M:%S')))
            elif i % 25 == 0:
                cursor.execute('''
                INSERT INTO recommendations_log (log_id, title, category, priority, description, timestamp)
                VALUES (?, ?, ?, ?, ?, ?)
                ''', (log_id, 'Lifespan Maintenance Advice', 'charging', 'low', 
                      'Normal operation. Recommending holding charge under 80% to protect state of health.', 
                      timestamp.strftime('%Y-%m-%d %H:%M:%S')))

        conn.commit()
        print(f"Database seeded successfully with 100 historical logs!")

    conn.close()

if __name__ == "__main__":
    init_db()
