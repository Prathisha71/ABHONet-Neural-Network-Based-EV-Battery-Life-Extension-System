import os
import requests
import zipfile

DATA_DIR = os.path.join(os.path.dirname(os.path.dirname(__file__)), 'data')
NASA_BATTERY_URL = "https://ti.arc.nasa.gov/m/project/prognostic-repository/BatteryAgingARC-FY08Q4.zip"
ZIP_PATH = os.path.join(DATA_DIR, "BatteryAgingARC-FY08Q4.zip")
EXTRACT_PATH = os.path.join(DATA_DIR, "nasa_battery")

def download_dataset():
    if not os.path.exists(DATA_DIR):
        os.makedirs(DATA_DIR)

    if not os.path.exists(ZIP_PATH):
        print(f"Downloading dataset from {NASA_BATTERY_URL}...")
        response = requests.get(NASA_BATTERY_URL, stream=True)
        if response.status_code == 200:
            with open(ZIP_PATH, 'wb') as f:
                for chunk in response.iter_content(chunk_size=8192):
                    f.write(chunk)
            print("Download complete.")
        else:
            print(f"Failed to download. Status code: {response.status_code}")
            return
    else:
        print("Dataset ZIP already exists.")

    if not os.path.exists(EXTRACT_PATH):
        print("Extracting dataset...")
        with zipfile.ZipFile(ZIP_PATH, 'r') as zip_ref:
            zip_ref.extractall(EXTRACT_PATH)
        print("Extraction complete.")
    else:
        print("Dataset already extracted.")

if __name__ == "__main__":
    download_dataset()
