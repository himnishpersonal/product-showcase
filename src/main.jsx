import React, { lazy, Suspense, useEffect, useState } from 'react';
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
  const [activeId, setActiveId] = useState('tally');
  const projectIds = Object.keys(projects);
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
        <div className="experience-heading"><h2 id="experience-title">Experience</h2><p>Incoming Product Engineer 2 · Appian</p></div>
        <div className="experience-results">
          <article><strong>85%</strong><p>less manual research time</p><span>Fannie Mae · 115+ analysts</span></article>
          <article><strong>75 → &lt;10 min</strong><p>per transcript reviewed</p><span>Fannie Mae · 20 counterparties</span></article>
          <article><strong>3h / day</strong><p>manual reporting removed</p><span>Hughes Network Systems</span></article>
        </div>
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
function DecisionEvidence({ id, index }) {
  if (id === 'tally' && index === 2) return <figure className="case-evidence forecast-evidence"><figcaption>Funding example from Tally’s documented scenario</figcaption><div className="forecast-evidence-grid"><div><small>Payment on day 20</small><strong>$740</strong><span>Payday on day 19</span></div><div><small>Payment on day 17</small><strong>$960</strong><span>Before the $220 payday</span></div></div></figure>;
  if (id === 'mochi' && index === 0) return <figure className="case-evidence note-evidence"><figcaption>Example note with its transcript reference</figcaption><div className="note-evidence-grid"><div><small>My notes</small><p>Evaluate retrieval vs. generation?</p></div><div><small>Enhanced notes</small><p>Evaluate retrieval quality and answer quality separately.</p><span>02:14 · Transcript</span></div></div></figure>;
  if (id === 'cartparty' && index === 1) return <figure className="case-evidence capture-evidence"><figcaption>Information reviewed before saving a product</figcaption><div><img src="/assets/cartparty/kettle.png" alt="Example product image from the CartParty catalog"/><div><strong>Stagg electric kettle</strong><p>Page title · Retailer · Product URL · Image</p><span>Destination: Apartment picks</span></div></div></figure>;
  if (id === 'meander' && index === 0) return <figure className="case-evidence art-evidence"><figcaption>Central Park route and artwork from the original engine</figcaption><div><img src="/assets/meander/central-route.svg" alt="Normalized Central Park route geometry"/><img src="/assets/meander/central-park.svg" alt="Meander artwork generated from the Central Park route"/></div><small>Public route geometry © <a href="https://www.openstreetmap.org/copyright" target="_blank" rel="noreferrer">OpenStreetMap contributors</a></small></figure>;
  return null;
}

function CaseStudy({ id }) {
  const project = projects[id];
  const Sandbox = sandboxes[id];
  const ids = Object.keys(projects);
  const next = ids[(ids.indexOf(id) + 1) % ids.length];
  return <>
    <Header casePage={id} />
    <main id="case-main" tabIndex={-1} className={`case shell case-${id}`}>
      <div className="case-heading"><h1>{project.name}</h1><p>{project.summary}</p></div>
      <div className="case-layout">
        <aside className="case-meta">
          <div><h2>Role</h2><p>{project.role}</p></div>
          <div><h2>Stack</h2><p>{project.stack}</p></div>
          {project.collaborator && <div className="case-collaborator"><h2>{project.collaborator.title}</h2><a href={project.collaborator.url} target="_blank" rel="noreferrer">{project.collaborator.name} <Arrow /></a></div>}
          <div className="case-links">{project.links.map(link => <a key={link.url} href={link.url} target="_blank" rel="noreferrer">{link.title} <Arrow /></a>)}</div>
          <nav aria-label="Case study sections">{caseSections.map(([section,label]) => <PortfolioLink key={section} href={`#/work/${id}/${section}`}>{label}</PortfolioLink>)}</nav>
        </aside>
        <div className="case-content">
          <section className="case-sandbox" id="case-demo" tabIndex={-1} aria-label={`${project.name} sandbox`}>
            <div className="case-section-label"><h2>Try it</h2></div>
            <div className="project-preview case-preview" data-preview-id={id}>
              <Suspense fallback={<div className="case-loading">Loading {project.name}…</div>}><Sandbox key={id} /></Suspense>
            </div>
          </section>
          <article className="case-article">
            <section id="case-problem" tabIndex={-1}><h2>Why I built it</h2><p>{project.problem}</p></section>
            <section id="case-decisions" tabIndex={-1}><h2>Product decisions</h2><div className="decision-list">{project.decisions.map((decision,index) => <div key={decision.title} className="decision"><h3>{decision.title}</h3><p>{decision.text}</p>{decision.example && <Flow steps={decision.example}/>} {decision.comparison && <div className="case-comparison">{decision.comparison.map(item => <p key={item}>{item}</p>)}</div>}<DecisionEvidence id={id} index={index}/></div>)}</div></section>
            <section id="case-architecture" tabIndex={-1}><h2>How it works</h2><Flow steps={project.architecture.flow}/><p>{project.architecture.detail}</p></section>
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
