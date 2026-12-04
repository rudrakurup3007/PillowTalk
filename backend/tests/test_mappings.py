import random
from ml import mappings as M


def setup_function(_):
    M.set_rng(random.Random(0))


def test_gender_and_buckets_never_randomised():
    assert M.gender_to_model("Prefer not to say") is None and M.gender_to_model(None) is None
    assert M.gender_to_model("Female") == "Female"
    assert M.LATENCY["15to30"] == 22 and M.NOISE["very_noisy"] == 68  # fixed midpoints


def test_occupation_in_group_and_all_values_appear():
    for ui, group in M.OCCUPATION_GROUPS.items():
        seen = {M.map_occupation(ui)[0] for _ in range(500)}
        assert seen == set(group), ui
    assert M.map_occupation("Student") == ("Student or part-time", False)
    assert M.map_occupation("Other")[1] is True


def test_alcohol_rules():
    assert M.map_alcohol("Never") == ("No alcohol", False)
    assert M.map_alcohol("Frequently") == ("Heavy", False)
    seen = {M.map_alcohol("Occasionally")[0] for _ in range(200)}
    assert seen == {"Light", "Moderate"}


def test_stress_pairs():
    for ui, pair in M.STRESS_PAIRS.items():
        seen = {M.map_stress(ui)[0] for _ in range(200)}
        assert seen == set(pair)
    assert [min(p) for p in M.STRESS_PAIRS.values()] == [1, 3, 5, 7, 9]


def test_fixed_rng_is_stable():
    M.set_rng(random.Random(42)); a = [M.map_stress(3)[0] for _ in range(10)]
    M.set_rng(random.Random(42)); b = [M.map_stress(3)[0] for _ in range(10)]
    assert a == b


def test_set_groups_rejects_empty():
    try:
        M.set_groups({"Student": [], "Working Professional": ["x"], "Self-employed": ["y"], "Other": ["z"]})
    except ValueError:
        return
    raise AssertionError("expected ValueError")


def test_quality_bands():
    assert [M.quality_from_score(s) for s in (85, 84, 70, 69, 50, 49)] == ["Excellent", "Good", "Good", "Fair", "Fair", "Poor"]
