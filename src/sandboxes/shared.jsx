import React, { useEffect, useRef, useState } from 'react';

export function useSessionState(key, initialValue) {
  const [value, setValue] = useState(() => {
    try { const saved = sessionStorage.getItem(key); return saved ? JSON.parse(saved) : initialValue; }
    catch { return initialValue; }
  });
  useEffect(() => {
    try { sessionStorage.setItem(key, JSON.stringify(value)); } catch { /* session state is optional */ }
  }, [key, value]);
  return [value, setValue];
}

export function SandboxFrame({ title, theme, icon, onReset, children, status }) {
  const [expanded, setExpanded] = useState(false);
  const frame = useRef(null);
  const expandButton = useRef(null);
  useEffect(() => {
    if (!expanded) return;
    const overflow = document.body.style.overflow;
    const previous = document.activeElement;
    document.body.style.overflow = 'hidden';
    expandButton.current?.focus();
    function keydown(event) {
      if (event.key === 'Escape') setExpanded(false);
      if (event.key !== 'Tab') return;
      const focusable = [...frame.current.querySelectorAll('button:not([disabled]),a[href],input:not([disabled]),select:not([disabled]),textarea:not([disabled]),[tabindex="0"]')].filter(el => el.offsetParent !== null);
      const first = focusable[0], last = focusable.at(-1);
      if (event.shiftKey && document.activeElement === first) { event.preventDefault(); last?.focus(); }
      if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); first?.focus(); }
    }
    document.addEventListener('keydown', keydown);
    return () => {
      document.body.style.overflow = overflow;
      document.removeEventListener('keydown', keydown);
      previous?.focus({ preventScroll: true });
    };
  }, [expanded]);
  return <div className={`sandbox-host theme-${theme}`}>
    {expanded && <div className="sandbox-backdrop" onClick={() => setExpanded(false)} />}
    <div className={`sandbox-frame ${expanded ? 'sandbox-expanded' : ''}`} ref={frame} role={expanded ? 'dialog' : undefined} aria-modal={expanded || undefined} aria-label={expanded ? `${title} demo` : undefined}>
      <header className="sandbox-header">
        <div className="sandbox-brand"><img src={icon} alt=""/><strong>{title}</strong></div>
        <div className="sandbox-controls"><button onClick={onReset}>Reset</button><button ref={expandButton} onClick={() => setExpanded(!expanded)} aria-expanded={expanded}>{expanded ? 'Close' : 'Expand'}</button></div>
      </header>
      <div className="sandbox-content">{children}</div>
      {status && <div className="sandbox-status" role="status">{status}</div>}
    </div>
  </div>;
}

export function ErrorMessage({ message }) { return message ? <p className="sandbox-error" role="alert">{message}</p> : null; }
export const currency = cents => new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' }).format(cents / 100);
