
"""
test_predictions.py
Test the three selected trained ML models
for the AI Sleep Pattern Analysis System.
"""

import json
import math
import joblib
import pandas as pd

from pathlib import Path


# Get the main project folder
BASE_DIR = Path(__file__).resolve().parent

MODEL_DIR = BASE_DIR / "trained_models"


# --------------------------------------------------
# STEP 1: Load the three trained ML models
# --------------------------------------------------

def load_model(model_name):

    model_path = MODEL_DIR / f"{model_name}.joblib"
    metadata_path = MODEL_DIR / f"{model_name}_metadata.json"

    # Check whether both files exist
    if not model_path.exists():
        raise FileNotFoundError(f"Model not found: {model_path}")

    if not metadata_path.exists():
        raise FileNotFoundError(f"Metadata not found: {metadata_path}")

    # Load the trained model and its metadata
    model = joblib.load(model_path)

    with open(metadata_path, "r", encoding="utf-8") as file:
        metadata = json.load(file)

    print(f"Loaded model: {model_name}")

    return model, metadata


# --------------------------------------------------
# STEP 2: Convert clock times into numerical features
# --------------------------------------------------

def calculate_time_features(time_string):

    # Convert time into minutes
    hours, minutes = map(int, time_string.split(":"))

    total_minutes = hours * 60 + minutes

    # Convert time into cyclic numerical values
    angle = 2 * math.pi * total_minutes / 1440

    return math.sin(angle), math.cos(angle)


# --------------------------------------------------
# STEP 3: Prepare sample sleep input data
# --------------------------------------------------

def prepare_sample_data():

    # Sample sleep information
    sample_data = {
        "Total_Sleep_Duration_Min": 450,
        "Time_In_Bed_Min": 480,
        "Sleep_Onset_Latency_Min": 15,
        "Wake_After_Sleep_Onset_Min": 20,
        "Sleep_Efficiency_Percent": 93.75,
        "Sleep_Cycle_Count": 5,
        "Awakenings_Count": 2,

        "Age": 22,
        "Gender": "Male",
        "Occupation": "Student",
        "BMI": 22.5,

        "REM_Duration_Min": 100,
        "REM_Percentage": 22.2,
        "REM_Latency_Min": 80,

        "Deep_Sleep_Duration_Min": 90,
        "Deep_Sleep_Percentage": 20,

        "Light_Sleep_Duration_Min": 260,
        "Light_Sleep_Percentage": 57.8,

        "Average_Heart_Rate_BPM": 64,
        "Resting_Heart_Rate_BPM": 60,
        "Average_HRV_ms": 55,
        "Average_Respiratory_Rate": 14,
        "Blood_Oxygen_SpO2_Percent": 98,
        "Skin_Temperature_Deviation_C": 0.1,

        "Daily_Screen_Time_Hours": 6,
        "Screen_Time_Before_Bed_Min": 30,
        "Caffeine_Intake_Mg": 100,
        "Exercise_Duration_Min": 40,
        "Stress_Level": 3,
        "Alcohol_Consumption": "Frequently",
        "Nap_Duration_Min": 0,

        "Sleep_Environment_Noise_dB": 30,
        "Sleep_Environment_Temperature_C": 22.0
    }

    # Convert the four clock times into sine and cosine features
    clock_times = {
        "Bedtime": "22:30",
        "Sleep_Onset_Time": "22:45",
        "Wake_Up_Time": "06:15",
        "Last_Caffeine_Time": "14:00"
    }

    for column, time_value in clock_times.items():

        sin_value, cos_value = calculate_time_features(time_value)

        sample_data[f"{column}_sin"] = sin_value
        sample_data[f"{column}_cos"] = cos_value

    return sample_data


# --------------------------------------------------
# STEP 4: Generate predictions using all three models
# --------------------------------------------------

def main():

    print("\n==========================================")
    print("       AI SLEEP PATTERN ANALYSIS")
    print("          PREDICTION TESTING")
    print("==========================================\n")

    # Load the three selected models
    quality_model, quality_meta = load_model(
        "sleep_quality_gradient_boosting_classifier"
    )

    risk_model, risk_meta = load_model(
        "sleep_risk_random_forest_classifier"
    )

    score_model, score_meta = load_model(
        "sleep_quality_gradient_boosting_regressor"
    )

    # Prepare sample input
    sample_data = prepare_sample_data()

    # Use the exact feature order expected by each model
    quality_input = pd.DataFrame(
        [sample_data],
        columns=quality_meta["raw_input_features"]
    )

    risk_input = pd.DataFrame(
        [sample_data],
        columns=risk_meta["raw_input_features"]
    )

    score_input = pd.DataFrame(
        [sample_data],
        columns=score_meta["raw_input_features"]
    )

    # Verify that all required inputs are available
    if quality_input.isnull().all(axis=1).iloc[0]:
        raise ValueError("Sleep quality input is empty.")

    if risk_input.isnull().all(axis=1).iloc[0]:
        raise ValueError("Sleep risk input is empty.")

    if score_input.isnull().all(axis=1).iloc[0]:
        raise ValueError("Sleep score input is empty.")

    # Generate predictions
    quality_prediction = quality_model.predict(quality_input)[0]

    risk_prediction = risk_model.predict(risk_input)[0]

    score_prediction = score_model.predict(score_input)[0]

    # Display results
    print("\n==========================================")
    print("             PREDICTION RESULTS")
    print("==========================================")

    print(f"\nSleep Quality Category : {quality_prediction}")

    print(f"Sleep Health Risk      : {risk_prediction}")

    print(f"Sleep Quality Score    : {score_prediction:.2f}")

    print("\n==========================================")
    print("       PREDICTION TEST COMPLETED")
    print("==========================================")

    print("\nNote: Predictions are based on synthetic training data.")
    print("They are not medical diagnoses.")

import pandas as pd

# List of all project CSV files
files = [
    "user_profile.csv",
    "sleep_sessions.csv",
    "sleep_stages.csv",
    "physiological_data.csv",
    "lifestyle_environment.csv",
    "prediction_targets.csv"
]

# Check categorical columns in every CSV file
for file in files:

    df = pd.read_csv(file)

    print("\n==========================================")
    print("FILE:", file)
    print("==========================================")

    # Find columns containing text or categorical values
    categorical_columns = df.select_dtypes(
        include=["object", "category"]
    ).columns

    if len(categorical_columns) == 0:
        print("No categorical columns found.")

    # Display available values for each categorical column
    for column in categorical_columns:

        print(f"\nColumn: {column}")

        print("Available values:")
        print(df[column].value_counts(dropna=False))

        print("-" * 40)


# --------------------------------------------------
# STEP 5: Execute the program
# --------------------------------------------------

if __name__ == "__main__":
    main()
