from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parent


class Settings(BaseSettings):
    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    database_url: str = "mysql+pymysql://pillowtalk:password@127.0.0.1:3306/pillowtalk"
    model_dir: str = "../AI models/trained_models"
    frontend_origins: str = "http://localhost:3000,http://127.0.0.1:3000"

    rule_short_sleep_min: int = 360
    rule_screen_bed_min: int = 60
    rule_caffeine_mg: int = 200
    rule_noise_db: int = 55
    rule_efficiency_pct: int = 85
    rule_stress_level: int = 4
    rule_irregularity: int = 60

    quality_model_file: str = ""
    score_model_file: str = ""
    risk_model_file: str = ""
    occupation_groups_json: str = ""  # optional JSON override of ml.mappings occupation groups

    quality_excellent: int = 85
    quality_good: int = 70
    quality_fair: int = 50

    @property
    def origins(self) -> list[str]:
        return [o.strip() for o in self.frontend_origins.split(",") if o.strip()]

    @property
    def model_path(self) -> Path:
        p = Path(self.model_dir)
        return p if p.is_absolute() else (BASE_DIR / p).resolve()


@lru_cache
def get_settings() -> Settings:
    return Settings()
