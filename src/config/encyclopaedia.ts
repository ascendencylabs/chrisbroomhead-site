// The research encyclopaedia: categories, evidence labels and publication gate.
// Imported by astro.config.ts (sitemap filter), so it must not import Astro virtual modules.

export const ENCYCLOPAEDIA_PATH = '/encyclopaedia';

export const CATEGORIES = [
  'Cannabinoid physiology',
  'Tissue and structure',
  'Movement and the nervous system',
  'Pain and protective responses',
  'Colloquial and consumer terms',
] as const;
export type Category = (typeof CATEGORIES)[number];

/**
 * How well settled the entry's core definition is. This is about the definition,
 * not about every claim a reader might attach to the term.
 */
export const EVIDENCE_STATUS = {
  established: {
    label: 'Established',
    blurb: 'A standard definition that is widely accepted in the relevant literature.',
  },
  'partly-established': {
    label: 'Partly established',
    blurb: 'The core idea is standard, but parts of the definition or its scope are still debated or vary by field.',
  },
  contested: {
    label: 'Contested',
    blurb: 'The term is in use, but the mechanism or model behind it is actively debated.',
  },
  'limited-human-evidence': {
    label: 'Limited human evidence',
    blurb: 'Supported mainly by laboratory or animal work; direct human evidence is limited.',
  },
  colloquial: {
    label: 'Colloquial term',
    blurb: 'Common in everyday or consumer language. It is not a standardised clinical or scientific measure.',
  },
} as const;
export type EvidenceStatus = keyof typeof EVIDENCE_STATUS;

export const APPROVAL = {
  draft: {
    label: 'Draft',
    blurb: 'Not yet reviewed or approved by Chris. Not for citation, and not for publication.',
  },
  approved: {
    label: 'Approved',
    blurb: 'Reviewed and explicitly approved for publication.',
  },
} as const;
export type Approval = keyof typeof APPROVAL;

/**
 * Publication gate. Entries are only ever published when `approval: approved`.
 * Preview builds (default) show drafts, clearly labelled, with noindex.
 * Set ENC_PUBLISHED_ONLY=true for a build that must contain approved entries only.
 */
export const PUBLISHED_ONLY = (process.env.ENC_PUBLISHED_ONLY ?? '').toLowerCase() === 'true';

export const slugPath = (slug: string): string => `${ENCYCLOPAEDIA_PATH}/${slug}`;

/** Paths kept out of the sitemap while the encyclopaedia is a preview. */
export const isEncyclopaediaPath = (pathname: string): boolean =>
  pathname === ENCYCLOPAEDIA_PATH ||
  pathname.endsWith(ENCYCLOPAEDIA_PATH) ||
  pathname.includes(`${ENCYCLOPAEDIA_PATH}/`) ||
  pathname.includes(`${ENCYCLOPAEDIA_PATH}.html`);
