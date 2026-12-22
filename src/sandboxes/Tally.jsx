import React, { useEffect, useMemo, useRef, useState } from 'react';
import { currency, ErrorMessage, SandboxFrame, useSessionState } from './shared';
import './tally.css';

import { categories, opening, initial, blankTransfer, reserve, summarize, parseAmount, parseExpense, forecast } from './tally-model';

function Money({ cents }) {
  return <span className="tally-money" key={cents}>{currency(cents)}</span>;
}
function ForecastChart({ current, proposed }) {
  const all = [...current.days, ...proposed.days].map(day => day.balance).concat(reserve, 0);
  const min = Math.min(...all) - 2000, max = Math.max(...all) + 2000;
  const y = amount => 120 - (amount - min) / (max - min) * 110;
  const points = series => series.days.map((day, index) => `${12 + index * 24},${y(day.balance).toFixed(1)}`).join(' ');
  return <div className="tally-chart">
    <svg viewBox="0 0 365 140" role="img" aria-label={`Cash forecast. Lowest current balance ${currency(current.low)}. Lowest proposed balance ${currency(proposed.low)}.`}>
      <line x1="12" y1={y(reserve)} x2="348" y2={y(reserve)} stroke="#635e54" strokeDasharray="4 3" strokeWidth="1" />
      <line x1="12" y1={y(0)} x2="348" y2={y(0)} stroke="#b4a798" strokeWidth="1" />
      <polyline points={points(current)} stroke="#8573b3" strokeWidth="2.5" fill="none" strokeLinejoin="round" />
      <polyline key={points(proposed)} className="tally-chart-line" points={points(proposed)} stroke="#344e1f" strokeWidth="2.5" fill="none" strokeLinejoin="round" />
      {[0, 5, 10, 14].map(index => <text key={index} x={12 + index * 24} y="136" fontSize="9" textAnchor={index === 0 ? 'start' : index === 14 ? 'end' : 'middle'} fill="#6b6259">{index + 14}</text>)}
    </svg>
    <div className="tally-chart-legend"><span><i className="current"/> Current</span><span><i className="proposed"/> Preview</span><span>– – $100 reserve</span></div>
  </div>;
}

export default function Tally() {
  const [workspace, setWorkspace] = useSessionState('portfolio-tally-v2', { present: initial, history: [] });
  const { present, history } = workspace;
  const [tab, setTab] = useState('expenses');
  const [text, setText] = useState('I spent $12 on lunch');
  const [draft, setDraft] = useState(null);
  const reviewRef = useRef(null);
  const [error, setError] = useState('');
  const [status, setStatus] = useState('');
  const [editingBill, setEditingBill] = useState('rent');
  const [proposedDay, setProposedDay] = useState(present.bills.find(b => b.id === 'rent').day);
  const totals = useMemo(() => summarize(present.entries), [present.entries]);
  const currentForecast = forecast(totals.balances.Checking, present.bills);
  const proposedBills = present.bills.map(bill => bill.id === editingBill ? { ...bill, day: proposedDay } : bill);
  const proposedForecast = forecast(totals.balances.Checking, proposedBills);
  const currentBill = present.bills.find(bill => bill.id === editingBill);
  useEffect(() => { setProposedDay(present.bills.find(bill => bill.id === editingBill).day); }, [present.bills, editingBill]);
  useEffect(() => {
    if (!draft?.id || !reviewRef.current) return;
    reviewRef.current.scrollIntoView({ block:'nearest', behavior:window.matchMedia('(prefers-reduced-motion: reduce)').matches ? 'instant' : 'smooth' });
    reviewRef.current.querySelector('input')?.focus({ preventScroll:true });
  }, [draft?.id]);
  function commit(next, message) {
    setWorkspace(old => ({ present: next, history: [...old.history.slice(-19), old.present] }));
    setError(''); setStatus(message);
  }
  function review(event) {
    event.preventDefault();
    try { setDraft(parseExpense(text)); setError(''); setStatus('Review the details before saving.'); }
    catch (err) { setError(err.message); setDraft(null); }
  }
  function saveDraft(event) {
    event.preventDefault();
    const amount = parseAmount(draft.amount);
    if (!amount || !draft.merchant.trim()) { setError('Enter a description and a positive amount with up to two decimal places.'); return; }
    if (draft.kind === 'transfer' && draft.account === draft.toAccount) { setError('Choose two different accounts.'); return; }
    const entry = { ...draft, id: draft.id || crypto.randomUUID(), merchant: draft.merchant.trim(), amount };
    const entries = draft.id ? present.entries.map(item => item.id === entry.id ? entry : item) : [...present.entries, entry];
    if (Object.values(summarize(entries).balances).some(balance => balance < 0)) { setError('There is not enough money in the selected account.'); return; }
    commit({ ...present, entries }, draft.id ? 'Transaction updated.' : draft.kind === 'transfer' ? 'Transfer recorded. Total cash and spending are unchanged.' : `${currency(amount)} recorded under ${draft.category}.`);
    setDraft(null); setText('');
  }
  function undo() {
    if (!history.length) return;
    setWorkspace({ present: history.at(-1), history: history.slice(0, -1) }); setDraft(null); setError(''); setStatus('Last change undone.');
  }
  function reset() {
    setWorkspace({ present: initial, history: [] }); setDraft(null); setTab('expenses'); setText('I spent $12 on lunch'); setEditingBill('rent'); setProposedDay(20); setError(''); setStatus('Workspace reset.');
  }
  const updateDraft = (key, value) => { setDraft(old => ({ ...old, [key]: value })); setError(''); };
  return <SandboxFrame title="tally." theme="tally" icon="/assets/tally-card.png" onReset={reset} status={status}>
    <div className="tally-demo">
      <div className="tally-demo-top"><div><h3>Overview</h3><p>Fictional workspace · Expense parsing uses rules</p></div><button className="tally-secondary" disabled={!history.length} onClick={undo}>↶ Undo</button></div>
      <div className="tally-metrics">
        <div className="metric-cash"><span>Cash on hand</span><strong><Money cents={totals.total}/></strong><small>Checking + savings</small></div>
        <div className="metric-account"><span>Checking</span><strong><Money cents={totals.balances.Checking}/></strong><small>Available for bills</small></div>
        <div className="metric-savings"><span>Savings</span><strong><Money cents={totals.balances.Savings}/></strong><small>Account balance</small></div>
      </div>
      <div className="tally-mode" role="group" aria-label="Finance view"><button aria-pressed={tab === 'expenses'} onClick={() => { setTab('expenses'); setError(''); }}>Activity &amp; budgets</button><button aria-pressed={tab === 'forecast'} onClick={() => { setTab('forecast'); setDraft(null); setError(''); }}>Cash forecast</button></div>
      {tab === 'expenses' ? <div className="tally-workspace">
        <div className="tally-panel tally-input-panel"><h4>Ask Tally</h4><p>Log an expense in your own words.</p>
          <form onSubmit={review}><label htmlFor="tally-text">Expense message</label><div className="tally-input-row"><input id="tally-text" value={text} onChange={e => setText(e.target.value)} placeholder="$18.50 for groceries" maxLength={150}/><button type="submit" className="tally-primary">Review</button></div></form>
          <button className="tally-secondary" onClick={() => { setDraft({ ...blankTransfer }); setError(''); }}>Move money between accounts</button>
          {draft && <form ref={reviewRef} onSubmit={saveDraft} className="tally-review"><h5>{draft.id ? 'Edit transaction' : draft.kind === 'transfer' ? 'Review transfer' : 'Review expense'}</h5>
            {draft.kind === 'expense' && <label>Description<input value={draft.merchant} onChange={e => updateDraft('merchant', e.target.value)} maxLength={80}/></label>}
            <div className="tally-fields"><label>Amount ($)<input inputMode="decimal" value={draft.amount} onChange={e => updateDraft('amount', e.target.value)} placeholder="0.00"/></label><label>{draft.kind === 'transfer' ? 'From' : 'Account'}<select value={draft.account} onChange={e => updateDraft('account', e.target.value)}>{Object.keys(opening).map(account => <option key={account}>{account}</option>)}</select></label></div>
            {draft.kind === 'transfer' ? <label>To<select value={draft.toAccount} onChange={e => updateDraft('toAccount', e.target.value)}>{Object.keys(opening).map(account => <option key={account}>{account}</option>)}</select></label> : <label>Category<select value={draft.category} onChange={e => updateDraft('category', e.target.value)}>{Object.keys(categories).map(category => <option key={category}>{category}</option>)}</select></label>}
            <div className="tally-review-actions"><button className="tally-primary" type="submit">Confirm {draft.kind}</button><button type="button" className="tally-secondary" onClick={() => { setDraft(null); setError(''); }}>Cancel</button></div>
          </form>}
          <ErrorMessage message={error}/>
        </div>
        <div className="tally-panel tally-budget-panel"><h4>Category budgets</h4><div className="tally-budget-total"><span>Recorded spending</span><strong><Money cents={totals.spending}/></strong></div>{Object.entries(categories).map(([category, limit]) => <div className="tally-budget-row" key={category}><div><b>{category}</b><span>{currency(Math.abs(limit - totals.spent[category]))} {totals.spent[category] > limit ? 'over' : 'left'}</span></div><div className="tally-progress"><i style={{ transform: `scaleX(${Math.min(1, totals.spent[category] / limit)})` }} /></div></div>)}<small>Internal transfers don’t count toward these totals.</small></div>
        <div className="tally-panel tally-ledger"><h4>Activity</h4>{present.entries.length ? [...present.entries].reverse().map(entry => <div key={entry.id} className="tally-ledger-row"><div><b>{entry.merchant}</b><small>{entry.kind === 'transfer' ? `${entry.account} → ${entry.toAccount}` : `${entry.category} · ${entry.account}`}</small></div><strong>{entry.kind === 'expense' ? '−' : '↔'} {currency(entry.amount)}</strong><button onClick={() => { setDraft({ ...entry, amount: (entry.amount / 100).toFixed(2) }); setError(''); }} className="tally-secondary">Edit</button></div>) : <p>No transactions yet.</p>}</div>
      </div> : <div className="tally-forecast tally-panel"><div className="tally-demo-top"><div><h4>Cash forecast</h4><p>Sample month, days 14–28 · Recorded obligations only</p></div></div><div className="tally-forecast-layout"><div><div className="tally-forecast-totals"><div><span>Current transfer</span><strong><Money cents={currentForecast.transfer}/></strong></div><div><span>Preview transfer</span><strong><Money cents={proposedForecast.transfer}/></strong></div></div><ForecastChart current={currentForecast} proposed={proposedForecast}/><p className="tally-forecast-note">Transfer needed to keep at least $100 in checking through the forecast.</p></div><div className="tally-scenario"><h5>Compare a scenario</h5><label>Scheduled payment<select value={editingBill} onChange={e => setEditingBill(e.target.value)}>{present.bills.filter(b => b.amount < 0).map(b => <option key={b.id} value={b.id}>{b.label}</option>)}</select></label><label>Payment day<select value={proposedDay} onChange={e => setProposedDay(Number(e.target.value))}>{Array.from({ length: 15 }, (_, i) => i + 14).map(day => <option key={day} value={day}>{day}</option>)}</select></label><button className="tally-primary" disabled={proposedDay === currentBill.day} onClick={() => commit({ ...present, bills: proposedBills }, 'Payment date saved.')}>Apply date</button><div className="tally-schedule">{[...present.bills].sort((a,b) => a.day - b.day).map(b => <div key={b.id}><span>{b.day} · {b.label}</span><b>{b.amount < 0 ? '−' : '+'}{currency(Math.abs(b.amount))}</b></div>)}</div></div></div></div>}
    </div>
  </SandboxFrame>;
}
