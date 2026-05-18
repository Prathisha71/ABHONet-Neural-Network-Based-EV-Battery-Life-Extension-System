import os
import pickle
import numpy as np
import pandas as pd
from sklearn.model_selection import train_test_split
from sklearn.preprocessing import StandardScaler
from sklearn.metrics import mean_absolute_error, mean_squared_error, r2_score

# Disable TensorFlow warnings for cleaner execution
os.environ['TF_CPP_MIN_LOG_LEVEL'] = '3'
import tensorflow as tf
from tensorflow.keras.models import Sequential
from tensorflow.keras.layers import Dense, Dropout, Input

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data')
MODEL_DIR = os.path.join(os.path.dirname(__file__), 'models')
PROCESSED_FILE = os.path.join(DATA_DIR, "preprocessed_battery_data.csv")

def ensure_dirs():
    if not os.path.exists(MODEL_DIR):
        os.makedirs(MODEL_DIR)

def build_soc_model(input_dim):
    model = Sequential([
        Input(shape=(input_dim,)),
        Dense(64, activation='relu'),
        Dropout(0.1),
        Dense(32, activation='relu'),
        Dense(1, activation='linear')
    ])
    model.compile(optimizer='adam', loss='mse', metrics=['mae'])
    return model

def build_soh_model(input_dim):
    model = Sequential([
        Input(shape=(input_dim,)),
        Dense(64, activation='relu'),
        Dropout(0.1),
        Dense(32, activation='relu'),
        Dense(1, activation='linear')
    ])
    model.compile(optimizer='adam', loss='mse', metrics=['mae'])
    return model

def train_models():
    ensure_dirs()
    
    if not os.path.exists(PROCESSED_FILE):
        print("Preprocessed data not found. Running preprocessor...")
        from data_pipeline.preprocess import preprocess_and_save
        df = preprocess_and_save()
    else:
        df = pd.read_csv(PROCESSED_FILE)
        
    print(f"Loaded {len(df)} rows of preprocessed data for model training.")
    
    # ------------------ SoC MODEL TRAINING ------------------
    print("\n--- Training State of Charge (SoC) Model ---")
    X_soc = df[['voltage', 'current', 'temperature']].values
    y_soc = df['soc'].values
    
    X_soc_train, X_soc_test, y_soc_train, y_soc_test = train_test_split(X_soc, y_soc, test_size=0.2, random_state=42)
    
    scaler_soc = StandardScaler()
    X_soc_train_scaled = scaler_soc.fit_transform(X_soc_train)
    X_soc_test_scaled = scaler_soc.transform(X_soc_test)
    
    # Save the scaler
    with open(os.path.join(MODEL_DIR, 'scaler_soc.pkl'), 'wb') as f:
        pickle.dump(scaler_soc, f)
        
    soc_model = build_soc_model(X_soc.shape[1])
    
    # Train
    soc_model.fit(
        X_soc_train_scaled, y_soc_train,
        epochs=15,
        batch_size=128,
        validation_split=0.1,
        verbose=1
    )
    
    # Evaluate
    soc_preds = soc_model.predict(X_soc_test_scaled).flatten()
    mae_soc = mean_absolute_error(y_soc_test, soc_preds)
    rmse_soc = np.sqrt(mean_squared_error(y_soc_test, soc_preds))
    r2_soc = r2_score(y_soc_test, soc_preds)
    
    print(f"SoC Model Evaluation:")
    print(f" - MAE:  {mae_soc:.4f}")
    print(f" - RMSE: {rmse_soc:.4f}")
    print(f" - R2:   {r2_soc:.4f}")
    
    soc_model.save(os.path.join(MODEL_DIR, 'soc_model.keras'))
    print("Saved SoC model.")
    
    # ------------------ SoH MODEL TRAINING ------------------
    print("\n--- Training State of Health (SoH) Model ---")
    X_soh = df[['cycle', 'voltage', 'temperature', 'current']].values
    y_soh = df['soh'].values
    
    X_soh_train, X_soh_test, y_soh_train, y_soh_test = train_test_split(X_soh, y_soh, test_size=0.2, random_state=42)
    
    scaler_soh = StandardScaler()
    X_soh_train_scaled = scaler_soh.fit_transform(X_soh_train)
    X_soh_test_scaled = scaler_soh.transform(X_soh_test)
    
    # Save the scaler
    with open(os.path.join(MODEL_DIR, 'scaler_soh.pkl'), 'wb') as f:
        pickle.dump(scaler_soh, f)
        
    soh_model = build_soh_model(X_soh.shape[1])
    
    # Train
    soh_model.fit(
        X_soh_train_scaled, y_soh_train,
        epochs=15,
        batch_size=128,
        validation_split=0.1,
        verbose=1
    )
    
    # Evaluate
    soh_preds = soh_model.predict(X_soh_test_scaled).flatten()
    mae_soh = mean_absolute_error(y_soh_test, soh_preds)
    rmse_soh = np.sqrt(mean_squared_error(y_soh_test, soh_preds))
    r2_soh = r2_score(y_soh_test, soh_preds)
    
    print(f"SoH Model Evaluation:")
    print(f" - MAE:  {mae_soh:.4f}")
    print(f" - RMSE: {rmse_soh:.4f}")
    print(f" - R2:   {r2_soh:.4f}")
    
    soh_model.save(os.path.join(MODEL_DIR, 'soh_model.keras'))
    print("Saved SoH model.")
    
    # Write a small config to record the metrics
    metrics = {
        'soc': {'mae': float(mae_soc), 'rmse': float(rmse_soc), 'r2': float(r2_soc)},
        'soh': {'mae': float(mae_soh), 'rmse': float(rmse_soh), 'r2': float(r2_soh)}
    }
    with open(os.path.join(MODEL_DIR, 'metrics.pkl'), 'wb') as f:
        pickle.dump(metrics, f)
        
    print("\nAll models trained and exported successfully!")

if __name__ == "__main__":
    train_models()
