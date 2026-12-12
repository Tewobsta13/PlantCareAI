import { getDisease } from '../data/diseases';
import { CONTRACT_VERSION } from './analysisContract';
import { LOW_CONFIDENCE_THRESHOLD } from './analysisConfig';

/**
 * Maps the backend's POST /predict body
 *   { success, class_name, disease_name, confidence (0..100), top_predictions:[{class_name, disease_name, confidence (0..100)}] }
 * into the AnalysisResponse contract the UI reads. This is the ONLY place that knows the backend's shape.
 *
 * Backend classes (PlantVillage tomato) -> existing knowledge entries in data/diseases.js.
 * Classes not listed have NO reference entry in this build; we show the model's name for them and no invented notes.
 */
const KNOWLEDGE_ID = {
  tomatohealthy: 'healthy',
  tomatoearlyblight: 'early-blight',
  tomatolateblight: 'late-blight',
  tomatobacterialspot: 'bacterial-spot',
  tomatoleafmold: 'leaf-mold',
};
// Display names for classes without a knowledge entry (the raw backend names are awkward for two of them).
const FALLBACK_NAME = {
  tomatoseptorialeafspot: 'Septoria Leaf Spot',
  tomatospidermitestwospottedspidermite: 'Two-Spotted Spider Mite',
  tomatotargetspot: 'Target Spot',
  tomatotomatoyellowleafcurlvirus: 'Tomato Yellow Leaf Curl Virus',
  tomatotomatomosaicvirus: 'Tomato Mosaic Virus',
};

const norm = (s) => String(s ?? '').toLowerCase().replace(/[^a-z0-9]/g, '');
const toFraction = (percent) => Math.min(1, Math.max(0, Number(percent) / 100));
const STATUS = {
  healthy: 'Healthy Class Predicted',
  fungal: 'Fungal Disease Class Predicted',
  oomycete: 'Oomycete Disease Class Predicted',
  bacterial: 'Bacterial Disease Class Predicted',
  other: 'Disease Class Predicted',
};

function describe(entry) {
  const key = norm(entry.class_name);
  const disease = getDisease(KNOWLEDGE_ID[key]);
  const label = disease?.name ?? FALLBACK_NAME[key] ?? String(entry.disease_name || entry.class_name);
  return { key, disease, label };
}

/** @returns {{ok:true}|{ok:false,reason:string}} */
export function validatePredictBody(body) {
  if (!body || typeof body !== 'object') return { ok: false, reason: 'empty body' };
  if (body.success !== true) return { ok: false, reason: 'success flag missing' };
  if (typeof body.class_name !== 'string' || !Number.isFinite(Number(body.confidence))) return { ok: false, reason: 'class_name/confidence missing' };
  if (body.top_predictions != null && !Array.isArray(body.top_predictions)) return { ok: false, reason: 'top_predictions is not a list' };
  return { ok: true };
}

export function mapPredictResponse(body, { file, elapsedMs = 0, previewUrl = null } = {}) {
  const top = describe(body);
  const confidence = toFraction(body.confidence);

  const rows = (Array.isArray(body.top_predictions) && body.top_predictions.length ? body.top_predictions : [body])
    .map((p) => ({ label: describe(p).label, probability: toFraction(p.confidence) }))
    .sort((a, b) => b.probability - a.probability);

  const d = top.disease;
  const category = d?.result.category ?? 'other';
  const requestId = `live-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;

  return {
    schema_version: CONTRACT_VERSION,
    request_id: requestId,
    is_sample: false,
    created_at: new Date().toISOString(),
    model: { name: 'PlantCare tomato CNN (PyTorch)', version: 'unversioned', mode: 'live' },
    input: { filename: file?.name ?? 'upload', size_bytes: file?.size ?? null, source: 'upload' },
    // Client-measured request round trip (network + inference); the backend does not report its own timing.
    timings_ms: { inference: Math.round(elapsedMs) },
    specimen: {
      id: requestId.slice(-6).toUpperCase(),
      crop_common_name: 'Tomato',
      crop_scientific_name: 'Solanum lycopersicum',
      location_label: '',
    },
    prediction: {
      disease_id: d?.id ?? top.key,
      label: top.label,
      scientific_name: d?.scientific ?? '', // empty when this build has no reference entry; never invented
      confidence,
      status_label: STATUS[category] ?? STATUS.other,
      category,
      low_confidence: confidence < LOW_CONFIDENCE_THRESHOLD,
      has_reference: Boolean(d),
    },
    probabilities: rows,
    // The model is a whole-image classifier: it produces no lesion localisation and no severity measurements.
    localization: { available: false, image_url: previewUrl, heatmap_url: null, regions: [], illustrative: false },
    metrics: {
      affected_area_pct: null,
      affected_area_tier: null,
      pathogen_class: null,
      pathogen_family: null,
      primary_vector: null,
      primary_vector_detail: null,
    },
    // Reference notes come from the existing curated knowledge set (general, not derived from the image).
    report: d
      ? {
          description: d.result.description,
          risk: d.result.risk,
          signatures: d.result.signatures,
          triggers: d.result.triggers,
          management: { cultural: d.result.cultural, chemical: d.result.chemical },
          reference: { title: '', description: '', image_url: null },
        }
      : null,
  };
}
