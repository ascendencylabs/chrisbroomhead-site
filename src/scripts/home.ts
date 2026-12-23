/**
 * Homepage choreography.
 *
 * Scroll position is read once per frame and written to one CSS custom property (--p) on the hero;
 * all visual change is then transform and opacity in CSS, so nothing here forces layout.
 * With reduced motion the property is never written, the atmosphere is drawn once as a still,
 * and the page is a plain stacked document.
 */

import { mountAtmosphere } from '~/scripts/atmosphere';

const clamp = (v: number, a = 0, b = 1): number => Math.min(b, Math.max(a, v));

function initHero(reduce: boolean): void {
  const hero = document.querySelector<HTMLElement>('[data-hero]');
  if (!hero) return;
  const canvas = hero.querySelector<HTMLCanvasElement>('[data-atmos]');

  const atmos = canvas
    ? mountAtmosphere(canvas, {
        still: reduce,
        onUnsupported: () => hero.removeAttribute('data-gl'),
      })
    : null;
  if (canvas && atmos) hero.setAttribute('data-gl', '');

  if (reduce) {
    atmos?.setProgress(0.2);
    return;
  }

  let ticking = false;
  const update = (): void => {
    ticking = false;
    const h = hero.offsetHeight || window.innerHeight;
    const p = clamp(window.scrollY / h);
    hero.style.setProperty('--p', p.toFixed(4));
    atmos?.setProgress(0.15 + p * 0.5);
  };
  const request = (): void => {
    if (!ticking) {
      ticking = true;
      requestAnimationFrame(update);
    }
  };

  // Pointer depth: the photograph drifts a few pixels against the cursor.
  if (window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener(
      'pointermove',
      (e) => {
        hero.style.setProperty('--mx', ((e.clientX / window.innerWidth - 0.5) * 2).toFixed(3));
        hero.style.setProperty('--my', ((e.clientY / window.innerHeight - 0.5) * 2).toFixed(3));
      },
      { passive: true }
    );
  }

  window.addEventListener('scroll', request, { passive: true });
  window.addEventListener('resize', request, { passive: true });
  update();
}

/** Reveal in-flow blocks once, as they enter. Blocks are visible by default; `data-home-live` arms them. */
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
    { rootMargin: '0px 0px -10% 0px', threshold: 0.05 }
  );
  items.forEach((el) => io.observe(el));
}

export function bootHome(): void {
  const reduce = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!reduce) document.documentElement.setAttribute('data-home-live', '');
  initHero(reduce);
  initEnter(reduce);
}
