-- PillowTalk schema (contract v2.0). Run on MySQL 8: mysql -u pillowtalk -p pillowtalk < sql/schema.sql
CREATE TABLE IF NOT EXISTS users (
    user_id INT AUTO_INCREMENT PRIMARY KEY,
    username VARCHAR(60) NOT NULL UNIQUE,
    password_hash VARCHAR(255) NOT NULL,
    token_hash CHAR(64) NULL UNIQUE,
    name VARCHAR(100) NOT NULL,
    age SMALLINT NOT NULL,
    gender VARCHAR(20) NULL,
    occupation VARCHAR(80) NOT NULL,
    height_cm DECIMAL(5,1) NULL,
    weight_kg DECIMAL(5,1) NULL,
    bmi DECIMAL(4,1) NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE IF NOT EXISTS sleep_sessions (
 session_id INT AUTO_INCREMENT PRIMARY KEY,
 user_id INT NOT NULL,
 session_date DATE NOT NULL,
 source ENUM('manual','wearable_demo') NOT NULL,
 bedtime TIME NOT NULL, sleep_onset_time TIME NOT NULL, wake_up_time TIME NOT NULL,
 total_sleep_min SMALLINT NOT NULL, time_in_bed_min SMALLINT NOT NULL,
 onset_latency_min SMALLINT NOT NULL, waso_min SMALLINT NOT NULL,
 efficiency_pct DECIMAL(4,1) NOT NULL,
 sleep_cycle_count SMALLINT NULL, awakenings_count SMALLINT NOT NULL,
 rem_min SMALLINT NULL, rem_pct DECIMAL(4,1) NULL, rem_latency_min SMALLINT NULL,
 deep_min SMALLINT NULL, deep_pct DECIMAL(4,1) NULL,
 light_min SMALLINT NULL, light_pct DECIMAL(4,1) NULL,
 avg_heart_rate DECIMAL(4,1) NULL, resting_heart_rate SMALLINT NULL,
 avg_hrv_ms DECIMAL(5,1) NULL, respiratory_rate DECIMAL(4,1) NULL,
 spo2_pct DECIMAL(4,1) NULL, skin_temp_dev_c DECIMAL(4,2) NULL,
 daily_screen_hours DECIMAL(3,1) NOT NULL, bed_screen_min SMALLINT NOT NULL,
 caffeine_mg SMALLINT NOT NULL, last_caffeine_time TIME NULL,
 exercise_min SMALLINT NOT NULL,
 stress_level TINYINT NOT NULL,
 alcohol VARCHAR(12) NOT NULL,
 nap_min SMALLINT NOT NULL,
 noise_db DECIMAL(4,1) NOT NULL, room_temp_c DECIMAL(4,1) NOT NULL,
 raw_answers JSON NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_user_date (user_id, session_date),
 FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE,
 CHECK (stress_level BETWEEN 1 AND 5),
 CHECK (total_sleep_min > 0 AND total_sleep_min <= time_in_bed_min)
);

CREATE TABLE IF NOT EXISTS sleep_predictions (
 prediction_id INT AUTO_INCREMENT PRIMARY KEY,
 session_id INT NOT NULL UNIQUE,
 quality_score TINYINT NOT NULL,
 quality_category VARCHAR(10) NOT NULL,
 classifier_category VARCHAR(10) NOT NULL,
 risk_category VARCHAR(10) NOT NULL,
 irregularity_score TINYINT NULL,
 warnings JSON NOT NULL,
 imputed_features JSON NOT NULL,
 model_inputs JSON NOT NULL,
 model_versions JSON NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 FOREIGN KEY (session_id) REFERENCES sleep_sessions(session_id) ON DELETE CASCADE
);

CREATE TABLE IF NOT EXISTS recommendations (
 recommendation_id INT AUTO_INCREMENT PRIMARY KEY,
 session_id INT NOT NULL,
 rule_id VARCHAR(40) NOT NULL,
 category VARCHAR(40) NOT NULL,
 title VARCHAR(150) NOT NULL,
 recommendation_text TEXT NOT NULL,
 priority ENUM('high','medium','positive') NOT NULL,
 created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
 UNIQUE KEY uq_session_rule (session_id, rule_id),
 FOREIGN KEY (session_id) REFERENCES sleep_sessions(session_id) ON DELETE CASCADE
);
SELECT * FROM users;