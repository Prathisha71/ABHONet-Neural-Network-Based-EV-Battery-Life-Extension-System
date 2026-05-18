from flask import Flask
from flask_cors import CORS
import os

from routes.api import api_bp
from database.db_setup import init_db

app = Flask(__name__)
CORS(app, resources={r"/api/*": {"origins": "*"}}) # Enable CORS for frontend requests

# Initialize SQLite database and seed historical records
init_db()

# Register Blueprints
app.register_blueprint(api_bp, url_prefix='/api')

@app.route('/')
def home():
    return {
        "status": "online",
        "service": "ABHONet EV Battery Intelligence Platform API Server",
        "endpoints": [
            "/api/predict (POST)",
            "/api/analyze-battery (POST)",
            "/api/dashboard-stats (GET)",
            "/api/degradation-forecast (GET)",
            "/api/anomaly-report (GET)",
            "/api/history (GET)",
            "/api/recommendations (GET)"
        ]
    }

if __name__ == '__main__':
    # Bind to all interfaces, port 5000
    app.run(debug=True, host='0.0.0.0', port=5000)
