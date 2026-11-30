import React, { createContext, lazy, Suspense, useContext, useState } from 'react';

const FrameworkExamplePreview = lazy(() => import('./FrameworkExamplePreview.jsx'));
export const FrameworkExampleContext = createContext(null);
export const useFrameworkExample = () => useContext(FrameworkExampleContext);

export function ExampleToggleButton({ active, onToggle }) {
  return <button type="button" className="btn small" aria-pressed={active} onClick={onToggle}>{active ? 'Clear example' : 'Load example'}</button>;
}

export default function FrameworkExampleButton({ sourceId, focus }) {
  const example = useFrameworkExample();
  const [open, setOpen] = useState(false);
  if (example) return <ExampleToggleButton active onToggle={example.clear} />;
  return <>
    <ExampleToggleButton active={false} onToggle={() => setOpen(true)} />
    {open && <Suspense fallback={null}><FrameworkExamplePreview sourceId={sourceId} focus={focus} onClose={() => setOpen(false)} /></Suspense>}
  </>;
}
