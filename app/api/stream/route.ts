import { isValidId } from '@/lib/mix';
import { streamUrl } from '@/lib/sources';

// Resolve a validated id to its upstream audio URL (built server-side; callers never pass a URL).
export async function GET(req: Request) {
  const q = new URL(req.url).searchParams;
  const source = q.get('source');
  const id = q.get('id');
  if ((source !== 'audius' && source !== 'jamendo') || !isValidId(id)) {
    return Response.json({ error: 'bad source or id' }, { status: 400 });
  }
  const url = await streamUrl(source, id).catch(() => null);
  if (!url) return Response.json({ error: 'not found' }, { status: 404 });
  // Audius and Jamendo storage both send CORS headers: the browser fetches the bytes directly
  // (Web Audio stays CORS-clean, no function bandwidth/time/size limits).
  return Response.redirect(url, 302);
}
