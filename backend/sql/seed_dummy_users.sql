-- Run after schema.sql:
-- mysql -u pillowtalk -p pillowtalk < sql/seed_dummy_users.sql

-- Password for all 3 demo users: PillowTalk@123
SET @demo_pw_hash = 'pbkdf2_sha256$70696c6c6f7774616c6b323032367361$597d31e53e8260461ca84a7026d354bc18be1d8e8a8d8d0985c26f13c7d3b667';

-- 1. Seed 3 Users
INSERT INTO users (
    user_id, username, password_hash, token_hash, name, age, gender, occupation, height_cm, weight_kg, bmi
) VALUES
    (1, 'aarav', @demo_pw_hash, NULL, 'Aarav Sharma', 27, 'Male',   'Working Professional', 176.0, 71.0, 22.9),
    (2, 'priya', @demo_pw_hash, NULL, 'Priya Nair',   31, 'Female', 'Self-employed',        162.0, 58.0, 22.1),
    (3, 'rohan', @demo_pw_hash, NULL, 'Rohan Verma',  23, 'Male',   'Student',              172.0, 68.0, 23.0)
ON DUPLICATE KEY UPDATE
    name = VALUES(name),
    password_hash = VALUES(password_hash);

-- 2. Seed Sleep Sessions (3 nights per user = 9 nights total)
INSERT INTO sleep_sessions (
    session_id, user_id, session_date, source,
    bedtime, sleep_onset_time, wake_up_time,
    total_sleep_min, time_in_bed_min, onset_latency_min, waso_min, efficiency_pct,
    sleep_cycle_count, awakenings_count,
    rem_min, rem_pct, rem_latency_min, deep_min, deep_pct, light_min, light_pct,
    avg_heart_rate, resting_heart_rate, avg_hrv_ms, respiratory_rate, spo2_pct, skin_temp_dev_c,
    daily_screen_hours, bed_screen_min, caffeine_mg, last_caffeine_time,
    exercise_min, stress_level, alcohol, nap_min, noise_db, room_temp_c, raw_answers
) VALUES
    -- Aarav (User 1: Consistent, high-efficiency wearable user)
    (101, 1, '2026-12-01', 'wearable_demo',
     '23:00:00', '23:10:00', '07:05:00',
     465, 485, 10, 10, 95.9,
     5, 1,
     105, 22.6, 75, 110, 23.7, 250, 53.8,
     61.0, 57, 68.5, 14.0, 98.2, -0.05,
     3.0, 10, 95, '14:00:00',
     45, 2, 'Never', 0, 30.0, 19.0,
     '{"latencyCategory":"lt15","awakeningsCategory":"1to2","dailyScreenCategory":"2to4","bedScreenCategory":"lt15","caffeineCategory":"one","exerciseCategory":"30to60","napCategory":"none","noiseCategory":"very_quiet","temperatureCategory":"comfortable"}'),

    (102, 1, '2026-12-02', 'wearable_demo',
     '23:10:00', '23:20:00', '07:00:00',
     450, 470, 10, 10, 95.7,
     5, 1,
     98, 21.8, 80, 102, 22.7, 250, 55.6,
     62.0, 58, 65.0, 14.2, 98.0, 0.02,
     3.0, 22, 95, '13:30:00',
     45, 2, 'Never', 0, 30.0, 19.0,
     '{"latencyCategory":"lt15","awakeningsCategory":"1to2","dailyScreenCategory":"2to4","bedScreenCategory":"15to30","caffeineCategory":"one","exerciseCategory":"30to60","napCategory":"none","noiseCategory":"very_quiet","temperatureCategory":"comfortable"}'),

    (103, 1, '2026-12-03', 'wearable_demo',
     '22:55:00', '23:05:00', '07:00:00',
     475, 485, 10, 0, 97.9,
     5, 0,
     112, 23.6, 72, 115, 24.2, 248, 52.2,
     59.5, 56, 71.0, 13.8, 98.5, -0.03,
     3.0, 0, 95, '12:45:00',
     45, 1, 'Never', 0, 30.0, 19.0,
     '{"latencyCategory":"lt15","awakeningsCategory":"0","dailyScreenCategory":"2to4","bedScreenCategory":"none","caffeineCategory":"one","exerciseCategory":"30to60","napCategory":"none","noiseCategory":"very_quiet","temperatureCategory":"comfortable"}'),

    -- Priya (User 2: Late screen time & evening caffeine, manual entry)
    (201, 2, '2026-12-01', 'manual',
     '00:30:00', '00:52:00', '07:15:00',
     353, 405, 22, 30, 87.2,
     4, 3,
     NULL, NULL, NULL, NULL, NULL, NULL, NULL,
     NULL, NULL, NULL, NULL, NULL, NULL,
     5.0, 75, 190, '18:30:00',
     20, 4, 'Occasionally', 0, 42.0, 23.0,
     '{"latencyCategory":"15to30","awakeningsCategory":"3to4","dailyScreenCategory":"4to6","bedScreenCategory":"gt60","caffeineCategory":"two","exerciseCategory":"lt30","napCategory":"none","noiseCategory":"slightly_noisy","temperatureCategory":"warm"}'),

    (202, 2, '2026-12-02', 'manual',
     '01:00:00', '01:45:00', '07:30:00',
     315, 390, 45, 30, 80.8,
     4, 3,
     NULL, NULL, NULL, NULL, NULL, NULL, NULL,
     NULL, NULL, NULL, NULL, NULL, NULL,
     7.5, 75, 285, '19:15:00',
     0, 4, 'Occasionally', 20, 42.0, 23.0,
     '{"latencyCategory":"30to60","awakeningsCategory":"3to4","dailyScreenCategory":"gt6","bedScreenCategory":"gt60","caffeineCategory":"threePlus","exerciseCategory":"none","napCategory":"lt30","noiseCategory":"slightly_noisy","temperatureCategory":"warm"}'),

    (203, 2, '2026-12-03', 'manual',
     '00:15:00', '00:37:00', '07:15:00',
     388, 420, 22, 10, 92.4,
     4, 1,
     NULL, NULL, NULL, NULL, NULL, NULL, NULL,
     NULL, NULL, NULL, NULL, NULL, NULL,
     5.0, 45, 190, '16:00:00',
     20, 3, 'Never', 0, 30.0, 19.0,
     '{"latencyCategory":"15to30","awakeningsCategory":"1to2","dailyScreenCategory":"4to6","bedScreenCategory":"30to60","caffeineCategory":"two","exerciseCategory":"lt30","napCategory":"none","noiseCategory":"very_quiet","temperatureCategory":"comfortable"}'),

    -- Rohan (User 3: Exam-week short sleep, high stress & noisy environment)
    (301, 3, '2026-12-01', 'manual',
     '02:00:00', '02:45:00', '07:15:00',
     240, 315, 45, 30, 76.2,
     3, 3,
     NULL, NULL, NULL, NULL, NULL, NULL, NULL,
     NULL, NULL, NULL, NULL, NULL, NULL,
     7.5, 75, 285, '21:00:00',
     0, 5, 'Never', 45, 56.0, 27.0,
     '{"latencyCategory":"30to60","awakeningsCategory":"3to4","dailyScreenCategory":"gt6","bedScreenCategory":"gt60","caffeineCategory":"threePlus","exerciseCategory":"none","napCategory":"30to60","noiseCategory":"moderately_noisy","temperatureCategory":"hot"}'),

    (302, 3, '2026-12-02', 'manual',
     '01:45:00', '02:55:00', '06:45:00',
     180, 300, 70, 50, 60.0,
     2, 5,
     NULL, NULL, NULL, NULL, NULL, NULL, NULL,
     NULL, NULL, NULL, NULL, NULL, NULL,
     7.5, 75, 285, '22:00:00',
     0, 5, 'Frequently', 45, 56.0, 27.0,
     '{"latencyCategory":"gt60","awakeningsCategory":"5plus","dailyScreenCategory":"gt6","bedScreenCategory":"gt60","caffeineCategory":"threePlus","exerciseCategory":"none","napCategory":"30to60","noiseCategory":"moderately_noisy","temperatureCategory":"hot"}'),

    (303, 3, '2026-12-03', 'manual',
     '02:15:00', '03:00:00', '07:30:00',
     240, 315, 45, 30, 76.2,
     3, 3,
     NULL, NULL, NULL, NULL, NULL, NULL, NULL,
     NULL, NULL, NULL, NULL, NULL, NULL,
     7.5, 75, 285, '20:30:00',
     20, 4, 'Never', 20, 56.0, 23.0,
     '{"latencyCategory":"30to60","awakeningsCategory":"3to4","dailyScreenCategory":"gt6","bedScreenCategory":"gt60","caffeineCategory":"threePlus","exerciseCategory":"lt30","napCategory":"lt30","noiseCategory":"moderately_noisy","temperatureCategory":"warm"}')
ON DUPLICATE KEY UPDATE
    total_sleep_min = VALUES(total_sleep_min);

-- 3. Seed Predictions (1 per session)
INSERT INTO sleep_predictions (
    prediction_id, session_id, quality_score, quality_category, classifier_category, risk_category,
    irregularity_score, warnings, imputed_features, model_inputs, model_versions
) VALUES
    (101, 101, 89, 'Excellent', 'Excellent', 'Low', 8,
     '["First night: irregularity is a baseline estimate against 23:00 bedtime and 07:00 wake time."]',
     '["REM_Latency_Min"]',
     '{"Occupation":"Software or IT","Stress_Level":3,"Alcohol_Consumption":"No alcohol"}',
     '{"quality":"gb_classifier_v1","score":"gb_regressor_v1","risk":"rf_classifier_v1"}'),

    (102, 102, 86, 'Excellent', 'Good', 'Low', 12,
     '[]',
     '["REM_Latency_Min"]',
     '{"Occupation":"Office or administrative","Stress_Level":4,"Alcohol_Consumption":"No alcohol"}',
     '{"quality":"gb_classifier_v1","score":"gb_regressor_v1","risk":"rf_classifier_v1"}'),

    (103, 103, 91, 'Excellent', 'Excellent', 'Low', 11,
     '[]',
     '["REM_Latency_Min"]',
     '{"Occupation":"Software or IT","Stress_Level":2,"Alcohol_Consumption":"No alcohol"}',
     '{"quality":"gb_classifier_v1","score":"gb_regressor_v1","risk":"rf_classifier_v1"}'),

    (201, 201, 68, 'Fair', 'Fair', 'Moderate', 24,
     '["Manual entry without stage or body measurements: estimate is less precise.","First night: irregularity is a baseline estimate against 23:00 bedtime and 07:00 wake time."]',
     '["REM_Duration_Min","Deep_Sleep_Duration_Min","Light_Sleep_Duration_Min","Average_Heart_Rate_BPM"]',
     '{"Occupation":"Freelance or creative","Stress_Level":7,"Alcohol_Consumption":"Light"}',
     '{"quality":"gb_classifier_v1","score":"gb_regressor_v1","risk":"rf_classifier_v1"}'),

    (202, 202, 62, 'Fair', 'Fair', 'Moderate', 31,
     '["Manual entry without stage or body measurements: estimate is less precise."]',
     '["REM_Duration_Min","Deep_Sleep_Duration_Min","Light_Sleep_Duration_Min","Average_Heart_Rate_BPM"]',
     '{"Occupation":"Freelance or creative","Stress_Level":8,"Alcohol_Consumption":"Moderate"}',
     '{"quality":"gb_classifier_v1","score":"gb_regressor_v1","risk":"rf_classifier_v1"}'),

    (203, 203, 73, 'Good', 'Good', 'Low', 26,
     '["Manual entry without stage or body measurements: estimate is less precise."]',
     '["REM_Duration_Min","Deep_Sleep_Duration_Min","Light_Sleep_Duration_Min","Average_Heart_Rate_BPM"]',
     '{"Occupation":"Retail or hospitality","Stress_Level":5,"Alcohol_Consumption":"No alcohol"}',
     '{"quality":"gb_classifier_v1","score":"gb_regressor_v1","risk":"rf_classifier_v1"}'),

    (301, 301, 49, 'Poor', 'Poor', 'High', 44,
     '["Manual entry without stage or body measurements: estimate is less precise.","First night: irregularity is a baseline estimate against 23:00 bedtime and 07:00 wake time."]',
     '["REM_Duration_Min","Deep_Sleep_Duration_Min","Light_Sleep_Duration_Min","Average_Heart_Rate_BPM"]',
     '{"Occupation":"Student or part-time","Stress_Level":9,"Alcohol_Consumption":"No alcohol"}',
     '{"quality":"gb_classifier_v1","score":"gb_regressor_v1","risk":"rf_classifier_v1"}'),

    (302, 302, 43, 'Poor', 'Poor', 'High', 48,
     '["Manual entry without stage or body measurements: estimate is less precise."]',
     '["REM_Duration_Min","Deep_Sleep_Duration_Min","Light_Sleep_Duration_Min","Average_Heart_Rate_BPM"]',
     '{"Occupation":"Student or part-time","Stress_Level":10,"Alcohol_Consumption":"Heavy"}',
     '{"quality":"gb_classifier_v1","score":"gb_regressor_v1","risk":"rf_classifier_v1"}'),

    (303, 303, 52, 'Fair', 'Poor', 'High', 41,
     '["Manual entry without stage or body measurements: estimate is less precise."]',
     '["REM_Duration_Min","Deep_Sleep_Duration_Min","Light_Sleep_Duration_Min","Average_Heart_Rate_BPM"]',
     '{"Occupation":"Student or part-time","Stress_Level":8,"Alcohol_Consumption":"No alcohol"}',
     '{"quality":"gb_classifier_v1","score":"gb_regressor_v1","risk":"rf_classifier_v1"}')
ON DUPLICATE KEY UPDATE
    quality_score = VALUES(quality_score);

-- 4. Seed Recommendations (up to 3 per session matching Contract v2.0 Section 8)
INSERT INTO recommendations (
    recommendation_id, session_id, rule_id, category, title, recommendation_text, priority
) VALUES
    (1001, 103, 'RULE_7_POSITIVE_REINFORCEMENT', 'Positive Momentum',
     'Strong sleep consistency momentum',
     'Your sleep quality score improved over your previous night with zero awakenings and 98% sleep efficiency.',
     'positive'),

    (2001, 203, 'RULE_7_POSITIVE_REINFORCEMENT', 'Positive Momentum',
     'Recovery night on track',
     'Cutting screen time before bed and shifting bedtime earlier boosted your sleep quality score by 11 points.',
     'positive'),

    (3001, 303, 'RULE_1_SCREEN_TIME', 'Screen Hygiene',
     'Dim screens 60 minutes before bed',
     'You logged over 60 minutes of screen exposure right before sleep. Winding down screen-free helps melatonin onset.',
     'high'),

    (3002, 303, 'RULE_4_SHORT_SLEEP', 'Sleep Duration',
     'Protect a 7-hour minimum sleep window',
     'Total sleep was under 6 hours (240 min). Moving bedtime earlier by 45 minutes reduces cumulative sleep debt.',
     'high'),

    (3003, 303, 'RULE_9_HIGH_RISK_PATTERN', 'Sleep Duration',
     'High-risk sleep pattern detected',
     'Short duration combined with late caffeine and elevated stress indicates a high-risk recovery pattern.',
     'high')
ON DUPLICATE KEY UPDATE
    title = VALUES(title);
    
UPDATE users
SET password_hash = 'pbkdf2_sha256$3ffc8aecd862dc079ea45e65aca4b03b$798bfcf0d7f6554cb7dfb0648c8717de5e463e32808154b5216b978833854bc5'
WHERE username IN ('aarav', 'priya', 'rohan');