// Build-time loader for founder-preview content that must never be committed.
//
// Content lives OUTSIDE the repository and is injected through PRIVATE_CONTENT_DIR. When the variable is
// unset (the public GitHub Pages build), `privateEnabled` is false, every loader returns an empty value and
// every private route returns no static paths, so nothing private reaches `dist`.
import fs from 'node:fs';
import path from 'node:path';

export type ReviewStatus = 'pending' | 'approved' | 'rejected' | 'needs-change';

export interface Photo {
  id: string;
  review_id: string;
  group: 'contemporary-portraits' | 'bodybuilding-progression' | 'transformation' | 'competition';
  slot: string;
  features: string[];
  file: string;
  width: number;
  height: number;
  year: number;
  caption: string;
  alt: string;
  display: boolean;
  exclude_reason: string;
}

export interface TimelineItem {
  id: string;
  date: string;
  year: number | null;
  text: string;
  basis: string;
}

export interface BioParagraph {
  heading: string | null;
  text: string;
  review_id: string;
}
export interface Bio {
  id: string;
  title: string;
  paragraphs: BioParagraph[];
  to_confirm: string[];
}

export interface Principle {
  id: string;
  review_id: string;
  label: string;
  quote: string;
  date: string;
}
export interface Achievement {
  id: string;
  category: string;
  text: string;
  date: string;
  basis: string;
}
export interface Professional {
  summary: { text: string; review_id: string }[];
  to_confirm: string[];
}
export interface ResearchItem {
  id: string;
  title: string;
  kind: string;
}
export interface TechQuote {
  id: string;
  review_id: string;
  date: string;
  quote: string;
}
export interface TravelPlace {
  id: string;
  place: string;
  years: string[];
  quotes: { date: string; text: string; finding: string; review_id?: string }[];
}
export interface ArchiveVideo {
  id: string;
  title: string;
  uploaded: string;
  url: string;
  duration_seconds: number | null;
}
export interface ArchiveGroup {
  id: string;
  label: string;
  videos: ArchiveVideo[];
}
export interface ArchiveData {
  channel: string;
  channel_url: string;
  note: string;
  groups: ArchiveGroup[];
}

export interface PrivateContent {
  timeline: TimelineItem[];
  bios: Bio[];
  principles: Principle[];
  photos: Photo[];
  achievements: Achievement[];
  professional: Professional;
  research: ResearchItem[];
  tech: TechQuote[];
  travel: TravelPlace[];
  archive: ArchiveData;
}

const dir = process.env.PRIVATE_CONTENT_DIR?.trim() ?? '';
export const privateEnabled = dir.length > 0 && fs.existsSync(dir);

const read = <T>(name: string, fallback: T): T => {
  if (!privateEnabled) return fallback;
  const file = path.join(dir, name);
  if (!fs.existsSync(file)) return fallback;
  return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
};

interface ReviewFile {
  items?: { id: string; status: ReviewStatus }[];
}
const reviewIndex = ((): Map<string, ReviewStatus> => {
  const state = read<ReviewFile>('review-state.json', {});
  return new Map((state.items ?? []).map((i) => [i.id, i.status]));
})();

/** Status of one item in the founder review. Anything the review has not yet seen is pending. */
export const reviewStatus = (id: string | undefined): ReviewStatus => (id && reviewIndex.get(id)) || 'pending';

/** Rejected items are omitted from every page. */
export const isVisible = (id: string | undefined): boolean => reviewStatus(id) !== 'rejected';

/** Approved items show no chip; everything else carries the PROPOSED chip. */
export const needsChip = (id: string | undefined): boolean => reviewStatus(id) !== 'approved';

export const chipLabel = (id: string | undefined): string =>
  reviewStatus(id) === 'needs-change' ? 'PROPOSED, change requested' : 'PROPOSED, awaiting founder approval';

export const sectionCopy = (slug: string): { title?: string; lede?: string; summary?: string } | undefined =>
  read<Record<string, { title?: string; lede?: string; summary?: string }>>('section-copy.json', {})[slug];

const emptyArchive: ArchiveData = { channel: '', channel_url: '', note: '', groups: [] };

export const loadPrivate = (): PrivateContent => ({
  timeline: read<TimelineItem[]>('timeline.json', []),
  bios: read<Bio[]>('bios.json', []),
  principles: read<Principle[]>('principles.json', []),
  photos: read<Photo[]>('photos.json', []),
  achievements: read<Achievement[]>('achievements.json', []),
  professional: read<Professional>('professional.json', { summary: [], to_confirm: [] }),
  research: read<ResearchItem[]>('research.json', []),
  tech: read<TechQuote[]>('tech-ai.json', []),
  travel: read<TravelPlace[]>('travel.json', []),
  archive: read<ArchiveData>('archive.json', emptyArchive),
});

/** Photos approved for display and not rejected, optionally filtered by slot prefix. */
export const shownPhotos = (photos: Photo[], slotPrefix?: string): Photo[] =>
  photos.filter((p) => p.display && isVisible(p.review_id) && (!slotPrefix || p.slot.startsWith(slotPrefix)));

/** Public URL of a private media file. The preview build copies site-content/media into dist/media. */
export const mediaUrl = (file: string): string => `${import.meta.env.BASE_URL.replace(/\/$/, '')}/${file}`;

/** Static paths for a private route: one empty-params path when enabled, none otherwise. */
export const privatePaths = () => (privateEnabled ? [{ params: {} }] : []);

export interface PrivateSection {
  slug: string;
  label: string;
  summary: string;
}

const SECTION_ROUTES: { slug: string; label: string }[] = [
  { slug: 'timeline', label: 'Timeline' },
  { slug: 'transformation', label: 'Transformation' },
  { slug: 'stage', label: 'Stage' },
  { slug: 'training-and-travel', label: 'Training and travel' },
  { slug: 'professional', label: 'Professional' },
  { slug: 'research', label: 'Research' },
  { slug: 'technology', label: 'Technology' },
  { slug: 'archive', label: 'Archive' },
];

/** Route names only. Summaries are private copy, read from section-copy.json. */
export const PRIVATE_SECTIONS: PrivateSection[] = SECTION_ROUTES.map((r) => ({
  ...r,
  summary: sectionCopy(r.slug)?.summary ?? '',
}));

/** Visible items only, with rejected ones dropped. */
export const visible = <T>(items: T[], idOf: (item: T) => string | undefined): T[] =>
  items.filter((i) => isVisible(idOf(i)));

/** The displayable photograph the content has assigned to a named slot on the site. */
export const photoByFeature = (photos: Photo[], feature: string): Photo | undefined =>
  photos.find((p) => p.display && p.features?.includes(feature) && isVisible(p.review_id));

/** A photograph whose caption does not say the year is unknown. */
export const hasKnownYear = (p: Photo): boolean => !/not recorded/i.test(p.caption);

export const bioText = (bios: Bio[], id: string): BioParagraph[] =>
  visible(bios.find((b) => b.id === id)?.paragraphs ?? [], (p) => p.review_id);
