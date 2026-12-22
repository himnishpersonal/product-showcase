import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { flushSync } from 'react-dom';

const NavigationContext = createContext(null);
export const NavigationProvider = NavigationContext.Provider;

const pageFromHash = (hash = window.location.hash) =>
  hash.match(/^#\/work\/(tally|mochi|cartparty|meander|letteralchemy)(?:\/(demo|problem|decisions|architecture|results|lessons))?$/)?.[1] || null;

const sectionFromHash = hash => hash.match(/^#\/work\/[^/]+\/(demo|problem|decisions|architecture|results|lessons)$/)?.[1];

function scrollToDestination(hash, behavior, position) {
  if (typeof position === 'number') {
    window.scrollTo({ top: position, behavior });
    return;
  }
  const caseSection = sectionFromHash(hash);
  const target = caseSection ? `case-${caseSection}` : hash.slice(1);
  if (!target || target === 'top' || (pageFromHash(hash) && !caseSection)) {
    window.scrollTo({ top: 0, behavior });
  } else {
    document.getElementById(target)?.scrollIntoView({ behavior, block: 'start' });
  }
}

function focusDestination(hash) {
  const section = sectionFromHash(hash);
  const id = section ? `case-${section}` : pageFromHash(hash) ? 'case-main' : hash.slice(1) || 'top';
  document.getElementById(id)?.focus({ preventScroll: true });
}

function markPreview(id) {
  const preview = document.querySelector(`[data-preview-id="${id}"]`);
  if (preview) preview.style.viewTransitionName = 'portfolio-preview';
  return preview;
}

export function PortfolioLink({ href, children, onClick, ...props }) {
  const navigate = useContext(NavigationContext);
  return (
    <a href={href} {...props} onClick={(event) => {
      if (event.defaultPrevented || event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      onClick?.(event);
      navigate(href, event.detail !== 0);
    }}>
      {children}
    </a>
  );
}

export function usePortfolioNavigation() {
  const [page, setPage] = useState(pageFromHash);
  const navigateRef = useRef(null);
  const currentPage = useRef(page);

  useEffect(() => {
    const positions = new Map();
    const initialState = window.history.state;
    let entry = initialState?.portfolioEntry ?? crypto.randomUUID();
    let hash = window.location.hash;
    let homeReturn = null;
    let activeTransition = null;
    let navigationId = 0;
    const previousRestoration = window.history.scrollRestoration;
    const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)');

    window.history.scrollRestoration = 'manual';
    window.history.replaceState({ ...initialState, portfolioEntry: entry }, '');
    positions.set(entry, window.scrollY);

    function savePosition() {
      positions.set(entry, window.scrollY);
    }

    function navigate(nextHash, { fromHistory = false, motion = true } = {}) {
      const previousPage = currentPage.current;
      const nextPage = pageFromHash(nextHash);
      const previousScroll = window.scrollY;
      const requestId = ++navigationId;
      activeTransition?.skipTransition();
      activeTransition = null;
      document.querySelectorAll('[data-preview-id]').forEach((element) => {
        element.style.viewTransitionName = '';
      });

      if (!fromHistory) {
        savePosition();
        if (nextHash !== hash) {
          entry = crypto.randomUUID();
          window.history.pushState({ portfolioEntry: entry }, '', nextHash);
        }
      } else {
        entry = window.history.state?.portfolioEntry ?? crypto.randomUUID();
        if (!window.history.state?.portfolioEntry) {
          window.history.replaceState({ ...window.history.state, portfolioEntry: entry }, '');
        }
      }
      hash = nextHash;

      if (!previousPage && nextPage) {
        homeReturn = { project: nextPage, position: previousScroll };
      }
      const savedPosition = fromHistory ? positions.get(entry) : undefined;
      const returnPosition = !nextPage && previousPage && nextHash === `#${previousPage}` && homeReturn?.project === previousPage
        ? homeReturn.position
        : undefined;
      const position = savedPosition ?? returnPosition;
      const shouldAnimate = motion && !reducedMotion.matches;
      const canTransition = shouldAnimate && Boolean(document.startViewTransition);

      if (nextPage === previousPage) {
        scrollToDestination(nextHash, shouldAnimate && !fromHistory ? 'smooth' : 'instant', position);
        focusDestination(nextHash);
        return;
      }

      const sharedId = !previousPage && nextPage ? nextPage
        : previousPage && !nextPage && nextHash !== '#top' ? previousPage
          : null;
      const update = () => {
        if (requestId !== navigationId) return;
        currentPage.current = nextPage;
        flushSync(() => setPage(nextPage));
        scrollToDestination(nextHash, 'instant', position);
        focusDestination(nextHash);
        if (sharedId && canTransition) markPreview(sharedId);
        savePosition();
      };

      if (canTransition) {
        if (sharedId) markPreview(sharedId);
        const transition = document.startViewTransition(update);
        activeTransition = transition;
        transition.ready.catch(() => {});
        // A second navigation can interrupt either snapshot. Keep cleanup tied to this one.
        transition.finished.catch(() => {}).finally(() => {
          if (activeTransition !== transition) return;
          document.querySelectorAll('[data-preview-id]').forEach((element) => {
            element.style.viewTransitionName = '';
          });
          activeTransition = null;
        });
      } else {
        update();
      }
    }

    function onHistory() {
      if (window.location.hash === hash && window.history.state?.portfolioEntry === entry) return;
      navigate(window.location.hash, { fromHistory: true });
    }

    navigateRef.current = (nextHash, motion) => navigate(nextHash, { motion });
    window.addEventListener('scroll', savePosition, { passive: true });
    window.addEventListener('popstate', onHistory);
    window.addEventListener('hashchange', onHistory);
    if (hash && hash !== '#top') {
      scrollToDestination(hash, 'instant');
    }
    return () => {
      activeTransition?.skipTransition();
      window.history.scrollRestoration = previousRestoration;
      window.removeEventListener('scroll', savePosition);
      window.removeEventListener('popstate', onHistory);
      window.removeEventListener('hashchange', onHistory);
    };
  }, []);

  return { page, navigate: (hash, motion) => navigateRef.current?.(hash, motion) };
}
