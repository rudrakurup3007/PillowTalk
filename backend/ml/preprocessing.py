"""Build one model-input row. Names follow the dataset vocabulary used in the API contract.
Clock fields become <Name>_sin / <Name>_cos (2*pi*minutes/1440). Missing numbers are NaN so the
saved imputer fills them - values are never invented here."""
import math
from typing import Any

import numpy as np

CLOCK_FIELDS = ("Bedtime", "Sleep_Onset_Time", "Wake_Up_Time", "Last_Caffeine_Time")


def _minutes(hhmm: str | None):
    if not hhmm:
        return None
    h, m = hhmm.split(":")[:2]
    return int(h) * 60 + int(m)


def add_clock_features(values: dict[str, Any]) -> dict[str, Any]:
    out = dict(values)
    for name in CLOCK_FIELDS:
        mins = _minutes(values.get(name))
        ang = None if mins is None else 2 * math.pi * mins / 1440
        out[f"{name}_sin"] = np.nan if ang is None else math.sin(ang)
        out[f"{name}_cos"] = np.nan if ang is None else math.cos(ang)
    return out


def build_row(values: dict[str, Any], feature_order: list[str]) -> tuple[dict[str, Any], list[str]]:
    """Return (row in metadata order, names that were missing -> imputed by the pipeline)."""
    full = add_clock_features(values)
    row, imputed = {}, []
    for f in feature_order:
        v = full.get(f)
        if v is None or (isinstance(v, float) and math.isnan(v)):
            row[f] = np.nan if f not in ("Gender", "Occupation", "Alcohol_Consumption") else np.nan
            imputed.append(f)
        else:
            row[f] = v
    return row, imputed
