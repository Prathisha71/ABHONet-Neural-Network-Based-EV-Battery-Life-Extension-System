def generate_recommendations(soh, soc, temperature, risk_level, anomalies=None):
    """
    Generates intelligent AI battery recommendations based on current state.
    """
    if anomalies is None:
        anomalies = []
        
    recommendations = []

    # 1. Health-based Recommendations (SoH)
    if soh < 0.70:
        recommendations.append({
            'title': 'Critical Battery Replacement Required',
            'category': 'maintenance',
            'priority': 'high',
            'description': f'Battery State of Health is extremely low ({soh * 100:.1f}%). Capacity has degraded below the standard EV retirement threshold of 70%. Schedule a full battery pack replacement immediately.'
        })
    elif soh < 0.80:
        recommendations.append({
            'title': 'Battery Service Advisory',
            'category': 'maintenance',
            'priority': 'medium',
            'description': f'Battery State of Health is at {soh * 100:.1f}%. Cell matching and balancing are recommended to mitigate accelerated cell mismatch degradation.'
        })
    else:
        recommendations.append({
            'title': 'Normal Health Maintenance',
            'category': 'maintenance',
            'priority': 'low',
            'description': 'Keep doing regular shallow discharge cycles and avoid keeping the battery at 100% SoC for prolonged periods to maximize long-term health.'
        })

    # 2. Temperature-based Recommendations (Cooling & Thermal Stress)
    if temperature > 45.0 or 'thermal_stress' in anomalies or 'extreme_thermal' in anomalies:
        recommendations.append({
            'title': 'Activate Auxiliary Active Cooling',
            'category': 'cooling',
            'priority': 'high',
            'description': f'Battery temperature is critical ({temperature:.1f}°C). Force-activate maximum cooling loop, open active air intake vents, and restrict fast charging speed.'
        })
        recommendations.append({
            'title': 'Throttle Vehicle Power Output',
            'category': 'system',
            'priority': 'high',
            'description': 'Restrict peak current discharge (Eco Mode override) to minimize Joule heating (I²R losses) and thermal load on degraded cells.'
        })
    elif temperature > 35.0:
        recommendations.append({
            'title': 'Moderate Cooling Fan Optimization',
            'category': 'cooling',
            'priority': 'medium',
            'description': f'Battery temperature is {temperature:.1f}°C. Increasing active cooling fan speed to maintain optimal operating range (15°C to 35°C).'
        })
    elif temperature < 5.0 or 'low_temperature' in anomalies:
        recommendations.append({
            'title': 'Preheat Battery Pack',
            'category': 'cooling',
            'priority': 'medium',
            'description': f'Low temperature detected ({temperature:.1f}°C). Activate thermal preconditioning elements before initiating charging to avoid lithium plating.'
        })

    # 3. Charge-based Recommendations (SoC & Overcharge Avoidance)
    if soc > 0.95 or 'overvoltage' in anomalies:
        recommendations.append({
            'title': 'Restrict regenerative braking',
            'category': 'charging',
            'priority': 'medium',
            'description': 'State of Charge is high (>95%). Limit regenerative braking current to prevent overvoltage spikes on already fully charged cells.'
        })
        recommendations.append({
            'title': 'Terminate Charger Connection',
            'category': 'charging',
            'priority': 'high',
            'description': 'Cell voltage is at maximum limit. Stop active charging to prevent gas evolution and cathode degradation.'
        })
    elif soc < 0.10:
        recommendations.append({
            'title': 'Immediate Low Charge Protection',
            'category': 'charging',
            'priority': 'high',
            'description': f'State of Charge is critical ({soc * 100:.1f}%). Limit non-essential power draw, disable climate control, and route immediately to the nearest charging station.'
        })

    # 4. General Best Practice Recommendation
    if risk_level == 'Stable' and len(recommendations) < 2:
        recommendations.append({
            'title': 'Optimal Charging Window',
            'category': 'charging',
            'priority': 'low',
            'description': 'To maximize battery lifespan, charge between 20% and 80% SoC whenever possible. Avoid excessive DC fast charging sessions.'
        })

    return recommendations
