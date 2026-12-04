from datetime import date, datetime, time
from sqlalchemy import JSON, CheckConstraint, Date, DateTime, Enum, ForeignKey, Integer, Numeric, SmallInteger, String, Text, Time, UniqueConstraint, func
from sqlalchemy.orm import Mapped, mapped_column, relationship
from database import Base


def N(p, s):  # float-returning decimal
    return Numeric(p, s, asdecimal=False)


class User(Base):
    __tablename__ = "users"
    user_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    username: Mapped[str] = mapped_column(String(60), nullable=False, unique=True, index=True)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    token_hash: Mapped[str | None] = mapped_column(String(64), nullable=True, unique=True, index=True)
    name: Mapped[str] = mapped_column(String(100), nullable=False)
    age: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    gender: Mapped[str | None] = mapped_column(String(20))
    occupation: Mapped[str] = mapped_column(String(80), nullable=False)
    height_cm: Mapped[float | None] = mapped_column(N(5, 1))
    weight_kg: Mapped[float | None] = mapped_column(N(5, 1))
    bmi: Mapped[float | None] = mapped_column(N(4, 1))
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    updated_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now(), onupdate=func.now())
    sessions = relationship("SleepSession", cascade="all, delete-orphan", passive_deletes=True)


class SleepSession(Base):
    __tablename__ = "sleep_sessions"
    __table_args__ = (
        UniqueConstraint("user_id", "session_date", name="uq_user_date"),
        CheckConstraint("stress_level BETWEEN 1 AND 5"),
        CheckConstraint("total_sleep_min > 0 AND total_sleep_min <= time_in_bed_min"),
    )
    session_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    user_id: Mapped[int] = mapped_column(ForeignKey("users.user_id", ondelete="CASCADE"), nullable=False)
    session_date: Mapped[date] = mapped_column(Date, nullable=False)
    source: Mapped[str] = mapped_column(Enum("manual", "wearable_demo", name="session_source"), nullable=False)
    bedtime: Mapped[time] = mapped_column(Time, nullable=False)
    sleep_onset_time: Mapped[time] = mapped_column(Time, nullable=False)
    wake_up_time: Mapped[time] = mapped_column(Time, nullable=False)
    total_sleep_min: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    time_in_bed_min: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    onset_latency_min: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    waso_min: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    efficiency_pct: Mapped[float] = mapped_column(N(4, 1), nullable=False)
    sleep_cycle_count: Mapped[int | None] = mapped_column(SmallInteger)
    awakenings_count: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    rem_min: Mapped[int | None] = mapped_column(SmallInteger)
    rem_pct: Mapped[float | None] = mapped_column(N(4, 1))
    rem_latency_min: Mapped[int | None] = mapped_column(SmallInteger)
    deep_min: Mapped[int | None] = mapped_column(SmallInteger)
    deep_pct: Mapped[float | None] = mapped_column(N(4, 1))
    light_min: Mapped[int | None] = mapped_column(SmallInteger)
    light_pct: Mapped[float | None] = mapped_column(N(4, 1))
    avg_heart_rate: Mapped[float | None] = mapped_column(N(4, 1))
    resting_heart_rate: Mapped[int | None] = mapped_column(SmallInteger)
    avg_hrv_ms: Mapped[float | None] = mapped_column(N(5, 1))
    respiratory_rate: Mapped[float | None] = mapped_column(N(4, 1))
    spo2_pct: Mapped[float | None] = mapped_column(N(4, 1))
    skin_temp_dev_c: Mapped[float | None] = mapped_column(N(4, 2))
    daily_screen_hours: Mapped[float] = mapped_column(N(3, 1), nullable=False)
    bed_screen_min: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    caffeine_mg: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    last_caffeine_time: Mapped[time | None] = mapped_column(Time)
    exercise_min: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    stress_level: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    alcohol: Mapped[str] = mapped_column(String(12), nullable=False)
    nap_min: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    noise_db: Mapped[float] = mapped_column(N(4, 1), nullable=False)
    room_temp_c: Mapped[float] = mapped_column(N(4, 1), nullable=False)
    raw_answers: Mapped[dict] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
    prediction = relationship("SleepPrediction", uselist=False, cascade="all, delete-orphan", passive_deletes=True)
    recommendations = relationship("Recommendation", cascade="all, delete-orphan", passive_deletes=True,
                                   order_by="Recommendation.recommendation_id")


class SleepPrediction(Base):
    __tablename__ = "sleep_predictions"
    prediction_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    session_id: Mapped[int] = mapped_column(ForeignKey("sleep_sessions.session_id", ondelete="CASCADE"), unique=True, nullable=False)
    quality_score: Mapped[int] = mapped_column(SmallInteger, nullable=False)
    quality_category: Mapped[str] = mapped_column(String(10), nullable=False)
    classifier_category: Mapped[str] = mapped_column(String(10), nullable=False)
    risk_category: Mapped[str] = mapped_column(String(10), nullable=False)
    irregularity_score: Mapped[int | None] = mapped_column(SmallInteger)
    warnings: Mapped[list] = mapped_column(JSON, nullable=False)
    imputed_features: Mapped[list] = mapped_column(JSON, nullable=False)
    model_inputs: Mapped[dict] = mapped_column(JSON, nullable=False)
    model_versions: Mapped[dict] = mapped_column(JSON, nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())


class Recommendation(Base):
    __tablename__ = "recommendations"
    __table_args__ = (UniqueConstraint("session_id", "rule_id", name="uq_session_rule"),)
    recommendation_id: Mapped[int] = mapped_column(Integer, primary_key=True, autoincrement=True)
    session_id: Mapped[int] = mapped_column(ForeignKey("sleep_sessions.session_id", ondelete="CASCADE"), nullable=False)
    rule_id: Mapped[str] = mapped_column(String(40), nullable=False)
    category: Mapped[str] = mapped_column(String(40), nullable=False)
    title: Mapped[str] = mapped_column(String(150), nullable=False)
    recommendation_text: Mapped[str] = mapped_column(Text, nullable=False)
    priority: Mapped[str] = mapped_column(Enum("high", "medium", "positive", name="rec_priority"), nullable=False)
    created_at: Mapped[datetime] = mapped_column(DateTime, server_default=func.now())
