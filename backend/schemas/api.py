from datetime import date as Date
from typing import Literal, Optional
from pydantic import BaseModel, Field, field_validator, ConfigDict

HHMM = r"^([01]\d|2[0-3]):[0-5]\d$"
Occupation = Literal["Student", "Working Professional", "Self-employed", "Other"]


class ProfileIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    name: str = Field(min_length=1, max_length=100)
    Age: int = Field(ge=10, le=110)
    Gender: Optional[Literal["Female", "Male", "Non-binary", "Prefer not to say"]] = None
    Occupation: Occupation
    heightCm: Optional[float] = Field(default=None, ge=80, le=250)
    weightKg: Optional[float] = Field(default=None, ge=25, le=300)

    @field_validator("Gender", mode="before")
    @classmethod
    def _blank_gender(cls, v):
        return None if v in ("", None) else v

    @field_validator("name")
    @classmethod
    def _strip(cls, v):
        v = v.strip()
        if not v:
            raise ValueError("Name is required.")
        return v


class SessionIn(BaseModel):
    model_config = ConfigDict(extra="ignore")
    date: Date
    bedtime: str = Field(pattern=HHMM)
    wakeUpTime: str = Field(pattern=HHMM)
    latencyCategory: Literal["lt15", "15to30", "30to60", "gt60"]
    awakeningsCategory: Literal["0", "1to2", "3to4", "5plus"]
    dailyScreenCategory: Literal["lt2", "2to4", "4to6", "gt6"]
    bedScreenCategory: Literal["none", "lt15", "15to30", "30to60", "gt60"]
    caffeineCategory: Literal["none", "one", "two", "threePlus"]
    exerciseCategory: Literal["none", "lt30", "30to60", "gt60"]
    stressLevel: int = Field(ge=1, le=5)
    alcoholConsumption: Literal["Never", "Occasionally", "Frequently"]
    napCategory: Literal["none", "lt30", "30to60", "gt60"]
    noiseCategory: Literal["very_quiet", "slightly_noisy", "moderately_noisy", "very_noisy"]
    temperatureCategory: Literal["cold", "comfortable", "warm", "hot"]
    lastCaffeineTime: Optional[str] = Field(default=None, pattern=HHMM)
    wearableDataIncluded: bool = False
    wearableSourceLabel: str = ""
    averageHeartRate: Optional[float] = Field(default=None, ge=30, le=150)
    restingHeartRate: Optional[float] = Field(default=None, ge=30, le=130)
    averageHrvMs: Optional[float] = Field(default=None, ge=1, le=300)
    respiratoryRate: Optional[float] = Field(default=None, ge=5, le=40)
    spo2Percent: Optional[float] = Field(default=None, ge=70, le=100)
    skinTempDeviationC: Optional[float] = Field(default=None, ge=-5, le=5)
    remDurationMin: Optional[int] = Field(default=None, ge=0, le=960)
    deepSleepDurationMin: Optional[int] = Field(default=None, ge=0, le=960)
    lightSleepDurationMin: Optional[int] = Field(default=None, ge=0, le=960)

    @field_validator("lastCaffeineTime", mode="before")
    @classmethod
    def _blank_time(cls, v):
        return None if v == "" else v
