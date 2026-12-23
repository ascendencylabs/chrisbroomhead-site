// The bodybuilding progression and the two documented tummy tuck journeys (About page).
//
// PUBLISHING RULE. Nothing here renders on a shipped build until Chris has reviewed it and sets
// PROGRESSION_REVIEWED to true. Local review is the only other way to see it:
//   PUBLIC_FOUNDER_PREVIEW=1 npm run build   (or npm run dev with the same variable)
//
// PHOTOGRAPHS are private. They are never committed: they live in src/assets/private-preview/
// (git-ignored) and are matched to a chapter by filename prefix (`<chapter id>__*.jpg`). With the
// folder empty, a chapter simply has no pictures and is not drawn.
//
// FACTS. Only what is evidenced is written. Dates of the early photographs are not recorded, no
// competition result or placing is claimed, and the video dates below are YouTube upload dates
// (checked against YouTube's public oEmbed endpoint on 23 Dec 2026), not surgery dates.

export const PROGRESSION_REVIEWED = false;

export const SHOW_PROGRESSION: boolean = PROGRESSION_REVIEWED || import.meta.env.PUBLIC_FOUNDER_PREVIEW === '1';

/** True only in a local review build, so the page can say so on screen. */
export const IS_REVIEW_PREVIEW: boolean = !PROGRESSION_REVIEWED && SHOW_PROGRESSION;

export interface Chapter {
  /** Filename prefix of the private photographs that belong to this chapter. */
  id: 'early-life' | 'early-bodybuilding' | 'competition' | 'stage-splits';
  n: string;
  title: string;
  line: string;
  alt: string;
}

export const CHAPTERS: Chapter[] = [
  {
    id: 'early-life',
    n: '01',
    title: 'Where it started',
    line: 'From my own photo archive, before any training. Dates were not recorded.',
    alt: 'Chris Broomhead as a child or young teenager, from his own photo archive.',
  },
  {
    id: 'early-bodybuilding',
    n: '02',
    title: 'The first physique',
    line: 'The first years of training. Dates were not recorded.',
    alt: 'Chris Broomhead in an early training photograph.',
  },
  {
    id: 'competition',
    n: '03',
    title: 'Medals and trophies',
    line: 'Backstage and on stage at my shows, with the medals and trophies.',
    alt: 'Chris Broomhead with a medal or trophy at a bodybuilding show.',
  },
  {
    id: 'stage-splits',
    n: '04',
    title: 'The splits on stage',
    line: 'The split on stage. Photographed at shows between 2017 and 2022.',
    alt: 'Chris Broomhead doing the splits on a bodybuilding stage.',
  },
];

export interface JourneyPart {
  part: string;
  title: string;
  videoId: string;
  /** YouTube upload date, ISO. */
  uploaded: string;
}

export interface Journey {
  id: 'first' | 'revision';
  title: string;
  summary: string;
  parts: JourneyPart[];
}

export const youtubeUrl = (videoId: string): string => `https://www.youtube.com/watch?v=${videoId}`;

// Every id below returned HTTP 200 from https://www.youtube.com/oembed on 23 Dec 2026, with the
// author "Chris Broomhead Coaching" and the titles recorded here.
export const JOURNEYS: Journey[] = [
  {
    id: 'first',
    title: 'The tummy tuck',
    summary: 'Eight videos, uploaded between 8 October 2020 and 11 June 2021.',
    parts: [
      { part: '1', title: 'Pre op', videoId: 'N3XjwfV1CO4', uploaded: '2020-10-08' },
      { part: '2', title: 'Post op', videoId: 'BQCKa-ARy0I', uploaded: '2020-10-08' },
      { part: '3', title: 'Returning home', videoId: 'i39C1n2J8J8', uploaded: '2020-10-12' },
      { part: '4', title: 'Back to the gym', videoId: 'Dl9YgDh-nYo', uploaded: '2020-10-22' },
      { part: '5', title: 'Part 5', videoId: '2e9fYGOpulI', uploaded: '2021-01-29' },
      { part: '6', title: 'Part 6', videoId: 'y97xtmhphPc', uploaded: '2021-02-19' },
      { part: '7', title: 'Part 7', videoId: 'wsiY_cFdjMk', uploaded: '2021-02-24' },
      { part: '8', title: '6 months on', videoId: 'spbQ4BEfQDo', uploaded: '2021-06-11' },
    ],
  },
  {
    id: 'revision',
    title: 'The revision',
    summary: 'Five videos, uploaded between 4 March and 8 September 2022.',
    parts: [
      { part: '9', title: 'The revision', videoId: 'lzaTQVxSfhM', uploaded: '2022-03-04' },
      { part: '10', title: 'The revision that didn’t happen', videoId: '8tg48xZ8M5A', uploaded: '2022-05-21' },
      { part: '11', title: 'Revision, part 1', videoId: 'VS7ns9A8CIE', uploaded: '2022-05-27' },
      { part: '12', title: 'Revision, part 2', videoId: 'hJo8eZ9iJCA', uploaded: '2022-06-30' },
      { part: '13', title: 'Revision, part 3', videoId: 'MTDcT_lrgxg', uploaded: '2022-09-08' },
    ],
  },
];

export const JOURNEY_SOURCE = {
  channel: 'Chris Broomhead Coaching',
  url: 'https://www.youtube.com/channel/UCdsH0KyUuR9DarhQR7rFsdQ',
  checked: '23 Dec 2026',
};
