// Self-check for the mixing logic. Run: npm run check
import assert from 'node:assert/strict';
import { parseKey, normalizeBpm, camelotDistance, getHarmonicScore, tempoRate, pickNext, isValidId, colorsFor } from './mix.ts';
import type { Track } from './mix.ts';

// Camelot mapping (Audius spells keys like "G flat minor")
assert.equal(parseKey('A minor')?.code, '8A');
assert.equal(parseKey('C major')?.code, '8B');
assert.equal(parseKey('G flat minor')?.code, '11A');
assert.equal(parseKey('Ab minor')?.code, '1A');
assert.equal(parseKey('B major')?.code, '1B');
assert.equal(parseKey('E major')?.code, '12B');
assert.equal(parseKey('F# minor')?.code, '11A');
assert.equal(parseKey('nonsense'), null);
assert.equal(parseKey(null), null);

// Wheel wraps 12 ↔ 1; relative major/minor is one step
assert.equal(camelotDistance('12A', '1A'), 1);
assert.equal(camelotDistance('8A', '8B'), 1);
assert.equal(camelotDistance('8A', '10B'), 3);

// Half/double time folds into the genre window
assert.equal(normalizeBpm(65, 135), 130);
assert.equal(normalizeBpm(256, 128), 128);
assert.equal(normalizeBpm(100, 100), 100);

// Score bounds and unknown-key fallback
const a = { bpm: 124, key: '8A' };
assert.equal(getHarmonicScore(a, { bpm: 124, key: '8A' }), 99);
assert.equal(getHarmonicScore(a, { bpm: 200, key: '2B' }), 60);
assert.equal(getHarmonicScore(a, { bpm: 124, key: null }), 82);
assert.equal(getHarmonicScore({ bpm: null, key: null }, { bpm: null, key: null }), 76);

// Pitch clamp ±8%
assert.equal(tempoRate(124, 124), 1);
assert.equal(tempoRate(124, 128), 124 / 128);
assert.equal(tempoRate(140, 100), 1.08);
assert.equal(tempoRate(124, null), 1);

// pickNext skips tracks on deck and prefers the harmonic match
const mk = (id: string, bpm: number, key: string): Track => ({ id, source: 'audius', title: id, artist: '', genre: '', artwork: null, durationSec: 200, bpm, key, camelot: parseInt(key, 10), rootMidi: 60, colors: ['#000', '#000', '#000'] });
const pool = [mk('x', 124, '8A'), mk('y', 124, '9A'), mk('z', 170, '3B')];
assert.equal(pickNext(a, pool, ['x'], () => 0)?.id, 'y');
assert.equal(pickNext(a, pool, ['x', 'y', 'z']), null);

// Stream proxy id guard: no paths, URLs or empties reach upstream
for (const bad of ['../x', 'https://evil.test', '', 'a b', 'a/b', null, 'x'.repeat(33)]) assert.equal(isValidId(bad), false, String(bad));
assert.equal(isValidId('VA6M3y'), true);
assert.equal(isValidId('1234567'), true);

assert.deepEqual(colorsFor('abc', '#fff'), colorsFor('abc', '#fff'));

console.log('mix.check: ok');
