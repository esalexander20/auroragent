import { GENRES } from '@/lib/genres';
import { searchTracks } from '@/lib/sources';

export async function GET(req: Request) {
  const genre = GENRES[new URL(req.url).searchParams.get('genre') ?? ''];
  if (!genre) return Response.json({ error: 'unknown genre' }, { status: 400 });
  const tracks = await searchTracks(genre);
  // An empty crate means the sources failed: say so, and never cache it.
  if (!tracks.length) return Response.json({ error: 'no tracks available' }, { status: 503, headers: { 'Cache-Control': 'no-store' } });
  return Response.json(tracks, { headers: { 'Cache-Control': 'public, s-maxage=3600, stale-while-revalidate=86400' } });
}
