// Pure mixing logic shared by the server (track normalization) and the browser engine.
// No imports, no DOM: runnable by `node lib/mix.check.ts`.

export type Source = 'audius' | 'jamendo';

export type Track = {
  id: string;
  source: Source;
  title: string;
  artist: string;
  genre: string;
  artwork: string | null;
  durationSec: number;
  bpm: number | null; // null until analyzed in the browser
  key: string | null; // Camelot code, e.g. "8A"
  camelot: number | null; // 1..12
  rootMidi: number; // tonic near C4, used to tune pad stabs
  colors: [string, string, string];
};

const PITCH: Record<string, number> = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };

/** "G flat minor" | "A# major" | "Ebm" → { code: "2A", camelot: 2, pc: 3 } */
export function parseKey(raw: string | null | undefined): { code: string; camelot: number; pc: number } | null {
  if (!raw) return null;
  const m = raw.trim().toLowerCase().match(/^([a-g])\s*(#|♯|b(?=\s|m|$)|♭|sharp|flat)?\s*(major|minor|maj|min|m)?$/);
  if (!m) return null;
  let pc = PITCH[m[1]];
  if (m[2] === '#' || m[2] === '♯' || m[2] === 'sharp') pc += 1;
  if (m[2] === 'b' || m[2] === '♭' || m[2] === 'flat') pc -= 1;
  pc = (pc + 12) % 12;
  const minor = m[3] === 'minor' || m[3] === 'min' || m[3] === 'm';
  // Camelot steps a fifth (7 semitones) per number; 7 is its own inverse mod 12.
  const camelot = minor ? ((((pc - 9) * 7) % 12 + 12 + 7) % 12) + 1 : ((((pc * 7) % 12) + 7) % 12) + 1;
  return { code: `${camelot}${minor ? 'A' : 'B'}`, camelot, pc };
}

/** Fold half/double-time readings into the genre's tempo window (65 → 130 for techno). */
export function normalizeBpm(bpm: number, center: number): number {
  let b = bpm;
  while (b < center / 1.41) b *= 2;
  while (b > center * 1.41) b /= 2;
  return Math.round(b * 10) / 10;
}

export function camelotDistance(a: string, b: string): number {
  const na = parseInt(a, 10);
  const nb = parseInt(b, 10);
  const d = Math.min(Math.abs(na - nb), 12 - Math.abs(na - nb));
  const letterDiff = a.slice(-1) !== b.slice(-1);
  if (d === 0) return letterDiff ? 1 : 0; // relative major/minor mixes cleanly
  return d + (letterDiff ? 1 : 0);
}

type Scorable = Pick<Track, 'bpm' | 'key'>;

/** Prototype's harmonic score (60–99). Unknown key or BPM scores neutral on that axis. */
export function getHarmonicScore(base: Scorable, cand: Scorable): number {
  const dist = base.key && cand.key ? camelotDistance(base.key, cand.key) : null;
  const keyScore = dist === null ? 82 : dist === 0 ? 100 : dist === 1 ? 94 : dist === 2 ? 82 : 68;
  const bpmDiff = base.bpm && cand.bpm ? Math.abs(base.bpm - cand.bpm) : 4;
  return Math.max(60, Math.min(99, Math.round(keyScore - bpmDiff * 1.4)));
}

export const MAX_PITCH = 0.08; // ±8%, a CDJ's default pitch range

/** playbackRate that brings `trackBpm` to `masterBpm`, clamped to the pitch fader range. */
export function tempoRate(masterBpm: number, trackBpm: number | null): number {
  if (!trackBpm || !masterBpm) return 1;
  return Math.max(1 - MAX_PITCH, Math.min(1 + MAX_PITCH, masterBpm / trackBpm));
}

/** Best harmonic candidates first; picks randomly among the top 3 so sets don't repeat. */
export function pickNext(base: Scorable, pool: Track[], excludeIds: string[], rand = Math.random): Track | null {
  const cands = pool.filter((t) => !excludeIds.includes(t.id));
  if (!cands.length) return null;
  cands.sort((a, b) => getHarmonicScore(base, b) - getHarmonicScore(base, a));
  return cands[Math.floor(rand() * Math.min(3, cands.length))];
}

/** Upstream ids from Audius/Jamendo are alphanumeric; anything else never reaches a fetch. */
export function isValidId(id: string | null): id is string {
  return !!id && /^[A-Za-z0-9]{1,32}$/.test(id);
}

const PALETTE = ['#f43f5e', '#10b981', '#fbbf24', '#38bdf8', '#a855f7', '#ec4899', '#f59e0b', '#14b8a6', '#6366f1', '#ef4444'];

/** Stable 3-color stage tint per track (the prototype tinted lights per track). */
export function colorsFor(id: string, accent: string): [string, string, string] {
  let h = 0;
  for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return [accent, PALETTE[h % PALETTE.length], PALETTE[(h >>> 4) % PALETTE.length]];
}
