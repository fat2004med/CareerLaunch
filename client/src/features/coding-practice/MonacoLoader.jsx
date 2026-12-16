import Editor, { loader } from '@monaco-editor/react';
import * as monaco from 'monaco-editor/esm/vs/editor/editor.api';
import 'monaco-editor/esm/vs/basic-languages/javascript/javascript.contribution';
import EditorWorker from 'monaco-editor/esm/vs/editor/editor.worker?worker';

self.MonacoEnvironment = { getWorker: () => new EditorWorker() };
loader.config({ monaco });

export default function MonacoLoader({ value, onChange }) {
  return (
    <div className="h-80 overflow-hidden rounded-xl border border-slate-300 sm:h-96">
      <Editor height="100%" language="javascript" theme="vs-dark" value={value} onChange={(v) => onChange(v ?? '')}
        options={{ minimap: { enabled: false }, fontSize: 14, scrollBeyondLastLine: false, tabSize: 2, automaticLayout: true, wordWrap: 'on' }} />
    </div>
  );
}
