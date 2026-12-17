import { NextResponse } from 'next/server';
import { validateContact } from '@/lib/contact';

/**
 * Contact enquiries. Nothing is stored by the site: a valid enquiry is forwarded by e-mail to the firm.
 * Required environment (server-side only): CONTACT_TO, CONTACT_FROM, RESEND_API_KEY.
 * Without them the endpoint answers 503 and the form tells the visitor to phone — it never pretends to succeed.
 */
const WINDOW_MS = 10 * 60 * 1000;
const MAX_PER_WINDOW = 5;
const hits = new Map<string, number[]>(); // per-instance limiter; put a platform/WAF limit in front in production

function limited(ip: string): boolean {
  const now = Date.now();
  const list = (hits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  list.push(now); hits.set(ip, list);
  if (hits.size > 5000) for (const [k, v] of hits) if (!v.some((t) => now - t < WINDOW_MS)) hits.delete(k);
  return list.length > MAX_PER_WINDOW;
}
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

export async function POST(req: Request) {
  const origin = req.headers.get('origin');
  const host = req.headers.get('host');
  if (origin && host && new URL(origin).host !== host) return NextResponse.json({ error: 'forbidden' }, { status: 403 });
  if (!(req.headers.get('content-type') ?? '').includes('application/json')) return NextResponse.json({ error: 'unsupported' }, { status: 415 });

  const ip = (req.headers.get('x-forwarded-for') ?? '').split(',')[0].trim() || 'unknown';
  if (limited(ip)) return NextResponse.json({ error: 'rate' }, { status: 429, headers: { 'Retry-After': '600' } });

  let body: Record<string, unknown>;
  try { body = await req.json(); } catch { return NextResponse.json({ error: 'bad-json' }, { status: 400 }); }

  // spam traps: hidden field must stay empty; a human needs more than 2.5s to fill the form.
  // Rejected openly (never a pretend success), so a real visitor caught by a trap is told to retry or phone.
  const elapsed = Date.now() - Number(body.startedAt ?? 0);
  if (body.website || !Number.isFinite(elapsed) || elapsed < 2500) return NextResponse.json({ error: 'rejected' }, { status: 400 });

  const v = validateContact(body);
  if (!v.ok) return NextResponse.json({ error: 'validation', errors: v.errors }, { status: 422 });

  const { CONTACT_TO, CONTACT_FROM, RESEND_API_KEY, CONTACT_DRY_RUN } = process.env;
  if (CONTACT_DRY_RUN === '1' && process.env.NODE_ENV !== 'production') {
    console.info('[contact dry-run] enquiry accepted (not sent):', { name: v.data.name.length, message: v.data.message.length });
    return NextResponse.json({ ok: true, dryRun: true });
  }
  if (!CONTACT_TO || !CONTACT_FROM || !RESEND_API_KEY) return NextResponse.json({ error: 'not-configured' }, { status: 503 });

  const d = v.data;
  const res = await fetch('https://api.resend.com/emails', {
    method: 'POST',
    headers: { Authorization: `Bearer ${RESEND_API_KEY}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({
      from: CONTACT_FROM, to: [CONTACT_TO], reply_to: d.email || undefined,
      subject: `פנייה חדשה מהאתר — ${d.name}`,
      html: `<div dir="rtl" style="font-family:Arial,sans-serif;font-size:15px;line-height:1.6">
        <p><b>שם:</b> ${esc(d.name)}<br><b>טלפון:</b> <span dir="ltr">${esc(d.phone)}</span><br><b>דוא"ל:</b> <span dir="ltr">${esc(d.email || '—')}</span></p>
        <p style="white-space:pre-wrap">${esc(d.message)}</p></div>`,
    }),
    signal: AbortSignal.timeout(10000),
  }).catch(() => null);
  if (!res || !res.ok) return NextResponse.json({ error: 'send-failed' }, { status: 502 });
  return NextResponse.json({ ok: true });
}
