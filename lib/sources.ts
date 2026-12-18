import 'server-only';
import { colorsFor, normalizeBpm, parseKey } from './mix';
import type { Source, Track } from './mix';
import type { Genre } from './genres';

const AUDIUS = 'https://api.audius.co/v1';
const JAMENDO = 'https://api.jamendo.com/v3.0';
const appName = () => process.env.AUDIUS_APP_NAME || 'auroragent';
const jamendoId = () => process.env.JAMENDO_CLIENT_ID || '';

const MIN_SEC = 120; // skip intros/skits
const MAX_SEC = 600; // skip hour-long DJ mixes

type AudiusTrack = {
  id: string; title: string; genre: string; duration: number; bpm: number | null; musical_key: string | null;
  is_streamable: boolean; is_stream_gated: boolean; artwork: Record<string, string> | null; user: { name: string };
};
type JamendoTrack = { id: string; name: string; artist_name: string; duration: number; image: string; audio: string };
type JamendoResponse = { headers: { status: string; error_message?: string }; results: JamendoTrack[] };

function track(genre: Genre, source: Source, id: string, title: string, artist: string, durationSec: number, artwork: string | null, bpm: number | null, rawKey: string | null, label: string): Track {
  const key = parseKey(rawKey);
  return {
    id, source, title, artist, artwork, durationSec, genre: label,
    bpm: bpm ? normalizeBpm(bpm, genre.bpmCenter) : null,
    key: key?.code ?? null,
    camelot: key?.camelot ?? null,
    rootMidi: 60 + (key?.pc ?? 0),
    colors: colorsFor(id, genre.accent),
  };
}

// Audius nodes occasionally hang then reset (seen: 71s → ECONNRESET). Bound it and retry once.
async function getJson<T>(url: string, attempt = 1): Promise<T> {
  try {
    const res = await fetch(url, { next: { revalidate: 3600 }, signal: AbortSignal.timeout(8000) });
    if (!res.ok) throw new Error(`${new URL(url).host} ${res.status}`);
    return (await res.json()) as T;
  } catch (e) {
    if (attempt >= 2) throw e;
    return getJson<T>(url, attempt + 1);
  }
}

async function searchAudius(genre: Genre): Promise<Track[]> {
  const url = `${AUDIUS}/tracks/search?query=${encodeURIComponent(genre.audius)}&limit=50&app_name=${appName()}`;
  const { data } = await getJson<{ data: AudiusTrack[] }>(url);
  return data
    .filter((t) => t.is_streamable && !t.is_stream_gated && t.duration >= MIN_SEC && t.duration <= MAX_SEC)
    .map((t) => track(genre, 'audius', t.id, t.title, t.user.name, t.duration, t.artwork?.['480x480'] ?? null, t.bpm, t.musical_key, t.genre || 'Audius'))
    // keep the set coherent: within ±12% of the station tempo (BPM-less tracks are analyzed in the browser)
    .filter((t) => !t.bpm || Math.abs(t.bpm - genre.bpmCenter) / genre.bpmCenter <= 0.12);
}

async function searchJamendo(genre: Genre): Promise<Track[]> {
  if (!genre.jamendo || !jamendoId()) return [];
  const url = `${JAMENDO}/tracks/?client_id=${jamendoId()}&format=json&limit=30&audioformat=mp32&tags=${encodeURIComponent(genre.jamendo)}&order=popularity_total`;
  const { headers, results } = await getJson<JamendoResponse>(url);
  if (headers.status !== 'success') throw new Error(`jamendo: ${headers.error_message}`); // errors come back as HTTP 200
  return results
    .filter((t) => t.duration >= MIN_SEC && t.duration <= MAX_SEC)
    .map((t) => track(genre, 'jamendo', t.id, t.name, t.artist_name, t.duration, t.image || null, null, null, 'Jamendo CC'));
}

/** Audius + Jamendo merged. One source failing doesn't take the station down. */
export async function searchTracks(genre: Genre): Promise<Track[]> {
  const results = await Promise.allSettled([searchAudius(genre), searchJamendo(genre)]);
  for (const r of results) if (r.status === 'rejected') console.error('[tracks]', genre.id, r.reason);
  const [audius, jamendo] = results.map((r) => (r.status === 'fulfilled' ? r.value : []));
  // Interleave so the 16-track cut keeps both sources (concat let Audius fill every slot).
  const all = Array.from({ length: Math.max(audius.length, jamendo.length) }, (_, i) => [audius[i], jamendo[i]])
    .flat()
    .filter((t): t is Track => !!t);
  const seen = new Set<string>();
  return all.filter((t) => !seen.has(t.title.toLowerCase()) && seen.add(t.title.toLowerCase())).slice(0, 16);
}

/** Upstream audio URL built server-side from a validated id — callers never supply a URL. */
export async function streamUrl(source: Source, id: string): Promise<string | null> {
  if (source === 'audius') return `${AUDIUS}/tracks/${id}/stream?app_name=${appName()}`;
  if (!jamendoId()) return null;
  const { results } = await getJson<JamendoResponse>(`${JAMENDO}/tracks/?client_id=${jamendoId()}&format=json&id=${id}&audioformat=mp32`);
  return results[0]?.audio ?? null;
}
