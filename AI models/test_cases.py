"""
test_cases.py

Test cases TC01 - TC34 for the AI Sleep Pattern Analysis prototype.

Each test case is a comment line, followed by an if / else ladder that checks
the expected result and prints PASS or FAIL.

The prototype is reached only through the Prototype object in prototype_adapter.py.
Connect that file to your code first.

Run:
    python test_cases.py
"""

from prototype_adapter import Prototype

p = Prototype()

# Stop early with a clear message if the adapter has not been connected yet.
try:
    p.reset()
except NotImplementedError:
    print("prototype_adapter.py is not connected to the prototype yet. Connect it, then run again.")
    raise SystemExit(1)

# A valid sleep session used by many test cases.
# Bedtime 23:00, wake 06:30 -> time in bed 450 min.
# Latency 15 min, WASO 0 -> total sleep 435 min.
# Stages: REM 90 + deep 60 + light 285 = 435 min.
base = {
    "Date": "2026-02-07",
    "Bedtime": "23:00",
    "Sleep_Onset_Time": "23:15",
    "Wake_Up_Time": "06:30",
    "Total_Sleep_Duration_Min": 435,
    "Time_In_Bed_Min": 450,
    "Sleep_Onset_Latency_Min": 15,
    "Wake_After_Sleep_Onset_Min": 0,
    "Awakenings_Count": 1,
    "REM_Duration_Min": 90,
    "Deep_Sleep_Duration_Min": 60,
    "Light_Sleep_Duration_Min": 285,
    "Average_Heart_Rate_BPM": 58,
    "Blood_Oxygen_SpO2_Percent": 97,
    "Caffeine_Intake_Mg": 120,
    "Last_Caffeine_Time": "14:00",
    "Daily_Screen_Time_Hours": 4.5,
    "Screen_Time_Before_Bed_Min": 30,
    "Stress_Level": 4,
    "Exercise_Duration_Min": 30,
    "Alcohol_Consumption": "No alcohol",
    "Nap_Duration_Min": 0,
    "Sleep_Environment_Noise_dB": 35.0,
    "Sleep_Environment_Temperature_C": 22.0,
}

# ---------------------------------------------------------------------------
# 1. SLEEP DATA COLLECTION
# ---------------------------------------------------------------------------

# TC01 - Manual data entry: valid sleep details are saved successfully.
p.reset()
r = p.submit_sleep_entry("U0001", dict(base))
hist = p.sleep_history("U0001")
ok = r["ok"] is True and r["record_id"] is not None and len(hist) == 1
if ok:
    print("TC01 PASS")
else:
    print("TC01 FAIL")

# TC02 - Missing fields: submitting without a bedtime shows a validation message.
p.reset()
e = dict(base)
del e["Bedtime"]
r = p.submit_sleep_entry("U0001", e)
ok = r["ok"] is False and any("Bedtime" in msg or "bedtime" in msg for msg in r["errors"])
if ok:
    print("TC02 PASS")
else:
    print("TC02 FAIL")

# TC03 - Invalid sleep duration: a negative duration is rejected and not stored.
p.reset()
e = dict(base, Total_Sleep_Duration_Min=-30)
r = p.submit_sleep_entry("U0001", e)
ok = r["ok"] is False and p.sleep_history("U0001") == []
if ok:
    print("TC03 PASS")
else:
    print("TC03 FAIL")

# TC04 - Invalid time sequence: wake 06:30 is earlier than bedtime 23:00 on the clock,
#        so it must be treated as overnight sleep, giving 450 min in bed (not negative).
p.reset()
m = p.get_metrics({"Bedtime": "23:00", "Wake_Up_Time": "06:30"})
ok = m["time_in_bed_min"] == 450
if ok:
    print("TC04 PASS")
else:
    print("TC04 FAIL")

# TC05 - Wearable integration: a wearable with consent sends valid data, which is stored.
p.reset()
c = p.connect_wearable("U0001", consent_given=True)
imp = p.import_wearable_payload("U0001", dict(base))
ok = c["ok"] is True and imp["ok"] is True and len(p.sleep_history("U0001")) == 1
if ok:
    print("TC05 PASS")
else:
    print("TC05 FAIL")

# TC06 - Duplicate entry: the same session submitted twice is detected and stored once.
p.reset()
r1 = p.submit_sleep_entry("U0001", dict(base))
r2 = p.submit_sleep_entry("U0001", dict(base))
ok = r1["ok"] is True and (r2["ok"] is False or r2.get("duplicate") is True) \
    and len(p.sleep_history("U0001")) == 1
if ok:
    print("TC06 PASS")
else:
    print("TC06 FAIL")

# ---------------------------------------------------------------------------
# 2. SLEEP DATA ANALYSIS
# ---------------------------------------------------------------------------

# TC07 - Sleep duration calculation: bed 23:00, wake 06:30, latency 15, WASO 0.
#        Expected: time in bed 450 min, total sleep 435 min.
p.reset()
m = p.get_metrics({"Bedtime": "23:00", "Wake_Up_Time": "06:30",
                   "Sleep_Onset_Latency_Min": 15, "Wake_After_Sleep_Onset_Min": 0})
ok = m["time_in_bed_min"] == 450 and m["total_sleep_duration_min"] == 435
if ok:
    print("TC07 PASS")
else:
    print("TC07 FAIL")

# TC08 - Sleep efficiency: sleep 420 min in bed 480 min. Expected 87.5 %.
p.reset()
m = p.get_metrics({"Total_Sleep_Duration_Min": 420, "Time_In_Bed_Min": 480})
ok = abs(m["sleep_efficiency_percent"] - 87.5) <= 0.05
if ok:
    print("TC08 PASS")
else:
    print("TC08 FAIL")

# TC09 - Sleep stage analysis: REM 90, deep 60, light 330 (total 480).
#        Expected: REM 18.75 %, deep 12.5 %, light 68.75 %, summing to 100 %.
p.reset()
m = p.get_metrics({"REM_Duration_Min": 90, "Deep_Sleep_Duration_Min": 60,
                   "Light_Sleep_Duration_Min": 330})
rem = m["rem_percentage"]
deep = m["deep_percentage"]
light = m["light_percentage"]
ok = abs(rem - 18.75) <= 0.1 and abs(deep - 12.5) <= 0.1 and abs(light - 68.75) <= 0.1 \
    and abs(rem + deep + light - 100) <= 0.2
if ok:
    print("TC09 PASS")
else:
    print("TC09 FAIL")

# TC10 - Sleep irregularity: five nights with very different bedtimes -> irregular.
p.reset()
beds = ["20:30", "02:30", "23:00", "03:00", "21:30"]
wakes = ["05:00", "11:00", "07:30", "12:00", "06:00"]
seed_ok = True
for i in range(5):
    r = p.submit_sleep_entry("U0001", dict(base, Date=f"2026-02-{i + 1:02d}",
                                           Bedtime=beds[i], Wake_Up_Time=wakes[i]))
    if not r["ok"]:
        seed_ok = False
a = p.analyse_irregularity("U0001")
ok = seed_ok and a["irregular"] is True
if ok:
    print("TC10 PASS")
else:
    print("TC10 FAIL")

# TC11 - Insufficient history: only one night -> insufficient history, no long-term claim.
p.reset()
p.submit_sleep_entry("U0001", dict(base, Date="2026-02-01"))
a = p.analyse_irregularity("U0001")
ok = a["insufficient_history"] is True and a["irregular"] is not True
if ok:
    print("TC11 PASS")
else:
    print("TC11 FAIL")

# TC12 - Missing physiological data: heart rate and SpO2 absent.
#        Expected: saved, sleep duration still computed, heart rate stays missing (None).
p.reset()
e = dict(base)
del e["Average_Heart_Rate_BPM"]
del e["Blood_Oxygen_SpO2_Percent"]
r = p.submit_sleep_entry("U0001", e)
m = p.get_metrics(e)
ok = r["ok"] is True and m["total_sleep_duration_min"] == 435 and m["average_heart_rate_bpm"] is None
if ok:
    print("TC12 PASS")
else:
    print("TC12 FAIL")

# ---------------------------------------------------------------------------
# 3. MACHINE LEARNING PREDICTION
# ---------------------------------------------------------------------------

# TC13 - Sleep quality prediction: valid data gives a score 1-100 and a valid category.
p.reset()
pr = p.predict("U0001", dict(base))
ok = pr["ok"] is True and isinstance(pr["quality_score"], int) \
    and 1 <= pr["quality_score"] <= 100 \
    and pr["quality_category"] in ("Poor", "Fair", "Good", "Excellent")
if ok:
    print("TC13 PASS")
else:
    print("TC13 FAIL")

# TC14 - Poor sleep prediction: 240 min sleep and 12 awakenings -> possible poor sleep.
p.reset()
f = dict(base, Total_Sleep_Duration_Min=240, Awakenings_Count=12, Wake_After_Sleep_Onset_Min=90)
pr = p.predict("U0001", f)
ok = pr["possible_poor_sleep"] is True
if ok:
    print("TC14 PASS")
else:
    print("TC14 FAIL")

# TC15 - Healthy sleep prediction: 460 min, low stress, few awakenings -> healthy outcome.
p.reset()
f = dict(base, Total_Sleep_Duration_Min=460, Time_In_Bed_Min=480, Awakenings_Count=1, Stress_Level=3)
pr = p.predict("U0001", f)
ok = pr["possible_poor_sleep"] is False and pr["quality_category"] in ("Good", "Excellent")
if ok:
    print("TC15 PASS")
else:
    print("TC15 FAIL")

# TC16 - Sleep duration prediction: ten nights of history -> duration 3-12 h predicted.
p.reset()
for i in range(10):
    p.submit_sleep_entry("U0001", dict(base, Date=f"2026-02-{i + 1:02d}"))
pr = p.predict("U0001", {})
d = pr["predicted_duration_min"]
ok = d is not None and 180 <= d <= 720
if ok:
    print("TC16 PASS")
else:
    print("TC16 FAIL")

# TC17 - Unhealthy pattern detection: repeated erratic schedules -> irregular.
p.reset()
beds = ["01:00", "22:30", "03:30", "21:00", "02:00", "23:45", "00:30"]
wakes = ["10:00", "05:30", "12:00", "06:00", "11:30", "07:00", "13:00"]
for i in range(7):
    p.submit_sleep_entry("U0001", dict(base, Date=f"2026-02-{i + 1:02d}",
                                       Bedtime=beds[i], Wake_Up_Time=wakes[i]))
a = p.analyse_irregularity("U0001")
ok = a["irregular"] is True
if ok:
    print("TC17 PASS")
else:
    print("TC17 FAIL")

# TC18 - Invalid ML input: SpO2 150 % and heart rate -5 bpm -> rejected or warned, never silently used.
p.reset()
f = dict(base, Blood_Oxygen_SpO2_Percent=150, Average_Heart_Rate_BPM=-5)
pr = p.predict("U0001", f)
ok = pr["ok"] is False or len(pr.get("warnings", [])) > 0
if ok:
    print("TC18 PASS")
else:
    print("TC18 FAIL")

# ---------------------------------------------------------------------------
# 4. AGENTIC AI AND RECOMMENDATIONS
# ---------------------------------------------------------------------------

# TC19 - Personalised recommendation: consistently late bedtimes -> schedule suggestion.
p.reset()
beds = ["02:00", "02:15", "02:30", "02:00", "02:20", "02:10", "02:05"]
for i in range(7):
    p.submit_sleep_entry("U0001", dict(base, Date=f"2026-02-{i + 1:02d}", Bedtime=beds[i]))
recs = p.recommendations("U0001")
ok = any(rec["topic"] == "sleep_schedule" for rec in recs)
if ok:
    print("TC19 PASS")
else:
    print("TC19 FAIL")

# TC20 - Caffeine recommendation: 250 mg at 20:00 -> suggestion to reduce late caffeine.
#        Three nights are used so the system has enough history (see TC24).
p.reset()
for i in range(3):
    p.submit_sleep_entry("U0001", dict(base, Date=f"2026-02-{i + 1:02d}",
                                       Caffeine_Intake_Mg=250, Last_Caffeine_Time="20:00"))
recs = p.recommendations("U0001")
ok = any(rec["topic"] == "caffeine" for rec in recs)
if ok:
    print("TC20 PASS")
else:
    print("TC20 FAIL")

# TC21 - Screen-time recommendation: 150 min of screens before bed -> suggestion to reduce them.
p.reset()
for i in range(3):
    p.submit_sleep_entry("U0001", dict(base, Date=f"2026-02-{i + 1:02d}",
                                       Screen_Time_Before_Bed_Min=150))
recs = p.recommendations("U0001")
ok = any(rec["topic"] == "screen_time" for rec in recs)
if ok:
    print("TC21 PASS")
else:
    print("TC21 FAIL")

# TC22 - Stress recommendation: stress 9 out of 10 -> relaxation suggestion.
p.reset()
for i in range(3):
    p.submit_sleep_entry("U0001", dict(base, Date=f"2026-02-{i + 1:02d}", Stress_Level=9))
recs = p.recommendations("U0001")
ok = any(rec["topic"] == "stress" for rec in recs)
if ok:
    print("TC22 PASS")
else:
    print("TC22 FAIL")

# TC23 - Continuous adaptation: after five consistent early nights, recommendations change.
p.reset()
beds = ["02:30", "01:00", "03:00", "02:00", "01:30", "03:30", "02:15"]
for i in range(7):
    p.submit_sleep_entry("U0001", dict(base, Date=f"2026-02-{i + 1:02d}", Bedtime=beds[i]))
before = p.recommendations("U0001")
early = ["23:00", "23:10", "22:50", "23:05", "23:00"]
for i in range(5):
    p.submit_sleep_entry("U0001", dict(base, Date=f"2026-02-{i + 8:02d}", Bedtime=early[i]))
after = p.recommendations("U0001")
ok = before != after
if ok:
    print("TC23 PASS")
else:
    print("TC23 FAIL")

# TC24 - Insufficient information: one night only -> cautious, low-confidence suggestions.
p.reset()
p.submit_sleep_entry("U0001", dict(base, Bedtime="02:30"))
recs = p.recommendations("U0001")
ok = len(recs) > 0 and all(rec["confidence"] == "low" or rec["topic"] == "cautious" for rec in recs)
if ok:
    print("TC24 PASS")
else:
    print("TC24 FAIL")

# ---------------------------------------------------------------------------
# 5. DASHBOARD AND REPORTING
# ---------------------------------------------------------------------------

# TC25 - Sleep history: three stored sessions are all shown, in date order.
p.reset()
beds = ["23:00", "23:30", "22:45"]
for i in range(3):
    p.submit_sleep_entry("U0001", dict(base, Date=f"2026-02-{i + 1:02d}", Bedtime=beds[i]))
hist = p.sleep_history("U0001")
dates = [h["date"] for h in hist]
ok = len(hist) == 3 and dates == sorted(dates)
if ok:
    print("TC25 PASS")
else:
    print("TC25 FAIL")

# TC26 - Trend visualisation: four weeks (28 nights) -> one trend point per night, in order.
p.reset()
for i in range(28):
    p.submit_sleep_entry("U0001", dict(base, Date=f"2026-02-{i + 1:02d}"))
trend = p.trend_series("U0001")
ok = len(trend["dates"]) == 28 and trend["dates"] == sorted(trend["dates"]) \
    and len(trend["total_sleep_duration_min"]) == 28
if ok:
    print("TC26 PASS")
else:
    print("TC26 FAIL")

# TC27 - Sleep stage visualisation: stage shares are shown and sum to 100 %.
p.reset()
p.submit_sleep_entry("U0001", dict(base))
dist = p.stage_distribution("U0001")
has_all = "rem_percentage" in dist and "deep_percentage" in dist and "light_percentage" in dist
total = dist["rem_percentage"] + dist["deep_percentage"] + dist["light_percentage"] if has_all else 0
ok = has_all and abs(total - 100) <= 0.2
if ok:
    print("TC27 PASS")
else:
    print("TC27 FAIL")

# TC28 - Prediction display: the category shown matches the band containing the score.
p.reset()
pr = p.predict("U0001", dict(base))
bands = {"Poor": (1, 39), "Fair": (40, 59), "Good": (60, 79), "Excellent": (80, 100)}
low, high = bands.get(pr["quality_category"], (0, -1))
ok = pr["ok"] is True and low <= pr["quality_score"] <= high
if ok:
    print("TC28 PASS")
else:
    print("TC28 FAIL")

# TC29 - Date filtering: 10-12 Feb 2026 selected -> only those three dates are returned.
p.reset()
for i in range(20):
    p.submit_sleep_entry("U0001", dict(base, Date=f"2026-02-{i + 1:02d}"))
filtered = p.sleep_history("U0001", start="2026-02-10", end="2026-02-12")
ok = [f["date"] for f in filtered] == ["2026-02-10", "2026-02-11", "2026-02-12"]
if ok:
    print("TC29 PASS")
else:
    print("TC29 FAIL")

# ---------------------------------------------------------------------------
# 6. SECURITY AND PRIVACY
# ---------------------------------------------------------------------------

# TC30 - User authentication: a wrong password is denied; the correct one still works.
p.reset()
p.create_user("alice", password="correct-horse-1")
bad = p.login("alice", "wrong-password")
good = p.login("alice", "correct-horse-1")
ok = bad["ok"] is False and good["ok"] is True
if ok:
    print("TC30 PASS")
else:
    print("TC30 FAIL")

# TC31 - Data isolation: user U0002 cannot read user U0001's records.
p.reset()
p.submit_sleep_entry("U0001", dict(base))
r = p.read_record(requester_id="U0002", owner_id="U0001")
ok = r["ok"] is False
if ok:
    print("TC31 PASS")
else:
    print("TC31 FAIL")

# TC32 - Sensitive data handling: sleep data is encrypted at rest.
p.reset()
p.submit_sleep_entry("U0001", dict(base))
ok = p.storage_encrypted() is True
if ok:
    print("TC32 PASS")
else:
    print("TC32 FAIL")

# TC33 - Missing consent: wearable connection without consent is refused,
#        and data sent by the wearable is not imported.
p.reset()
c = p.connect_wearable("U0001", consent_given=False)
p.import_wearable_payload("U0001", dict(base))
ok = c["ok"] is False and p.sleep_history("U0001") == []
if ok:
    print("TC33 PASS")
else:
    print("TC33 FAIL")

# TC34 - Account deletion: after deletion, no sleep data remains retrievable.
p.reset()
p.submit_sleep_entry("U0001", dict(base, Date="2026-02-01"))
p.submit_sleep_entry("U0001", dict(base, Date="2026-02-02", Bedtime="23:30"))
present_before = p.user_data_present("U0001")
d = p.delete_user_data("U0001")
present_after = p.user_data_present("U0001")
ok = present_before is True and d["ok"] is True and present_after is False \
    and p.sleep_history("U0001") == []
if ok:
    print("TC34 PASS")
else:
    print("TC34 FAIL")
