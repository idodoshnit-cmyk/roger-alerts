import { NextResponse } from 'next/server';
import { search, TYPE_LABELS, type SearchType } from '@/lib/search';

export async function GET(req: Request) {
  const u = new URL(req.url);
  const q = (u.searchParams.get('q') ?? '').slice(0, 120);
  const t = u.searchParams.get('type');
  const type = t && t in TYPE_LABELS ? (t as SearchType) : undefined;
  const limit = Math.min(50, Math.max(1, Number(u.searchParams.get('limit')) || 20));
  const res = search(q, type, limit);
  return NextResponse.json(res, { headers: { 'Cache-Control': 'public, max-age=60, s-maxage=600' } });
}
