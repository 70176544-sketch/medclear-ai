# MedClear AI

**MedClear AI** — AI-powered health document reader & General Doctor assistant (English & Roman Urdu).

- **Live Demo:** https://medclear-ai-three.vercel.app
- **2-Minute Demo Video (3.9 MB):** [Watch / Download `docs/medclear-demo-2min.mp4`](docs/medclear-demo-2min.mp4)
- **30-Second Highlight Video:** [Watch `docs/medclear-demo.mp4`](docs/medclear-demo.mp4)

---

## Key Features

- **Prescription Reader**: Accepts prescription images or pasted text and decodes medical shorthand (`OD`, `BD`, `TID`, `QID`, `HS`, `AC`, `PC`, `SOS`) into a plain-language 4-column **Morning / Afternoon / Evening / Night** timeline with food-rule badges.
- **Lab Report Reader**: Analyzes CBC and lab report images/values via **Gemini 3.5 Flash-Lite Vision**, flagging markers as **Low / Normal / High** with color-coded horizontal reference range bars and plain-language explanations.
- **Product Label Reader**: Supports both **food/nutrition labels** and **skincare/topical products** (`ceramide`, `moisturizer`, `serum`, `sunscreen`, `external use only`) with context-aware **What Happens If Used in Excess? / What Happens If Over-Applied?** impact cards, allergen/sensitizer badges, Safety Summary Meter, and answered Doctor Q&As.
- **General Doctor Mode**: Text-first conversational consultation mode (with optional photo attachment) providing possible common causes, safe home-care tips, red-flag warning signs, and starter symptom chips.
- **Multi-Turn Chat, Voice & Accessibility**:
  - Multi-turn conversational follow-up chat with uploaded product/document memory and mode-specific quick chips.
  - **Voice Read-Aloud (`Listen / Stop`)** using the browser's built-in `window.speechSynthesis` API.
  - **History Drawer (`localStorage`)** saving the last 10 decoded sessions, plus one-click **Copy Summary**, **Clear Chat**, and Dark/Light theme toggle.
  - **English / Roman Urdu** live output toggle across structured cards, follow-ups, and General Doctor responses.
- **Resilient API Handling**: Automatic HTTP `503` / `429` exponential backoff retries (`fetchGeminiWithRetry`) with real HTTP error reporting and smart topical/food/medical local fallbacks.

---

## ML Pipeline (`ml/`)

MedClear AI includes a standalone scikit-learn text classifier in [`ml/`](ml/) that routes user inputs across `prescription`, `lab_report`, and `product_label`:

- **Dataset**: [`ml/dataset.csv`](ml/dataset.csv) — **78 curated samples** (26 per class; 58 train / 20 stratified validation split).
- **Model**: `TF-IDF (1–2 n-grams) + LogisticRegression` ([`ml/train.py`](ml/train.py)).
- **Evaluation Results** ([`ml/metrics.json`](ml/metrics.json) • [`ml/results.txt`](ml/results.txt)):
  - **Validation Accuracy**: **95.0%** (`0.9500`, macro F1 `0.95`, weighted F1 `0.95`)
  - **5-Fold Stratified CV Mean Accuracy**: **94.67%** (`0.9467 ± 0.0653`)
  - **Confusion Matrix** (`lab_report`, `prescription`, `product_label`): `[5, 0, 1]`, `[0, 7, 0]`, `[0, 0, 7]`
- **Saved Artifacts**: `ml/mode_classifier.joblib`, `ml/tfidf_vectorizer.joblib`, `ml/logreg_model.joblib`, `ml/requirements.txt`, [`ml/README.md`](ml/README.md).
- **Reproduce Training**:
  ```bash
  pip install -r ml/requirements.txt
  python ml/train.py
  ```

---

## Tech Stack & Project Structure

- **Frontend & Hosting**: React 19, Vite, CSS Glassmorphism Dark/Light Themes, Vercel (`https://medclear-ai-three.vercel.app`)
- **AI & Vision**: Google Gemini `gemini-3.5-flash-lite` (`v1beta` REST API + `inline_data` base64 image handling), Web Speech API (`window.speechSynthesis`)
- **ML Pipeline**: Python, `scikit-learn`, `pandas`, `joblib`

```text
medclear-ai/
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
├── README.md
├── docs/
│   ├── medclear-demo-2min.mp4
│   └── medclear-demo.mp4
├── ml/
│   ├── README.md
│   ├── dataset.csv
│   ├── train.py
│   ├── train_model.py
│   ├── requirements.txt
│   ├── mode_classifier.joblib
│   ├── tfidf_vectorizer.joblib
│   ├── logreg_model.joblib
│   ├── metrics.json
│   └── results.txt
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── components/
    │   ├── BrandMark.jsx
    │   ├── ChatMessage.jsx
    │   ├── HeaderBar.jsx
    │   ├── HistoryDrawer.jsx
    │   ├── InputBar.jsx
    │   ├── SplashOverlay.jsx
    │   ├── StructuredResponse.jsx
    │   └── WelcomeScreen.jsx
    ├── data/
    │   └── samples.js
    ├── prompts/
    │   └── systemPrompt.js
    └── services/
        └── aiService.js
```

---

## Local Setup

1. **Install dependencies & run dev server**

   ```bash
   npm install && npm run dev
   ```

2. **Configure Gemini API key (optional)**

   Copy `.env.example` to `.env` (never commit `.env` — it is excluded in `.gitignore`) and add your Gemini API key:

   ```bash
   cp .env.example .env
   ```

   ```env
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   VITE_GEMINI_MODEL=gemini-3.5-flash-lite
   ```

   > If `VITE_GEMINI_API_KEY` is omitted, MedClear AI runs in **Local Demo Mode** with 1-click samples and local parsing.

3. **Build for production**

   ```bash
   npm run build
   ```

---

## Disclaimer

MedClear AI is an educational health-literacy tool only. It does **not** provide formal medical diagnosis, prescribe treatment, or replace consultation with a licensed doctor or pharmacist.
