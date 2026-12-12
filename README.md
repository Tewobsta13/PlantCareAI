# PlantCare AI — React frontend + FastAPI/PyTorch backend

React 19 + Vite + Tailwind 3 frontend (five Google Stitch screens: Home, Detect, Results, Dashboard, Library) talking to a FastAPI + PyTorch tomato-leaf classifier.

## Two modes
| Mode | When | What happens |
|---|---|---|
| **Mock demo** (default) | `VITE_USE_MOCK_ANALYSIS` unset or not `false` | No network requests. Any upload returns a clearly labelled **sample** result; the image is never analyzed. |
| **Live** | `VITE_USE_MOCK_ANALYSIS=false` | Uploaded images are sent to the backend (`POST /predict`) and the real model's prediction is shown. Built-in demo samples still return labelled sample results. |

## Run locally (live mode)
You need two terminals. Frontend `http://localhost:5173`, backend `http://127.0.0.1:8000`.

**1. Backend** (Python 3.10+; the trained weights `backend/plantcare_cnn.pth` must be present)
```bash
cd backend
python -m venv .venv
# Windows PowerShell:  .venv\Scripts\Activate.ps1      macOS/Linux:  source .venv/bin/activate
pip install -r requirements.txt
uvicorn main:app --host 127.0.0.1 --port 8000
```
Check it: open `http://127.0.0.1:8000/health` → `{"status":"healthy","model_loaded":true,"num_classes":10}`. Interactive docs: `http://127.0.0.1:8000/docs`.

**2. Frontend**
```bash
npm install
cp .env.example .env.local      # Windows PowerShell: Copy-Item .env.example .env.local
npm run dev
```
Open **`http://localhost:5173`** (use `localhost`, not `127.0.0.1` or a LAN IP — the backend's CORS list only allows `http://localhost:5173`; see Troubleshooting). On `/detect` the model card should read **STATUS: CONNECTED**.

**Mock demo only:** skip `.env.local` (or set `VITE_USE_MOCK_ANALYSIS=true`) — no backend needed.

## What the model is — and is not
* A small CNN (PyTorch) classifying a whole image into **10 PlantVillage tomato classes**: Bacterial spot, Early blight, Late blight, Leaf mold, Septoria leaf spot, Two-spotted spider mite, Target spot, Tomato yellow leaf curl virus, Tomato mosaic virus, Healthy.
* It was **evaluated on the PlantVillage test split**. It has **not been validated on real-world field images**; expect lower reliability on photos that differ from PlantVillage (backgrounds, lighting, devices).
* **Confidence = the model's own softmax score** for a class. It is not a guarantee of diagnosis, and is not calibrated. A low-confidence caution appears below `VITE_LOW_CONFIDENCE` (default 70%, a display heuristic).
* It has **no "not a tomato leaf" class**: an unrelated or poor photo still gets one of the 10 classes. "Invalid image" handling only covers unreadable/unsupported files and size limits.
* It produces no lesion localization or severity measurements, so live results show none (the demo's heatmap/area figures are sample-only).
* Reference notes on the Results page (description, signatures, triggers, management) come from the existing demo knowledge set in `src/data/diseases.js` and exist for **5 of the 10 classes** (healthy, early blight, late blight, bacterial spot, leaf mold). For the other five the page says no reference notes are available. These notes are general, qualitative demo content **not reviewed by a plant pathologist**.

## How the integration works
`UI → useAnalysis → analyzeLeaf()` (`src/services/analysisService.js`) → mock **or** `POST {VITE_API_BASE_URL}/predict` (multipart field **`file`**) → `predictMapper.js` converts the backend body (`confidence` 0–100) into the frontend `AnalysisResponse` (0–1). Details and the field mapping: `docs/api-contract.md`.

Limits & errors (live): JPG/PNG, max **10 MB** (the backend limit; mock keeps 25 MB). Handled with plain messages: backend unreachable, 30 s timeout, unsupported/unreadable file, server error, malformed response. `GET /health` drives the status card.

## Structure
```
src/
  layouts/     Header (+mobile menu), Footer, DemoNotice, SiteLayout
  pages/       Home, Detect, Results, Dashboard, Library, NotFound
  components/  home/ detect/ results/ dashboard/ library/ + Icon, SampleBadge, Toast, PlaceholderAction…
  hooks/       useImageUpload, useAnalysis, useAnalysisStore, useBackendHealth, useToast
  services/    analysisService (mock ⇄ live switch), analysisConfig (env), predictMapper (backend → contract),
               mockAnalysis, analysisContract (types)
  data/        site, home, diseases, samples  (all copy lives here)
  assets/      images.js — every image URL in ONE file
  utils/       format, imageQuality (local heuristic checks), exportSummary (CSV)
backend/       main.py (FastAPI), model.py (CNN), plantcare_cnn.pth (weights), requirements.txt
docs/          api-contract.md, design-comparison/
```

## Testing by hand
1. Backend running; `/detect` shows STATUS: CONNECTED.
2. Upload a tomato leaf photo → **Analyze Leaf Image** → Results shows the predicted class, "Model Confidence", and three probability bars.
3. Upload a `.txt` renamed to `.jpg`/`.png` → a readable "could not be read as an image" error; Detect stays usable ("Try Again").
4. Stop the backend, analyze → "Could not reach the PlantCare API…".
5. Demo hooks (any mode): built-in sample chips return labelled sample results; `/detect?mock=error` forces the mock error state (mock mode); `/results?sample=<early-blight|late-blight|bacterial-spot|leaf-mold|healthy>` shows a sample.

## Troubleshooting
* **"Could not reach the PlantCare API"** – backend not running, wrong `VITE_API_BASE_URL`, or CORS. `backend/main.py` allows only `http://localhost:5173`; if Vite chose another port or you opened `127.0.0.1:5173`, add that origin to `allow_origins`. Restart `npm run dev` after editing `.env.local`.
* **Still seeing sample results** – `.env.local` missing/misnamed, or the dev server wasn't restarted.
* **Model confidence looks high on a wrong image** – see "not a tomato leaf" above; softmax scores can be high on out-of-distribution images.

## Demo content
Home, Dashboard, Library, partners, statistics and telemetry remain **sample content**, labelled in the UI. Agronomy text is qualitative and illustrative (no dosages, rates, schedules or products).
