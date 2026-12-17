"""Standalone TF-IDF + LogisticRegression classifier for MedClear AI input modes."""

import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score
from sklearn.model_selection import train_test_split
from sklearn.pipeline import Pipeline

BASE_DIR = Path(__file__).resolve().parent
DATASET_PATH = BASE_DIR / "dataset.csv"
MODEL_PATH = BASE_DIR / "mode_classifier.joblib"
METRICS_PATH = BASE_DIR / "metrics.json"


def main() -> None:
    df = pd.read_csv(DATASET_PATH)
    X = df["text"].astype(str)
    y = df["label"].astype(str)

    # 25% stratified split ensures at least 1 sample per class in validation (3 of 12)
    X_train, X_val, y_train, y_val = train_test_split(
        X,
        y,
        test_size=0.25,
        random_state=42,
        stratify=y,
    )

    pipeline = Pipeline(
        [
            ("tfidf", TfidfVectorizer(ngram_range=(1, 2), lowercase=True)),
            ("clf", LogisticRegression(max_iter=1000, random_state=42)),
        ]
    )

    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_val)
    val_accuracy = round(float(accuracy_score(y_val, y_pred)), 4)

    # Refit on full dataset before saving standalone artifact
    pipeline.fit(X, y)
    joblib.dump(pipeline, MODEL_PATH)

    classes = sorted(y.unique().tolist())
    metrics = {
        "model_type": "TF-IDF + LogisticRegression",
        "validation_accuracy": val_accuracy,
        "num_samples": int(len(df)),
        "classes": classes,
    }

    with METRICS_PATH.open("w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    print(f"Trained {metrics['model_type']} on {metrics['num_samples']} samples.")
    print(f"Validation Accuracy: {val_accuracy}")
    print(f"Saved model: {MODEL_PATH}")
    print(f"Saved metrics: {METRICS_PATH}")


if __name__ == "__main__":
    main()
