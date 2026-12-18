# MedClear AI — Document Mode Classifier (`ml/`)

Standalone scikit-learn text classifier trained to route user inputs across MedClear AI's three reader modes: `prescription`, `lab_report`, and `product_label`.

## Pipeline & Dataset

- **Pipeline**: `TfidfVectorizer(ngram_range=(1, 2), lowercase=True, sublinear_tf=True)` + `LogisticRegression(max_iter=1000, C=2.0, random_state=42)`
- **Dataset**: `ml/dataset.csv` — **78 labeled samples** (26 per class across `lab_report`, `prescription`, `product_label`), evaluated on a stratified **58 train / 20 validation** split plus **5-fold stratified cross-validation**.

## Training Command

```bash
python ml/train_model.py
```

Running the script saves:
- `ml/mode_classifier.joblib` (trained scikit-learn pipeline; excluded from Git via `.gitignore`)
- `ml/metrics.json` (structured evaluation metrics)

## Latest Evaluation Results

- **Validation Accuracy**: `0.9500` (**95.0%** on 20 held-out samples)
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
