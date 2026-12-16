import { useEffect, useRef, useState } from 'react';
import { Mic, MicOff } from 'lucide-react';
/** Optional voice input via the browser Web Speech API (Chrome/Edge). Hidden when unsupported. */
export default function SpeechButton({ onText }) {
  const SR = typeof window !== 'undefined' && (window.SpeechRecognition || window.webkitSpeechRecognition);
  const rec = useRef(null); const [on, setOn] = useState(false);
  useEffect(() => () => rec.current?.stop(), []);
  if (!SR) return null;
  const toggle = () => {
    if (on) { rec.current?.stop(); return; }
    const r = new SR(); r.lang = 'en-US'; r.continuous = true; r.interimResults = false;
    r.onresult = (e) => { const t = Array.from(e.results).slice(e.resultIndex).map((x) => x[0].transcript).join(' '); onText(t); };
    r.onend = () => setOn(false); r.onerror = () => setOn(false); rec.current = r; r.start(); setOn(true);
  };
  return <button type="button" onClick={toggle} className={on ? 'btn bg-rose-600 text-white' : 'btn-secondary'}>{on ? <><MicOff className="h-4 w-4" />Stop dictation</> : <><Mic className="h-4 w-4" />Dictate answer</>}</button>;
}
