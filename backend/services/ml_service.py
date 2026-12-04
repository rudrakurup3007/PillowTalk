import pandas as pd

from errors import ApiError
from ml import mappings as M
from ml.model_loader import LoadedModel
from ml.preprocessing import build_row


class MlService:
    def __init__(self, models: dict[str, LoadedModel]):
        self.models = models

    @property
    def versions(self) -> dict:
        return {r: m.version for r, m in self.models.items()}

    def predict(self, values: dict) -> dict:
        """values: dataset-named, ALREADY mapped to model vocabulary. Raises 503 on any failure."""
        try:
            sent, imputed_all = {}, set()
            outs = {}
            for role, m in self.models.items():
                row, imputed = build_row(values, m.features)
                sent[role] = {k: (None if pd.isna(v) else v) for k, v in row.items()}
                imputed_all.update(imputed)
                outs[role] = m.pipeline.predict(pd.DataFrame([row], columns=m.features))[0]
            score = int(max(0, min(100, round(float(outs["score"])))))
            return {
                "score": score,
                "classifier_category": str(outs["quality"]),
                "risk_model": M.RISK_UI_TO_MODEL.get(str(outs["risk"]), str(outs["risk"])),  # Low / Moderate / High
                "risk_ui": M.RISK_MODEL_TO_UI.get(M.RISK_UI_TO_MODEL.get(str(outs["risk"]), str(outs["risk"])), str(outs["risk"])),
                "imputed": sorted(imputed_all),
                "model_inputs": sent,
                "versions": self.versions,
            }
        except ApiError:
            raise
        except Exception:
            raise ApiError(503, "model_unavailable", "Prediction is unavailable right now. Nothing was saved.")
