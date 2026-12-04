# Database Schema: Synthetic Sleep Dataset (Normalised)

This schema describes six linked tables created by splitting `sleep_health_dataset.csv`.
All records and values come from that file. No records were generated, and no values were changed.
The data are SYNTHETIC and are not clinical or medical data.

## Tables

| Table | Rows | Grain | Primary key | File |
|---|---|---|---|---|
| User_Profile | 500 | One row per individual | User_ID | `user_profile.csv` |
| Sleep_Sessions | 2000 | One row per individual per sleep session | Sleep_Session_ID | `sleep_sessions.csv` |
| Sleep_Stages | 2000 | One row per sleep session | Sleep_Session_ID | `sleep_stages.csv` |
| Physiological_Data | 2000 | One row per sleep session | Sleep_Session_ID | `physiological_data.csv` |
| Lifestyle_Environment | 2000 | One row per sleep session | Sleep_Session_ID | `lifestyle_environment.csv` |
| Prediction_Targets | 2000 | One row per sleep session | Sleep_Session_ID | `prediction_targets.csv` |

## Relationships

| Parent (primary key) | Child (foreign key) | Cardinality |
|---|---|---|
| User_Profile.User_ID | Sleep_Sessions.User_ID | 1 : many (one person, many nights) |
| Sleep_Sessions.Sleep_Session_ID (with User_ID, Date) | Sleep_Stages (Sleep_Session_ID, User_ID, Date) | 1 : 1 (one row per session) |
| Sleep_Sessions.Sleep_Session_ID (with User_ID, Date) | Physiological_Data (Sleep_Session_ID, User_ID, Date) | 1 : 1 (one row per session) |
| Sleep_Sessions.Sleep_Session_ID (with User_ID, Date) | Lifestyle_Environment (Sleep_Session_ID, User_ID, Date) | 1 : 1 (one row per session) |
| Sleep_Sessions.Sleep_Session_ID (with User_ID, Date) | Prediction_Targets (Sleep_Session_ID, User_ID, Date) | 1 : 1 (one row per session) |

Each child carries `User_ID` and `Date` as well as `Sleep_Session_ID`. A composite foreign key ties all three to the session, so a child row can only point at a session with the same person and date.

## Column reference

### User_Profile

| Column | SQL type | Key | Source | Description | Unit |
|---|---|---|---|---|---|
| User_ID | VARCHAR(10) | PK | User_ID | Synthetic pseudonymous individual identifier | text |
| Age | SMALLINT | - | Age | Age of the individual | years |
| Gender | VARCHAR(20) | - | Gender | Self-reported gender category (synthetic) | category |
| Occupation | VARCHAR(80) | - | Occupation | Occupation category | category |
| BMI | DECIMAL(4,1) | - | BMI | Body mass index | kg/m2 |

### Sleep_Sessions

| Column | SQL type | Key | Source | Description | Unit |
|---|---|---|---|---|---|
| Sleep_Session_ID | VARCHAR(10) | PK | (none) | Surrogate primary key generated from source row order (SS0001 = first source record) | - |
| User_ID | VARCHAR(10) | FK | User_ID | Synthetic pseudonymous individual identifier | text |
| Date | DATE | - | Date | Calendar date of the evening the sleep session started | date |
| Bedtime | TIME | - | Bedtime | Clock time the person got into bed | HH:MM (24h) |
| Sleep_Onset_Time | TIME | - | Sleep_Onset_Time | Clock time sleep began | HH:MM (24h) |
| Wake_Up_Time | TIME | - | Wake_Up_Time | Clock time of final awakening | HH:MM (24h) |
| Total_Sleep_Duration_Min | SMALLINT | - | Total_Sleep_Duration_Min | Total time asleep (REM + deep + light) | minutes |
| Time_In_Bed_Min | SMALLINT | - | Time_In_Bed_Min | Time from bedtime to final awakening = onset latency + TST + WASO + terminal wake | minutes |
| Sleep_Onset_Latency_Min | SMALLINT | - | Sleep_Onset_Latency_Min | Time from bedtime to sleep onset | minutes |
| Wake_After_Sleep_Onset_Min | SMALLINT | - | Wake_After_Sleep_Onset_Min | Total awake time after sleep onset (WASO) | minutes |
| Sleep_Efficiency_Percent | DECIMAL(4,1) | - | Sleep_Efficiency_Percent | Total sleep time / time in bed x 100 | % |
| Sleep_Cycle_Count | SMALLINT | - | Sleep_Cycle_Count | Approximate number of sleep cycles (about 90-100 min each) | count |
| Awakenings_Count | SMALLINT | - | Awakenings_Count | Number of awake episodes after sleep onset | count |

### Sleep_Stages

| Column | SQL type | Key | Source | Description | Unit |
|---|---|---|---|---|---|
| Sleep_Session_ID | VARCHAR(10) | PK + FK + FK | (none) | Surrogate primary key generated from source row order (SS0001 = first source record) | - |
| User_ID | VARCHAR(10) | FK | User_ID | Synthetic pseudonymous individual identifier | text |
| Date | DATE | FK | Date | Calendar date of the evening the sleep session started | date |
| REM_Duration_Min | SMALLINT | - | REM_Duration_Min | Time in REM sleep | minutes |
| REM_Percentage | DECIMAL(4,1) | - | REM_Percentage | REM as % of total sleep time | % |
| REM_Latency_Min | SMALLINT | - | REM_Latency_Min | Time from sleep onset to first REM period | minutes |
| Deep_Sleep_Duration_Min | SMALLINT | - | Deep_Sleep_Duration_Min | Time in deep (slow-wave) sleep | minutes |
| Deep_Sleep_Percentage | DECIMAL(4,1) | - | Deep_Sleep_Percentage | Deep sleep as % of total sleep time | % |
| Light_Sleep_Duration_Min | SMALLINT | - | Light_Sleep_Duration_Min | Time in light (N1+N2) sleep | minutes |
| Light_Sleep_Percentage | DECIMAL(4,1) | - | Light_Sleep_Percentage | Light sleep as % of total sleep time | % |

### Physiological_Data

| Column | SQL type | Key | Source | Description | Unit |
|---|---|---|---|---|---|
| Sleep_Session_ID | VARCHAR(10) | PK + FK + FK | (none) | Surrogate primary key generated from source row order (SS0001 = first source record) | - |
| User_ID | VARCHAR(10) | FK | User_ID | Synthetic pseudonymous individual identifier | text |
| Date | DATE | FK | Date | Calendar date of the evening the sleep session started | date |
| Average_Heart_Rate_BPM | DECIMAL(4,1) | - | Average_Heart_Rate_BPM | Mean heart rate during sleep | beats/min |
| Resting_Heart_Rate_BPM | SMALLINT | - | Resting_Heart_Rate_BPM | Resting heart rate recorded on waking | beats/min |
| Average_HRV_ms | DECIMAL(5,1) | - | Average_HRV_ms | Overnight heart rate variability (RMSSD-like) | ms |
| Average_Respiratory_Rate | DECIMAL(4,1) | - | Average_Respiratory_Rate | Mean breathing rate during sleep | breaths/min |
| Blood_Oxygen_SpO2_Percent | DECIMAL(4,1) | - | Blood_Oxygen_SpO2_Percent | Mean overnight SpO2 | % |
| Skin_Temperature_Deviation_C | DECIMAL(4,2) | - | Skin_Temperature_Deviation_C | Skin temperature relative to the person's own baseline | deg C |

### Lifestyle_Environment

| Column | SQL type | Key | Source | Description | Unit |
|---|---|---|---|---|---|
| Sleep_Session_ID | VARCHAR(10) | PK + FK + FK | (none) | Surrogate primary key generated from source row order (SS0001 = first source record) | - |
| User_ID | VARCHAR(10) | FK | User_ID | Synthetic pseudonymous individual identifier | text |
| Date | DATE | FK | Date | Calendar date of the evening the sleep session started | date |
| Daily_Screen_Time_Hours | DECIMAL(3,1) | - | Daily_Screen_Time_Hours | Total screen time on the day before the session | hours |
| Screen_Time_Before_Bed_Min | SMALLINT | - | Screen_Time_Before_Bed_Min | Screen time in the period before bed | minutes |
| Caffeine_Intake_Mg | SMALLINT | - | Caffeine_Intake_Mg | Caffeine consumed that day | mg |
| Last_Caffeine_Time | TIME | - | Last_Caffeine_Time | Clock time of the last caffeine intake | HH:MM (24h) |
| Exercise_Duration_Min | SMALLINT | - | Exercise_Duration_Min | Exercise duration that day (0 = no exercise) | minutes |
| Stress_Level | SMALLINT | - | Stress_Level | Self-rated daily stress | scale 1-10 |
| Alcohol_Consumption | VARCHAR(12) | - | Alcohol_Consumption | Alcohol consumed that day, as a category | category |
| Nap_Duration_Min | SMALLINT | - | Nap_Duration_Min | Daytime nap before the session (0 = no nap) | minutes |
| Sleep_Environment_Noise_dB | DECIMAL(4,1) | - | Sleep_Environment_Noise_dB | Average bedroom noise level | dB |
| Sleep_Environment_Temperature_C | DECIMAL(4,1) | - | Sleep_Environment_Temperature_C | Average bedroom temperature | deg C |

### Prediction_Targets

| Column | SQL type | Key | Source | Description | Unit |
|---|---|---|---|---|---|
| Sleep_Session_ID | VARCHAR(10) | PK + FK + FK | (none) | Surrogate primary key generated from source row order (SS0001 = first source record) | - |
| User_ID | VARCHAR(10) | FK | User_ID | Synthetic pseudonymous individual identifier | text |
| Date | DATE | FK | Date | Calendar date of the evening the sleep session started | date |
| Sleep_Quality_Score | SMALLINT | - | Sleep_Quality_Score | Composite sleep quality index (duration, efficiency, continuity, latency, stages, SpO2, stress, noise of perception) | score |
| Sleep_Quality_Category | VARCHAR(10) | - | Sleep_Quality_Category | Quality band derived from Sleep_Quality_Score | category |
| Sleep_Irregularity_Score | SMALLINT | - | Sleep_Irregularity_Score | Variability of bedtime, wake time and duration over the trailing window of nights | score |
| Sleep_Health_Risk_Category | VARCHAR(10) | - | Sleep_Health_Risk_Category | Rule-based synthetic sleep-pattern indicator. NOT a medical diagnosis | category |
| Night_Index | SMALLINT | - | Night_Index | Sequence number of this record within the individual's history (1 = first) | count |
| Irregularity_Window_Nights | SMALLINT | - | Irregularity_Window_Nights | Number of nights used to compute Sleep_Irregularity_Score | count |
| Chronological_Split | VARCHAR(5) | - | Chronological_Split | train/test split by a single global date cutoff | category |

## SQL DDL (PostgreSQL; MySQL 8.0.16+ enforces CHECK constraints)

```sql
CREATE TABLE User_Profile (
    User_ID VARCHAR(10) NOT NULL PRIMARY KEY,
    Age SMALLINT NOT NULL,
    Gender VARCHAR(20) NOT NULL,
    Occupation VARCHAR(80) NOT NULL,
    BMI DECIMAL(4,1) NOT NULL
);

CREATE TABLE Sleep_Sessions (
    Sleep_Session_ID VARCHAR(10) NOT NULL PRIMARY KEY,
    User_ID VARCHAR(10) NOT NULL,
    Date DATE NOT NULL,
    Bedtime TIME NOT NULL,
    Sleep_Onset_Time TIME NOT NULL,
    Wake_Up_Time TIME NOT NULL,
    Total_Sleep_Duration_Min SMALLINT NOT NULL,
    Time_In_Bed_Min SMALLINT NOT NULL,
    Sleep_Onset_Latency_Min SMALLINT NOT NULL,
    Wake_After_Sleep_Onset_Min SMALLINT NOT NULL,
    Sleep_Efficiency_Percent DECIMAL(4,1) NOT NULL,
    Sleep_Cycle_Count SMALLINT NOT NULL,
    Awakenings_Count SMALLINT NOT NULL,
    UNIQUE (Sleep_Session_ID, User_ID, Date),
    UNIQUE (User_ID, Date),
    FOREIGN KEY (User_ID) REFERENCES User_Profile (User_ID)
);

CREATE TABLE Sleep_Stages (
    Sleep_Session_ID VARCHAR(10) NOT NULL PRIMARY KEY,
    User_ID VARCHAR(10) NOT NULL,
    Date DATE NOT NULL,
    REM_Duration_Min SMALLINT NOT NULL,
    REM_Percentage DECIMAL(4,1) NOT NULL,
    REM_Latency_Min SMALLINT NOT NULL,
    Deep_Sleep_Duration_Min SMALLINT NOT NULL,
    Deep_Sleep_Percentage DECIMAL(4,1) NOT NULL,
    Light_Sleep_Duration_Min SMALLINT NOT NULL,
    Light_Sleep_Percentage DECIMAL(4,1) NOT NULL,
    FOREIGN KEY (Sleep_Session_ID, User_ID, Date) REFERENCES Sleep_Sessions (Sleep_Session_ID, User_ID, Date)
);

CREATE TABLE Physiological_Data (
    Sleep_Session_ID VARCHAR(10) NOT NULL PRIMARY KEY,
    User_ID VARCHAR(10) NOT NULL,
    Date DATE NOT NULL,
    Average_Heart_Rate_BPM DECIMAL(4,1) NOT NULL,
    Resting_Heart_Rate_BPM SMALLINT NOT NULL,
    Average_HRV_ms DECIMAL(5,1) NOT NULL,
    Average_Respiratory_Rate DECIMAL(4,1) NOT NULL,
    Blood_Oxygen_SpO2_Percent DECIMAL(4,1) NOT NULL,
    Skin_Temperature_Deviation_C DECIMAL(4,2) NOT NULL,
    FOREIGN KEY (Sleep_Session_ID, User_ID, Date) REFERENCES Sleep_Sessions (Sleep_Session_ID, User_ID, Date)
);

CREATE TABLE Lifestyle_Environment (
    Sleep_Session_ID VARCHAR(10) NOT NULL PRIMARY KEY,
    User_ID VARCHAR(10) NOT NULL,
    Date DATE NOT NULL,
    Daily_Screen_Time_Hours DECIMAL(3,1) NOT NULL,
    Screen_Time_Before_Bed_Min SMALLINT NOT NULL,
    Caffeine_Intake_Mg SMALLINT NOT NULL,
    Last_Caffeine_Time TIME NOT NULL,
    Exercise_Duration_Min SMALLINT NOT NULL,
    Stress_Level SMALLINT NOT NULL,
    Alcohol_Consumption VARCHAR(12) NOT NULL,
    Nap_Duration_Min SMALLINT NOT NULL,
    Sleep_Environment_Noise_dB DECIMAL(4,1) NOT NULL,
    Sleep_Environment_Temperature_C DECIMAL(4,1) NOT NULL,
    FOREIGN KEY (Sleep_Session_ID, User_ID, Date) REFERENCES Sleep_Sessions (Sleep_Session_ID, User_ID, Date)
);

CREATE TABLE Prediction_Targets (
    Sleep_Session_ID VARCHAR(10) NOT NULL PRIMARY KEY,
    User_ID VARCHAR(10) NOT NULL,
    Date DATE NOT NULL,
    Sleep_Quality_Score SMALLINT NOT NULL,
    Sleep_Quality_Category VARCHAR(10) NOT NULL,
    Sleep_Irregularity_Score SMALLINT NOT NULL,
    Sleep_Health_Risk_Category VARCHAR(10) NOT NULL,
    Night_Index SMALLINT NOT NULL,
    Irregularity_Window_Nights SMALLINT NOT NULL,
    Chronological_Split VARCHAR(5) NOT NULL,
    FOREIGN KEY (Sleep_Session_ID, User_ID, Date) REFERENCES Sleep_Sessions (Sleep_Session_ID, User_ID, Date)
);

```

## Import order

1. `User_Profile`
2. `Sleep_Sessions`
3. `Sleep_Stages`, `Physiological_Data`, `Lifestyle_Environment`, `Prediction_Targets` (any order)

## Notes

- `Date` is stored as a calendar date. `Bedtime`, `Sleep_Onset_Time`, `Wake_Up_Time` and `Last_Caffeine_Time` are stored as TIME (HH:MM).
- `Wake_Up_Time` can be earlier in the clock day than `Bedtime` when the night crosses midnight. Use `Time_In_Bed_Min` for durations, not clock subtraction.
- Rule-based targets (`Sleep_Quality_*`, `Sleep_Health_Risk_Category`) are synthetic. `Sleep_Irregularity_Score` uses the session's own night, so exclude it from future-duration models.
- A CHECK that stage durations sum to total sleep time spans two tables, so it is enforced by the pipeline and by the validation report rather than by a single-table constraint.
- `Chronological_Split` is preserved from the source. Use it for train/test separation.
