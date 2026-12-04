#!/usr/bin/env python3
"""
segregate_sleep_dataset.py

Splits the combined sleep_health_dataset.csv into six linked, normalised tables.

* Does NOT generate records.
* Does NOT change, recalculate or reorder any existing value.
* Verifies every output against the source file and writes a validation report.

Usage:
    python segregate_sleep_dataset.py --src sleep_health_dataset.csv \
        --dictionary data_dictionary.csv --outdir ./normalized
"""

import argparse
import os

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt  # noqa: E402
from matplotlib.patches import FancyBboxPatch  # noqa: E402
import numpy as np  # noqa: E402
import pandas as pd  # noqa: E402

KEY = "Sleep_Session_ID"
CHILDREN = ["Sleep_Stages", "Physiological_Data", "Lifestyle_Environment", "Prediction_Targets"]

USER_COLS = ["User_ID", "Age", "Gender", "Occupation", "BMI"]
SESSION_COLS = [KEY, "User_ID", "Date", "Bedtime", "Sleep_Onset_Time", "Wake_Up_Time",
                "Total_Sleep_Duration_Min", "Time_In_Bed_Min", "Sleep_Onset_Latency_Min",
                "Wake_After_Sleep_Onset_Min", "Sleep_Efficiency_Percent", "Sleep_Cycle_Count",
                "Awakenings_Count"]
STAGE_COLS = [KEY, "User_ID", "Date", "REM_Duration_Min", "REM_Percentage", "REM_Latency_Min",
              "Deep_Sleep_Duration_Min", "Deep_Sleep_Percentage", "Light_Sleep_Duration_Min",
              "Light_Sleep_Percentage"]
PHYS_COLS = [KEY, "User_ID", "Date", "Average_Heart_Rate_BPM", "Resting_Heart_Rate_BPM",
             "Average_HRV_ms", "Average_Respiratory_Rate", "Blood_Oxygen_SpO2_Percent",
             "Skin_Temperature_Deviation_C"]
LIFE_COLS = [KEY, "User_ID", "Date", "Daily_Screen_Time_Hours", "Screen_Time_Before_Bed_Min",
             "Caffeine_Intake_Mg", "Last_Caffeine_Time", "Exercise_Duration_Min", "Stress_Level",
             "Alcohol_Consumption", "Nap_Duration_Min", "Sleep_Environment_Noise_dB",
             "Sleep_Environment_Temperature_C"]
TARGET_COLS = [KEY, "User_ID", "Date", "Sleep_Quality_Score", "Sleep_Quality_Category",
               "Sleep_Irregularity_Score", "Sleep_Health_Risk_Category", "Night_Index",
               "Irregularity_Window_Nights", "Chronological_Split"]

# name -> (columns, csv file name, grain, primary key)
TABLES = {
    "User_Profile": (USER_COLS, "user_profile.csv", "One row per individual", ["User_ID"]),
    "Sleep_Sessions": (SESSION_COLS, "sleep_sessions.csv", "One row per individual per sleep session", [KEY]),
    "Sleep_Stages": (STAGE_COLS, "sleep_stages.csv", "One row per sleep session", [KEY]),
    "Physiological_Data": (PHYS_COLS, "physiological_data.csv", "One row per sleep session", [KEY]),
    "Lifestyle_Environment": (LIFE_COLS, "lifestyle_environment.csv", "One row per sleep session", [KEY]),
    "Prediction_Targets": (TARGET_COLS, "prediction_targets.csv", "One row per sleep session", [KEY]),
}

# Columns that hold text. Everything else in the source is numeric.
STRING_COLS = {"User_ID", "Gender", "Occupation", "Date", "Bedtime", "Sleep_Onset_Time",
               "Wake_Up_Time", "Last_Caffeine_Time", "Alcohol_Consumption",
               "Sleep_Quality_Category", "Sleep_Health_Risk_Category", "Chronological_Split", KEY}

SQL_TYPES = {
    "User_ID": "VARCHAR(10)", "Age": "SMALLINT", "Gender": "VARCHAR(20)",
    "Occupation": "VARCHAR(80)", "BMI": "DECIMAL(4,1)", KEY: "VARCHAR(10)", "Date": "DATE",
    "Bedtime": "TIME", "Sleep_Onset_Time": "TIME", "Wake_Up_Time": "TIME",
    "Total_Sleep_Duration_Min": "SMALLINT", "Time_In_Bed_Min": "SMALLINT",
    "Sleep_Onset_Latency_Min": "SMALLINT", "Wake_After_Sleep_Onset_Min": "SMALLINT",
    "Sleep_Efficiency_Percent": "DECIMAL(4,1)", "Sleep_Cycle_Count": "SMALLINT",
    "Awakenings_Count": "SMALLINT", "REM_Duration_Min": "SMALLINT", "REM_Percentage": "DECIMAL(4,1)",
    "REM_Latency_Min": "SMALLINT", "Deep_Sleep_Duration_Min": "SMALLINT",
    "Deep_Sleep_Percentage": "DECIMAL(4,1)", "Light_Sleep_Duration_Min": "SMALLINT",
    "Light_Sleep_Percentage": "DECIMAL(4,1)", "Average_Heart_Rate_BPM": "DECIMAL(4,1)",
    "Resting_Heart_Rate_BPM": "SMALLINT", "Average_HRV_ms": "DECIMAL(5,1)",
    "Average_Respiratory_Rate": "DECIMAL(4,1)", "Blood_Oxygen_SpO2_Percent": "DECIMAL(4,1)",
    "Skin_Temperature_Deviation_C": "DECIMAL(4,2)", "Daily_Screen_Time_Hours": "DECIMAL(3,1)",
    "Screen_Time_Before_Bed_Min": "SMALLINT", "Caffeine_Intake_Mg": "SMALLINT",
    "Last_Caffeine_Time": "TIME", "Exercise_Duration_Min": "SMALLINT", "Stress_Level": "SMALLINT",
    "Alcohol_Consumption": "VARCHAR(12)", "Nap_Duration_Min": "SMALLINT",
    "Sleep_Environment_Noise_dB": "DECIMAL(4,1)", "Sleep_Environment_Temperature_C": "DECIMAL(4,1)",
    "Sleep_Quality_Score": "SMALLINT", "Sleep_Quality_Category": "VARCHAR(10)",
    "Sleep_Irregularity_Score": "SMALLINT", "Sleep_Health_Risk_Category": "VARCHAR(10)",
    "Night_Index": "SMALLINT", "Irregularity_Window_Nights": "SMALLINT",
    "Chronological_Split": "VARCHAR(5)",
}

# Foreign keys: table -> list of (local columns, referenced table, referenced columns)
FOREIGN_KEYS = {
    "Sleep_Sessions": [(["User_ID"], "User_Profile", ["User_ID"])],
}
for _child in CHILDREN:
    FOREIGN_KEYS[_child] = [(["Sleep_Session_ID", "User_ID", "Date"], "Sleep_Sessions",
                             ["Sleep_Session_ID", "User_ID", "Date"])]


# ---------------------------------------------------------------------------
# Loading and typing (no values are altered)
# ---------------------------------------------------------------------------
def load_source(path):
    """Read every cell as text so that nothing is re-interpreted on load."""
    return pd.read_csv(path, dtype=str, keep_default_na=False)


def to_typed(df):
    """Convert numeric columns to numbers. Text columns are left as text."""
    out = df.copy()
    for c in out.columns:
        if c not in STRING_COLS:
            out[c] = pd.to_numeric(out[c], errors="raise")
    return out


def add_session_ids(src):
    """Surrogate key from source row order: SS0001 is the first source record."""
    out = src.copy().reset_index(drop=True)
    out.insert(0, KEY, [f"SS{i + 1:04d}" for i in range(len(out))])
    return out


def offset_from_clock(hhmm):
    h, m = (int(x) for x in hhmm.split(":"))
    return (h * 60 + m - 18 * 60) % 1440


# ---------------------------------------------------------------------------
# Building the six tables
# ---------------------------------------------------------------------------
def build_tables(src_raw):
    raw = add_session_ids(src_raw)
    typed = to_typed(raw)

    # User attributes must be identical for every record of the same person.
    for c in ["Age", "Gender", "Occupation", "BMI"]:
        if (typed.groupby("User_ID")[c].nunique() > 1).any():
            raise ValueError(f"User attribute {c} varies within a user; cannot normalise.")

    tables = {"User_Profile": typed.drop_duplicates("User_ID")[USER_COLS].reset_index(drop=True)}
    for name in ["Sleep_Sessions"] + CHILDREN:
        cols = TABLES[name][0]
        tables[name] = typed[cols].reset_index(drop=True)
    return raw, typed, tables


# ---------------------------------------------------------------------------
# Comparison against the source
# ---------------------------------------------------------------------------
def compare_table(name, cand, ref_typed):
    """Return per-column mismatch counts and the number of unmatched rows."""
    if name == "User_Profile":
        ref = ref_typed.drop_duplicates("User_ID").set_index("User_ID")
        cd = cand.set_index("User_ID")
    else:
        ref = ref_typed.set_index(KEY)
        cd = cand.set_index(KEY)
    if not cd.index.is_unique:
        return None, -1
    cd = cd.reindex(ref.index)
    unmatched = int(cd.isna().all(axis=1).sum())
    mism = {}
    for c in cd.columns:
        r, v = ref[c], cd[c]
        if c in STRING_COLS:
            eq = r.astype(str).to_numpy() == v.astype(str).to_numpy()
        else:
            eq = r.to_numpy(float) == v.to_numpy(float)
        mism[c] = int((~eq).sum())
    return mism, unmatched


def text_differences(name, cand_raw, src_raw_with_key):
    """Cell-level text comparison of a written CSV against the source text."""
    if name == "User_Profile":
        ref = src_raw_with_key.drop_duplicates("User_ID").set_index("User_ID")
        cd = cand_raw.set_index("User_ID")
    else:
        ref = src_raw_with_key.set_index(KEY)
        cd = cand_raw.set_index(KEY)
    cd = cd.reindex(ref.index)
    diff = 0
    for c in cd.columns:
        diff += int((ref[c].astype(str).to_numpy() != cd[c].astype(str).to_numpy()).sum())
    return diff


# ---------------------------------------------------------------------------
# Structural checks
# ---------------------------------------------------------------------------
def structural_checks(tables, typed, src_raw):
    checks = []

    def add(name, ok, detail):
        checks.append((name, bool(ok), detail))

    prof = tables["User_Profile"]
    sess = tables["Sleep_Sessions"]
    n_src = len(src_raw)
    n_users = src_raw["User_ID"].nunique()

    add("Source row count recorded", n_src == 2000, f"{n_src} source rows")
    add("Output row count: Sleep_Sessions equals source rows", len(sess) == n_src,
        f"Sleep_Sessions {len(sess)} vs source {n_src}")
    add("Unique individuals: User_Profile equals source distinct User_ID", len(prof) == n_users,
        f"User_Profile {len(prof)} vs source {n_users}")

    for name in CHILDREN:
        add(f"Output row count: {name} equals source rows", len(tables[name]) == n_src,
            f"{name} {len(tables[name])} vs source {n_src}")

    add("Primary key: User_Profile.User_ID is unique and non-empty",
        prof["User_ID"].is_unique and (prof["User_ID"] != "").all(),
        f"{prof['User_ID'].nunique()} unique of {len(prof)}")
    add("Primary key: Sleep_Sessions.Sleep_Session_ID is unique and non-empty",
        sess[KEY].is_unique and (sess[KEY] != "").all(),
        f"{sess[KEY].nunique()} unique of {len(sess)}")
    add("Unique (User_ID, Date) in Sleep_Sessions",
        not sess.duplicated(["User_ID", "Date"]).any(), "No user has two sessions on the same date")

    orphan_users = int((~sess["User_ID"].isin(prof["User_ID"])).sum())
    add("Foreign key: Sleep_Sessions.User_ID exists in User_Profile", orphan_users == 0,
        f"{orphan_users} orphan sessions")

    unused = int((~prof["User_ID"].isin(sess["User_ID"])).sum())
    add("No individual without sessions", unused == 0, f"{unused} individuals without sessions")

    for name in CHILDREN:
        t = tables[name]
        orphans = int((~t[KEY].isin(sess[KEY])).sum())
        missing = int((~sess[KEY].isin(t[KEY])).sum())
        dupes = int(t[KEY].duplicated().sum())
        add(f"Foreign key: {name}.Sleep_Session_ID exists in Sleep_Sessions (one row per session)",
            orphans == 0 and missing == 0 and dupes == 0,
            f"orphans {orphans}, sessions missing from this table {missing}, duplicates {dupes}")

        m = t.merge(sess[[KEY, "User_ID", "Date"]], on=KEY, suffixes=("", "_s"))
        mism = int(((m["User_ID"] != m["User_ID_s"]) | (m["Date"] != m["Date_s"])).sum())
        add(f"Relationship integrity: {name} User_ID and Date match their session", mism == 0,
            f"{mism} mismatches")

    # Chronology within each individual
    pt = tables["Prediction_Targets"].sort_values(["User_ID", "Night_Index"])
    bad_order = 0
    for _, g in pt.groupby("User_ID"):
        dates = pd.to_datetime(g["Date"]).to_numpy()
        nights = g["Night_Index"].to_numpy()
        if not (np.all(np.diff(dates) > np.timedelta64(0, "D")) and
                np.array_equal(nights, np.arange(1, len(nights) + 1))):
            bad_order += 1
    add("Chronological order: dates strictly increase and Night_Index runs 1..n per individual",
        bad_order == 0, f"{bad_order} individuals out of order")

    dates_ok = bool(pd.to_datetime(sess["Date"], format="%Y-%m-%d", errors="coerce").notna().all())
    add("Date values parse as YYYY-MM-DD", dates_ok, "All Date values are valid calendar dates")

    onset = sess["Sleep_Onset_Time"].map(offset_from_clock)
    wake = sess["Wake_Up_Time"].map(offset_from_clock)
    bed = sess["Bedtime"].map(offset_from_clock)
    onset_ok = bool(((onset - bed) % 1440 == sess["Sleep_Onset_Latency_Min"]).all())
    wake_ok = bool(((wake - bed) % 1440 == sess["Time_In_Bed_Min"] % 1440).all())
    add("Timing: onset = bedtime + latency; wake = bedtime + time in bed", onset_ok and wake_ok,
        f"onset consistent {onset_ok}; wake consistent {wake_ok}")

    se_err = float((100 * sess["Total_Sleep_Duration_Min"] / sess["Time_In_Bed_Min"]
                    - sess["Sleep_Efficiency_Percent"]).abs().max())
    add("Sleep efficiency recomputes from stored duration and time in bed (tolerance 0.05)",
        se_err <= 0.05, f"max deviation {se_err:.3f}")

    st = tables["Sleep_Stages"].merge(sess[[KEY, "Total_Sleep_Duration_Min"]], on=KEY)
    stage_sum_err = int((st["REM_Duration_Min"] + st["Deep_Sleep_Duration_Min"]
                         + st["Light_Sleep_Duration_Min"] - st["Total_Sleep_Duration_Min"]).abs().max())
    add("Stage durations add up to total sleep duration in every session", stage_sum_err == 0,
        f"max absolute error {stage_sum_err} min")

    missing_cells = {n: int(t.isna().sum().sum()) for n, t in tables.items()}
    add("No missing values in any table", sum(missing_cells.values()) == 0,
        ", ".join(f"{n} {v}" for n, v in missing_cells.items()))

    ids_fmt = bool(sess[KEY].str.fullmatch(r"SS\d{4}").all())
    add("Sleep_Session_ID format SSnnnn and unique", ids_fmt and sess[KEY].is_unique,
        f"format valid: {ids_fmt}")
    return checks


def split_checks(tables, src_raw):
    pt = tables["Prediction_Targets"]
    src_counts = src_raw["Chronological_Split"].value_counts().to_dict()
    out_counts = pt["Chronological_Split"].value_counts().to_dict()
    same_counts = src_counts == out_counts
    tr = pd.to_datetime(pt.loc[pt["Chronological_Split"] == "train", "Date"])
    te = pd.to_datetime(pt.loc[pt["Chronological_Split"] == "test", "Date"])
    boundary_ok = bool(tr.max() < te.min())
    return [
        ("Chronological split: train/test counts equal the source", same_counts,
         f"source {src_counts}; output {out_counts}"),
        ("Chronological split: every train date is earlier than every test date", boundary_ok,
         f"last train {tr.max().date()}, first test {te.min().date()}"),
    ]


# ---------------------------------------------------------------------------
# Output writers
# ---------------------------------------------------------------------------
def write_csvs(tables, outdir):
    for name, (_, fname, _, _) in TABLES.items():
        tables[name].to_csv(os.path.join(outdir, fname), index=False)


def write_excel(tables, outdir, path):
    with pd.ExcelWriter(path, engine="openpyxl") as xw:
        for name in TABLES:
            tables[name].to_excel(xw, sheet_name=name, index=False)
        for ws in xw.book.worksheets:
            ws.freeze_panes = "A2"
            ws.auto_filter.ref = ws.dimensions
            for col_cells in ws.columns:
                width = max(len(str(c.value)) if c.value is not None else 0 for c in col_cells)
                ws.column_dimensions[col_cells[0].column_letter].width = min(max(10, width + 2), 40)


def build_dictionary(dict_path):
    base = pd.read_csv(dict_path, dtype=str, keep_default_na=False)
    desc = {r["Column_Name"]: (r["Description"], r["Unit"]) for _, r in base.iterrows()}
    rows = []
    for name, (cols, _, grain, pk) in TABLES.items():
        fk_local = {c for lc, _, _ in FOREIGN_KEYS.get(name, []) for c in lc}
        for c in cols:
            if c == KEY:
                description, unit = ("Surrogate primary key generated from source row order "
                                     "(SS0001 = first source record)", "-")
                origin = "Generated key (not in source)"
                source = "(none)"
            else:
                description, unit = desc.get(c, ("", ""))
                origin = "Source column"
                if c in fk_local and name != "User_Profile":
                    origin = "Source column, copied as foreign key"
                source = c
                if c == KEY:
                    source = "(none)"
            key = []
            if c in pk:
                key.append("PK")
            if c in fk_local:
                key.append("FK")
            if c == "User_ID" and name == "User_Profile":
                key = ["PK"]
            if c == KEY and name != "Sleep_Sessions":
                key.append("FK")
            rows.append({
                "Table": name, "Column": c, "Source_Column": source,
                "SQL_Type": SQL_TYPES.get(c, "VARCHAR(10)"), "Key": " + ".join(key),
                "Nullable": "NO", "Description": description, "Unit": unit, "Origin": origin,
            })
    return pd.DataFrame(rows)


def build_schema_md(tables, dictionary):
    lines = [
        "# Database Schema: Synthetic Sleep Dataset (Normalised)",
        "",
        "This schema describes six linked tables created by splitting `sleep_health_dataset.csv`.",
        "All records and values come from that file. No records were generated, and no values were changed.",
        "The data are SYNTHETIC and are not clinical or medical data.",
        "",
        "## Tables",
        "",
        "| Table | Rows | Grain | Primary key | File |",
        "|---|---|---|---|---|",
    ]
    for name, (cols, fname, grain, pk) in TABLES.items():
        lines.append(f"| {name} | {len(tables[name])} | {grain} | {', '.join(pk)} | `{fname}` |")

    lines += ["", "## Relationships", "",
              "| Parent (primary key) | Child (foreign key) | Cardinality |", "|---|---|---|",
              "| User_Profile.User_ID | Sleep_Sessions.User_ID | 1 : many (one person, many nights) |"]
    for child in CHILDREN:
        lines.append(f"| Sleep_Sessions.Sleep_Session_ID (with User_ID, Date) | {child} "
                     f"(Sleep_Session_ID, User_ID, Date) | 1 : 1 (one row per session) |")

    lines += ["", "Each child carries `User_ID` and `Date` as well as `Sleep_Session_ID`. "
              "A composite foreign key ties all three to the session, so a child row can only "
              "point at a session with the same person and date.", "",
              "## Column reference", ""]
    for name, (cols, _, _, _) in TABLES.items():
        lines += [f"### {name}", "", "| Column | SQL type | Key | Source | Description | Unit |",
                  "|---|---|---|---|---|---|"]
        sub = dictionary[dictionary["Table"] == name]
        for _, r in sub.iterrows():
            desc = r["Description"].replace("|", "/")
            lines.append(f"| {r['Column']} | {r['SQL_Type']} | {r['Key'] or '-'} | "
                         f"{r['Source_Column']} | {desc} | {r['Unit']} |")
        lines.append("")

    lines += ["## SQL DDL (PostgreSQL; MySQL 8.0.16+ enforces CHECK constraints)", "", "```sql"]
    for name, (cols, _, _, pk) in TABLES.items():
        lines.append(f"CREATE TABLE {name} (")
        defs = []
        for c in cols:
            nn = "NOT NULL"
            if c == pk[0] and len(pk) == 1:
                defs.append(f"    {c} {SQL_TYPES[c]} {nn} PRIMARY KEY")
            else:
                defs.append(f"    {c} {SQL_TYPES[c]} {nn}")
        if name == "Sleep_Sessions":
            defs.append("    UNIQUE (Sleep_Session_ID, User_ID, Date)")
            defs.append("    UNIQUE (User_ID, Date)")
        for local, ref_t, ref_c in FOREIGN_KEYS.get(name, []):
            defs.append(f"    FOREIGN KEY ({', '.join(local)}) REFERENCES {ref_t} ({', '.join(ref_c)})")
        lines.append(",\n".join(defs))
        lines.append(");")
        lines.append("")
    lines += ["```", "", "## Import order", "",
              "1. `User_Profile`", "2. `Sleep_Sessions`",
              "3. `Sleep_Stages`, `Physiological_Data`, `Lifestyle_Environment`, `Prediction_Targets` (any order)", "",
              "## Notes", "",
              "- `Date` is stored as a calendar date. `Bedtime`, `Sleep_Onset_Time`, `Wake_Up_Time` and "
              "`Last_Caffeine_Time` are stored as TIME (HH:MM).",
              "- `Wake_Up_Time` can be earlier in the clock day than `Bedtime` when the night crosses midnight. "
              "Use `Time_In_Bed_Min` for durations, not clock subtraction.",
              "- Rule-based targets (`Sleep_Quality_*`, `Sleep_Health_Risk_Category`) are synthetic. "
              "`Sleep_Irregularity_Score` uses the session's own night, so exclude it from future-duration models.",
              "- A CHECK that stage durations sum to total sleep time spans two tables, so it is enforced by the "
              "pipeline and by the validation report rather than by a single-table constraint.",
              "- `Chronological_Split` is preserved from the source. Use it for train/test separation.",
              ""]
    return "\n".join(lines)


def draw_diagram(tables, path):
    fig, ax = plt.subplots(figsize=(15, 9))
    ax.set_xlim(0, 15)
    ax.set_ylim(0, 9.8)
    ax.axis("off")

    def box(x, y, w, h, title, lines, color):
        ax.add_patch(FancyBboxPatch((x, y), w, h, boxstyle="round,pad=0.05,rounding_size=0.15",
                                    linewidth=1.5, edgecolor="#333", facecolor=color))
        ax.text(x + 0.2, y + h - 0.35, title, fontsize=12, weight="bold", va="top")
        ax.text(x + 0.2, y + h - 0.85, "\n".join(lines), fontsize=9, va="top", family="monospace")

    def link(x1, y1, x2, y2, label, t=0.5):
        ax.annotate("", xy=(x2, y2), xytext=(x1, y1),
                    arrowprops=dict(arrowstyle="-|>", lw=1.6, color="#333"))
        ax.text(x1 + t * (x2 - x1), y1 + t * (y2 - y1), label, fontsize=10, ha="center", va="center",
                bbox=dict(facecolor="white", edgecolor="#333", pad=2, boxstyle="round,pad=0.2"))

    box(0.4, 3.3, 3.8, 2.6, "User_Profile",
        ["PK  User_ID", "    Age, Gender,", "    Occupation, BMI",
         f"rows: {len(tables['User_Profile'])}"], "#dbeafe")
    box(5.0, 1.0, 4.0, 6.9, "Sleep_Sessions",
        ["PK  Sleep_Session_ID", "FK  User_ID -> User_Profile", "    Date", "    Bedtime",
         "    Sleep_Onset_Time", "    Wake_Up_Time", "    Total_Sleep_Duration_Min",
         "    Time_In_Bed_Min", "    Sleep_Onset_Latency_Min", "    Wake_After_Sleep_Onset_Min",
         "    Sleep_Efficiency_Percent", "    Sleep_Cycle_Count", "    Awakenings_Count",
         f"rows: {len(tables['Sleep_Sessions'])}"], "#dcfce7")
    child_specs = [
        ("Sleep_Stages", "REM, deep, light, REM latency"),
        ("Physiological_Data", "heart rate, HRV, SpO2, respiration"),
        ("Lifestyle_Environment", "screens, caffeine, stress, noise"),
        ("Prediction_Targets", "quality, irregularity, risk, split"),
    ]
    ys = [6.9, 4.9, 2.9, 0.9]
    ch_h = 1.75
    for (name, desc), y in zip(child_specs, ys):
        box(10.6, y, 4.1, ch_h, name,
            ["PK/FK  Sleep_Session_ID", "FK      User_ID, Date", f"{desc}",
             f"rows: {len(tables[name])}"], "#fef9c3")

    link(4.2, 4.6, 5.0, 4.6, "1 : many")
    for y in ys:
        link(9.0, 4.5, 10.6, y + ch_h / 2, "1 : 1", t=0.7)
    ax.text(7.5, 9.4, "Synthetic sleep dataset: normalised relational schema", fontsize=14,
            ha="center", weight="bold")
    ax.text(7.5, 0.3, "Keys: PK = primary key, FK = foreign key. Child tables also carry User_ID and Date, "
            "enforced by a composite foreign key.", fontsize=9, ha="center", style="italic")
    fig.savefig(path, dpi=150, bbox_inches="tight")
    plt.close(fig)


def write_report(path, src_raw, tables, structural, splits, value_results, roundtrip):
    lines = [
        "SEGREGATION VALIDATION REPORT",
        "=" * 60,
        "Source: sleep_health_dataset.csv (synthetic data; not clinical or medical data)",
        "",
        "ROW AND KEY COUNTS",
        "-" * 60,
        f"Original rows:                 {len(src_raw)}",
        f"Original columns:              {src_raw.shape[1]}",
        f"Original distinct individuals: {src_raw['User_ID'].nunique()}",
        f"Final User_Profile rows:       {len(tables['User_Profile'])}  (unique users)",
        f"Final Sleep_Sessions rows:     {len(tables['Sleep_Sessions'])}  (unique sessions)",
    ]
    for name in CHILDREN:
        lines.append(f"Final {name} rows:".ljust(34) + f"{len(tables[name])}")
    lines.append("")

    allchecks = structural + splits
    passed = sum(1 for _, ok, _ in allchecks if ok)
    lines += [f"CHECKS PASSED: {passed} of {len(allchecks)}", "", "STRUCTURE, KEYS AND RELATIONSHIPS", "-" * 60]
    for name, ok, detail in allchecks:
        lines.append(f"[{'PASS' if ok else 'FAIL'}] {name}")
        lines.append(f"        {detail}")

    lines += ["", "VALUE PRESERVATION (exact comparison with the source, column by column)", "-" * 60]
    for label, res in value_results:
        total_mism = sum(res["mismatches"].values()) + res["unmatched"]
        lines.append(f"[{'PASS' if total_mism == 0 else 'FAIL'}] {label}: {total_mism} mismatched or missing values")
    lines.append("")
    lines.append("Columns compared in the in-memory check, by table:")
    for name, mism in value_results[0][1]["by_table"].items():
        lines.append(f"  {name}: {len(mism)} columns, all match" if all(v == 0 for v in mism.values())
                     else f"  {name}: MISMATCHES {mism}")

    lines += ["", "ROUND-TRIP FILE CHECKS", "-" * 60]
    for label, ok, detail in roundtrip:
        lines.append(f"[{'PASS' if ok else 'FAIL'}] {label}")
        lines.append(f"        {detail}")

    mapped = set()
    for name, (cols, _, _, _) in TABLES.items():
        mapped.update(c for c in cols if c != KEY)
    unmapped = [c for c in src_raw.columns if c not in mapped]
    extra = sorted(mapped - set(src_raw.columns))
    lines += ["", "COLUMN MAPPING", "-" * 60,
              f"Source columns mapped to a table: {len(mapped)} of {src_raw.shape[1]}",
              f"Unmapped source columns: {unmapped if unmapped else 'none'}",
              f"Columns not present in source: {extra if extra else 'none'}",
              "Keys added (not in source): Sleep_Session_ID (SS0001 to SS2000)",
              "Helper columns retained: Last_Caffeine_Time, Night_Index, Irregularity_Window_Nights, "
              "Chronological_Split",
              "", "ISSUES AND NOTES", "-" * 60,
              "No source column was dropped or altered. No record was added or removed.",
              "User_ID and Date are copied into child tables as composite foreign keys. Their consistency is checked above.",
              "Excel note: Date and time fields are stored as text so that their values are exactly as in the source."]
    with open(path, "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")


# ---------------------------------------------------------------------------
# Main
# ---------------------------------------------------------------------------
def main():
    ap = argparse.ArgumentParser(description="Segregate the combined sleep dataset into linked tables.")
    ap.add_argument("--src", default="sleep_health_dataset.csv")
    ap.add_argument("--dictionary", default="data_dictionary.csv")
    ap.add_argument("--outdir", default="normalized")
    args = ap.parse_args()
    os.makedirs(args.outdir, exist_ok=True)

    src_raw = load_source(args.src)
    expected_cols = 46
    if src_raw.shape[1] != expected_cols:
        raise SystemExit(f"Expected {expected_cols} source columns, found {src_raw.shape[1]}")

    raw_keyed, typed, tables = build_tables(src_raw)

    # Column coverage: every source column must be mapped, and nothing may be invented.
    mapped = set()
    for cols, _, _, _ in TABLES.values():
        mapped.update(c for c in cols if c != KEY)
    if set(src_raw.columns) - mapped:
        raise SystemExit(f"Unmapped source columns: {sorted(set(src_raw.columns) - mapped)}")

    structural = structural_checks(tables, typed, src_raw)
    splits = split_checks(tables, src_raw)

    # In-memory value comparison
    by_table = {}
    total_mism = 0
    total_unmatched = 0
    for name in TABLES:
        mism, unmatched = compare_table(name, tables[name], typed)
        by_table[name] = mism
        total_mism += sum(mism.values())
        total_unmatched += max(unmatched, 0)
    value_results = [("In-memory tables vs source", {"mismatches": {}, "unmatched": total_unmatched,
                                                     "by_table": by_table})]
    value_results[0][1]["mismatches"] = {k: v for d in by_table.values() for k, v in d.items()}
    if total_mism != 0:
        value_results[0][1]["mismatches"]["_total"] = total_mism

    # Write deliverables
    write_csvs(tables, args.outdir)
    write_excel(tables, args.outdir, os.path.join(args.outdir, "sleep_health_normalized.xlsx"))
    dictionary = build_dictionary(args.dictionary)
    dictionary.to_csv(os.path.join(args.outdir, "data_dictionary.csv"), index=False)
    with open(os.path.join(args.outdir, "database_schema.md"), "w", encoding="utf-8") as fh:
        fh.write(build_schema_md(tables, dictionary))
    draw_diagram(tables, os.path.join(args.outdir, "relationship_diagram.png"))

    # Read back the files that were written and compare with the source
    roundtrip = []
    csv_ok = True
    text_diff_total = 0
    csv_back = {}
    for name, (cols, fname, _, _) in TABLES.items():
        raw_back = pd.read_csv(os.path.join(args.outdir, fname), dtype=str, keep_default_na=False)
        typed_back = to_typed(raw_back)
        csv_back[name] = typed_back
        mism, unmatched = compare_table(name, typed_back, typed)
        bad = sum(mism.values()) + max(unmatched, 0)
        csv_ok = csv_ok and bad == 0
        text_diff_total += text_differences(name, raw_back, raw_keyed)
    roundtrip.append(("CSV files read back: all values equal the source", csv_ok,
                      "Every table compared cell by cell with the source"))
    roundtrip.append(("CSV files read back: text identical to source text", text_diff_total == 0,
                      f"{text_diff_total} differing cells"))

    xl = pd.read_excel(os.path.join(args.outdir, "sleep_health_normalized.xlsx"), sheet_name=None)
    xl_ok = True
    for name in TABLES:
        back = to_typed(xl[name].astype({c: str for c in xl[name].columns if c in STRING_COLS}))
        mism, unmatched = compare_table(name, back, typed)
        xl_ok = xl_ok and (sum(mism.values()) + max(unmatched, 0) == 0)
    sheets_ok = list(xl.keys()) == list(TABLES.keys())
    roundtrip.append(("Excel workbook read back: six sheets in order, values equal the source",
                      xl_ok and sheets_ok, f"sheets {list(xl.keys())}"))

    report = os.path.join(args.outdir, "segregation_validation_report.txt")
    write_report(report, src_raw, tables, structural, splits, value_results, roundtrip)

    checks_all = structural + splits
    failed = [n for n, ok, _ in checks_all if not ok] + [r[0] for r in roundtrip if not r[1]]
    print(f"Structural/split checks: {sum(1 for _, ok, _ in checks_all if ok)}/{len(checks_all)} passed")
    print(f"Value mismatches in memory: {total_mism}; unmatched rows: {total_unmatched}")
    print(f"Round-trip: CSV ok={csv_ok}, text diffs={text_diff_total}, Excel ok={xl_ok and sheets_ok}")
    if failed:
        print("FAILED:", failed)
    print("Written to", os.path.abspath(args.outdir))


if __name__ == "__main__":
    main()
