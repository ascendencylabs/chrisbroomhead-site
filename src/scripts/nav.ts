/**
 * Site navigation: the expandable left drawer and the global research search.
 * Everything is a plain link or form without this script; the script only adds the open/close behaviour.
 */

function initDrawer(): void {
  const drawer = document.querySelector<HTMLElement>('[data-drawer]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-drawer-toggle]');
  if (!drawer || !toggle) return;
  const closers = Array.from(drawer.querySelectorAll<HTMLElement>('[data-drawer-close]'));

  const setOpen = (open: boolean): void => {
    drawer.dataset.open = String(open);
    drawer.toggleAttribute('inert', !open);
    toggle.setAttribute('aria-expanded', String(open));
    toggle.setAttribute('aria-label', open ? 'Close navigation' : 'Open navigation');
    document.documentElement.toggleAttribute('data-drawer-open', open);
    if (open) drawer.querySelector<HTMLElement>('.drawer__close')?.focus({ preventScroll: true });
    else if (document.activeElement && drawer.contains(document.activeElement)) toggle.focus({ preventScroll: true });
  };

  toggle.addEventListener('click', () => setOpen(drawer.dataset.open !== 'true'));
  closers.forEach((c) => c.addEventListener('click', () => setOpen(false)));
  drawer.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => setOpen(false)));
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && drawer.dataset.open === 'true') setOpen(false);
  });
}

function initSearch(): void {
  const box = document.querySelector<HTMLElement>('[data-gsearch]');
  const toggle = document.querySelector<HTMLButtonElement>('[data-gsearch-toggle]');
  const input = box?.querySelector<HTMLInputElement>('[data-enc-input]');
  if (!box || !toggle || !input) return;

  const setOpen = (open: boolean): void => {
    box.dataset.open = String(open);
    toggle.setAttribute('aria-expanded', String(open));
    if (open) input.focus();
  };

  toggle.addEventListener('click', () => setOpen(box.dataset.open !== 'true'));

  // "/" and Cmd/Ctrl+K reach the search from anywhere that is not already a text field.
  document.addEventListener('keydown', (e) => {
    const t = e.target as HTMLElement | null;
    const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.isContentEditable);
    if ((e.key === '/' && !typing) || ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === 'k')) {
      e.preventDefault();
      setOpen(true);
    } else if (e.key === 'Escape' && box.dataset.open === 'true' && box.contains(document.activeElement)) {
      setOpen(false);
      toggle.focus();
    }
  });

  // A tap outside closes the small-screen sheet.
  document.addEventListener('pointerdown', (e) => {
    if (box.dataset.open === 'true' && !box.contains(e.target as Node)) box.dataset.open = 'false';
  });
}

export function bootNav(): void {
  initDrawer();
  initSearch();
}
