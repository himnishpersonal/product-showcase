import React, { useState } from 'react';
import { SandboxFrame } from './shared';
import './letter-alchemy.css';

const hints = [
  { color: 'rose', label: 'Change a consonant', words: ['ALONG', 'AMONG'] },
  { color: 'ochre', label: 'Change a vowel', words: ['BREAD', 'BROAD'] },
  { color: 'sage', label: 'Reverse the word', words: ['STRESSED', 'DESSERTS'] },
  { color: 'violet', label: 'Anagram the word', words: ['EARTH', 'HEART'] },
];

export function LetterAlchemyPreview() {
  const [mode, setMode] = useState('standard');
  const [open, setOpen] = useState(0);
  const selected = hints[open];
  return <div className="alchemy-stage">
    <header className="alchemy-top"><span className="alchemy-logo">letter alchemy<span>✳</span></span><span className="alchemy-date">EXAMPLE&nbsp; / &nbsp;01</span></header>
    <div className="alchemy-play">
      <div className="alchemy-title"><div className="alchemy-mode" role="group" aria-label="Puzzle mode"><button aria-pressed={mode === 'standard'} onClick={() => setMode('standard')}>Standard</button><button aria-pressed={mode === 'hard'} onClick={() => setMode('hard')}>Hard</button></div>
      </div>
      <div className="alchemy-board" aria-label="Example word transformations">
        {selected.words.map((word, row) => <div className="alchemy-row" key={`${open}-${row}`}>
          <div className="alchemy-tiles" aria-label={word}>{[...word].map((letter, i) => <span key={i} className="alchemy-tile" style={{'--tile': i}}>{letter}</span>)}</div>
          {row === 0 && <span className={`alchemy-rule-dot ${selected.color}`} aria-hidden="true">✦</span>}
        </div>)}
      </div>
      <div className="alchemy-hints" aria-label="Transformation examples">{hints.map((hint, index) => <button key={hint.label} className={`alchemy-hint ${hint.color}`} data-active={open === index} onClick={() => setOpen(index)} disabled={mode === 'hard'} aria-pressed={mode === 'standard' && open === index} aria-label={mode === 'hard' ? 'Transformation hidden in Hard mode' : `${hint.label}${open === index ? `: ${hint.words[0]} to ${hint.words[1]}` : ''}`}><span aria-hidden="true">✦</span><span>{mode === 'standard' ? open === index ? hint.label : 'Reveal clue' : 'Hidden clue'}</span></button>)}</div>
      <p className="alchemy-note" aria-live="polite">{mode === 'hard' ? 'Hard mode keeps the transformation hidden.' : `${selected.words[0]} → ${selected.words[1]} · ${selected.label.toLowerCase()}`}</p>
    </div>
  </div>;
}

export default function LetterAlchemy() {
  const [version, setVersion] = useState(0);
  function reset() { setVersion(value => value + 1); }
  return <SandboxFrame title="Letter Alchemy" theme="alchemy" icon="/assets/letter-alchemy-mark.svg" onReset={reset} status="Sample clue interaction.">
    <LetterAlchemyPreview key={version} />
  </SandboxFrame>;
}
