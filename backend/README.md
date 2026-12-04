# PillowTalk backend (FastAPI + MySQL + scikit-learn) - contract v2.0

No login: a secret token is issued at profile creation (only its SHA-256 hash is stored). A lost token means
a new profile. Predictions are approximate wellness estimates from synthetic training data, **not medical diagnosis**.

## Run
```
CREATE DATABASE pillowtalk CHARACTER SET utf8mb4;        -- in the mysql shell
CREATE USER 'pillowtalk'@'localhost' IDENTIFIED BY '<password>';
GRANT ALL ON pillowtalk.* TO 'pillowtalk'@'localhost';

cd backend
python -m venv .venv && source .venv/bin/activate        # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                     # set DATABASE_URL, MODEL_DIR
mysql -u pillowtalk -p pillowtalk < sql/schema.sql
uvicorn main:app --reload --port 8000
pytest
```
Startup fails if a model cannot load or its feature list differs from its metadata.

## Random mappings (contract v2.0 revised)
Occupation (non-Student), alcohol `Occasionally` (Light/Moderate 50/50) and stress (1-5 -> a pair on 1-10) are drawn
fresh on every submission via `ml/mappings.py`; the drawn values are saved in `model_inputs` and each draw adds a warning
to that night. Gender and category answers are never randomised. Tests fix the source with `mappings.set_rng(...)`.
Occupation groups are editable: `OCCUPATION_GROUPS_JSON` in `.env` (see `.env.example`).

## Check these against your real files (I could not read the repo)
1. `ml/model_loader.py` - `MODEL_FILES` keywords and `FEATURE_KEYS` must match your .joblib / *_metadata.json.
2. `ml/preprocessing.py` - clock columns assumed to be `<Name>_sin` / `<Name>_cos`.
3. `services/recommendation_service.py` - copy exact titles/wording of rules 1-7 from `recommendations.ts`.
4. Every occupation in the groups must exist in the occupation encoder (14 values); the parity test should assert it.
5. Irregularity: bedtime and wake diffs are averaged separately, then averaged together. Verify against `sleepCalculations.ts`.
