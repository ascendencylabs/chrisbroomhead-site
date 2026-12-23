/**
 * Encyclopaedia search. Progressive enhancement: every page works without this
 * script (the form submits to /encyclopaedia?q=, and the A–Z list is static HTML).
 *
 * Two modes, set with data-mode on [data-enc-search]:
 *   panel  render ranked results under the box (homepage)
 *   filter show/hide the static list items on the page (index)
 *
 * The index is embedded in the page as JSON (#enc-index), so search needs no network.
 */

interface Item {
  slug: string;
  url: string;
  title: string;
  abbreviation: string;
  aliases: string[];
  category: string;
  summary: string;
  statusLabel: string;
  approval: string;
}

interface Hit {
  item: Item;
  score: number;
  via: string;
}

const norm = (s: string): string =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^\p{L}\p{N}\s]/gu, ' ')
    .replace(/\s+/g, ' ')
    .trim();

const words = (s: string): string[] => s.split(' ').filter(Boolean);

function tokenScore(token: string, names: string[], summary: string, category: string): number {
  let best = 0;
  for (const n of names) {
    if (n === token) best = Math.max(best, 100);
    else if (n.startsWith(token)) best = Math.max(best, 80);
    else if (words(n).some((w) => w.startsWith(token))) best = Math.max(best, 60);
    else if (n.includes(token)) best = Math.max(best, 40);
  }
  if (best === 0) {
    if (words(summary).some((w) => w.startsWith(token))) best = 20;
    else if (summary.includes(token)) best = 10;
    else if (category.includes(token)) best = 5;
  }
  return best;
}

export function rank(items: Item[], query: string): Hit[] {
  const q = norm(query);
  if (!q) return [];
  const tokens = words(q);
  const hits: Hit[] = [];

  for (const item of items) {
    const names = [item.title, item.abbreviation, ...item.aliases].filter(Boolean).map(norm);
    const summary = norm(item.summary);
    const category = norm(item.category);
    let total = 0;
    let ok = true;
    for (const t of tokens) {
      const s = tokenScore(t, names, summary, category);
      if (s === 0) {
        ok = false;
        break;
      }
      total += s;
    }
    if (!ok) continue;
    if (names.some((n) => n === q)) total += 100;
    else if (names.some((n) => n.startsWith(q))) total += 50;

    const via = [item.abbreviation, ...item.aliases].find((a) => a && norm(a).includes(q)) ?? '';
    hits.push({ item, score: total, via: norm(item.title).includes(q) ? '' : via });
  }
  return hits.sort((a, b) => b.score - a.score || a.item.title.localeCompare(b.item.title, 'en'));
}

const el = <K extends keyof HTMLElementTagNameMap>(tag: K, cls?: string, text?: string): HTMLElementTagNameMap[K] => {
  const node = document.createElement(tag);
  if (cls) node.className = cls;
  if (text) node.textContent = text;
  return node;
};

function renderHit(hit: Hit): HTMLLIElement {
  const li = el('li', 'enc-hit');
  const a = el('a', 'enc-hit__link');
  a.href = hit.item.url;
  const head = el('span', 'enc-hit__head');
  head.append(el('span', 'enc-hit__title', hit.item.title));
  if (hit.item.abbreviation) head.append(el('span', 'enc-chip enc-chip--abbr', hit.item.abbreviation));
  a.append(head);
  a.append(el('span', 'enc-hit__summary', hit.item.summary));
  const meta = el('span', 'enc-hit__meta');
  meta.append(el('span', undefined, hit.item.category));
  meta.append(el('span', undefined, hit.item.statusLabel));
  if (hit.item.approval !== 'approved') meta.append(el('span', 'enc-chip enc-chip--draft', 'Draft'));
  if (hit.via) meta.append(el('span', undefined, `matches “${hit.via}”`));
  a.append(meta);
  li.append(a);
  return li;
}

function init(root: HTMLElement, items: Item[]): void {
  const input = root.querySelector<HTMLInputElement>('[data-enc-input]');
  const form = root.querySelector<HTMLFormElement>('form');
  const status = root.querySelector<HTMLElement>('[data-enc-status]');
  const mode = root.dataset.mode === 'filter' ? 'filter' : 'panel';
  const results = root.querySelector<HTMLElement>('[data-enc-results]');
  const chips = Array.from(root.querySelectorAll<HTMLButtonElement>('[data-enc-category]'));
  if (!input) return;

  let category = '';
  const listItems = Array.from(document.querySelectorAll<HTMLElement>('[data-enc-item]'));
  const groups = Array.from(document.querySelectorAll<HTMLElement>('[data-enc-group]'));
  const empty = document.querySelector<HTMLElement>('[data-enc-empty]');

  const announce = (n: number, q: string): void => {
    if (!status) return;
    const what = q ? ` for “${q}”` : '';
    status.textContent =
      n === 0 ? `No entries match${what}.` : `${n} ${n === 1 ? 'entry matches' : 'entries match'}${what}.`;
  };

  const update = (push: boolean): void => {
    const q = input.value.trim();

    if (mode === 'panel') {
      if (!results) return;
      results.replaceChildren();
      if (!q) {
        results.hidden = true;
        if (status) status.textContent = '';
        return;
      }
      const hits = rank(items, q).slice(0, 6);
      hits.forEach((h) => results.append(renderHit(h)));
      if (hits.length === 0) {
        const li = el('li', 'enc-hit enc-hit--empty');
        li.append(
          el('span', 'enc-hit__summary', `No entry for “${q}” yet. Try a shorter word, or browse the A–Z index.`)
        );
        results.append(li);
      }
      results.hidden = false;
      announce(hits.length, q);
      return;
    }

    // filter mode
    const hitSlugs = q ? new Set(rank(items, q).map((h) => h.item.slug)) : null;
    let shown = 0;
    listItems.forEach((li) => {
      const matchQ = hitSlugs ? hitSlugs.has(li.dataset.slug ?? '') : true;
      const matchC = category ? li.dataset.category === category : true;
      const visible = matchQ && matchC;
      li.hidden = !visible;
      if (visible) shown += 1;
    });
    groups.forEach((g) => {
      g.hidden = !g.querySelector('[data-enc-item]:not([hidden])');
    });
    if (empty) empty.hidden = shown !== 0;
    announce(shown, q);

    if (push) {
      const url = new URL(window.location.href);
      if (q) url.searchParams.set('q', q);
      else url.searchParams.delete('q');
      if (category) url.searchParams.set('category', category);
      else url.searchParams.delete('category');
      history.replaceState(null, '', url);
    }
  };

  input.addEventListener('input', () => update(true));

  form?.addEventListener('submit', (e) => {
    if (mode === 'filter') {
      e.preventDefault();
      update(true);
      return;
    }
    const top = rank(items, input.value)[0];
    if (top) {
      e.preventDefault();
      window.location.href = top.item.url;
    }
  });

  // Keyboard: arrow keys move between the box and the result links; Escape clears.
  root.addEventListener('keydown', (e) => {
    const links = results ? Array.from(results.querySelectorAll<HTMLAnchorElement>('a')) : [];
    const active = document.activeElement;
    if (e.key === 'Escape' && input.value) {
      input.value = '';
      update(true);
      input.focus();
    } else if (
      e.key === 'ArrowDown' &&
      links.length &&
      (active === input || links.includes(active as HTMLAnchorElement))
    ) {
      e.preventDefault();
      const i = links.indexOf(active as HTMLAnchorElement);
      links[Math.min(links.length - 1, i + 1)]?.focus();
    } else if (e.key === 'ArrowUp' && links.includes(active as HTMLAnchorElement)) {
      e.preventDefault();
      const i = links.indexOf(active as HTMLAnchorElement);
      (i <= 0 ? input : links[i - 1]).focus();
    }
  });

  chips.forEach((chip) => {
    chip.hidden = false;
    chip.addEventListener('click', () => {
      category = chip.dataset.encCategory === category ? '' : (chip.dataset.encCategory ?? '');
      chips.forEach((c) =>
        c.setAttribute('aria-pressed', String(c.dataset.encCategory === category && category !== ''))
      );
      update(true);
    });
  });

  // Initial state from the URL (?q=...&category=...). The header search stays empty.
  if (root.hasAttribute('data-global')) return;
  const params = new URLSearchParams(window.location.search);
  const startQ = params.get('q');
  const startC = params.get('category');
  if (startQ) input.value = startQ;
  if (startC) {
    category = startC;
    chips.forEach((c) => c.setAttribute('aria-pressed', String(c.dataset.encCategory === category)));
  }
  if (startQ || startC) update(false);
}

export function bootEncSearch(): void {
  const roots = Array.from(document.querySelectorAll<HTMLElement>('[data-enc-search]'));
  if (!roots.length) return;
  const data = document.getElementById('enc-index');
  if (!data?.textContent) return;
  let items: Item[] = [];
  try {
    items = JSON.parse(data.textContent) as Item[];
  } catch {
    return; // The plain form still works without the script.
  }
  roots.forEach((r) => init(r, items));
}
