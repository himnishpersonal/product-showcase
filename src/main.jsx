import React, { lazy, Suspense, useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { NavigationProvider, PortfolioLink, usePortfolioNavigation } from './navigation';
import '@fontsource-variable/inter';
import '@fontsource-variable/manrope';
import './style.css';
import { projects } from './projects';
import './portfolio-refinement.css';
import { currency, useSessionState } from './sandboxes/shared';
import { initial as initialTally, summarize as summarizeTally } from './sandboxes/tally-model';
import { fixtures as mochiFixtures, initialNotes, makeProposals } from './sandboxes/mochi-model';
import { loadBoard, addActivity, updateBoard, storageKey } from './sandboxes/cart-model';
import LetterAlchemyDemo, { LetterAlchemyPreview } from './sandboxes/LetterAlchemy';

function Arrow({ chevron = true }) {
  return <span aria-hidden="true" className="arrow">{chevron ? '›' : '→'}</span>;
}

function TallyPreview() {
  const [workspace, setWorkspace] = useSessionState('portfolio-tally-v2', { present:initialTally, history:[] });
  const [message, setMessage] = useState('');
  const entry = workspace.present.entries.find(item => item.id === 'preview-lunch');
  const logged = Boolean(entry);
  const totals = summarizeTally(workspace.present.entries);
  const left = 30000 - totals.spent.Dining;
  function toggleLunch() {
    const entries = logged ? workspace.present.entries.filter(item => item.id !== 'preview-lunch') : [...workspace.present.entries, { id:'preview-lunch', kind:'expense', merchant:'Lunch', amount:1200, category:'Dining', account:'Checking', toAccount:'Savings' }];
    if (summarizeTally(entries).balances.Checking < 0) { setMessage('Not enough money in checking.'); return; }
    setWorkspace({ present:{ ...workspace.present, entries }, history:[...workspace.history.slice(-19), workspace.present] }); setMessage('');
  }
  return (
    <div className="exhibit tally-exhibit">
      <div className="tally-window">
        <div className="tally-header">
          <div className="tally-brand"><img src="/assets/tally-card.png" alt="" />tally<span>.</span></div>
          <span>Overview</span>
          <span className="tally-profile">H</span>
        </div>
        <div className="tally-content">
          <div className="tally-overview">
            <h4>Overview</h4>
            <div className="tally-tile tally-cash">
              <span>Cash on hand</span>
              <strong>{currency(totals.total)}</strong>
              <small>Checking and savings</small>
            </div>
            <div className="tally-tile tally-dining">
              <span>Dining budget</span>
              <strong aria-live="polite">{currency(Math.abs(left))} <small>{left < 0 ? 'over' : 'left'}</small></strong>
              <div className="budget-track"><i style={{ '--progress': Math.min(1,totals.spent.Dining/30000) }} /></div>
              <small>{currency(totals.spent.Dining)} of $300 spent</small>
            </div>
          </div>
          <div className="tally-chat">
            <div className="tally-chat-title"><h4>Ask Tally</h4><img src="/assets/tally.png" alt="" /></div>
            <div className="tally-messages" aria-live="polite">
              <div className="tally-message">What can I help you with today?</div>
              <div className="tally-response-slot">
                <div className="tally-response swap-panel" data-active={!logged} aria-hidden={logged}>
                  <div className="tally-suggestion">I spent $12 on lunch.</div>
                </div>
                <div className="tally-response swap-panel" data-active={logged} aria-hidden={!logged}>
                  <div className="tally-message user">I spent $12 on lunch.</div>
                  <div className="tally-message">Logged {currency(entry?.amount || 1200)} for {entry?.merchant || 'lunch'}. Dining has {currency(Math.abs(left))} {left < 0 ? 'over budget' : 'left'}.</div>
                </div>
              </div>
            </div>
            {message && <small role="alert">{message}</small>}<button className="tally-action" onClick={toggleLunch}>{logged ? 'Undo expense' : 'Log expense'} <span aria-hidden="true">{logged ? '↶' : '→'}</span></button>
          </div>
        </div>
      </div>
    </div>
  );
}

function MochiPreview() {
  const [notes, setNotes] = useSessionState('portfolio-mochi-v2', initialNotes);
  const [selected] = useSessionState('portfolio-mochi-selected', 'rag');
  const [view, setView] = useSessionState('portfolio-mochi-view-v2', 'original');
  const [sourceOpen, setSourceOpen] = useSessionState('portfolio-mochi-transcript-v2', false);
  const [source, setSource] = useSessionState('portfolio-mochi-source-v2', null);
  const fixture = mochiFixtures.find(item => item.id === selected) || mochiFixtures[0];
  const note = notes[fixture.id];
  const enhanced = view === 'enhanced';
  const suggestions = note.proposals.filter(item => item.state !== 'rejected');
  const selectedSource = fixture.transcript.find(([time]) => time === source) || fixture.transcript[0];
  function chooseView(next) {
    if (next === 'enhanced' && !note.proposals.length) setNotes(old => ({ ...old, [fixture.id]:{...note, proposals:makeProposals(fixture), generation:note.generation + 1} }));
    setView(next); setSourceOpen(false);
  }
  return (
    <div className="exhibit mochi-exhibit">
      <div className="mochi-window">
        <div className="mochi-sidebar"><div className="mochi-brand"><img src="/assets/mochi-icon.png" alt="" />MOCHI</div><div className="mochi-new">＋ New note</div><div>⌕ Search</div><div>▤ All notes</div><span>Folders</span><div>▱ Master’s</div><div>▱ Learning</div><span>Recent notes</span><div className="mochi-current">{fixture.title}</div></div>
        <div className="mochi-document"><div className="mochi-toolbar"><span>{fixture.folder} / Notes</span><span className="saved">✓ Saved</span></div>
          <div className="mochi-paper"><h4>{fixture.title}</h4>
            <div className="recording-line"><span>◉ Recording saved</span><button onClick={() => setSourceOpen(!sourceOpen)} aria-expanded={sourceOpen} aria-controls="mochi-transcript">Transcript <span className="disclosure-chevron" aria-hidden="true">⌄</span></button></div>
            <div className="note-tabs" role="group" aria-label="Note version"><div className="note-tab-control" data-enhanced={enhanced}><button aria-pressed={!enhanced} onClick={() => chooseView('original')}>My notes</button><button aria-pressed={enhanced} onClick={() => chooseView('enhanced')}>Enhanced notes</button></div></div>
            <div className="note-copy" aria-live="polite"><div className="note-panel swap-panel" data-active={!enhanced} aria-hidden={enhanced} inert={enhanced}>{note.original.slice(0,240).split('\n').map((line,index) => index === 0 ? <strong key={index}>{line}</strong> : <p key={index}>{line}</p>)}</div>
              <div className="note-panel swap-panel" data-active={enhanced} aria-hidden={!enhanced} inert={!enhanced}><strong>Enhanced draft</strong>{!suggestions.length && <p>Enhance the note to review a draft.</p>}{suggestions.slice(0,2).map(item => <p key={item.id}>{item.text.slice(0,160)}</p>)}{suggestions[0] && <button className="citation" onClick={() => {setSource(suggestions[0].source);setSourceOpen(true);}}>{suggestions[0].source} · View source ›</button>}</div></div>
            <div className="mochi-source-reveal" id="mochi-transcript" data-open={sourceOpen} aria-hidden={!sourceOpen} inert={!sourceOpen}><div className="mochi-source-clip"><div className="mochi-source"><strong>{selectedSource[0]} &nbsp; Transcript excerpt</strong><p>{selectedSource[1]}</p></div></div></div>
          </div>
        </div>
      </div>
    </div>
  );
}

function CartPreview() {
  const [board, setBoard] = useState(loadBoard);
  const [participant] = useSessionState('portfolio-cartparty-person', 'Himnish');
  const [message, setMessage] = useState('');
  useEffect(() => {
    const sync = event => { if (event.key === storageKey) setBoard(loadBoard()); };
    window.addEventListener('storage',sync); return () => window.removeEventListener('storage',sync);
  }, []);
  const product = board.products.sofa, saved = board.saved.includes('sofa'), voted = product.votes[participant] === 'love';
  const counts = type => Object.values(product.votes).filter(vote => vote === type).length;
  async function vote() {
    try { setBoard(await updateBoard(next => {
      if (!next.saved.includes('sofa')) { next.saved.push('sofa'); addActivity(next,participant,'saved Living room sofa'); return; }
      const votes = next.products.sofa.votes;
      if (votes[participant] === 'love') { delete votes[participant]; addActivity(next,participant,'removed their vote on Living room sofa'); }
      else { votes[participant] = 'love'; addActivity(next,participant,'loved Living room sofa'); }
    })); setMessage(''); } catch { setMessage('Unable to save this change.'); }
  }
  return <div className="exhibit cart-exhibit"><div className="cart-window">
    <div className="cart-sidebar"><div className="cart-brand"><img src="/assets/cartparty.png" alt="" />cartparty</div><span>Your Parties</span><div className="cart-active">Apartment picks</div><div>＋ New Party</div></div>
    <div className="cart-board"><div className="cart-heading"><h4>Apartment picks</h4><div className="cart-people" aria-label="Three sample members"><i>H</i><i>M</i><i>T</i></div></div><div className="cart-product"><img src="/assets/sofa.jpg" alt="Sofa in a bright living room" /><div className="cart-product-info"><div><span>Living room</span><h5>Sofa</h5></div><div className="price-tag"><span aria-hidden="true">○</span> {currency(product.price)}</div><div className="cart-votes"><button aria-pressed={saved && voted} onClick={vote}>{!saved ? 'Save to Party' : voted ? '♥ Loved' : '♡ Love'} &nbsp; {saved && counts('love')}</button><span>☆ {counts('favorite')}</span><span>− {counts('pass')}</span></div>{message && <small role="alert">{message}</small>}</div></div></div>
    <div className="cart-receipt"><h5>Activity</h5><div aria-live="polite">{board.activity.slice(0,3).map(item => <div className="receipt-line" key={item.id}><span>{item.actor}</span><p>{item.text}</p></div>)}</div></div>
  </div></div>;
}


const walks = [
  { id: 'central-park', name: 'Central Park', location: 'New York' },
  { id: 'high-line', name: 'The High Line', location: 'New York' },
  { id: 'golden-gate', name: 'Golden Gate', location: 'San Francisco' },
  { id: 'brooklyn-bridge', name: 'Brooklyn Bridge', location: 'New York' },
];

function MeanderPreview() {
  const [settings, setSettings] = useSessionState('portfolio-meander-settings-v2', {route:'central-park',time:'morning',energy:.5});
  const [saved] = useSessionState('portfolio-meander-art-v2', null);
  const walk = settings.route;
  const setWalk = route => setSettings(old => ({ ...old, route }));
  const selected = walks.find(item => item.id === walk) || walks[0];
  const matches = saved?.settings?.route === walk && saved.settings.time === settings.time && saved.settings.energy === settings.energy;
  const [generatedUrl, setGeneratedUrl] = useState(null);
  useEffect(() => {
    if (!matches || !saved?.result?.svg) { setGeneratedUrl(null); return; }
    const url = URL.createObjectURL(new Blob([saved.result.svg],{type:'image/svg+xml'})); setGeneratedUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [matches,saved?.result?.svg]);
  return (
    <div className="exhibit meander-exhibit">
      <div className="meander-stage">
        <div className="meander-editorial">
          <div className="meander-brand"><img src="/assets/meander/mark.svg" alt="" /> Meander</div>
          <div className="meander-intro"><h4>Walks into art.</h4><span>Choose a route.</span></div>
          <div className="meander-walks" role="group" aria-label="Choose a sample walk">
            {walks.map((item) => <button key={item.id} aria-pressed={walk === item.id} onClick={() => setWalk(item.id)}>{item.name}<span aria-hidden="true">›</span></button>)}
          </div>
        </div>
        <div className="meander-print">
          <div className="meander-art" aria-live="polite">
            {walks.map((item) => <img key={item.id} className="meander-art-layer" data-active={walk === item.id} src={item.id === walk && matches && generatedUrl ? generatedUrl : `/assets/meander/${item.id}.svg`} alt={walk === item.id ? `Abstract artwork generated from the ${item.name} sample route` : ''} aria-hidden={walk !== item.id} />)}
          </div>
          <div className="meander-caption"><strong>{selected.name}</strong><span>{selected.location}</span></div>
        </div>
      </div>
    </div>
  );
}

const previews = { tally: TallyPreview, mochi: MochiPreview, cartparty: CartPreview, meander: MeanderPreview, letteralchemy: LetterAlchemyPreview };

function ProjectPreview({ id }) {
  const Preview = previews[id];
  return <div className="project-preview" data-preview-id={id}><Preview /></div>;
}

function Header({ casePage }) {
  return <header className="header">
    <div className="header-inner shell">
      <PortfolioLink href="#top" className="wordmark" aria-label="Himnish, home">himnish<span>.</span></PortfolioLink>
      {casePage ? <PortfolioLink className="back" href={`#${casePage}`}><span aria-hidden="true">←</span> All work</PortfolioLink> : <nav aria-label="Main navigation">
        <PortfolioLink href="#work">Work</PortfolioLink><PortfolioLink href="#about">About</PortfolioLink><PortfolioLink href="#contact">Contact</PortfolioLink><a href="https://github.com/himnishpersonal" target="_blank" rel="noreferrer">GitHub <Arrow /></a>
      </nav>}
    </div>
  </header>;
}

function ProjectIndex({ activeId, onSelect, onKeyDown }) {
  return <nav className="project-index" aria-label="Choose a project" onKeyDown={onKeyDown}>
    {Object.entries(projects).map(([id, project], index) => <button key={id} type="button" data-project-id={id} aria-pressed={activeId === id} onClick={() => onSelect(id)}>
      <span className="project-index-number">0{index + 1}</span><span>{project.name}</span>
    </button>)}
  </nav>;
}

function Project({ id }) {
  const project = projects[id];
  return <article id={id} tabIndex={-1} className={`project project-${id}`}>
    <div className="project-info">
      <h3>{project.name}</h3>
      <p className="project-summary">{project.summary}</p>
      <p className="project-origin">{project.origin}</p>
      <div className="project-actions" onPointerEnter={() => loadSandboxes[id]()} onFocus={() => loadSandboxes[id]()}><PortfolioLink className="project-link" href={`#/work/${id}`}>Case study <Arrow chevron={false} /></PortfolioLink><PortfolioLink className="project-link demo-link" href={`#/work/${id}/demo`}>Try demo <Arrow /></PortfolioLink></div>
    </div>
    <ProjectPreview id={id} />
  </article>;
}

function Intro() {
  const [animate] = useState(() => {
    try { return !sessionStorage.getItem('portfolio-intro-seen'); } catch { return true; }
  });
  useEffect(() => { try { sessionStorage.setItem('portfolio-intro-seen', 'yes'); } catch {} }, []);
  const line = (text, offset, secondary = false) => <span className={`intro-line ${secondary ? 'intro-secondary' : ''}`}>{text.split(' ').map((word, index) => <React.Fragment key={word}>{index > 0 && ' '}<span className="intro-word-mask"><span className="intro-word" style={{ '--reveal-delay': `${offset + index * 68}ms` }}>{word}</span></span></React.Fragment>)}</span>;
  return <section className={`intro shell ${animate ? 'intro-animate' : ''}`}>
    <h1>{line('Hi, I’m Himnish.', 0)}{line('Product engineer.', 600, true)}</h1>
    <p>I build tools for myself and the people around me.</p>
  </section>;
}

function Home() {
  const [activeId, setActiveId] = useState(() => {
    const fromHash = window.location.hash.slice(1);
    if (projects[fromHash]) return fromHash;
    try {
      const previous = sessionStorage.getItem('portfolio-selected-project');
      if (projects[previous]) return previous;
    } catch {}
    return 'tally';
  });
  const projectIds = Object.keys(projects);
  useEffect(() => { try { sessionStorage.setItem('portfolio-selected-project', activeId); } catch {} }, [activeId]);
  useEffect(() => {
    const section = document.querySelector('.experience');
    if (!section) return undefined;
    const observer = new IntersectionObserver(([entry]) => {
      if (entry.isIntersecting) { section.dataset.entered = 'true'; observer.disconnect(); }
    }, { rootMargin: '0px 0px -12% 0px', threshold: .1 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);
  function moveProject(event) {
    if (!['ArrowDown','ArrowRight','ArrowUp','ArrowLeft'].includes(event.key)) return;
    event.preventDefault();
    const step = event.key === 'ArrowDown' || event.key === 'ArrowRight' ? 1 : -1;
    const focusedId = event.target.closest('[data-project-id]')?.dataset.projectId || activeId;
    const current = projectIds.indexOf(focusedId);
    const next = projectIds[(current + step + projectIds.length) % projectIds.length];
    setActiveId(next);
    event.currentTarget.querySelector(`[data-project-id="${next}"]`)?.focus();
  }
  return <>
    <Header />
    <main id="top" tabIndex={-1}>
      <Intro />
      <section className="work shell" id="work" tabIndex={-1} aria-labelledby="work-title">
      <div className="work-heading"><h2 id="work-title">Things I’ve built.</h2></div>
        <div className="project-exhibition">
          <ProjectIndex activeId={activeId} onSelect={setActiveId} onKeyDown={moveProject} />
          <div className="project-scene" key={activeId}>
            <Project id={activeId} />
          </div>
        </div>
      </section>
      <section className="experience shell" aria-labelledby="experience-title">
        <div className="experience-heading"><h2 id="experience-title">Built for work.</h2><p>Fannie Mae · Software Engineer</p></div>
        <div className="experience-products">
          <article><h3>NewsDesk</h3><p>AI-powered daily news intelligence for credit risk analysts.</p><dl><div><dt>115+</dt><dd>Users</dd></div><div><dt>5</dt><dd>Business units</dd></div><div><dt>85%</dt><dd>Less manual research time</dd></div></dl></article>
          <article><h3>Earnings Intelligence</h3><p>AI-powered earnings transcript analysis for counterparty risk.</p><dl><div><dt>75 → &lt;10 min</dt><dd>Transcript review time</dd></div><div><dt>20</dt><dd>Counterparties covered</dd></div></dl></article>
        </div>
        <div className="experience-next"><span>What’s next</span><p>Incoming Product Engineer II · Appian</p></div>
      </section>
      <section className="about shell" id="about" tabIndex={-1}>
        <h2>About</h2>
        <div><p>I design and build products, from interfaces to full-stack systems and applied AI.</p>
          <section className="contact" id="contact" aria-labelledby="contact-title"><h3 id="contact-title">Want to connect?</h3><div className="contact-links"><a href="mailto:himnish03@gmail.com">himnish03@gmail.com</a><a href="https://www.linkedin.com/in/himnish-sambaraju-82b33a228" target="_blank" rel="noreferrer">LinkedIn</a></div></section>
        </div>
      </section>
    </main>
    <footer className="footer shell"><PortfolioLink href="#top">Back to top</PortfolioLink></footer>
  </>;
}

const loadSandboxes = {
  tally: () => import('./sandboxes/Tally'),
  mochi: () => import('./sandboxes/Mochi'),
  cartparty: () => import('./sandboxes/CartParty'),
  meander: () => import('./sandboxes/Meander'),
  letteralchemy: () => Promise.resolve({ default: LetterAlchemyDemo }),
};
const sandboxes = Object.fromEntries(Object.entries(loadSandboxes).map(([id, load]) => [id, lazy(load)]));
const caseSections = [['demo', 'Demo'], ['problem', 'Why'], ['decisions', 'Choices'], ['architecture', 'How it works'], ['results', 'Results']];

function Flow({ steps }) {
  return <div className="case-flow" aria-label={steps.join(', then ')}>{steps.map((step,index) => <React.Fragment key={step}>{index > 0 && <span className="flow-arrow" aria-hidden="true">→</span>}<span className="flow-step">{step}</span></React.Fragment>)}</div>;
}
function ArchitectureMap({ streams }) {
  return <div className="architecture-map" aria-label="Product architecture and data flows">
    {streams.map(stream => <section className="architecture-stream" key={stream.label} aria-label={stream.label}>
      <h3>{stream.label}</h3>
      <div className="architecture-flow">
        {stream.steps.map((step, index) => <React.Fragment key={step.name}>
          {index > 0 && <span className="architecture-arrow" aria-hidden="true">→</span>}
          <div className="architecture-step"><strong>{step.name}</strong><span>{step.detail}</span></div>
        </React.Fragment>)}
      </div>
    </section>)}
  </div>;
}
function DecisionEvidence({ id, index }) {
  if (id === 'tally' && index === 2) return <figure className="case-evidence forecast-evidence"><figcaption>Funding example from Tally’s documented scenario</figcaption><div className="forecast-evidence-grid"><div><small>Payment on day 20</small><strong>$740</strong><span>Payday on day 19</span></div><div><small>Payment on day 17</small><strong>$960</strong><span>Before the $220 payday</span></div></div></figure>;
  if (id === 'mochi' && index === 0) return <figure className="case-evidence note-evidence"><figcaption>Example note with its transcript reference</figcaption><div className="note-evidence-grid"><div><small>My notes</small><p>Evaluate retrieval vs. generation?</p></div><div><small>Enhanced notes</small><p>Evaluate retrieval quality and answer quality separately.</p><span>02:14 · Transcript</span></div></div></figure>;
  if (id === 'cartparty' && index === 1) return <figure className="case-evidence capture-evidence"><figcaption>Information reviewed before saving a product</figcaption><div><img src="/assets/cartparty/kettle.png" alt="Example product image from the CartParty catalog"/><div><strong>Stagg electric kettle</strong><p>Page title · Retailer · Product URL · Image</p><span>Destination: Apartment picks</span></div></div></figure>;
  if (id === 'meander' && index === 0) return <figure className="case-evidence art-evidence"><figcaption>Central Park route and artwork from the original engine</figcaption><div><img src="/assets/meander/central-route.svg" alt="Normalized Central Park route geometry"/><img src="/assets/meander/central-park.svg" alt="Meander artwork generated from the Central Park route"/></div><small>Public route geometry © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></small></figure>;
  return null;
}

function DecisionVisual({ id, index }) {
  if ((id === 'tally' && index === 2) || (id === 'mochi' && index === 0) || (id === 'cartparty' && index === 1) || (id === 'meander' && index === 0)) return <DecisionEvidence id={id} index={index}/>;
  if (id === 'tally' && index === 0) return <div className="choice-visual tally-confirm-visual"><div className="choice-visual-top"><span>Tally</span><span>Expense</span></div><p className="confirm-message">“I spent $12 on lunch.”</p><div className="confirm-details"><span>Amount <b>$12</b></span><span>Category <b>Dining</b></span></div><div className="confirm-action">Review <span>→</span></div></div>;
  if (id === 'tally' && index === 1) return <div className="choice-visual tally-compare-visual"><div><b>Expense</b><span>Spending changes</span><span>Budget changes</span></div><div><b>Transfer</b><span>Balances move</span><span>Spending stays</span></div></div>;
  if (id === 'mochi' && index === 1) return <div className="choice-visual mochi-local-visual"><span className="choice-eyebrow">ON THIS MAC</span><div><b>Audio</b><i>→</i><b>Whisper</b><i>→</i><b>Qwen</b><i>→</i><b>Enhanced note</b></div></div>;
  if (id === 'mochi' && index === 2) return <div className="choice-visual mochi-scope-visual"><div><span>Notebook</span><b>Private by default</b></div><i>↓</i><div><span>Selected context</span><b>Read-only MCP access</b></div></div>;
  if (id === 'cartparty' && index === 0) return <div className="choice-visual cart-vote-visual"><img src="/assets/sofa.jpg" alt="Sofa saved to an apartment shopping board"/><div><span>Apartment picks</span><b>Living room sofa</b><div><span className="cart-sample-vote" aria-hidden="true">♡ Love</span><span>Shared with the party</span></div></div></div>;
  if (id === 'cartparty' && index === 2) return <div className="choice-visual cart-price-visual"><span>PRICE HISTORY</span><div><i/><i/><i/><i/><i className="price-drop"/></div><p>Saved product · latest observation</p></div>;
  if (id === 'meander' && index === 1) return <div className="choice-visual meander-selection-visual"><div className="candidate-field" aria-hidden="true">{Array.from({length:28},(_,i)=><i key={i}/>)}</div><img src="/assets/meander/central-park.svg" alt="Selected Central Park artwork from the Meander engine"/><span>28 compositions → one print</span></div>;
  if (id === 'meander' && index === 2) return <div className="choice-visual meander-private-visual"><span>ROUTE PROCESSING</span><strong>In memory</strong><div><span>Artwork</span><b>Private by default</b></div></div>;
  if (id === 'letteralchemy' && index === 0) return <div className="choice-visual alchemy-clue-visual">{[
    ['rose', 'Consonant', 'ALONG → AMONG'], ['ochre', 'Vowel', 'BREAD → BROAD'], ['sage', 'Reverse', 'STRESSED → DESSERTS'], ['violet', 'Anagram', 'EARTH → HEART'],
  ].map(([color, rule, words]) => <div key={rule}><i className={color} aria-hidden="true">✦</i><b>{rule}</b><span>{words}</span></div>)}</div>;
  if (id === 'letteralchemy' && index === 1) return <div className="choice-visual alchemy-motion-visual"><div className="alchemy-mini-tiles">{[...'ALONG'].map((letter,i)=><span key={i}>{letter}</span>)}</div><span className="mini-rule">✦</span><div className="alchemy-mini-tiles changed">{[...'AMONG'].map((letter,i)=><span key={i}>{letter}</span>)}</div><small>One transformation per move</small></div>;
  if (id === 'letteralchemy' && index === 2) return <div className="choice-visual alchemy-modes-visual"><div><b>Standard</b><span>Color clue can be revealed</span></div><div><b>Hard</b><span>Transformation stays hidden</span></div></div>;
  return <div className="choice-visual"><span>{projects[id].name}</span></div>;
}

function CaseStudy({ id }) {
  const project = projects[id];
  const Sandbox = sandboxes[id];
  const ids = Object.keys(projects);
  const next = ids[(ids.indexOf(id) + 1) % ids.length];
  const initialSection = window.location.hash.match(/^#\/work\/[^/]+\/(demo|problem|decisions|architecture|results)$/)?.[1] || 'demo';
  const [activeSection, setActiveSection] = useState(initialSection);
  const [activeDecision, setActiveDecision] = useState(0);
  const manualNavSection = useRef(initialSection !== 'demo' || window.location.hash.endsWith('/demo') ? initialSection : null);
  useEffect(() => {
    const sections = caseSections.map(([key]) => document.getElementById(`case-${key}`)).filter(Boolean);
    const markRevealed = element => {
      element.querySelectorAll(':scope > h2, .case-section-label > h2, :scope > p, .decision h3, .decision > p, .case-flow').forEach(item => item.dataset.revealed = 'true');
    };
    const sectionObserver = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting) markRevealed(entry.target);
      const anchor = Math.max(136, innerHeight * .17);
      if (manualNavSection.current) return;
      const atBottom = scrollY + innerHeight >= document.documentElement.scrollHeight - 3;
      const current = atBottom ? sections.at(-1) : sections.find(element => { const rect = element.getBoundingClientRect(); return rect.top <= anchor && rect.bottom > anchor; }) || sections.find(element => element.getBoundingClientRect().top > anchor) || sections.at(-1);
      if (current) setActiveSection(current.id.replace('case-',''));
    }, { rootMargin: '-100px 0px -15% 0px', threshold: [0,.15,.5] });
    sections.forEach(section => sectionObserver.observe(section));
    const decisions = [...document.querySelectorAll('#case-decisions .decision')];
    const decisionObserver = new IntersectionObserver(entries => {
      const anchor = innerHeight * .445;
      let current = decisions[0];
      for (const decision of decisions) if (decision.getBoundingClientRect().top <= anchor + 12) current = decision;
      if (current) setActiveDecision(Number(current.dataset.decisionIndex));
      entries.forEach(entry => { if (entry.isIntersecting) markRevealed(entry.target); });
    }, { rootMargin: '-38% 0px -50% 0px', threshold: [0] });
    decisions.forEach(decision => decisionObserver.observe(decision));
    const clearManual = () => { manualNavSection.current = null; };
    const restoreSection = () => {
      const routeSection = window.location.hash.match(/^#\/work\/[^/]+\/(demo|problem|decisions|architecture|results)$/)?.[1] || null;
      const section = routeSection || 'demo';
      manualNavSection.current = routeSection ? section : null;
      setActiveSection(section);
    };
    const clearManualOnKeydown = event => { if (['ArrowDown','ArrowUp','PageDown','PageUp','Home','End',' '].includes(event.key)) clearManual(); };
    window.addEventListener('wheel',clearManual,{passive:true});
    window.addEventListener('touchstart',clearManual,{passive:true});
    window.addEventListener('pointerdown',clearManual,{passive:true});
    window.addEventListener('keydown',clearManualOnKeydown);
    window.addEventListener('popstate',restoreSection);
    window.addEventListener('hashchange',restoreSection);
    return () => { sectionObserver.disconnect(); decisionObserver.disconnect(); window.removeEventListener('wheel',clearManual); window.removeEventListener('touchstart',clearManual); window.removeEventListener('pointerdown',clearManual); window.removeEventListener('keydown',clearManualOnKeydown); window.removeEventListener('popstate',restoreSection); window.removeEventListener('hashchange',restoreSection); };
  }, [id]);
  const renderCaseNav = className => <nav className={className} aria-label="Case study sections">{caseSections.map(([section,label]) => <PortfolioLink key={section} href={`#/work/${id}/${section}`} onClick={() => { manualNavSection.current = section; setActiveSection(section); }} aria-current={activeSection === section ? 'location' : undefined}>{label}</PortfolioLink>)}</nav>;
  return <>
    <Header casePage={id} />
    <main id="case-main" tabIndex={-1} className={`case shell case-${id}`}>
      <div className="case-heading"><h1>{project.name}</h1><p>{project.summary}</p></div>
      {renderCaseNav('case-nav')}
      <div className="case-layout">
        <aside className="case-meta">
          <div><h2>Role</h2><p>{project.role}</p></div>
          <div><h2>Stack</h2><p>{project.stack}</p></div>
          {project.collaborator && <div className="case-collaborator"><h2>{project.collaborator.title}</h2><a href={project.collaborator.url} target="_blank" rel="noreferrer">{project.collaborator.name} <Arrow /></a></div>}
          <div className="case-links">{project.links.map(link => <a key={link.url} href={link.url} target="_blank" rel="noreferrer">{link.title} <Arrow /></a>)}</div>
        </aside>
        <div className="case-content">
          <section className="case-sandbox" id="case-demo" tabIndex={-1} aria-label={`${project.name} sandbox`}>
            <div className="case-section-label"><h2>Try it</h2></div>
            <p className="case-demo-instruction">{project.demoInstruction}</p>
            <div className="project-preview case-preview" data-preview-id={id}>
              <Suspense fallback={<div className={`case-loading case-loading-${id}`}>Loading {project.name}…</div>}><Sandbox key={id} /></Suspense>
            </div>
          </section>
          <article className="case-article">
            <section id="case-problem" tabIndex={-1}><h2>Why I built it</h2><p>{project.problem}</p></section>
            <section id="case-decisions" tabIndex={-1}><h2>Product decisions</h2><div className="decision-story">
              <div className="decision-list">{project.decisions.map((decision,index) => <div key={decision.title} className="decision" data-decision-index={index} data-active={activeDecision === index}><h3>{decision.title}</h3><p>{decision.text}</p>{decision.example && <Flow steps={decision.example}/>} {decision.comparison && <div className="case-comparison">{decision.comparison.map(item => <p key={item}>{item}</p>)}</div>}<div className="decision-inline-visual"><DecisionVisual id={id} index={index}/></div></div>)}</div>
              <div className="decision-sticky-visual" aria-label={`Product detail for ${project.decisions[activeDecision]?.title}`}><div className="decision-visual-transition" key={`${id}-${activeDecision}`}><DecisionVisual id={id} index={activeDecision}/></div></div>
            </div></section>
            <section id="case-architecture" tabIndex={-1}><h2>How it works</h2><ArchitectureMap streams={project.architecture.streams}/></section>
            <section id="case-results" tabIndex={-1}><h2>Results</h2><p>{project.results}</p></section>
          </article>
        </div>
      </div>
      <footer className="case-footer"><PortfolioLink href={`#${id}`}>← All work</PortfolioLink><PortfolioLink href={`#/work/${next}`}>Next: {projects[next].name} <Arrow chevron={false} /></PortfolioLink></footer>
    </main>
  </>;
}

function App() {
  const { page, navigate } = usePortfolioNavigation();
  return <NavigationProvider value={navigate}>{page ? <CaseStudy id={page} /> : <Home />}</NavigationProvider>;
}

createRoot(document.getElementById('root')).render(<App />);
