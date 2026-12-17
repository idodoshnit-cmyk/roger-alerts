'use client';
import Link from 'next/link';
import { useRef, useState } from 'react';
import { validateContact, type FieldErrors } from '@/lib/contact';

type Status = 'idle' | 'sending' | 'sent' | 'error';

export default function ContactForm({ phone, phoneHref }: { phone: string; phoneHref: string }) {
  const [errors, setErrors] = useState<FieldErrors>({});
  const [status, setStatus] = useState<Status>('idle');
  const [problem, setProblem] = useState('');
  const started = useRef(Date.now());
  const form = useRef<HTMLFormElement>(null);
  const done = useRef<HTMLDivElement>(null);

  const read = () => Object.fromEntries(new FormData(form.current!).entries()) as Record<string, string>;
  const blur = (k: keyof FieldErrors) => () => {
    const v = validateContact(read());
    setErrors((e) => ({ ...e, [k]: v.ok ? undefined : v.errors[k] }));
  };

  // once a field shows an error, re-check it while typing: the message clears as soon as the value is valid,
  // so nothing shifts under the pointer when the visitor moves on to the submit button
  const change = (k: keyof FieldErrors) => () => { if (errors[k]) blur(k)(); };

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    if (status === 'sending') return;
    const data = read();
    const v = validateContact(data);
    if (!v.ok) {
      setErrors(v.errors);
      const first = Object.keys(v.errors)[0];
      form.current?.querySelector<HTMLElement>(`[name="${first}"]`)?.focus();
      return;
    }
    setErrors({}); setStatus('sending'); setProblem('');
    try {
      const r = await fetch('/api/contact', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...data, startedAt: started.current }), signal: AbortSignal.timeout(15000),
      });
      if (r.ok) { setStatus('sent'); requestAnimationFrame(() => done.current?.focus()); return; }
      const d = await r.json().catch(() => ({}));
      if (r.status === 422 && d.errors) { setErrors(d.errors); setStatus('idle'); return; }
      setProblem(r.status === 429 ? 'נשלחו מספר פניות בזמן קצר. אנא נסו שוב בעוד מספר דקות, או התקשרו למשרד.'
        : r.status === 503 ? 'טופס הפנייה אינו פעיל כרגע. אנא פנו אלינו בטלפון.'
        : 'הפנייה לא נשלחה עקב תקלה. הפרטים שמילאתם נשמרו בטופס; ניתן לנסות שוב או להתקשר למשרד.');
      setStatus('error');
    } catch {
      setProblem('לא התקבל מענה מהשרת. בדקו את החיבור לרשת ונסו שוב, או התקשרו למשרד.'); setStatus('error');
    }
  }

  if (status === 'sent') {
    return (
      <div ref={done} tabIndex={-1} role="status" className="alert alert--ok">
        <strong>הפנייה התקבלה.</strong>
        נחזור אליכם בהקדם. לעניין דחוף ניתן להתקשר: <a href={phoneHref}><span className="ltr num">{phone}</span></a>
      </div>
    );
  }
  const F = ({ name, label, type = 'text', optional, ...rest }: { name: keyof FieldErrors; label: string; type?: string; optional?: boolean } & React.InputHTMLAttributes<HTMLInputElement>) => (
    <div className="field">
      <label htmlFor={`f-${name}`}>{label} {optional ? <span className="opt">(לא חובה)</span> : <span aria-hidden>*</span>}</label>
      <input id={`f-${name}`} name={name} type={type} required={!optional} aria-required={!optional} aria-invalid={!!errors[name]}
        aria-describedby={errors[name] ? `e-${name}` : undefined} onBlur={blur(name)} onChange={change(name)} {...rest} />
      {errors[name] && <p id={`e-${name}`} className="field__err" role="alert">{errors[name]}</p>}
    </div>
  );
  return (
    <form ref={form} className="form" onSubmit={submit} noValidate aria-describedby="form-notice">
      {status === 'error' && (
        <div className="alert alert--error" role="alert"><strong>הפנייה לא נשלחה</strong>{problem} <a href={phoneHref}><span className="ltr num">{phone}</span></a></div>
      )}
      <div className="form__row">
        {F({ name: 'name', label: 'שם מלא', autoComplete: 'name' })}
        {F({ name: 'phone', label: 'טלפון', type: 'tel', autoComplete: 'tel', inputMode: 'tel', dir: 'ltr', style: { textAlign: 'end' } })}
      </div>
      {F({ name: 'email', label: 'דואר אלקטרוני', type: 'email', optional: true, autoComplete: 'email', inputMode: 'email', dir: 'ltr', style: { textAlign: 'end' } })}
      <div className="field">
        <label htmlFor="f-message">נושא הפנייה <span aria-hidden>*</span></label>
        <textarea id="f-message" name="message" required aria-required aria-invalid={!!errors.message} maxLength={2000}
          aria-describedby={`h-message${errors.message ? ' e-message' : ''}`} onBlur={blur('message')} onChange={change('message')} />
        <p id="h-message" className="field__hint">תיאור קצר בלבד. אין צורך לפרט מידע רגיש או לצרף מסמכים בשלב זה.</p>
        {errors.message && <p id="e-message" className="field__err" role="alert">{errors.message}</p>}
      </div>
      <div className="hp" aria-hidden="true">
        <label htmlFor="f-website">אין למלא שדה זה</label>
        <input id="f-website" name="website" type="text" tabIndex={-1} autoComplete="off" />
      </div>
      <div>
        <button type="submit" className="btn" disabled={status === 'sending'}>
          {status === 'sending' ? <><span className="spinner" aria-hidden />שולח…</> : 'שליחת הפנייה'}
        </button>
      </div>
      <p id="form-notice" className="notice">
        מסירת הפרטים אינה חובה על-פי דין ותלויה ברצונכם; בלא שם וטלפון לא נוכל לחזור אליכם. הפרטים ישמשו את נרקיס, מרקוס — משרד עורכי-דין ונוטריון
        לצורך מענה לפנייה בלבד, ויועברו אל המשרד באמצעות ספקי אחסון ודואר אלקטרוני הפועלים מטעמו. אתם זכאים לעיין במידע ולבקש את תיקונו.
        פרטים נוספים ב<Link href="/privacy">מדיניות הפרטיות</Link>. פנייה בטופס אינה יוצרת יחסי עורך-דין–לקוח.
      </p>
    </form>
  );
}
