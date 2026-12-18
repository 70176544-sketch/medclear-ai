# MedClear AI — Document Mode Classifier (`ml/`)

Standalone scikit-learn NLP pipeline trained to classify medical inputs into `prescription`, `lab_report`, and `product_label`.

## Files in `ml/`

- `dataset.csv` — **78 labeled examples** (26 per class across `lab_report`, `prescription`, `product_label`).
- `train.py` — Training & evaluation script (`TfidfVectorizer(ngram_range=(1, 2))` + `LogisticRegression`).
- `train_model.py` — Backwards-compatible wrapper calling `train.main()`.
- `requirements.txt` — Python dependencies (`scikit-learn`, `pandas`, `joblib`).
- `mode_classifier.joblib` — Saved end-to-end scikit-learn `Pipeline`.
- `tfidf_vectorizer.joblib` — Saved fitted TF-IDF vectorizer.
- `logreg_model.joblib` — Saved fitted Logistic Regression classifier.
- `metrics.json` — Machine-readable evaluation metrics.
- `results.txt` — Human-readable classification report & confusion matrix summary.

## Reproduce Training

```bash
pip install -r ml/requirements.txt
python ml/train.py
```

## Latest Evaluation Results

- **Dataset Split**: 78 total samples (58 train / 20 stratified validation) + 5-fold stratified cross-validation
- **Validation Accuracy**: `0.9500` (**95.0%**)
- **5-Fold Stratified CV Mean Accuracy**: `0.9467` (`+/- 0.0653`)

| Class | Precision | Recall | F1-Score | Support |
| --- | ---: | ---: | ---: | ---: |
| `lab_report` | 1.00 | 0.83 | 0.91 | 6 |
| `prescription` | 1.00 | 1.00 | 1.00 | 7 |
| `product_label` | 0.88 | 1.00 | 0.93 | 7 |
| **Macro Avg** | **0.96** | **0.94** | **0.95** | **20** |
| **Weighted Avg** | **0.96** | **0.95** | **0.95** | **20** |

**Confusion Matrix** (`rows = true`, `cols = predicted` for `['lab_report', 'prescription', 'product_label']`):

```text
   lab_report: [5, 0, 1]
 prescription: [0, 7, 0]
product_label: [0, 0, 7]
```
