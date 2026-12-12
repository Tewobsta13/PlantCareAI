# Analysis API contract (v1.0)

The UI reads **only** the `AnalysisResponse` shape below (types: `src/services/analysisContract.js`). It is produced by two sources:

* **Mock** — `src/services/mockAnalysis.js` (labelled sample data, `is_sample: true`).
* **Live** — `src/services/predictMapper.js`, which converts the real backend's `POST /predict` body into this shape (`is_sample: false`).

## Backend (as implemented in `backend/main.py`)
| Endpoint | Purpose |
|---|---|
| `GET /` | `{"message": "PlantCare AI API is running!"}` |
| `GET /health` | `{"status":"healthy","model_loaded":true,"num_classes":10}` |
| `POST /predict` | `multipart/form-data`, field **`file`** (JPEG/PNG/WEBP, ≤ 10 MB) |

`POST /predict` → `200`:
```json
{ "success": true, "class_name": "Tomato___Early_blight", "disease_name": "Early blight", "confidence": 94.83,
  "top_predictions": [ { "class_name": "Tomato___Early_blight", "disease_name": "Early blight", "confidence": 94.83 }, "… 2 more" ] }
```
`confidence` is a **percentage (0–100)**. Errors: `400` `{"detail": "<message>"}` (bad type, > 10 MB, unreadable image), `422` (no `file` field), `5xx`.

### Mapping into `AnalysisResponse` (`predictMapper.js`)
| Frontend field | Source |
|---|---|
| `prediction.confidence`, `probabilities[].probability` | backend `confidence ÷ 100` (clamped 0–1), sorted descending; 3 entries |
| `prediction.label` / `scientific_name` / `category` | existing knowledge entry in `data/diseases.js` when the class has one; otherwise a display name from the mapper and `scientific_name: ""`, `category: "other"` |
| `prediction.has_reference`, `report` | `true` + curated notes for the 5 classes below; `false` + `report: null` for the rest (nothing invented) |
| `prediction.low_confidence` | `confidence < VITE_LOW_CONFIDENCE` (default 0.7) |
| `timings_ms.inference` | client-measured round trip (network + inference) |
| `localization` | `available: false`, no regions/heatmap (the model gives none) |
| `metrics.*` | all `null` (the model measures none) |
| `input`, `request_id`, `created_at`, `model`, `specimen` | filled client-side (the backend returns none of these; `model.version` is `"unversioned"`) |

| Backend `class_name` | Knowledge entry |
|---|---|
| `Tomato___healthy` | `healthy` |
| `Tomato___Early_blight` | `early-blight` |
| `Tomato___Late_blight` | `late-blight` |
| `Tomato___Bacterial_spot` | `bacterial-spot` |
| `Tomato___Leaf_Mold` | `leaf-mold` |
| `Tomato___Septoria_leaf_spot`, `…Spider_mites Two-spotted_spider_mite`, `…Target_Spot`, `…Tomato_Yellow_Leaf_Curl_Virus`, `…Tomato_mosaic_virus` | none (model name only) |

## AnalysisResponse
```json
{
  "schema_version": "1.0",
  "request_id": "string",
  "is_sample": false,
  "created_at": "2026-01-01T12:00:00Z",
  "model": { "name": "plantcare-resnet", "version": "0.1.0", "mode": "live" },
  "input": { "filename": "leaf.jpg", "size_bytes": 123456, "source": "upload" },
  "timings_ms": { "inference": 184 },
  "specimen": { "id": "string", "crop_common_name": "Tomato", "crop_scientific_name": "Solanum lycopersicum", "location_label": "string" },
  "prediction": { "disease_id": "early-blight", "label": "Early Blight", "scientific_name": "Alternaria solani", "confidence": 0.948, "status_label": "Fungal Pathogen Detected", "category": "fungal" },
  "probabilities": [{ "label": "Early Blight (Alternaria solani)", "probability": 0.948 }],
  "localization": { "available": true, "image_url": "https://…", "heatmap_url": null, "regions": [{ "id": 1, "label": "Lesion", "confidence": 0.96, "x": 0.34, "y": 0.5, "w": 0.2, "h": 0.3 }], "illustrative": false },
  "metrics": { "affected_area_pct": 18.5, "affected_area_tier": "Moderate Tier", "pathogen_class": "Ascomycete", "pathogen_family": "Pleosporaceae", "primary_vector": "Free Moisture", "primary_vector_detail": "Airborne Conidia" },
  "report": {
    "description": "string", "risk": "string",
    "signatures": [{ "label": "string", "text": "string" }],
    "triggers": [{ "icon": "water_drop", "title": "string", "text": "string" }],
    "management": { "cultural": [{ "title": "string", "text": "string" }], "chemical": [{ "title": "string", "text": "string" }] },
    "reference": { "title": "string", "description": "string", "image_url": null }
  }
}
```

Rules: `confidence`/`probability`/region coords are 0–1. `category` ∈ `healthy|fungal|oomycete|bacterial|other`.
When `is_sample` is `true` the UI shows sample labelling; a real backend returns `false` and `localization.illustrative: false`.
`heatmap_url`, if provided, is drawn instead of `regions`.

## Pydantic sketch
```python
class Prediction(BaseModel):
    disease_id: str; label: str; scientific_name: str
    confidence: float = Field(ge=0, le=1); status_label: str
    category: Literal["healthy","fungal","oomycete","bacterial","other"]
class AnalysisResponse(BaseModel):
    schema_version: Literal["1.0"] = "1.0"
    request_id: str; is_sample: bool = False; created_at: datetime
    prediction: Prediction  # …remaining fields as in the JSON above
```

## Going live
See the README ("Run locally"): set `VITE_USE_MOCK_ANALYSIS=false` and `VITE_API_BASE_URL`, run the backend, and make sure its CORS list includes the frontend origin. In live mode `localization.illustrative` is `false` and `is_sample` is `false`; the UI then hides sample banners and sample-only panels.
