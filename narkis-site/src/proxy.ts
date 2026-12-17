import { NextResponse, type NextRequest } from 'next/server';
import legacy from '../content/data/legacy-map.json';

/**
 * Legacy URL protection. The old site addressed every page as /index2.php?id=N&lang=HEB.
 * Each known id answers with a 301 to its new, clean URL (query string dropped).
 * Unknown ids fall through to the 404 page — they are never sent to the homepage.
 */
const map = legacy as Record<string, string>;

export function proxy(req: NextRequest) {
  const { searchParams } = req.nextUrl;
  const id = searchParams.get('id') ?? searchParams.get('pageId');
  const target = id ? map[id] : req.nextUrl.search ? undefined : '/';
  if (!target) return NextResponse.next();
  const [path, hash] = target.split('#');
  const url = new URL(encodeURI(path) + (hash ? `#${hash}` : ''), req.url);
  return NextResponse.redirect(url, 301);
}

export const config = { matcher: ['/index2.php', '/index.php', '/narkis/index2.php', '/narkis/index.php'] };
