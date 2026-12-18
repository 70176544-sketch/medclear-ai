"""Train and evaluate a TF-IDF + LogisticRegression classifier for MedClear AI modes."""

import json
from pathlib import Path

import joblib
import pandas as pd
from sklearn.feature_extraction.text import TfidfVectorizer
from sklearn.linear_model import LogisticRegression
from sklearn.metrics import accuracy_score, classification_report, confusion_matrix
from sklearn.model_selection import StratifiedKFold, cross_val_score, train_test_split
from sklearn.pipeline import Pipeline

BASE_DIR = Path(__file__).resolve().parent
DATASET_PATH = BASE_DIR / "dataset.csv"
PIPELINE_PATH = BASE_DIR / "mode_classifier.joblib"
VECTORIZER_PATH = BASE_DIR / "tfidf_vectorizer.joblib"
MODEL_PATH = BASE_DIR / "logreg_model.joblib"
METRICS_PATH = BASE_DIR / "metrics.json"
RESULTS_PATH = BASE_DIR / "results.txt"


def main() -> None:
    df = pd.read_csv(DATASET_PATH)
    df["text"] = df["text"].astype(str).str.strip()
    df["label"] = df["label"].astype(str).str.strip()
    df = df[(df["text"] != "") & (df["label"] != "")].reset_index(drop=True)

    texts = df["text"].tolist()
    labels = df["label"].tolist()
    class_names = sorted(set(labels))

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
    report_dict = classification_report(y_val, y_pred, output_dict=True, zero_division=0)
    report_text = classification_report(y_val, y_pred, zero_division=0)
    cm = confusion_matrix(y_val, y_pred, labels=class_names).tolist()

    cv = StratifiedKFold(n_splits=5, shuffle=True, random_state=42)
    cv_scores = cross_val_score(pipeline, texts, labels, cv=cv, scoring="accuracy")

    # Fit final exported artifacts on full dataset after computing held-out validation metrics
    pipeline.fit(texts, labels)
    joblib.dump(pipeline, PIPELINE_PATH)
    joblib.dump(pipeline.named_steps["tfidf"], VECTORIZER_PATH)
    joblib.dump(pipeline.named_steps["clf"], MODEL_PATH)

    metrics = {
        "model": "TF-IDF (1-2 ngrams) + LogisticRegression",
        "classes": class_names,
        "dataset_total_samples": len(texts),
        "train_samples": len(X_train),
        "validation_samples": len(X_val),
        "validation_accuracy": round(val_accuracy, 4),
        "cv_5fold_mean_accuracy": round(float(cv_scores.mean()), 4),
        "cv_5fold_std": round(float(cv_scores.std()), 4),
        "classification_report": report_dict,
        "confusion_matrix": {
            "labels": class_names,
            "matrix": cm,
        },
        "artifacts": {
            "pipeline_file": PIPELINE_PATH.name,
            "vectorizer_file": VECTORIZER_PATH.name,
            "model_file": MODEL_PATH.name,
            "metrics_file": METRICS_PATH.name,
            "results_file": RESULTS_PATH.name,
        },
    }

    with METRICS_PATH.open("w", encoding="utf-8") as f:
        json.dump(metrics, f, indent=2)

    cm_lines = "\n".join(
        f"  {row_label:>14}: {row_vals}" for row_label, row_vals in zip(class_names, cm)
    )
    summary_text = (
        "MedClear AI - Document Mode Classifier Evaluation\n"
        "==================================================\n"
        f"Model: {metrics['model']}\n"
        f"Dataset: {DATASET_PATH.name} ({len(texts)} samples: {len(X_train)} train / {len(X_val)} validation)\n"
        f"Classes: {class_names}\n"
        f"Validation Accuracy: {val_accuracy:.4f} ({val_accuracy * 100:.2f}%)\n"
        f"5-Fold Stratified CV Accuracy: {cv_scores.mean():.4f} (+/- {cv_scores.std():.4f})\n\n"
        "Classification Report (Validation Split):\n"
        f"{report_text}\n"
        f"Confusion Matrix (rows=true, cols=pred) {class_names}:\n"
        f"{cm_lines}\n"
    )

    with RESULTS_PATH.open("w", encoding="utf-8") as f:
        f.write(summary_text)

    print(summary_text)
    print(f"Saved pipeline:   {PIPELINE_PATH}")
    print(f"Saved vectorizer: {VECTORIZER_PATH}")
    print(f"Saved classifier: {MODEL_PATH}")
    print(f"Saved metrics:    {METRICS_PATH}")
    print(f"Saved summary:    {RESULTS_PATH}")


if __name__ == "__main__":
    main()
