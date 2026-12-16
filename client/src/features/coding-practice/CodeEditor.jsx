import { lazy, Suspense, useState } from 'react';
// Monaco is bundled locally (no CDN) so the editor works offline. Falls back to a textarea if it fails to load.
const Monaco = lazy(() => import('./MonacoLoader'));
export default function CodeEditor({ value, onChange }) {
  const [failed, setFailed] = useState(false);
  const fallback = <textarea className="input h-80 font-mono text-sm" spellCheck={false} value={value} onChange={(e) => onChange(e.target.value)} aria-label="Code editor" />;
  if (failed) return fallback;
  return <Suspense fallback={fallback}><Monaco value={value} onChange={onChange} onFail={() => setFailed(true)} /></Suspense>;
}
