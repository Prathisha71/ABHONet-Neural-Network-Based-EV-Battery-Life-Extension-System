import os
import numpy as np
import pandas as pd
from scipy.io import loadmat

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data')
EXTRACT_PATH = os.path.join(DATA_DIR, "nasa_battery")
PROCESSED_FILE = os.path.join(DATA_DIR, "preprocessed_battery_data.csv")

def extract_nasa_data():
    """
    Attempts to load and extract telemetry from the downloaded NASA battery files (e.g., B0005.mat).
    Returns a pandas DataFrame or None if parsing fails/files don't exist.
    """
    mat_files = []
    # Search for B0005.mat in extract path
    if os.path.exists(EXTRACT_PATH):
        for root, dirs, files in os.walk(EXTRACT_PATH):
            for file in files:
                if file.endswith('.mat') and ('B0005' in file or 'B0006' in file or 'B0007' in file):
                    mat_files.append(os.path.join(root, file))

    if not mat_files:
        print("No NASA .mat files found. Preprocessor will fall back to generating realistic simulation telemetry.")
        return None

    all_data = []
    print(f"Found {len(mat_files)} battery files. Extracting data...")

    for file_path in mat_files:
        try:
            filename = os.path.basename(file_path)
            battery_name = filename.split('.')[0]
            mat = loadmat(file_path)
            
            # The structure is usually mat['B0005'][0, 0]['cycle'][0]
            battery_data = mat[battery_name][0, 0]
            cycles = battery_data['cycle'][0]
            
            nominal_capacity = 2.0 # Rated capacity of B0005
            
            for idx, cycle in enumerate(cycles):
                cycle_type = cycle['type'][0]
                cycle_num = idx + 1
                
                # Check for discharge cycles which have Capacity measurements
                if cycle_type == 'discharge':
                    data = cycle['data'][0, 0]
                    capacity = float(data['Capacity'][0, 0])
                    soh = capacity / nominal_capacity
                    
                    voltage_measured = data['Voltage_measured'][0]
                    current_measured = data['Current_measured'][0]
                    temp_measured = data['Temperature_measured'][0]
                    time = data['Time'][0]
                    
                    # Subsample to keep the dataset size manageable (e.g. 20 points per cycle)
                    step = max(1, len(time) // 20)
                    for i in range(0, len(time), step):
                        # Approximate SoC during discharge
                        # SoC starts at 100% and drops as a function of discharge time/voltage
                        elapsed = time[i]
                        total_duration = time[-1]
                        soc = max(0.0, 1.0 - (elapsed / total_duration))
                        
                        all_data.append({
                            'battery': battery_name,
                            'cycle': cycle_num,
                            'time_sec': time[i],
                            'voltage': voltage_measured[i],
                            'current': current_measured[i],
                            'temperature': temp_measured[i],
                            'capacity': capacity,
                            'soh': soh,
                            'soc': soc
                        })
        except Exception as e:
            print(f"Error parsing file {file_path}: {e}")
            continue

    if len(all_data) > 0:
        df = pd.DataFrame(all_data)
        print(f"Successfully extracted {len(df)} telemetry rows from NASA dataset.")
        return df
    return None

def generate_realistic_telemetry():
    """
    Generates a highly realistic battery telemetry dataset matching the characteristics
    of NASA's Lithium-Ion battery degradation experiments.
    """
    print("Generating highly realistic battery telemetry dataset...")
    np.random.seed(42)
    
    records = []
    # Simulate 3 batteries
    batteries = ['B0005', 'B0006', 'B0007']
    
    for battery in batteries:
        # 150 cycles of degradation
        num_cycles = 150
        
        # Initial capacity of 2.0 Ah, drops to ~1.3 Ah with some noise and cycle-dependent degradation
        # B0005 degrades slower, B0006 faster
        degradation_rate = 0.0035 if battery == 'B0005' else (0.0045 if battery == 'B0006' else 0.0038)
        
        for cycle in range(1, num_cycles + 1):
            # Degradation model with some non-linear accelerated aging towards the end
            cap_loss = degradation_rate * cycle + 0.000015 * (cycle ** 2)
            capacity = max(1.1, 2.0 - cap_loss + np.random.normal(0, 0.015))
            soh = capacity / 2.0
            
            # Simulate a single discharge cycle
            # 20 steps from fully charged to discharged
            duration = 3600 + np.random.normal(0, 100) # ~1 hour
            
            for step in range(21):
                t = (step / 20.0) * duration
                soc = 1.0 - (step / 20.0)
                
                # Voltage curve: starts at 4.2V, flat plateau, drops quickly below 3.5V
                # Drop rate is slightly higher as internal resistance increases with cycle
                ir = 0.05 + 0.0005 * cycle # Internal resistance increases
                voltage = 4.2 - (0.5 * (1 - soc)**0.5) - (2.0 * ir) + np.random.normal(0, 0.005)
                voltage = max(2.7, min(4.2, voltage))
                
                # Temperature curve: starts ambient (24C), rises due to Joule heating, especially at high cycles
                base_temp = 24.0
                heating_coeff = 0.05 + 0.0015 * cycle
                temp = base_temp + heating_coeff * (step) + np.random.normal(0, 0.1)
                
                # Current: negative during discharge (~ -2.0 A)
                current = -2.0 + np.random.normal(0, 0.02)
                
                records.append({
                    'battery': battery,
                    'cycle': cycle,
                    'time_sec': t,
                    'voltage': voltage,
                    'current': current,
                    'temperature': temp,
                    'capacity': capacity,
                    'soh': soh,
                    'soc': soc
                })
                
    df = pd.DataFrame(records)
    return df

def preprocess_and_save():
    if not os.path.exists(DATA_DIR):
        os.makedirs(DATA_DIR)
        
    df = extract_nasa_data()
    
    if df is None:
        df = generate_realistic_telemetry()
        
    # Standardize/Clean
    # Handle missing/nan if any
    df = df.dropna()
    
    # Save to CSV
    df.to_csv(PROCESSED_FILE, index=False)
    print(f"Preprocessed dataset saved to {PROCESSED_FILE}")
    return df

if __name__ == "__main__":
    preprocess_and_save()
