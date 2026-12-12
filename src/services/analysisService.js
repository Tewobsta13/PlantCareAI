import { AnalysisError } from './analysisContract';
import { API_BASE_URL, REQUEST_TIMEOUT_MS, USE_MOCK } from './analysisConfig';
import { mockAnalyze } from './mockAnalysis';
import { mapPredictResponse, validatePredictBody } from './predictMapper';

/**
 * Single entry point the UI uses.
 *   VITE_USE_MOCK_ANALYSIS=false + VITE_API_BASE_URL=http://127.0.0.1:8000  => real backend (POST /predict, field "file")
 *   anything else                                                        => mock demo, NO network request
 * Built-in demo samples (no real file) always use the labelled mock result, even in live mode.
 */

async function readError(res) {
  let detail = null;
  try {
    detail = (await res.json())?.detail ?? null;
  } catch {
    /* non-JSON error body */
  }
  return typeof detail === 'string' ? detail : null;
}

function httpError(status, detail) {
  if (status === 400 || status === 415) {
    // The backend's "Could not process image: <PIL error>" text is a Python internals message; show a friendly one.
    if (!detail || detail.startsWith('Could not process image')) {
      return new AnalysisError('This file could not be read as an image. Please choose a valid JPG or PNG leaf photo.', 'invalid_image');
    }
    return new AnalysisError(detail, 'invalid_image'); // e.g. wrong type, larger than 10 MB
  }
  if (status === 422) return new AnalysisError('The server did not receive an image file. Please choose an image and try again.', 'invalid_request');
  if (status === 404) return new AnalysisError(`The analysis endpoint was not found at ${API_BASE_URL}/predict. Check VITE_API_BASE_URL.`, 'not_found');
  if (status >= 500) return new AnalysisError('The analysis server hit an error. Check the backend terminal for details, then try again.', 'server_error');
  return new AnalysisError(`Analysis request failed (${status}).`, 'http_error');
}

async function apiAnalyze({ file }, { signal } = {}) {
  if (!file) throw new AnalysisError('Select an image file to analyze.', 'no_file');

  const body = new FormData();
  body.append('file', file); // backend expects the multipart field name "file"

  const controller = new AbortController();
  const forwardAbort = () => controller.abort();
  signal?.addEventListener('abort', forwardAbort);
  if (signal?.aborted) controller.abort();
  let timedOut = false;
  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, REQUEST_TIMEOUT_MS);

  const started = performance.now();
  let res;
  try {
    res = await fetch(`${API_BASE_URL}/predict`, { method: 'POST', body, signal: controller.signal });
  } catch (e) {
    if (timedOut) throw new AnalysisError('The analysis took too long and was cancelled. Please try again.', 'timeout');
    if (e?.name === 'AbortError') throw e; // user cancelled; useAnalysis ignores it
    throw new AnalysisError(
      `Could not reach the PlantCare API at ${API_BASE_URL}. Make sure the backend is running (and that this page's address is allowed by its CORS settings).`,
      'network_error',
    );
  } finally {
    clearTimeout(timer);
    signal?.removeEventListener('abort', forwardAbort);
  }

  if (!res.ok) throw httpError(res.status, await readError(res));

  let json;
  try {
    json = await res.json();
  } catch {
    throw new AnalysisError('The server returned an unreadable response.', 'bad_response');
  }
  const check = validatePredictBody(json);
  if (!check.ok) throw new AnalysisError('The server returned an unexpected response format.', 'bad_response');

  return mapPredictResponse(json, { file, elapsedMs: performance.now() - started });
}

/**
 * @param {{file?: File, sampleId?: string}} input
 * @param {{signal?: AbortSignal}} [options]
 * @returns {Promise<import('./analysisContract').AnalysisResponse>}
 */
export function analyzeLeaf(input, options) {
  return USE_MOCK || input?.sampleId ? mockAnalyze(input, options) : apiAnalyze(input, options);
}

/** GET /health -> { status, model_loaded, num_classes }. Used only for the status card in live mode. */
export async function fetchBackendHealth({ signal } = {}) {
  const res = await fetch(`${API_BASE_URL}/health`, { signal });
  if (!res.ok) throw new Error(`health ${res.status}`);
  return res.json();
}
