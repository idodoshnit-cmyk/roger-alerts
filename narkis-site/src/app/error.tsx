'use client';
export default function Error({ reset }: { error: Error; reset: () => void }) {
  return (
    <section className="page-head" style={{ paddingBlockEnd: 'var(--section)' }}>
      <div className="wrap">
        <p className="label">תקלה</p>
        <h1 style={{ marginBlockStart: 'var(--s-5)' }}>אירעה תקלה בטעינת העמוד.</h1>
        <p className="lede" style={{ marginBlock: 'var(--s-5) var(--s-6)' }}>אפשר לנסות שוב. אם התקלה חוזרת, ניתן לפנות למשרד בטלפון.</p>
        <button type="button" className="btn" onClick={() => reset()}>ניסיון נוסף</button>
      </div>
    </section>
  );
}
