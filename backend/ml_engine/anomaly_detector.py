import numpy as np

def detect_anomalies(voltage, current, temperature, cycle, capacity=None, history=None):
    """
    Analyzes instantaneous battery telemetry and historical data to detect anomalies.
    Returns:
        dict: {
            'risk_level': 'Stable' | 'Warning' | 'Critical',
            'severity_score': float (0.0 to 100.0),
            'alerts': list of strings,
            'anomalies_detected': list of strings
        }
    """
    alerts = []
    anomalies_detected = []
    severity_score = 0.0

    # 1. Thermal Instability Checks
    if temperature > 55.0:
        alerts.append("CRITICAL: Extreme thermal runway risk. Temperature exceeds safety limit of 55°C.")
        anomalies_detected.append("extreme_thermal")
        severity_score += 45.0
    elif temperature > 45.0:
        alerts.append("WARNING: Elevated thermal stress. Temperature exceeds 45°C.")
        anomalies_detected.append("thermal_stress")
        severity_score += 20.0
    elif temperature < 0.0:
        alerts.append("WARNING: Sub-zero temperature operation. Risk of lithium plating during charge.")
        anomalies_detected.append("low_temperature")
        severity_score += 15.0

    # 2. Voltage Anomalies (Overcharge and Over-discharge)
    if voltage > 4.25:
        alerts.append("CRITICAL: Cell overvoltage detected (>4.25V). Overcharge hazard.")
        anomalies_detected.append("overvoltage")
        severity_score += 40.0
    elif voltage < 2.5:
        alerts.append("CRITICAL: Deep discharge detected (<2.5V). Risk of permanent copper shunts.")
        anomalies_detected.append("undervoltage")
        severity_score += 35.0

    # 3. Current Anomalies (Overcurrent / Short Circuit / Abnormal charging)
    if current > 3.0:
        alerts.append("WARNING: High discharge current detected. Potential external short or overload.")
        anomalies_detected.append("overcurrent_discharge")
        severity_score += 25.0
    elif current < -3.0:
        alerts.append("WARNING: Rapid charging current detected. Cell may degrade rapidly.")
        anomalies_detected.append("overcurrent_charge")
        severity_score += 20.0

    # 4. Check history-based anomalies (e.g., sudden changes, temperature rates of change)
    if history is not None and len(history) > 0:
        prev_voltage = history[-1].get('voltage')
        prev_temp = history[-1].get('temperature')
        
        # Sudden voltage drop / spike
        if prev_voltage is not None:
            voltage_diff = abs(voltage - prev_voltage)
            if voltage_diff > 0.4:
                alerts.append(f"WARNING: Sudden voltage fluctuation of {voltage_diff:.2f}V detected.")
                anomalies_detected.append("voltage_spike")
                severity_score += 15.0
                
        # Thermal rise rate
        if prev_temp is not None:
            temp_diff = temperature - prev_temp
            # Assuming short time intervals (e.g., seconds/minutes)
            if temp_diff > 3.0:
                alerts.append(f"CRITICAL: Extreme thermal rate of rise (+{temp_diff:.1f}°C) detected!")
                anomalies_detected.append("thermal_runaway_speed")
                severity_score += 30.0

    # Cap severity score at 100
    severity_score = min(100.0, severity_score)

    # Determine risk level
    if severity_score >= 50.0:
        risk_level = "Critical"
    elif severity_score >= 15.0:
        risk_level = "Warning"
    else:
        risk_level = "Stable"

    # Default alert if stable
    if not alerts:
        alerts.append("System operational. Battery telemetry is within normal safety thresholds.")

    return {
        'risk_level': risk_level,
        'severity_score': round(severity_score, 1),
        'alerts': alerts,
        'anomalies_detected': anomalies_detected
    }
