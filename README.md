# MedClear AI

**MedClear AI** is a modern, Gemini/ChatGPT-style medical clarity assistant built with React + Vite. It helps patients and caregivers translate complex medical prescriptions, lab reports, and food/product nutrition labels into calm, plain-language insights in **English** or **Roman Urdu**.

---

## Live App & Demo Video

- **Live Web App (Vercel)**: https://medclear-ai-three.vercel.app
- **Demo Video (1080p MP4, 30s)**: [Watch `docs/medclear-demo.mp4`](docs/medclear-demo.mp4)

---

## Features

- **2-Second Opening Splash Animation**: Full-screen deep slate & teal backdrop with a glowing medical pulse/cross SVG icon that smoothly docks into the top header bar after 1.6s.
- **3 Specialized Modes**:
  - **Prescription Reader**: Converts medical shorthand (`OD`, `BD`, `TID`, `QID`, `HS`, `AC`, `PC`, `SOS`) into an easy-to-follow **Morning / Afternoon / Evening / Night** schedule table with food rules.
  - **Lab Report Reader**: Flags markers as **Low / Normal / High** against general adult reference ranges and explains each result in plain language.
  - **Product Label Reader**: Breaks down ingredients, allergens, sugar/sodium warnings, and storage instructions.
- **Bilingual Output Toggle**: Switch between **English** and **Roman Urdu** right from the bottom input bar.
- **Image Upload & Preview**: Attach photos of prescriptions, lab reports, or labels with instant thumbnail preview (analyzed directly when a Gemini API key is configured).
- **Zero-Config Demo Mode + Gemini API Ready**: Works immediately out-of-the-box with 1-click sample cards and smart local parsing, plus seamless `.env` integration for Google Gemini.
- **Built-in Patient Safety**: Every response includes 3–4 tailored **Questions to Ask Your Doctor** and a clear medical disclaimer.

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
└── src/
    ├── main.jsx
    ├── App.jsx
    ├── index.css
    ├── components/
    │   ├── ChatMessage.jsx
    │   ├── HeaderBar.jsx
    │   ├── InputBar.jsx
    │   ├── ModeSelector.jsx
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

## Getting Started

1. **Install dependencies**

   ```bash
   npm install
   ```

2. **Configure environment (optional)**

   Copy `.env.example` to `.env` and add your Google Gemini API key if you want live multimodal AI responses for any custom text or uploaded image:

   ```bash
   cp .env.example .env
   ```

   ```env
   VITE_GEMINI_API_KEY=your_gemini_api_key_here
   VITE_GEMINI_MODEL=gemini-2.5-flash
   ```

   > If `VITE_GEMINI_API_KEY` is left empty, MedClear AI runs in **Local Demo Mode** with full 1-click sample support and smart local parsing.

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

---

## Trained ML Model

- **Model**: `TF-IDF (1–2 n-grams) + LogisticRegression` classifier (`ml/train_model.py`) routing inputs across `prescription`, `lab_report`, and `product_label`.
- **Dataset**: `ml/dataset.csv` (**78 labeled samples** — 26 per class; 58 train / 20 stratified validation split).
- **Training Command**:
  ```bash
  python ml/train_model.py
  ```
- **Latest Evaluation Results** ([`ml/metrics.json`](ml/metrics.json) • [`ml/README.md`](ml/README.md)):
  - **Validation Accuracy**: **95.0%** (`0.9500`, macro F1 `0.95`, weighted F1 `0.95`)
  - **5-Fold Stratified CV Mean Accuracy**: **94.67%** (`0.9467 ± 0.0653`)
  - **Confusion Matrix** (`lab_report`, `prescription`, `product_label`): `[5, 0, 1]`, `[0, 7, 0]`, `[0, 0, 7]`

