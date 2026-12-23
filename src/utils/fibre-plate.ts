// Procedural "fibre plate": a drawn schematic of twisting ribbons of fine fibres.
// Deterministic from a seed string, so every build produces the same artwork and
// each encyclopaedia entry can carry its own plate. It is an original drawing, not
// anatomy and not a photograph; callers must caption it as a schematic drawing.

export type PlateShape = 'portrait' | 'landscape';

export interface PlateOptions {
  seed: string;
  shape: PlateShape;
}

const SIZE: Record<PlateShape, { w: number; h: number }> = {
  portrait: { w: 640, h: 800 },
  landscape: { w: 1600, h: 440 },
};

const INK = '#0c1019';
const IVORY = '245 241 232';
const COBALT_LIGHT = '118 148 255';

function hashSeed(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}

function rng(seed: number): () => number {
  let a = seed;
  return () => {
    a |= 0;
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n: number): string => (Math.round(n * 10) / 10).toString();

interface Ribbon {
  strands: number;
  cycles: number;
  phase: number;
  half: number;
  swayAmp: number;
  swayPhase: number;
  tint: 'ivory' | 'cobalt';
  alpha: number;
  width: number;
}

export function fibrePlate({ seed, shape }: PlateOptions): string {
  const { w, h } = SIZE[shape];
  const rand = rng(hashSeed(`${seed}:${shape}`));
  const portrait = shape === 'portrait';
  const along = portrait ? h : w;
  const across = portrait ? w : h;
  const centre = across / 2;
  const base = across * (portrait ? 0.3 : 0.3);

  const ribbons: Ribbon[] = [
    {
      strands: 74,
      cycles: 1.05 + rand() * 0.3,
      phase: rand() * 6.28,
      half: base,
      swayAmp: across * 0.07,
      swayPhase: rand() * 6.28,
      tint: 'ivory',
      alpha: 0.52,
      width: 0.8,
    },
    {
      strands: 46,
      cycles: 1.6 + rand() * 0.4,
      phase: rand() * 6.28,
      half: base * 0.72,
      swayAmp: across * 0.1,
      swayPhase: rand() * 6.28,
      tint: 'cobalt',
      alpha: 0.62,
      width: 0.9,
    },
    {
      strands: 28,
      cycles: 0.7 + rand() * 0.25,
      phase: rand() * 6.28,
      half: base * 1.18,
      swayAmp: across * 0.05,
      swayPhase: rand() * 6.28,
      tint: 'ivory',
      alpha: 0.24,
      width: 0.6,
    },
  ];

  const toXY = (a: number, c: number): [number, number] => (portrait ? [c, a] : [a, c]);
  const steps = portrait ? 44 : 64;
  const paths: string[] = [];

  for (const ribbon of ribbons) {
    for (let j = 0; j < ribbon.strands; j++) {
      const s = (j / (ribbon.strands - 1)) * 2 - 1 + (rand() - 0.5) * 0.04;
      const wobble = (rand() - 0.5) * 0.22;
      const strandPhase = rand() * 6.28;
      const points: string[] = [];
      for (let i = 0; i <= steps; i++) {
        const t = i / steps;
        const sway = ribbon.swayAmp * Math.sin(Math.PI * 2 * 0.85 * t + ribbon.swayPhase);
        const twist = Math.cos(Math.PI * 2 * ribbon.cycles * t + ribbon.phase + wobble);
        const ripple = 1 + 0.07 * Math.sin(Math.PI * 2 * 3.1 * t + strandPhase);
        const c = centre + sway + s * ribbon.half * twist * ripple;
        const [x, y] = toXY(t * along, c);
        points.push(`${i === 0 ? 'M' : 'L'}${r1(x)} ${r1(y)}`);
      }
      const core = 1 - Math.pow(Math.abs(s), 1.6);
      const alpha = Math.max(0.05, ribbon.alpha * (0.25 + 0.75 * core) * (0.7 + rand() * 0.5));
      const rgb = ribbon.tint === 'ivory' ? IVORY : COBALT_LIGHT;
      paths.push(
        `<path d="${points.join('')}" stroke="rgb(${rgb} / ${alpha.toFixed(2)})" stroke-width="${ribbon.width}"/>`
      );
    }
  }

  // A sparse lattice of long cross-fibres, drawn behind the ribbons' brightness.
  const cross: string[] = [];
  for (let k = 0; k < 14; k++) {
    const offset = (k / 13) * 2 - 1;
    const tilt = (rand() - 0.5) * 0.9;
    const points: string[] = [];
    for (let i = 0; i <= 28; i++) {
      const t = i / 28;
      const c = centre + offset * across * 0.62 + tilt * across * (t - 0.5) + Math.sin(t * 6.2 + k) * across * 0.025;
      const [x, y] = toXY(t * along, c);
      points.push(`${i === 0 ? 'M' : 'L'}${r1(x)} ${r1(y)}`);
    }
    cross.push(`<path d="${points.join('')}" stroke="rgb(${COBALT_LIGHT} / 0.13)" stroke-width="0.6"/>`);
  }

  const inset = 22;
  const mark = 9;
  const corners: Array<[number, number]> = [
    [inset, inset],
    [w - inset, inset],
    [inset, h - inset],
    [w - inset, h - inset],
  ];
  const registration = corners
    .map(
      ([x, y]) =>
        `<path d="M${x - mark} ${y}H${x + mark}M${x} ${y - mark}V${y + mark}" stroke="rgb(${IVORY} / 0.34)" stroke-width="0.8"/>`
    )
    .join('');

  return [
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" fill="none" stroke-linecap="round" stroke-linejoin="round">`,
    `<defs><radialGradient id="g" cx="50%" cy="46%" r="68%"><stop offset="0" stop-color="#1a2540"/><stop offset="0.55" stop-color="#101727"/><stop offset="1" stop-color="${INK}"/></radialGradient></defs>`,
    `<rect width="${w}" height="${h}" fill="url(#g)"/>`,
    `<g>${cross.join('')}</g>`,
    `<g>${paths.join('')}</g>`,
    registration,
    `</svg>`,
  ].join('');
}
