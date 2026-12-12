import { createContext, useCallback, useMemo, useRef, useState } from 'react';

export const AnalysisContext = createContext(null);

/** Holds the latest analysis response and what was submitted, so /results can render it. */
export default function AnalysisProvider({ children }) {
  const [state, setState] = useState({ result: null, submission: null });
  const urlRef = useRef(null);
  // The submission's previewUrl is an object URL owned here (the Detect page revokes its own when it unmounts).
  const releaseUrl = () => {
    if (urlRef.current) URL.revokeObjectURL(urlRef.current);
    urlRef.current = null;
  };
  const setAnalysis = useCallback((result, submission) => {
    releaseUrl();
    urlRef.current = submission?.previewUrl ?? null;
    setState({ result, submission });
  }, []);
  const clearAnalysis = useCallback(() => {
    releaseUrl();
    setState({ result: null, submission: null });
  }, []);
  const value = useMemo(() => ({ ...state, setAnalysis, clearAnalysis }), [state, setAnalysis, clearAnalysis]);
  return <AnalysisContext.Provider value={value}>{children}</AnalysisContext.Provider>;
}
