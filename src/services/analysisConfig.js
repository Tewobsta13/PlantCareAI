/**
 * Runtime configuration for the analysis service (read from Vite env vars).
 *
 *   VITE_USE_MOCK_ANALYSIS   'false' => call the real FastAPI backend. Anything else / unset => mock demo (no network).
 *   VITE_API_BASE_URL        Backend origin, e.g. http://127.0.0.1:8000 (no trailing slash needed).
 *   VITE_LOW_CONFIDENCE      Optional 0..1. Results below this show a "low confidence" caution. Default 0.7.
 *
 * Only VITE_* variables are exposed to the browser: never put secrets in them.
 */
const env = import.meta.env ?? {};

export const USE_MOCK = env.VITE_USE_MOCK_ANALYSIS !== 'false';
export const IS_LIVE = !USE_MOCK;
export const API_BASE_URL = (env.VITE_API_BASE_URL ?? 'http://127.0.0.1:8000').replace(/\/+$/, '');

const lowConf = Number(env.VITE_LOW_CONFIDENCE);
export const LOW_CONFIDENCE_THRESHOLD = Number.isFinite(lowConf) && lowConf > 0 && lowConf <= 1 ? lowConf : 0.7;

// The backend rejects images over 10 MB; the mock demo keeps the original 25 MB limit.
export const MAX_UPLOAD_BYTES = (IS_LIVE ? 10 : 25) * 1024 * 1024;
export const REQUEST_TIMEOUT_MS = 30000;
