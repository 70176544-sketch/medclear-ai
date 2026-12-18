# MedClear AI

**MedClear AI** is a modern, Gemini/ChatGPT-style medical clarity assistant built with React + Vite and powered by Google Gemini (`gemini-3.5-flash-lite` multimodal Vision + conversational follow-ups) alongside an out-of-the-box local demo mode. It helps patients and caregivers translate complex prescriptions, lab reports, and food/product labels into calm, plain-language guidance in **English** or **Roman Urdu**.

- **Live Demo:** https://medclear-ai-three.vercel.app
- **Demo Video (2 min):** [Watch / Download `medclear-demo-2min.mp4`](docs/medclear-demo-2min.mp4)
- **Demo Video (30s Highlight):** [Watch 30s 1080p Demo (`docs/medclear-demo.mp4`)](docs/medclear-demo.mp4)

---

## Features

- **Prescription, Lab Report & Product Label Reading (Image + Text)**:
  - **Prescription Reader**: Converts shorthand (`OD`, `BD`, `TID`, `QID`, `HS`, `AC`, `PC`, `SOS`) into a visual 4-column **Morning / Afternoon / Evening / Night** Day Timeline with food-rule badges (`Before Meal`, `After Meal`, `Before Sleep`).
  - **Lab Report Reader**: Flags markers as **Low / Normal / High** against general reference ranges with color-coded horizontal range bars and plain-language explanations.
  - **Product Label Reader**: Extracts key ingredients, allergen pill badges, high sugar/sodium warnings, storage notes, and a quick **Safety Summary Meter**.
- **English / Roman Urdu Toggle**: Switch seamlessly between English and everyday Roman Urdu in both structured reports and follow-up chat.
- **Multi-Turn Conversational Chat & Follow-Up Quick Chips**: Ask follow-up questions freely or click mode-tailored quick chips (e.g., *"What if I miss a dose?"*, *"Explain in Roman Urdu"*, *"Any hidden allergens?"*) with full decoded report memory.
- **Voice Read-Aloud (`Listen / Stop`)**: Built-in `window.speechSynthesis` narration button on every AI response card and follow-up bubble.
- **History Drawer (`localStorage`)**: Saves your last 10 decoded sessions locally for one-click restoration, plus **Copy Summary** and **Clear Chat** actions and a Dark/Light medical theme toggle.
- **Answered Doctor Q&As & Excess-Use Impact Card**: Every decoded card includes a **"What Happens If Used in Excess?"** warning card and 3–4 answered **"Questions to Ask Your Doctor"** Q&As with a safety disclaimer.

---

## ML Pipeline (`ml/`)

MedClear AI includes a standalone scikit-learn NLP pipeline in [`ml/`](ml/) for classifying medical text across `prescription`, `lab_report`, and `product_label`:

- **Dataset**: [`ml/dataset.csv`](ml/dataset.csv) — **78 labeled examples** (26 per class; 58 train / 20 stratified validation split).
- **Model Used**: `TF-IDF (1–2 n-grams) + LogisticRegression` ([`ml/train.py`](ml/train.py)).
- **Latest Evaluation Metrics** ([`ml/metrics.json`](ml/metrics.json) • [`ml/results.txt`](ml/results.txt)):
  - **Validation Accuracy**: **95.0%** (`0.9500`, macro F1 `0.95`, weighted F1 `0.95`)
  - **5-Fold Stratified CV Mean Accuracy**: **94.67%** (`0.9467 ± 0.0653`)
  - **Confusion Matrix** (`lab_report`, `prescription`, `product_label`): `[5, 0, 1]`, `[0, 7, 0]`, `[0, 0, 7]`
- **Saved Artifacts**: `ml/mode_classifier.joblib`, `ml/tfidf_vectorizer.joblib`, `ml/logreg_model.joblib`
- **How to Run**:
  ```bash
  pip install -r ml/requirements.txt
  python ml/train.py
  ```
  See [`ml/README.md`](ml/README.md) for full details.

---

## Project Structure

```text
medclear-ai/
├── .env.example
├── .gitignore
├── index.html
├── package.json
├── vite.config.js
├── README.md
├── docs/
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

## Getting Started (Frontend)

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment (optional)**

   Copy `.env.example` to `.env` and add your Google Gemini API key to enable live multimodal Vision & chat:

   ```bash
   cp .env.example .env
   ```

   ```env
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   VITE_GEMINI_MODEL=gemini-3.5-flash-lite
   ```

   > If `VITE_GEMINI_API_KEY` is left empty, MedClear AI runs in **Local Demo Mode** with full 1-click sample support and local parsing.

3. **Run the development server**

   ```bash
   npm run dev
   ```

4. **Build for production**

   ```bash
   npm run build
   ```

---

## Disclaimer

MedClear AI is an informational and educational tool designed to improve health literacy. It does **not** provide medical diagnosis, prescribe treatment, or replace consultation with a licensed doctor or pharmacist.
