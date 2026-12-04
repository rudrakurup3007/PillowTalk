from services import sleep_service as S


def test_contract_example():
    d = S.derive("23:15", "07:00", 22, 1)
    assert (d["time_in_bed_min"], d["total_sleep_min"], d["efficiency_pct"], d["sleep_cycle_count"],
            d["sleep_onset_time"]) == (465, 433, 93, 5, "23:37")
    assert S.bmi_of(166, 59) == 21.4


def test_crosses_midnight_and_clamps():
    assert S.derive("22:00", "06:00", 10, 0)["time_in_bed_min"] == 480
    assert S.derive("23:50", "00:55", 70, 5)["total_sleep_min"] == 30  # floor at 30


def test_irregularity():
    assert S.irregularity("23:00", "07:00", [("23:00", "07:00")])[0] == 8  # floor of formula
    score, warn = S.irregularity("23:15", "07:00", [])
    assert warn and score == 3
    assert S.irregularity("01:00", "09:00", [("23:00", "07:00")] * 3)[0] == 94


def test_stage_pct_all_or_none():
    assert S.stage_percentages(90, None, 100)["rem_pct"] is None
