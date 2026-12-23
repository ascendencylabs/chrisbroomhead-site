import type { APIRoute, GetStaticPaths } from 'astro';
import { fibrePlate } from '~/utils/fibre-plate';
import { getEntries } from '~/utils/encyclopaedia';

// Static, deterministic artwork. /art/home.svg is the homepage plate; every
// encyclopaedia entry has /art/<slug>.svg (a wide plate seeded from the slug).
export const getStaticPaths = (async () => {
  const entries = await getEntries();
  return [
    { params: { plate: 'home' }, props: { seed: 'home', shape: 'portrait' as const } },
    { params: { plate: 'home-wide' }, props: { seed: 'home', shape: 'landscape' as const } },
    ...entries.map((e) => ({ params: { plate: e.id }, props: { seed: e.id, shape: 'landscape' as const } })),
  ];
}) satisfies GetStaticPaths;

export const GET: APIRoute = ({ props }) =>
  new Response(fibrePlate({ seed: props.seed, shape: props.shape }), {
    headers: { 'Content-Type': 'image/svg+xml; charset=utf-8' },
  });
