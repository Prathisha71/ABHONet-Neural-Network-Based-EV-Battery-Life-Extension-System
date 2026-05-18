import sqlite3
import os

DB_PATH = os.path.join(os.path.dirname(__file__), 'abhonet.db')

def get_db_connection():
    conn = sqlite3.connect(DB_PATH)
    conn.row_factory = sqlite3.Row
    return conn

def insert_log(voltage, current, temperature, cycle, soh, soc, risk_level, severity_score):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
    INSERT INTO battery_logs (voltage, current, temperature, cycle, soh, soc, risk_level, severity_score)
    VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ''', (voltage, current, temperature, cycle, soh, soc, risk_level, severity_score))
    log_id = cursor.lastrowid
    conn.commit()
    conn.close()
    return log_id

def insert_recommendation(log_id, title, category, priority, description):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
    INSERT INTO recommendations_log (log_id, title, category, priority, description)
    VALUES (?, ?, ?, ?, ?, ?)
    ''', (log_id, title, category, priority, description))
    conn.commit()
    conn.close()

def get_history(limit=100):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
    SELECT * FROM battery_logs ORDER BY timestamp DESC LIMIT ?
    ''', (limit,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

def get_latest_log():
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
    SELECT * FROM battery_logs ORDER BY timestamp DESC LIMIT 1
    ''')
    row = cursor.fetchone()
    conn.close()
    return dict(row) if row else None

def get_latest_recommendations(limit=5):
    conn = get_db_connection()
    cursor = conn.cursor()
    cursor.execute('''
    SELECT * FROM recommendations_log ORDER BY timestamp DESC LIMIT ?
    ''', (limit,))
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]

def get_degradation_trend():
    conn = get_db_connection()
    cursor = conn.cursor()
    # Pull average SoH per cycle
    cursor.execute('''
    SELECT cycle, AVG(soh) as avg_soh, AVG(temperature) as avg_temp
    FROM battery_logs
    GROUP BY cycle
    ORDER BY cycle ASC
    ''')
    rows = cursor.fetchall()
    conn.close()
    return [dict(row) for row in rows]
