import { getCollection, type CollectionEntry } from 'astro:content';
import { smartQuotes } from '~/utils/typography';
import { CATEGORIES, EVIDENCE_STATUS, PUBLISHED_ONLY, slugPath, type Category } from '~/config/encyclopaedia';

export type EncEntry = CollectionEntry<'encyclopaedia'>;

export interface SearchItem {
  slug: string;
  url: string;
  title: string;
  abbreviation: string;
  aliases: string[];
  category: Category;
  summary: string;
  status: string;
  statusLabel: string;
  approval: 'draft' | 'approved';
}

/** Sort key: ignore leading digits and punctuation so "2-Arachidonoylglycerol" files under A. */
export const sortKey = (title: string): string => title.replace(/^[^\p{L}]+/u, '').toLowerCase();

export const letterOf = (title: string): string => (sortKey(title)[0] ?? '#').toUpperCase();

/** All entries that this build is allowed to show, A to Z. Throws if a related link does not resolve. */
export async function getEntries(): Promise<EncEntry[]> {
  const all = await getCollection('encyclopaedia');
  const visible = PUBLISHED_ONLY ? all.filter((e) => e.data.approval === 'approved') : all;
  const sorted = [...visible].sort((a, b) => sortKey(a.data.title).localeCompare(sortKey(b.data.title), 'en'));

  const ids = new Set(sorted.map((e) => e.id));
  for (const e of sorted) {
    for (const r of e.data.related) {
      if (!ids.has(r)) throw new Error(`Encyclopaedia: "${e.id}" lists related term "${r}" which does not exist.`);
    }
  }
  return sorted;
}

export const toSearchItem = (e: EncEntry): SearchItem => ({
  slug: e.id,
  url: slugPath(e.id),
  title: e.data.title,
  abbreviation: e.data.abbreviation ?? '',
  aliases: e.data.aliases,
  category: e.data.category,
  summary: smartQuotes(e.data.summary),
  status: e.data.evidenceStatus,
  statusLabel: EVIDENCE_STATUS[e.data.evidenceStatus].label,
  approval: e.data.approval,
});

export const groupByLetter = (entries: EncEntry[]): { letter: string; entries: EncEntry[] }[] => {
  const map = new Map<string, EncEntry[]>();
  for (const e of entries) {
    const l = letterOf(e.data.title);
    map.set(l, [...(map.get(l) ?? []), e]);
  }
  return [...map.entries()].map(([letter, list]) => ({ letter, entries: list }));
};

export const groupByCategory = (entries: EncEntry[]): { category: Category; entries: EncEntry[] }[] =>
  CATEGORIES.map((category) => ({ category, entries: entries.filter((e) => e.data.category === category) })).filter(
    (g) => g.entries.length > 0
  );

export const categoryId = (c: string): string =>
  'cat-' +
  c
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');

/** Entries that list `slug` as related, so every link works in both directions. */
export const backlinks = (slug: string, entries: EncEntry[]): EncEntry[] =>
  entries.filter((e) => e.id !== slug && e.data.related.includes(slug));

/** Escape JSON for embedding in a <script> tag. */
export const safeJson = (value: unknown): string => JSON.stringify(value).replace(/</g, '\\u003c');
