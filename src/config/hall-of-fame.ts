// The Hall of Fame on the homepage: the four arenas Chris works in, and the dated record.
// Only facts the site can already evidence go here (the Calendly booking record in src/data/site.ts,
// the About page timeline, the encyclopaedia itself). No competition results or titles are listed
// until Chris supplies and approves them.
//
// Photographs are Chris's own, from his October 2026 shoot. Nothing here is generated or retouched
// into a different person; the images are chosen by hand and imported explicitly (the shared image
// glob in ~/utils/images.ts deliberately does not include them).
import type { ImageMetadata } from 'astro';
import { STATS } from '~/data/site';
import portraitHero from '~/assets/images/chris-grey.jpg';
import stage from '~/assets/images/chris-athlete.jpg';
import business from '~/assets/images/chris-about.jpg';
import coaching from '~/assets/images/chris-navy.jpg';
import research from '~/assets/images/chris-profile.jpg';

export interface Arena {
  id: 'stage' | 'business' | 'coaching' | 'research';
  n: string;
  title: string;
  /** Short form used in the opening screen. */
  short: string;
  line: string;
  image: ImageMetadata;
  alt: string;
  /** CSS object-position for the panel crop. */
  position: string;
  href: string;
  cta: string;
}

export const HERO_PORTRAIT = {
  image: portraitHero,
  alt: 'Chris Broomhead in a grey t-shirt, photographed in a dark industrial space, looking off to his left.',
};

// The contemporary professional portrait shown beside consultations and prices.
export const CONSULTATION_PORTRAIT = {
  image: coaching,
  alt: 'Chris Broomhead in a navy shirt against a pale ribbed wall, looking straight at the camera.',
  position: '50% 18%',
};

export const ARENAS: Arena[] = [
  {
    id: 'stage',
    n: '01',
    title: 'Competitive bodybuilding',
    short: 'Competitive bodybuilding',
    line: 'Training, nutrition and recovery taken to the point where they are judged on a stage. It is where the hard questions on this site start.',
    image: stage,
    alt: 'Chris Broomhead with his shirt open, facing the camera in a dark space.',
    position: '50% 38%',
    href: '/about',
    cta: 'About Chris',
  },
  {
    id: 'business',
    n: '02',
    title: 'Entrepreneurship',
    short: 'Entrepreneurship',
    line: 'Runs Chris Broomhead Coaching: one-to-one consultations, written protocols and free guides, all bookable online.',
    image: business,
    alt: 'Chris Broomhead smiling in a white t-shirt, phone in hand.',
    position: '50% 22%',
    href: '/work-with-me',
    cta: 'Consultations',
  },
  {
    id: 'coaching',
    n: '03',
    title: 'Coaching',
    short: 'Coaching',
    line: `${STATS.sessions} one-to-one sessions with ${STATS.people} people since ${STATS.firstYear}, after years as a personal trainer on the gym floor.`,
    image: coaching,
    alt: 'Chris Broomhead in a navy shirt, arms at his sides, looking at the camera.',
    position: '50% 18%',
    href: '/about',
    cta: 'How it started',
  },
  {
    id: 'research',
    n: '04',
    title: 'Research',
    short: 'Research',
    line: 'A working encyclopaedia of cannabinoid physiology, fascia, protective guarding and motor learning. Every entry says how settled it is.',
    image: research,
    alt: 'Close portrait of Chris Broomhead in a white t-shirt, looking to his left.',
    position: '50% 24%',
    href: '/encyclopaedia',
    cta: 'Open the research',
  },
];

export interface Honour {
  when: string;
  title: string;
  detail: string;
}

export const RECORD = (entryCount: number): Honour[] => [
  {
    when: 'Gym floor',
    title: 'Personal trainer, London',
    detail: 'Coaching in gyms and running PT sessions: training plans, nutrition, accountability.',
  },
  {
    when: `${STATS.firstYear} →`,
    title: 'Online coach',
    detail: 'Coaching calls on Zoom and by phone, as the questions moved from sets and reps to bloodwork and recovery.',
  },
  {
    when: 'Now',
    title: `${STATS.sessions} consultations, ${STATS.people} people`,
    detail: `One-to-one protocol design sessions booked through Calendly. Source: ${STATS.source}, checked ${STATS.checked}.`,
  },
  {
    when: '2026',
    title: 'The research encyclopaedia',
    detail: `${entryCount} entries in preview, each labelled by how settled it is, with hypotheses kept apart from evidence.`,
  },
];
