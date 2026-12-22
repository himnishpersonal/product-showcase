import React, { useEffect, useRef, useState } from 'react';
import { ErrorMessage, SandboxFrame, useSessionState } from './shared';
import routes from '../meander-routes.json';
import './meander.css';

const walks = [
  { id:'central-park', title:'Central Park', place:'New York' },
  { id:'high-line', title:'The High Line', place:'New York' },
  { id:'brooklyn-bridge', title:'Brooklyn Bridge', place:'New York' },
  { id:'golden-gate', title:'Golden Gate', place:'San Francisco' },
];
const initial = { route:'central-park', time:'morning', energy:.5 };
const sameSettings = (a,b) => a && a.route === b.route && a.time === b.time && a.energy === b.energy;
function RouteGeometry({ route, generating }) {
  const data = routes[route], points = data.points;
  return <svg className={generating ? 'meander-route generating' : 'meander-route'} viewBox="0 0 100 100" role="img" aria-label="Normalized path of the selected sample route">
    <rect x="4" y="4" width="92" height="92" fill="none" stroke="currentColor" strokeWidth=".2" opacity=".2"/>
    <path d={`M ${points.map(p => `${(p.X*100).toFixed(3)} ${(p.Y*100).toFixed(3)}`).join(' L ')}`} fill="none" stroke="#e36d46" strokeWidth="1.35" strokeLinecap="round" strokeLinejoin="round" pathLength="1"/>
    <circle cx={points[0].X*100} cy={points[0].Y*100} r="1.65" fill="#f1e9d7"/><circle cx={points.at(-1).X*100} cy={points.at(-1).Y*100} r="1.65" fill="#e36d46"/>
  </svg>;
}
export default function Meander() {
  const [settings, setSettings] = useSessionState('portfolio-meander-settings-v2', initial);
  const [saved, setSaved] = useSessionState('portfolio-meander-art-v2', null);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const [url, setUrl] = useState(null);
  const worker = useRef(null);
  const request = useRef(null);
  const selected = walks.find(walk => walk.id === settings.route);
  const result = sameSettings(saved?.settings, settings) ? saved.result : null;
  useEffect(() => {
    if (!result?.svg) { setUrl(null); return; }
    const objectUrl = URL.createObjectURL(new Blob([result.svg], { type:'image/svg+xml' }));
    setUrl(objectUrl);
    return () => URL.revokeObjectURL(objectUrl);
  }, [result?.svg]);
  useEffect(() => () => worker.current?.terminate(), []);
  function generate() {
    setError(''); setBusy(true); setStatus('Preparing route…');
    request.current = { ...settings };
    if (!worker.current) {
      try {
        const instance = new Worker('/assets/meander/worker.js');
        worker.current = instance;
        instance.onmessage = event => {
          if (worker.current !== instance) return;
          const data = event.data;
          if (data.type === 'progress') setStatus(data.message);
          else if (data.type === 'result') {
            setSaved({ settings:request.current, result:data.result }); setBusy(false); setStatus('Artwork ready. The same inputs reproduce this print.');
          } else if (data.type === 'error') { setBusy(false); setError(data.message); setStatus(''); worker.current?.terminate(); worker.current = null; }
        };
        instance.onerror = () => { if (worker.current !== instance) return; setBusy(false); setStatus(''); setError('The browser art engine could not start. Try again.'); worker.current?.terminate(); worker.current = null; };
      } catch { setBusy(false); setStatus(''); setError('This browser could not start the art engine.'); return; }
    }
    worker.current.postMessage({ ...settings, title:selected.title });
  }
  function reset() {
    worker.current?.terminate(); worker.current = null; request.current = null; setSettings(initial); setSaved(null); setBusy(false); setError(''); setStatus('Studio reset.');
  }
  function update(key, value) { setSettings(previous => ({ ...previous, [key]:value })); setStatus(''); setError(''); }
  return <SandboxFrame title="Meander" theme="meander" icon="/assets/meander/mark.svg" onReset={reset} status={status}>
    <div className="meander-demo"><div className="meander-demo-controls"><h3>Turn a walk into art</h3><p>Choose a public route and its atmosphere. The original Go engine runs in your browser.</p>
      <label htmlFor="meander-route-select">Route<select id="meander-route-select" aria-label="Route" disabled={busy} value={settings.route} onChange={e => update('route',e.target.value)}>{walks.map(walk => <option key={walk.id} value={walk.id}>{walk.title}</option>)}</select></label>
      <div className="meander-demo-route"><RouteGeometry key={settings.route} route={settings.route} generating={busy}/><div><strong>{selected.title}</strong><span>{routes[settings.route].distance.toFixed(2)} km · Public geometry</span></div></div>
      <label htmlFor="meander-time-select">Time of day<select id="meander-time-select" aria-label="Time of day" disabled={busy} value={settings.time} onChange={e => update('time',e.target.value)}>{['morning','afternoon','evening','night'].map(time => <option key={time} value={time}>{time[0].toUpperCase()+time.slice(1)}</option>)}</select></label>
      <label>Music energy <output>{Math.round(settings.energy*100)}%</output><input type="range" min="0" max="1" step=".1" disabled={busy} value={settings.energy} onChange={e => update('energy',Number(e.target.value))}/></label>
      <button className="meander-generate" disabled={busy} onClick={generate}>{busy ? 'Generating…' : result ? 'Regenerate artwork' : 'Generate artwork'} <span aria-hidden="true">›</span></button>
      <ErrorMessage message={error}/>
      <small>Public route geometry © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></small>
    </div><div className="meander-demo-result"><div className="meander-output-top"><strong>{result ? 'Canonical artwork' : 'Example artwork'}</strong><span>{result ? result.engine : 'From the original engine'}</span></div><div className={`meander-output ${busy ? 'is-generating' : ''}`}>
      {!busy && url && result ? <img key={result.id} src={url} alt={`Generated artwork for ${selected.title}`} className="meander-result-image"/> : !busy ? <img src={`/assets/meander/${settings.route}.svg`} alt={`Previously generated sample artwork for ${selected.title}`}/> : <div className="meander-generating-visual"><RouteGeometry route={settings.route} generating={true}/><p>{status}</p></div>}
    </div><div className="meander-output-caption"><div><strong>{selected.title}</strong><span>{result ? `Seed ${result.seed.slice(0,8).toUpperCase()}` : 'Generate to apply your settings'}</span></div>{result && url && !busy && <a href={url} download={`${settings.route}-${result.seed.slice(0,8)}.svg`}>Export SVG ↓</a>}</div></div></div>
  </SandboxFrame>;
}
