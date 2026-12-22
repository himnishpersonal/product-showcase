import React, { useEffect, useState } from 'react';
import { currency, ErrorMessage, SandboxFrame, useSessionState } from './shared';
import './cartparty.css';

import { catalog, people, votes, storageKey, initialBoard, loadBoard, addActivity, updateBoard } from './cart-model';

function PriceHistory({ history }) {
  const min = Math.min(...history) - 100, max = Math.max(...history) + 100;
  return <div className="cart-history"><div className="cart-history-chart" aria-hidden="true">{history.map((price,index) => <i key={index} style={{ height:`${15 + (price - min)/(max-min)*85}%` }}/>)}</div><div className="cart-history-labels"><span>First: {currency(history[0])}</span><span>Latest: {currency(history.at(-1))}</span></div><ol>{history.slice().reverse().map((price,index) => <li key={index}><span>Observation {history.length - index}</span><b>{currency(price)}</b></li>)}</ol></div>;
}

export default function CartParty() {
  const [board, setBoard] = useState(loadBoard);
  const [participant, setParticipant] = useSessionState('portfolio-cartparty-person', 'Himnish');
  const [selected, setSelected] = useState('sofa');
  const [tab, setTab] = useState('board');
  const [comment, setComment] = useState('');
  const [status, setStatus] = useState('');
  const [error, setError] = useState('');
  const activeId = board.saved.includes(selected) ? selected : board.saved[0];
  const active = catalog.find(item => item.id === activeId);
  const detail = activeId ? board.products[activeId] : null;
  useEffect(() => { setComment(''); setError(''); }, [activeId]);
  useEffect(() => {
    function synchronize(event) {
      if (event.key === storageKey) setBoard(loadBoard());
    }
    window.addEventListener('storage', synchronize);
    return () => window.removeEventListener('storage', synchronize);
  }, []);
  async function mutate(operation, message) {
    setError('');
    try {
      setBoard(await updateBoard(operation));
      setStatus(message);
    } catch { setError('This browser could not save the shared demo. Check your storage settings.'); }
  }
  function save(item) {
    mutate(next => {
      if (next.saved.includes(item.id)) return false;
      next.saved.push(item.id); addActivity(next, participant, `saved ${item.name}`);
    }, `${item.name} saved.`);
    setSelected(item.id); setTab('board'); setComment('');
  }
  function remove(item) {
    mutate(next => {
      if (!next.saved.includes(item.id)) return false;
      next.saved = next.saved.filter(id => id !== item.id);
      next.products[item.id] = { ...next.products[item.id], votes:{}, comments:[] };
      addActivity(next, participant, `removed ${item.name}`);
    }, `${item.name} removed.`);
  }
  function vote(item, type) {
    mutate(next => {
      if (!next.saved.includes(item.id)) return false;
      const previous = next.products[item.id].votes[participant];
      if (previous === type) { delete next.products[item.id].votes[participant]; addActivity(next, participant, `removed their vote on ${item.name}`); }
      else { next.products[item.id].votes[participant] = type; addActivity(next, participant, `${type === 'love' ? 'loved' : type === 'favorite' ? 'favorited' : 'passed on'} ${item.name}`); }
    }, 'Vote updated.');
  }
  function addComment(event) {
    event.preventDefault();
    const body = comment.trim();
    if (!body || body.length > 240) { setError('Enter a comment between 1 and 240 characters.'); return; }
    mutate(next => {
      if (!next.saved.includes(activeId)) return false;
      next.products[activeId].comments.push({ id:crypto.randomUUID(), actor:participant, body });
      addActivity(next, participant, `commented on ${active.name}`);
    }, 'Comment added.'); setComment('');
  }
  function simulatePrice() {
    mutate(next => {
      if (!next.saved.includes(activeId)) return false;
      const product = next.products[activeId];
      const price = Math.max(100, product.price - Math.max(100, Math.round(product.price * .05)));
      if (price === product.price) return false;
      product.price = price; product.history.push(price); addActivity(next, 'Price demo', `${active.name} now ${currency(price)}`);
    }, 'Simulated price observation saved.');
  }
  function reset() {
    mutate(next => { Object.assign(next, initialBoard()); }, 'Party reset in all connected tabs.');
    setSelected('sofa'); setParticipant('Himnish'); setTab('board'); setComment('');
  }
  return <SandboxFrame title="cartparty" theme="cart" icon="/assets/cartparty.png" onReset={reset} status={status}>
    <div className="cart-demo"><div className="cart-demo-top"><div><span>YOUR PARTY</span><h3>Apartment picks</h3></div><label>Viewing as<select value={participant} onChange={event => { setParticipant(event.target.value); setComment(''); setStatus(`Viewing as ${event.target.value}.`); }}>{people.map(person => <option key={person}>{person}</option>)}</select></label></div>
      <div className="cart-demo-nav"><div role="group" aria-label="Shopping view"><button aria-pressed={tab === 'board'} onClick={() => setTab('board')}>Board ({board.saved.length})</button><button aria-pressed={tab === 'catalog'} onClick={() => setTab('catalog')}>＋ Catalog</button></div><span>Shared across tabs · Example data</span></div>
      <div className="cart-demo-layout"><div className="cart-demo-main">
        {tab === 'catalog' ? <div className="cart-catalog"><h4>Find something to save</h4><div className="cart-catalog-grid">{catalog.map(item => <div className="cart-catalog-item" key={item.id}><img src={item.image} alt={item.name}/><div><small>{item.store}</small><b>{item.name}</b><strong>{currency(board.products[item.id].price)}</strong><button className="cart-demo-button" disabled={board.saved.includes(item.id)} onClick={() => save(item)}>{board.saved.includes(item.id) ? 'Saved ✓' : 'Save to Party'}</button></div></div>)}</div></div> : <>
          {board.saved.length ? <div className="cart-saved-list" aria-label="Saved products">{board.saved.map(id => {const item=catalog.find(p => p.id === id); return <button key={id} aria-pressed={activeId === id} onClick={() => { setSelected(id); setComment(''); setError(''); }}><img src={item.image} alt=""/><span>{item.name}</span></button>;})}</div> : <div className="cart-empty"><h4>Your shortlist is empty</h4><p>Choose an item from the catalog to get started.</p><button className="cart-demo-button" onClick={() => setTab('catalog')}>Browse catalog</button></div>}
          {active && <div className="cart-active-detail"><div className="cart-detail-top"><img src={active.image} alt={active.name}/><div><small>{active.store}</small><h4>{active.name}</h4><strong className="cart-demo-price">{currency(detail.price)}</strong><button className="cart-remove" onClick={() => remove(active)}>Remove from Party</button></div></div><div className="cart-demo-votes" role="group" aria-label={`Vote as ${participant}`}>{votes.map(([type,label]) => <button key={type} aria-pressed={detail.votes[participant] === type} onClick={() => vote(active,type)}>{label} <b>{Object.values(detail.votes).filter(v => v === type).length}</b></button>)}</div><div className="cart-people-votes">{people.map(person => <span key={person}>{person}: {detail.votes[person] || 'No vote'}</span>)}</div>
            <section className="cart-detail-section"><h5>Comments</h5>{detail.comments.length ? detail.comments.map(item => <div className="cart-comment" key={item.id}><b>{item.actor}</b><p>{item.body}</p></div>) : <p className="cart-muted">Add the first comment.</p>}<form onSubmit={addComment}><label className="visually-hidden" htmlFor="cart-comment">Add a comment</label><input id="cart-comment" value={comment} onChange={e => setComment(e.target.value)} maxLength={240} placeholder={`Comment as ${participant}`}/><button type="submit" className="cart-demo-button">Post</button></form></section>
            <section className="cart-detail-section"><div className="cart-history-heading"><h5>Price history</h5><button className="cart-demo-button" onClick={simulatePrice} disabled={detail.price <= 100}>Simulate price drop</button></div><PriceHistory history={detail.history}/></section>
          </div>}
        </>}
        <ErrorMessage message={error}/>
      </div><aside className="cart-activity"><h4>Activity</h4><div aria-live="polite">{board.activity.map(item => <div key={item.id} className="cart-activity-row"><b>{item.actor}</b><p>{item.text}</p></div>)}</div></aside></div>
    </div>
  </SandboxFrame>;
}
