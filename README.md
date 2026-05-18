# ABHONet – Neural Network-Based EV Battery Life Extension System

ABHONet is a production-ready, full-stack AI-powered Electric Vehicle (EV) battery monitoring and predictive analytics platform. It predicts battery State of Health (SoH), State of Charge (SoC), forecasts long-term degradation curves, estimates Remaining Useful Life (RUL) in cycles, detects thermal instability and electrical anomalies, and produces intelligent charging, cooling, and maintenance recommendations.

The system features a **futuristic dark-mode React frontend** styled with **Tailwind CSS v4** and **Recharts**, connected to a **Python Flask REST API** backed by **TensorFlow Keras neural networks** and an **SQLite** historical telemetry database.

---

## 🚀 Key Features

1. **Real-time Telemetry Dashboard**: High-fidelity dynamic gauges for SoC/SoH, real-time pack temperature and current load index, and responsive AreaCharts plotting charge & thermal profiles.
2. **AI Prediction Engine**: An interactive diagnostics terminal with sliders allowing engineers to execute live multi-variable neural network predictions.
3. **Diagnostics Lab**: Advanced cell stress factor decomposition plotting thermal stress, Joule heating, C-rate load, and Depth of Discharge (DoD) contributions.
4. **Degradation Forecasting**: Interactive trend lines comparing historical health logs against future projected aging curves over the next 50 cycles.
5. **Historical Logs Repository**: A comprehensive grid display of all SQLite-logged telemetry with search filtering and custom CSV export tool.

---

## 🛠️ Tech Stack

### Frontend
- **Framework**: React.js (Vite template)
- **Styling**: Tailwind CSS v4, Framer Motion (animations)
- **Data Visualization**: Recharts (gradient AreaCharts, BarCharts, LineCharts), Custom SVG radial gauges
- **HTTP Client**: Axios
- **Icons**: Lucide React

### Backend
- **Core**: Python Flask, Flask-CORS
- **Deep Learning**: TensorFlow / Keras (dense sequential networks)
- **Data Ingestion & Modeling**: Pandas, NumPy, Scikit-learn, Scipy
- **Database**: SQLite3

---

## 📂 Project Structure

```text
Abho-net/
├── backend/
│   ├── app.py                     # Flask backend entry point
│   ├── requirements.txt           # Python dependencies
│   ├── data/
│   │   └── preprocessed_battery_data.csv # Compiled ML-ready dataset
│   ├── data_pipeline/
│   │   ├── download_dataset.py    # NASA battery dataset downloader
│   │   └── preprocess.py          # Data ingestion & synthetic fallback generator
│   ├── database/
│   │   ├── abhonet.db             # Active SQLite database
│   │   ├── db.py                  # Database connection & transaction utility
│   │   └── db_setup.py            # SQLite schema initialization & database seeding
│   ├── ml_engine/
│   │   ├── train.py               # Keras DNN model training script
│   │   ├── anomaly_detector.py    # Multi-variable cell anomaly classification
│   │   ├── recommendations.py     # AI recommendations rules engine
│   │   └── models/                # Compiled TF neural networks and scalers
│   │       ├── soc_model.keras
│   │       ├── soh_model.keras
│   │       ├── scaler_soc.pkl
│   │       └── scaler_soh.pkl
│   └── routes/
│       └── api.py                 # Flask REST API Blueprints
└── frontend/
    ├── index.html                 # App layout & SEO variables
    ├── package.json               # Frontend dependencies
    ├── vite.config.js             # Vite development server settings
    └── src/
        ├── main.jsx               # React entry mount
        ├── App.jsx                # Global router and page layout
        ├── index.css              # Custom Tailwind CSS v4 variables & gradients
        ├── components/
        │   ├── Sidebar.jsx        # Glassmorphic sidebar navigation
        │   ├── GlassCard.jsx      # Reusable styled premium cards
        │   └── GaugeChart.jsx     # Glowing interactive SVG radial gauges
        └── pages/
            ├── Dashboard.jsx      # Telemetry Dashboard
            ├── BatteryAnalysis.jsx# AI Prediction Terminal
            ├── Diagnostics.jsx    # Diagnostics & stress decomposition lab
            ├── Forecast.jsx       # Degradation Curve Forecaster
            └── History.jsx        # Data grid & CSV telemetry exporter
```

---

## 🔧 Installation & Local Setup

Ensure you have **Python 3.10+** and **Node.js 18+** installed.

### 1. Set Up the Python Backend

1. Navigate to the backend directory:
   ```bash
   cd backend
   ```
2. Create and activate a Python virtual environment:
   ```bash
   # On Windows (PowerShell)
   python -m venv venv
   .\venv\Scripts\Activate.ps1
   
   # On macOS/Linux
   python3 -m venv venv
   source venv/bin/activate
   ```
3. Install all deep learning and API dependencies:
   ```bash
   pip install -r requirements.txt
   ```
4. Initialize the SQLite database and seed historical logs:
   ```bash
   python database/db_setup.py
   ```
5. Preprocess the dataset and train the TensorFlow models:
   ```bash
   python ml_engine/train.py
   ```
   *(This will run preprocessing and fit two neural networks for SoC and SoH, saving metrics & model states).*
6. Launch the Flask API server:
   ```bash
   python app.py
   ```
   The backend API will run on `http://127.0.0.1:5000`.

### 2. Set Up the React Frontend

1. Navigate to the frontend directory:
   ```bash
   cd ../frontend
   ```
2. Install all frontend UI, animation, and charting packages:
   ```bash
   npm install
   ```
3. Spin up the Vite local development server:
   ```bash
   npm run dev
   ```
   Open `http://localhost:5173/` in your web browser to explore **ABHONet**!

---

## 📡 REST API Documentation

### 1. Predict Battery SoC & SoH
- **Endpoint**: `POST /api/predict`
- **Request Body**:
  ```json
  {
    "voltage": 3.95,
    "current": -1.5,
    "temperature": 45.0,
    "cycle": 120
  }
  ```
- **Response**:
  ```json
  {
    "id": 101,
    "soc": 0.885,
    "soh": 0.902,
    "risk_level": "Warning",
    "severity_score": 20.0,
    "alerts": ["WARNING: Elevated thermal stress. Temperature exceeds 45°C."],
    "recommendations": [
      {
        "title": "Moderate Cooling Fan Optimization",
        "category": "cooling",
        "priority": "medium",
        "description": "Battery temperature is 45.0°C. Increasing active cooling fan speed..."
      }
    ]
  }
  ```

### 2. Fetch Dashboard Statistics
- **Endpoint**: `GET /api/dashboard-stats`
- **Response**: Returns latest telemetry values, active health indexes, average thermal profile, and recent activity sequences.

### 3. Fetch SOH Degradation Forecast
- **Endpoint**: `GET /api/degradation-forecast`
- **Response**: Returns exponential curve coordinates mapping historical logs vs projected next 50 cycles of SOH decay, failure probability, and estimated EOL cycle.

### 4. Fetch Diagnostic Anomaly Report
- **Endpoint**: `GET /api/anomaly-report`
- **Response**: Returns a detailed log of all critical or warned logs, summary counts, and global battery hazard safety index.
