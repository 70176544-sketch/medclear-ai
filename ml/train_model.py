"""Train a TF-IDF + LogisticRegression classifier for MedClear AI input modes."""

import csv
import json
from pathlib import Path

import joblib
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline

BASE_DIR = Path(__file__).resolve().parent
DATASET_PATH = BASE_DIR / "dataset.csv"
MODEL_PATH = BASE_DIR / "mode_classifier.joblib"
METRICS_PATH = BASE_DIR / "metrics.json"


def load_dataset(path: Path) -> tuple[list[str], list[str]]:
    texts: list[str] = []
    labels: list[str] = []
    with path.open("r", encoding="utf-8", newline="") as f:
        reader = csv.DictReader(f)
        for row in reader:
            text = (row.get("text") or "").strip()
            label = (row.get("label") or "").strip()
            if text and label:
                texts.append(text)
                labels.append(label)
    return texts, labels


def main() -> None:
    texts, labels = load_dataset(DATASET_PATH)

    X_train, X_val, y_train, y_val = train_test_split(
        texts,
        labels,
        test_size=0.25,
        random_state=42,
        stratify=labels,
    )

    pipeline = Pipeline(
        [
            (
                "tfidf",
                TfidfVectorizer(
                    ngram_range=(1, 2),
                    lowercase=True,
                    sublinear_tf=True,
                    min_df=1,
                ),
            ),
            (
                "clf",
                LogisticRegression(
                    max_iter=1000,
                    C=2.0,
                    random_state=42,
                ),
            ),
        ]
    )

    pipeline.fit(X_train, y_train)
    y_pred = pipeline.predict(X_val)

    val_accuracy = float(accuracy_score(y_val, y_pred))
    report = classification_report(y_val, y_pred, output_dict=True, zero_division=0)
    class_names = sorted(set(labels))
    cm = confusion_matrix(y_val, y_pred, labels=class_names).tolist()

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(pipeline, texts, labels, cv=cv, scoring="accuracy")

    # Fit final exported artifact on full dataset after computing validation metrics
    pipeline.fit(texts, labels)
    joblib.dump(pipeline, MODEL_PATH)

    metrics = {
        "model": "TF-IDF (1-2 ngrams) + LogisticRegression",
        "classes": class_names,
        "dataset_total_samples": len(texts),
        "train_samples": len(X_train),
        "validation_samples": len(X_val),
        "validation_accuracy": round(val_accuracy, 4),
        "cv_5fold_mean_accuracy": round(float(cv_scores.mean()), 4),
        "cv_5fold_std": round(float(cv_scores.std()), 4),
        "classification_report": report,
        "confusion_matrix": {
            "labels": class_names,
            "matrix": cm,
        },
        "artifacts": {
            "model_file": MODEL_PATH.name,
            "metrics_file": METRICS_PATH.name,
        },
    }

    with METRICS_PATH.open("w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    print(f"Loaded {len(texts)} samples across {class_names}")
    print(f"Validation Accuracy: {val_accuracy:.4f} ({len(X_val)} samples)")
    print(f"5-Fold CV Mean Accuracy: {cv_scores.mean():.4f} (+/- {cv_scores.std():.4f})")
    print("\nClassification Report (Validation Split):")
    print(classification_report(y_val, y_pred, zero_division=0))
    print("Confusion Matrix (rows=true, cols=pred):", class_names)
    for row_label, row_vals in zip(class_names, cm):
        print(f"  {row_label:>14}: {row_vals}")
    print(f"\nSaved model to {MODEL_PATH}")
    print(f"Saved metrics to {METRICS_PATH}")


if __name__ == "__main__":
    main()
