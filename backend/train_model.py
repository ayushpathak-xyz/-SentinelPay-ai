"""Synthetic transaction dataset generator and XGBoost fraud classifier trainer."""

from __future__ import annotations

import json
import logging
from datetime import datetime, timezone
from pathlib import Path

import joblib
import numpy as np
import pandas as pd
from sklearn.metrics import (
    average_precision_score,
    f1_score,
    precision_score,
    recall_score,
    roc_auc_score,
)
from sklearn.model_selection import train_test_split
from xgboost import XGBClassifier

logger = logging.getLogger("sentinelpay.trainer")

BACKEND_DIR = Path(__file__).resolve().parent
MODEL_PATH = BACKEND_DIR / "fraud_model.joblib"
METRICS_PATH = BACKEND_DIR / "metrics.json"

FEATURE_NAMES: list[str] = [
    "amount",
    "hour_of_day",
    "tx_count_last_10min",
    "distance_from_last_tx_km",
    "amount_ratio_to_user_avg",
    "is_new_device",
    "is_international",
    "merchant_risk_score",
]


def generate_synthetic_transactions(n_samples: int = 12000, seed: int = 42) -> pd.DataFrame:
    """Generate a realistic synthetic digital payment/UPI/card transaction dataset."""
    rng = np.random.default_rng(seed)

    n_legit = int(n_samples * 0.95)  # ~5% fraud: still high vs. reality, but PR-AUC is reported
    n_fraud_total = n_samples - n_legit
    n_impossible_travel = n_fraud_total // 3
    n_card_testing = n_fraud_total // 3
    n_account_takeover = n_fraud_total - n_impossible_travel - n_card_testing

    # 1. Legitimate transactions
    legit_hours = rng.choice(
        np.arange(24),
        size=n_legit,
        p=_normalized_probs([
            0.015, 0.010, 0.008, 0.007, 0.010, 0.015,
            0.030, 0.045, 0.060, 0.070, 0.075, 0.075,
            0.070, 0.065, 0.060, 0.060, 0.065, 0.070,
            0.075, 0.065, 0.050, 0.035, 0.025, 0.015,
        ]),
    )
    legit_df = pd.DataFrame({
        "amount": np.clip(rng.lognormal(mean=6.5, sigma=1.05, size=n_legit), 20.0, 95000.0),
        "hour_of_day": legit_hours,
        "tx_count_last_10min": rng.choice([0, 1, 2, 3], size=n_legit, p=[0.62, 0.27, 0.08, 0.03]),
        "distance_from_last_tx_km": np.clip(rng.exponential(scale=18.0, size=n_legit), 0.1, 420.0),
        "amount_ratio_to_user_avg": np.clip(rng.lognormal(mean=0.0, sigma=0.45, size=n_legit), 0.15, 4.2),
        "is_new_device": rng.binomial(1, 0.06, size=n_legit),
        "is_international": rng.binomial(1, 0.04, size=n_legit),
        "merchant_risk_score": np.clip(rng.beta(1.5, 6.0, size=n_legit), 0.01, 0.65),
        "is_fraud": np.zeros(n_legit, dtype=int),
    })

    # 2. Fraud Pattern A: Impossible Travel (>500 km in short window + elevated spend)
    travel_df = pd.DataFrame({
        "amount": rng.uniform(9500.0, 145000.0, size=n_impossible_travel),
        "hour_of_day": rng.integers(0, 24, size=n_impossible_travel),
        "tx_count_last_10min": rng.integers(1, 5, size=n_impossible_travel),
        "distance_from_last_tx_km": rng.uniform(520.0, 2800.0, size=n_impossible_travel),
        "amount_ratio_to_user_avg": rng.uniform(2.4, 9.5, size=n_impossible_travel),
        "is_new_device": rng.binomial(1, 0.68, size=n_impossible_travel),
        "is_international": rng.binomial(1, 0.25, size=n_impossible_travel),
        "merchant_risk_score": rng.uniform(0.42, 0.92, size=n_impossible_travel),
        "is_fraud": np.ones(n_impossible_travel, dtype=int),
    })

    # 3. Fraud Pattern B: Rapid Micro-Transaction Card Testing
    testing_df = pd.DataFrame({
        "amount": rng.uniform(10.0, 195.0, size=n_card_testing),
        "hour_of_day": rng.integers(0, 24, size=n_card_testing),
        "tx_count_last_10min": rng.integers(4, 15, size=n_card_testing),
        "distance_from_last_tx_km": rng.uniform(5.0, 480.0, size=n_card_testing),
        "amount_ratio_to_user_avg": rng.uniform(0.02, 0.28, size=n_card_testing),
        "is_new_device": rng.binomial(1, 0.86, size=n_card_testing),
        "is_international": rng.binomial(1, 0.35, size=n_card_testing),
        "merchant_risk_score": rng.uniform(0.52, 0.96, size=n_card_testing),
        "is_fraud": np.ones(n_card_testing, dtype=int),
    })

    # 4. Fraud Pattern C: Account Takeover (New Device + International + 5x-14x Avg Spend)
    ato_hours = rng.choice(
        np.arange(24),
        size=n_account_takeover,
        p=_normalized_probs([
            0.08, 0.09, 0.10, 0.09, 0.08, 0.05,
            0.03, 0.03, 0.03, 0.03, 0.03, 0.03,
            0.03, 0.03, 0.03, 0.03, 0.03, 0.03,
            0.03, 0.03, 0.03, 0.03, 0.04, 0.06,
        ]),
    )
    ato_df = pd.DataFrame({
        "amount": rng.uniform(22000.0, 210000.0, size=n_account_takeover),
        "hour_of_day": ato_hours,
        "tx_count_last_10min": rng.integers(1, 5, size=n_account_takeover),
        "distance_from_last_tx_km": rng.uniform(60.0, 2200.0, size=n_account_takeover),
        "amount_ratio_to_user_avg": rng.uniform(4.8, 14.5, size=n_account_takeover),
        "is_new_device": rng.binomial(1, 0.92, size=n_account_takeover),
        "is_international": rng.binomial(1, 0.78, size=n_account_takeover),
        "merchant_risk_score": rng.uniform(0.58, 0.98, size=n_account_takeover),
        "is_fraud": np.ones(n_account_takeover, dtype=int),
    })

    df = pd.concat([legit_df, travel_df, testing_df, ato_df], ignore_index=True)

    # Inject subtle realistic overlap/noise (~1.2%) so evaluation metrics reflect real-world variance
    flip_mask = rng.random(len(df)) < 0.012
    df.loc[flip_mask, "is_fraud"] = 1 - df.loc[flip_mask, "is_fraud"]

    # Round numerical columns cleanly
    df["amount"] = df["amount"].round(2)
    df["distance_from_last_tx_km"] = df["distance_from_last_tx_km"].round(2)
    df["amount_ratio_to_user_avg"] = df["amount_ratio_to_user_avg"].round(3)
    df["merchant_risk_score"] = df["merchant_risk_score"].round(3)

    return df.sample(frac=1.0, random_state=seed).reset_index(drop=True)


def _normalized_probs(weights: list[float]) -> np.ndarray:
    arr = np.array(weights, dtype=float)
    return arr / arr.sum()


def train_and_save_model(n_samples: int = 12000) -> dict:
    """Train the XGBoost classifier, evaluate metrics, and save artifacts."""
    logger.info("Generating synthetic fraud dataset (%d rows)...", n_samples)
    df = generate_synthetic_transactions(n_samples=n_samples, seed=42)

    X = df[FEATURE_NAMES]
    y = df["is_fraud"]

    X_train, X_test, y_train, y_test = train_test_split(
        X, y, test_size=0.2, random_state=42, stratify=y
    )

    # Tree models are scale-invariant, so features go in raw (no scaler to keep in sync).
    X_train_arr = X_train.to_numpy(dtype=np.float32)
    X_test_arr = X_test.to_numpy(dtype=np.float32)

    model = XGBClassifier(
        n_estimators=160,
        max_depth=5,
        learning_rate=0.08,
        subsample=0.85,
        colsample_bytree=0.85,
        eval_metric="logloss",
        random_state=42,
        n_jobs=-1,
    )
    model.fit(X_train_arr, y_train)

    y_prob = model.predict_proba(X_test_arr)[:, 1]
    y_pred = (y_prob >= 0.5).astype(int)

    metrics = {
        "precision": round(float(precision_score(y_test, y_pred)), 4),
        "recall": round(float(recall_score(y_test, y_pred)), 4),
        "f1_score": round(float(f1_score(y_test, y_pred)), 4),
        "roc_auc": round(float(roc_auc_score(y_test, y_prob)), 4),
        "pr_auc": round(float(average_precision_score(y_test, y_prob)), 4),
        "data_source": "synthetic",
        "dataset_size": int(len(df)),
        "fraud_rate": round(float(y.mean()), 4),
        "feature_names": FEATURE_NAMES,
        "trained_at": datetime.now(timezone.utc).isoformat(),
    }

    joblib.dump(model, MODEL_PATH)
    METRICS_PATH.write_text(json.dumps(metrics, indent=2))

    logger.info(
        "Model trained & saved | ROC-AUC=%.4f | Precision=%.4f | Recall=%.4f | F1=%.4f",
        metrics["roc_auc"],
        metrics["precision"],
        metrics["recall"],
        metrics["f1_score"],
    )
    return metrics


def ensure_model_artifacts() -> dict:
    """Train on startup if the model or its metrics file is missing."""
    if MODEL_PATH.exists() and METRICS_PATH.exists():
        return json.loads(METRICS_PATH.read_text())
    return train_and_save_model()


if __name__ == "__main__":
    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")
    result = train_and_save_model()
    print(json.dumps(result, indent=2))
