import { isValidId } from '@/lib/mix';
import { streamUrl } from '@/lib/sources';

// Same-origin audio for Web Audio (EQ/FX/analyser need CORS-clean bytes).
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const source = q.get('source');
  const id = q.get('id');
  if ((source !== 'audius' && source !== 'jamendo') || !isValidId(id)) {
    return Response.json({ error: 'bad source or id' }, { status: 400 });
  }
  const url = await streamUrl(source, id).catch(() => null);
  if (!url) return Response.json({ error: 'not found' }, { status: 404 });
  // Audius sends ACAO * on every redirect hop: let the browser fetch it directly (no function time/bandwidth).
  if (source === 'audius') return Response.redirect(url, 302);

  const upstream = await fetch(url, { signal: req.signal });
  if (!upstream.ok || !upstream.body) return Response.json({ error: 'upstream failed' }, { status: 502 });
  return new Response(upstream.body, {
    headers: {
      'Content-Type': upstream.headers.get('content-type') ?? 'audio/mpeg',
      'Cache-Control': 'public, max-age=86400',
      'Access-Control-Allow-Origin': '*',
    },
  });
}
