import { GENRES } from '@/lib/genres';
import { searchTracks } from '@/lib/sources';

export async function GET(req: Request) {
  const id = new URL(req.url).searchParams.get('genre') ?? '';
  const genre = Object.hasOwn(GENRES, id) ? GENRES[id] : undefined; // no 'constructor'/'__proto__' lookups
  if (!genre) return Response.json({ error: 'unknown genre' }, { status: 400 });
  const tracks = await searchTracks(genre);
  // An empty crate means the sources failed: say so, and never cache it.
  if (!tracks.length) return Response.json({ error: 'no tracks available' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  return Response.json(tracks, {
    // Netlify's CDN ignores query strings unless told to: without this every genre got the first crate.
    headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400', 'Netlify-Vary': 'query=genre' },
  });
}
