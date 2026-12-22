import React, { useState } from 'react';
import { ErrorMessage, SandboxFrame, useSessionState } from './shared';
import './mochi.css';

import { fixtures, initialNotes, makeProposals } from './mochi-model';

export default function Mochi() {
  const [notes, setNotes] = useSessionState('portfolio-mochi-v2', initialNotes);
  const [selected, setSelected] = useSessionState('portfolio-mochi-selected', fixtures[0].id);
  const [view, setView] = useSessionState('portfolio-mochi-view-v2', 'original');
  const [transcript, setTranscript] = useSessionState('portfolio-mochi-transcript-v2', false);
  const [source, setSource] = useSessionState('portfolio-mochi-source-v2', null);
  const [sharing, setSharing] = useState(false);
  const [scope, setScope] = useState({ personal:true, transcript:false });
  const [sharingPreview, setSharingPreview] = useState(false);
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const fixture = fixtures.find(item => item.id === selected) || fixtures[0];
  const note = notes[fixture.id];
  const pending = note.proposals.filter(p => p.state === 'pending');
  const accepted = note.proposals.filter(p => p.state === 'accepted');
  function updateNote(update) { setNotes(old => ({ ...old, [fixture.id]: { ...old[fixture.id], ...update } })); }
  function selectNote(id) { setSelected(id); setView('original'); setSource(null); setTranscript(false); setSharingPreview(false); setStatus(''); setError(''); }
  function generate() {
    if (!note.original.trim()) { setError('Write a note first, or choose another example.'); return; }
    const proposals = makeProposals(fixture);
    updateNote({ proposals, generation: note.generation + 1 });
    setView('enhanced'); setError(''); setStatus('Enhanced draft ready for review. Your original notes are preserved.');
  }
  function changeOriginal(value) {
    const hadProposals = note.proposals.length > 0;
    updateNote({ original:value, proposals:[] });
    if (hadProposals) setStatus('Original note changed. Generate a fresh enhancement.');
  }
  function changeProposal(id, update) { updateNote({ proposals:note.proposals.map(proposal => proposal.id === id ? { ...proposal, ...update } : proposal) }); }
  function review(id, approved) {
    const proposal = note.proposals.find(p => p.id === id);
    if (approved && !proposal.text.trim()) { setError('A suggested note cannot be empty.'); return; }
    changeProposal(id, { state: approved ? 'accepted' : 'rejected' }); setError(''); setStatus(approved ? 'Suggestion accepted in enhanced notes.' : 'Suggestion dismissed.');
  }
  function acceptAll() {
    if (pending.some(p => !p.text.trim())) { setError('Fill or reject any empty suggestions first.'); return; }
    updateNote({ proposals: note.proposals.map(p => p.state === 'pending' ? { ...p, state:'accepted' } : p) }); setStatus('All pending suggestions accepted.'); setError('');
  }
  function revealSource(time) { setSource(time); setTranscript(true); }
  function reset() { setNotes(initialNotes); setSelected(fixtures[0].id); setView('original'); setTranscript(false); setSource(null); setSharing(false); setScope({ personal:true, transcript:false }); setSharingPreview(false); setError(''); setStatus('Notes reset.'); }
  return <SandboxFrame title="MOCHI" theme="mochi" icon="/assets/mochi-icon.png" onReset={reset} status={status}>
    <div className="mochi-demo">
      <aside className="mochi-demo-sidebar"><p>Notes</p>{fixtures.map(item => <button key={item.id} aria-pressed={selected === item.id} onClick={() => selectNote(item.id)}><span>{item.folder}</span><strong>{item.title}</strong></button>)}<button className="mochi-share-toggle" aria-expanded={sharing} onClick={() => setSharing(!sharing)}>MCP sharing preview</button></aside>
      <div className="mochi-demo-document"><div className="mochi-demo-top"><span>{fixture.folder} / Notes</span><span>✓ Saved locally</span></div>
        <div className="mochi-demo-paper"><div className="mochi-demo-title"><div><h3>{fixture.title}</h3></div><button className="mochi-demo-button" aria-expanded={transcript} onClick={() => setTranscript(!transcript)}>Transcript {transcript ? '⌃' : '⌄'}</button></div>
          <div className="mochi-demo-tabs" role="group" aria-label="Note view"><button aria-pressed={view === 'original'} onClick={() => setView('original')}>My notes</button><button aria-pressed={view === 'enhanced'} onClick={() => setView('enhanced')}>Enhanced notes</button><button className="mochi-generate" onClick={generate}>{note.generation ? 'Regenerate' : 'Enhance notes'} ✧</button></div>
          {view === 'original' ? <div className="mochi-note-body"><label htmlFor="mochi-original">My notes</label><textarea id="mochi-original" rows={7} maxLength={3000} value={note.original} onChange={event => changeOriginal(event.target.value)}/><p className="mochi-demo-muted">Your original note remains editable and separate from the enhanced version.</p></div> : <div className="mochi-note-body mochi-enhanced-body">
            <h4>Enhanced notes</h4><p className="mochi-demo-muted">Controlled example output · No model runs in the browser.</p>
            {!note.proposals.length ? <div className="mochi-empty"><p>Generate an enhanced draft from this note and its transcript.</p><button className="mochi-demo-button" onClick={generate}>Enhance notes</button></div> : <>
              <div className="mochi-original-excerpt"><b>From your notes</b><p>{note.original}</p></div>
              <div className="mochi-suggestions">{note.proposals.map(proposal => <div className={`mochi-suggestion state-${proposal.state}`} key={proposal.id}><div className="mochi-suggestion-head"><button className="mochi-cite" onClick={() => revealSource(proposal.source)}>{proposal.source} · Source ›</button><span>{proposal.state === 'pending' ? 'Review' : proposal.state === 'accepted' ? 'Accepted' : 'Dismissed'}</span></div>
                {proposal.state === 'pending' ? <><label className="visually-hidden" htmlFor={`mochi-edit-${proposal.id}`}>Edit suggestion</label><textarea id={`mochi-edit-${proposal.id}`} rows={2} maxLength={700} value={proposal.text} onChange={event => changeProposal(proposal.id, { text:event.target.value })}/><div className="mochi-review-actions"><button className="mochi-demo-button" onClick={() => review(proposal.id, false)}>Reject</button><button className="mochi-demo-button mochi-accept" onClick={() => review(proposal.id, true)}>Accept</button></div></> : <><p>{proposal.text}</p><button className="mochi-demo-button" onClick={() => changeProposal(proposal.id, { state:'pending' })}>Review again</button></>}
              </div>)}</div>
              {pending.length > 0 && <button className="mochi-demo-button mochi-accept" onClick={acceptAll}>Accept remaining ({pending.length})</button>}
              <p className="mochi-demo-muted">{accepted.length} accepted · {pending.length} awaiting review</p>
            </>}
          </div>}
          <ErrorMessage message={error}/>
          {transcript && <section className="mochi-demo-transcript"><h4>Transcript</h4>{fixture.transcript.map(([time, line]) => <div key={time} className={source === time ? 'source-selected' : ''}><button onClick={() => setSource(time)} aria-pressed={source === time}>{time}</button><p>{line}</p></div>)}</section>}
          {sharing && <section className="mochi-demo-sharing"><h4>MCP sharing</h4><p className="mochi-demo-muted">Preview the read-only scope for this note. No connection is started.</p><label><input type="checkbox" checked={scope.personal} onChange={e => { setScope({ ...scope, personal:e.target.checked }); setSharingPreview(false); }}/> Personal notes</label><label><input type="checkbox" checked={scope.transcript} onChange={e => { setScope({ ...scope, transcript:e.target.checked }); setSharingPreview(false); }}/> Transcript</label><button className="mochi-demo-button" disabled={!scope.personal && !scope.transcript} onClick={() => setSharingPreview(!sharingPreview)}>{sharingPreview ? 'Stop preview' : 'Preview sharing'}</button>{sharingPreview && <div className="mochi-scope-result">Read-only access to {fixture.title}: {[scope.personal && 'personal notes',scope.transcript && 'transcript'].filter(Boolean).join(' and ')}.</div>}</section>}
        </div>
      </div>
    </div>
  </SandboxFrame>;
}
