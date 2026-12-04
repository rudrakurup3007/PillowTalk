from __future__ import annotations

from typing import Literal
from pydantic import BaseModel, Field, field_validator

OccupationType = Literal["Student", "Working Professional", "Self-employed", "Other"]


class SignUpRequest(BaseModel):
    username: str = Field(..., min_length=3, max_length=60, pattern=r"^[a-zA-Z0-9_.-]+$")
    password: str = Field(..., min_length=6, max_length=128)
    name: str = Field(..., min_length=1, max_length=100)
    Age: int = Field(..., ge=10, le=110)
    Gender: str | None = None
    Occupation: OccupationType
    heightCm: float | None = Field(default=None, ge=80, le=250)
    weightKg: float | None = Field(default=None, ge=25, le=300)

    @field_validator("Gender", mode="before")
    @classmethod
    def normalize_gender(cls, v: str | None) -> str | None:
        if v is None or str(v).strip() == "":
            return None
        return str(v).strip()


class LoginRequest(BaseModel):
    username: str = Field(..., min_length=1, max_length=60)
    password: str = Field(..., min_length=1, max_length=128)