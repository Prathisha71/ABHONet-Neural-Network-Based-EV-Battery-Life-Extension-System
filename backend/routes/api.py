import os
import pickle
from flask import Blueprint, request, jsonify
import numpy as np
import tensorflow as tf
from datetime import datetime

# Import database and ML helpers
from database.db import insert_log, get_history, get_latest_log, get_degradation_trend, get_latest_recommendations
from ml_engine.anomaly_detector import detect_anomalies
from ml_engine.recommendations import generate_recommendations

api_bp = Blueprint('api', __name__)

# Paths for models and scalers
MODEL_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'ml_engine', 'models')
SOC_MODEL_PATH = os.path.join(MODEL_DIR, 'soc_model.keras')
SOH_MODEL_PATH = os.path.join(MODEL_DIR, 'soh_model.keras')
SCALER_SOC_PATH = os.path.join(MODEL_DIR, 'scaler_soc.pkl')
SCALER_SOH_PATH = os.path.join(MODEL_DIR, 'scaler_soh.pkl')

# Global references for loaded models
soc_model = None
soh_model = None
scaler_soc = None
scaler_soh = None

def load_models_lazy():
    global soc_model, soh_model, scaler_soc, scaler_soh
    if soc_model is None:
        try:
            print("Loading machine learning models...")
            # Disable TF warning outputs
            os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
            soc_model = tf.keras.models.load_model(SOC_MODEL_PATH)
            soh_model = tf.keras.models.load_model(SOH_MODEL_PATH)
            
            with open(SCALER_SOC_PATH, 'rb') as f:
                scaler_soc = pickle.load(f)
            with open(SCALER_SOH_PATH, 'rb') as f:
                scaler_soh = pickle.load(f)
            print("Models loaded successfully.")
        except Exception as e:
            print(f"Error loading models: {e}")

@api_bp.route('/predict', methods=['POST'])
def predict():
    """
    Predict State of Charge (SoC) and State of Health (SoH) based on input telemetry.
    """
    load_models_lazy()
    
    data = request.get_json() or {}
    voltage = float(data.get('voltage', 3.7))
    current = float(data.get('current', -1.5))
    temperature = float(data.get('temperature', 25.0))
    cycle = int(data.get('cycle', 1))

    if scaler_soc is None or scaler_soh is None:
        # Fallback to analytical formulas if model fails to load
        soc_pred = max(0.0, min(1.0, (voltage - 3.0) / 1.2))
        soh_pred = max(0.0, min(1.0, 1.0 - (cycle * 0.001)))
    else:
        try:
            # Predict SoC
            soc_input = scaler_soc.transform([[voltage, current, temperature]])
            soc_pred = float(soc_model.predict(soc_input, verbose=0)[0][0])
            soc_pred = max(0.0, min(1.0, soc_pred))
            
            # Predict SoH
            soh_input = scaler_soh.transform([[cycle, voltage, temperature, current]])
            soh_pred = float(soh_model.predict(soh_input, verbose=0)[0][0])
            soh_pred = max(0.0, min(1.0, soh_pred))
        except Exception as e:
            print(f"Prediction error: {e}")
            soc_pred = max(0.0, min(1.0, (voltage - 3.0) / 1.2))
            soh_pred = max(0.0, min(1.0, 1.0 - (cycle * 0.001)))

    # Run anomaly detection
    recent_history = get_history(limit=5)
    anomaly_res = detect_anomalies(voltage, current, temperature, cycle, history=recent_history)
    
    # Generate recommendations
    recs = generate_recommendations(soh_pred, soc_pred, temperature, anomaly_res['risk_level'], anomaly_res['anomalies_detected'])
    
    # Log to SQLite Database
    log_id = insert_log(
        voltage=voltage,
        current=current,
        temperature=temperature,
        cycle=cycle,
        soh=soh_pred,
        soc=soc_pred,
        risk_level=anomaly_res['risk_level'],
        severity_score=anomaly_res['severity_score']
    )
    
    return jsonify({
        'id': log_id,
        'soc': soc_pred,
        'soh': soh_pred,
        'risk_level': anomaly_res['risk_level'],
        'severity_score': anomaly_res['severity_score'],
        'alerts': anomaly_res['alerts'],
        'recommendations': recs
    })

@api_bp.route('/analyze-battery', methods=['POST'])
def analyze_battery():
    """
    Detailed diagnostic test and thermal stress report.
    """
    return predict() # Analysis is a super-set of prediction

@api_bp.route('/dashboard-stats', methods=['GET'])
def get_dashboard_stats():
    """
    Fetch comprehensive high-level stats for the React dashboard.
    """
    history = get_history(limit=10)
    latest = get_latest_log()
    
    if not latest:
        return jsonify({"error": "No battery logs found."}), 400

    # Calculate overall stats
    all_logs = get_history(limit=100)
    avg_temp = np.mean([log['temperature'] for log in all_logs]) if all_logs else 25.0
    max_temp = np.max([log['temperature'] for log in all_logs]) if all_logs else 25.0
    
    # SOH degradation over time
    soh_degradation = 1.0 - latest['soh']
    
    # RUL calculation: Cycle life drops to 70% SOH.
    # Predict cycle at which SOH reaches 0.70 based on current drop rate
    current_cycle = latest['cycle']
    current_soh = latest['soh']
    if current_cycle > 1 and current_soh < 1.0:
        degradation_per_cycle = (1.0 - current_soh) / current_cycle
        cycles_left = max(0, int((current_soh - 0.70) / degradation_per_cycle))
    else:
        cycles_left = 500 # Default fallback
        
    return jsonify({
        'latest_telemetry': {
            'voltage': latest['voltage'],
            'current': latest['current'],
            'temperature': latest['temperature'],
            'cycle': latest['cycle'],
            'timestamp': latest['timestamp']
        },
        'health_metrics': {
            'soc': latest['soc'],
            'soh': latest['soh'],
            'rul_cycles': cycles_left,
            'soh_loss_pct': round(soh_degradation * 100, 2),
            'risk_level': latest['risk_level'],
            'severity_score': latest['severity_score']
        },
        'thermal_analysis': {
            'avg_temp': round(avg_temp, 2),
            'max_temp': round(max_temp, 2),
            'thermal_status': 'Nominal' if avg_temp < 35.0 else ('Moderate Stress' if avg_temp < 45.0 else 'High Stress')
        },
        'recent_activity': history[:5]
    })

@api_bp.route('/degradation-forecast', methods=['GET'])
def get_degradation_forecast():
    """
    Generates battery SOH forecast for the next 50 cycles using exponential trend projection.
    """
    trend = get_degradation_trend()
    
    if not trend:
        # Default forecast if no history exists
        trend = [{'cycle': i, 'avg_soh': 0.99 - (i * 0.001)} for i in range(1, 10)]
        
    # Extrapolate next 50 cycles
    last_cycle = trend[-1]['cycle']
    last_soh = trend[-1]['avg_soh']
    
    # Calculate fit
    cycles = [t['cycle'] for t in trend]
    sohs = [t['avg_soh'] for t in trend]
    
    if len(cycles) > 1:
        slope, intercept = np.polyfit(cycles, sohs, 1)
    else:
        slope, intercept = -0.0008, 0.98
        
    forecast = []
    # Add historical trend
    for t in trend:
        forecast.append({
            'cycle': t['cycle'],
            'soh': round(t['avg_soh'], 4),
            'type': 'historical'
        })
        
    # Project future cycles
    for i in range(1, 51):
        future_cycle = last_cycle + i
        projected_soh = max(0.5, slope * future_cycle + intercept)
        forecast.append({
            'cycle': future_cycle,
            'soh': round(projected_soh, 4),
            'type': 'projected'
        })
        
    # Calculate failure probability (SOH < 70%)
    failure_probability = max(0.0, min(1.0, (0.75 - last_soh) / 0.05)) if last_soh < 0.75 else 0.0
    
    return jsonify({
        'forecast': forecast,
        'trend_slope': float(slope),
        'failure_probability': round(failure_probability * 100, 1),
        'eol_cycle': int((0.70 - intercept) / slope) if slope < 0 else 1000
    })

@api_bp.route('/anomaly-report', methods=['GET'])
def get_anomaly_report():
    """
    Summary analysis of battery health risks and abnormal events.
    """
    history = get_history(limit=50)
    anomalies = []
    
    for log in history:
        if log['risk_level'] != 'Stable':
            anomalies.append({
                'timestamp': log['timestamp'],
                'voltage': log['voltage'],
                'temperature': log['temperature'],
                'risk_level': log['risk_level'],
                'severity_score': log['severity_score'],
                'cycle': log['cycle']
            })
            
    # Calculate risk statistics
    warnings = sum(1 for log in history if log['risk_level'] == 'Warning')
    criticals = sum(1 for log in history if log['risk_level'] == 'Critical')
    
    return jsonify({
        'total_anomalies_logged': len(anomalies),
        'warnings_count': warnings,
        'criticals_count': criticals,
        'anomalies_list': anomalies[:10],
        'status_summary': 'Stable' if criticals == 0 and warnings < 5 else ('Warning' if criticals == 0 else 'Critical')
    })

@api_bp.route('/history', methods=['GET'])
def get_history_api():
    """
    Return all logs.
    """
    limit = request.args.get('limit', 100, type=int)
    history = get_history(limit=limit)
    return jsonify(history)

@api_bp.route('/recommendations', methods=['GET'])
def get_recommendations_api():
    """
    Return latest AI battery management tips.
    """
    recs = get_latest_recommendations(limit=5)
    if not recs:
        # Generate safe defaults if table is empty
        latest = get_latest_log()
        if latest:
            recs = generate_recommendations(latest['soh'], latest['soc'], latest['temperature'], latest['risk_level'])
        else:
            recs = generate_recommendations(0.95, 0.80, 25.0, 'Stable')
            
    return jsonify(recs)
