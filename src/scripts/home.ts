/**
 * Homepage choreography.
 *
 * Scroll position is read once per frame and written to CSS custom properties
 * on [data-prologue]; all visual change is then transform and opacity in CSS,
 * so nothing here forces layout. With reduced motion the properties are never
 * written, the page renders as a plain stacked document, and the atmosphere is
 * drawn once as a still.
 */

import { mountAtmosphere } from '~/scripts/atmosphere';

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));

/** 0 → 1 across the scrollable distance of a tall track that holds a sticky stage. */
function trackProgress(el: HTMLElement): number {
  const r = el.getBoundingClientRect();
  const total = r.height - window.innerHeight;
  return total > 0 ? clamp(-r.top / total) : 0;
}

function initPrologue(reduce: boolean): void {
  const root = document.querySelector<HTMLElement>('[data-prologue]');
  if (!root) return;
  const arrival = root.querySelector<HTMLElement>('[data-arrival]');
  const argument = root.querySelector<HTMLElement>('[data-argument]');
  const canvas = root.querySelector<HTMLCanvasElement>('[data-atmos]');
  const words = Array.from(root.querySelectorAll<HTMLElement>('.arg-word'));

  const atmos = canvas
    ? mountAtmosphere(canvas, {
        still: reduce,
        onUnsupported: () => root.setAttribute('data-no-gl', ''),
      })
    : null;
  if (canvas && atmos) root.setAttribute('data-gl', '');

  if (reduce) {
    atmos?.setProgress(0.25);
    return;
  }

  // Only now do the dimmed words and armed reveals apply: if this script never runs, everything stays readable.
  root.setAttribute('data-live', '');

  let ticking = false;
  let litCount = -1;

  const update = (): void => {
    ticking = false;
    const a = arrival ? trackProgress(arrival) : 0;
    const b = argument ? trackProgress(argument) : 0;
    // Whole-prologue progress drives the atmosphere: arrival is the first half, argument the second.
    const overall = clamp(a * 0.62 + b * 0.38);
    root.style.setProperty('--a', a.toFixed(4));
    root.style.setProperty('--b', b.toFixed(4));
    atmos?.setProgress(overall);

    if (words.length) {
      const n = Math.round(clamp((b - 0.08) / 0.72) * words.length);
      if (n !== litCount) {
        words.forEach((w, i) => w.classList.toggle('is-lit', i < n));
        litCount = n;
      }
    }
  };

  const request = (): void => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  // Pointer depth: the type layers drift a few pixels against the cursor.
  if (window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener(
      'pointermove',
      (e) => {
        const x = (e.clientX / window.innerWidth - 0.5) * 2;
        const y = (e.clientY / window.innerHeight - 0.5) * 2;
        root.style.setProperty('--mx', x.toFixed(3));
        root.style.setProperty('--my', y.toFixed(3));
      },
      { passive: true }
    );
  }

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request, { passive: true });
  update();
}

/** Register: segmented filter over the entry list. Without JS every entry is simply listed. */
function initRegister(): void {
  const root = document.querySelector<HTMLElement>('[data-register]');
  if (!root) return;
  const buttons = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-filter]'));
  const rows = Array.from(root.querySelectorAll<HTMLElement>('[data-row]'));
  const status = root.querySelector<HTMLElement>('[data-register-status]');

  const apply = (f: string): void => {
    let shown = 0;
    rows.forEach((row) => {
      const on = f === 'all' || row.dataset.group === f;
      row.hidden = !on;
      if (on) shown += 1;
    });
    buttons.forEach((b) => b.setAttribute('aria-pressed', String(b.dataset.filter === f)));
    if (status) status.textContent = `Showing ${shown} ${shown === 1 ? 'entry' : 'entries'}.`;
  };

  buttons.forEach((b) => b.addEventListener('click', () => apply(b.dataset.filter ?? 'all')));

  // Row light: a soft steel lamp follows the pointer inside the row.
  if (window.matchMedia('(pointer: fine)').matches) {
    rows.forEach((row) =>
      row.addEventListener(
        'pointermove',
        (e) => {
          const r = row.getBoundingClientRect();
          row.style.setProperty('--lx', `${e.clientX - r.left}px`);
        },
        { passive: true }
      )
    );
  }
}

/** Reveal in-flow blocks once, as they enter. Blocks are visible by default; `html.motion` arms them. */
function initEnter(reduce: boolean): void {
  const items = Array.from(document.querySelectorAll<HTMLElement>('[data-enter]'));
  if (reduce || !('IntersectionObserver' in window)) {
    items.forEach((el) => el.setAttribute('data-entered', ''));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      entries.forEach((e) => {
        if (e.isIntersecting) {
          e.target.setAttribute('data-entered', '');
          io.unobserve(e.target);
        }
      });
    },
    { rootMargin: '0px 0px -12% 0px', threshold: 0.05 }
  );
  items.forEach((el) => io.observe(el));
}

/** Drift: a large line of type slides sideways as it crosses the viewport. */
function initDrift(reduce: boolean): void {
  if (reduce) return;
  const els = Array.from(document.querySelectorAll<HTMLElement>('[data-drift]'));
  if (!els.length) return;
  let ticking = false;
  const update = (): void => {
    ticking = false;
    const vh = window.innerHeight;
    els.forEach((el) => {
      const r = el.getBoundingClientRect();
      if (r.bottom < -100 || r.top > vh + 100) return;
      const t = clamp((vh - r.top) / (vh + r.height));
      el.style.setProperty('--t', t.toFixed(4));
    });
  };
  const request = (): void => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };
  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request, { passive: true });
  update();
}

export function bootHome(): void {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) document.documentElement.setAttribute('data-home-live', '');
  initPrologue(reduce);
  initRegister();
  initEnter(reduce);
  initDrift(reduce);
}
