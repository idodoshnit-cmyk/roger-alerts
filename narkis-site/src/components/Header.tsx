'use client';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { Arrow, Chevron, Close, Menu, Search } from './icons';
import SearchBox from './SearchBox';

export interface NavGroup { label: string; href: string; match: string[]; children?: { label: string; href: string; note?: string }[] }
interface Props { groups: NavGroup[]; phone: string; phoneHref: string; brand: [string, string]; descriptor: string }

export default function Header({ groups, phone, phoneHref, brand, descriptor }: Props) {
  const pathname = usePathname();
  const [scrolled, setScrolled] = useState(false);
  const [openIdx, setOpenIdx] = useState<number | null>(null);
  const navRef = useRef<HTMLElement>(null);
  const menuRef = useRef<HTMLDialogElement>(null);
  const searchRef = useRef<HTMLDialogElement>(null);
  const [searchOpen, setSearchOpen] = useState(false);
  const hoverTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    const on = () => setScrolled(window.scrollY > 8);
    on(); window.addEventListener('scroll', on, { passive: true });
    return () => window.removeEventListener('scroll', on);
  }, []);
  // close everything on navigation
  useEffect(() => { setOpenIdx(null); menuRef.current?.close(); searchRef.current?.close(); setSearchOpen(false); }, [pathname]);
  useEffect(() => {
    if (openIdx === null) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') { const b = navRef.current?.querySelector<HTMLButtonElement>(`[data-idx="${openIdx}"]`); setOpenIdx(null); b?.focus(); }
    };
    const onDown = (e: PointerEvent) => { if (!navRef.current?.contains(e.target as Node)) setOpenIdx(null); };
    document.addEventListener('keydown', onKey); document.addEventListener('pointerdown', onDown);
    return () => { document.removeEventListener('keydown', onKey); document.removeEventListener('pointerdown', onDown); };
  }, [openIdx]);

  const isActive = (g: NavGroup) => g.match.some((m) => (m === '/' ? pathname === '/' : pathname.startsWith(m)));
  const hover = (i: number | null) => {
    if (hoverTimer.current) clearTimeout(hoverTimer.current);
    hoverTimer.current = setTimeout(() => setOpenIdx(i), i === null ? 160 : 60);
  };
  const openSearch = () => { searchRef.current?.showModal(); setSearchOpen(true); };

  const Brand = () => (
    <Link href="/" className="brand" aria-label={`${brand[0]} ${brand[1]} — ${descriptor}, לדף הבית`}>
      <span className="brand__name">{brand[0]}<span className="brand__dot" aria-hidden>·</span>{brand[1]}</span>
      <span className="brand__desc">{descriptor}</span>
    </Link>
  );

  return (
    <header className="header" data-scrolled={scrolled}>
      <div className="wrap header__in">
        <Brand />
        <nav className="nav" aria-label="ניווט ראשי" ref={navRef}>
          {groups.map((g, i) => g.children ? (
            <div key={g.href} className="nav__item" onPointerEnter={(e) => e.pointerType === 'mouse' && hover(i)} onPointerLeave={(e) => e.pointerType === 'mouse' && hover(null)}>
              <button type="button" className="nav__link" data-idx={i} data-active={isActive(g)} aria-expanded={openIdx === i} aria-controls={`nav-panel-${i}`}
                onClick={() => setOpenIdx(openIdx === i ? null : i)}>
                <span className="u">{g.label}</span><Chevron />
              </button>
              <div id={`nav-panel-${i}`} className="nav__panel" data-open={openIdx === i}>
                <ul>
                  {g.children.map((c) => (
                    <li key={c.href}><Link href={c.href} tabIndex={openIdx === i ? 0 : -1} aria-current={pathname === c.href ? 'page' : undefined}>
                      {c.label}{c.note && <small>{c.note}</small>}
                    </Link></li>
                  ))}
                </ul>
              </div>
            </div>
          ) : (
            <Link key={g.href} href={g.href} className="nav__link" aria-current={isActive(g) ? 'page' : undefined}><span className="u">{g.label}</span></Link>
          ))}
        </nav>
        <div className="header__tools">
          <button type="button" className="icon-btn" aria-label="חיפוש באתר" onClick={openSearch}><Search /></button>
          <Link href="/contact" className="btn btn--cta">תיאום פגישה</Link>
          <button type="button" className="icon-btn only-mobile" aria-label="פתיחת התפריט" aria-haspopup="dialog" onClick={() => menuRef.current?.showModal()}><Menu /></button>
        </div>
      </div>

      <dialog ref={searchRef} className="sheet sheet--search" aria-label="חיפוש" onClose={() => setSearchOpen(false)}
        onClick={(e) => { if (e.target === e.currentTarget) searchRef.current?.close(); }}>
        <div className="wrap">
          <div className="sheet__top">
            <span className="label">חיפוש במרכז הידע ובאתר</span>
            <button type="button" className="icon-btn" aria-label="סגירת החיפוש" onClick={() => searchRef.current?.close()}><Close /></button>
          </div>
          <div className="sheet__body">{searchOpen && <SearchBox autoFocus onNavigate={() => searchRef.current?.close()} />}</div>
        </div>
      </dialog>

      <dialog ref={menuRef} className="sheet" aria-label="תפריט">
        <div className="wrap">
          <div className="sheet__top">
            <Brand />
            <button type="button" className="icon-btn" aria-label="סגירת התפריט" onClick={() => menuRef.current?.close()}><Close /></button>
          </div>
          <nav className="sheet__nav" aria-label="תפריט ראשי">
            <ul className="big">
              {groups.map((g) => <li key={g.href}><Link href={g.href}>{g.label}<Arrow /></Link></li>)}
            </ul>
            {groups.filter((g) => g.children).map((g) => (
              <div key={g.href}>
                <h2>{g.label}</h2>
                <ul className="small">{g.children!.slice(1).map((c) => <li key={c.href}><Link href={c.href}>{c.label}</Link></li>)}</ul>
              </div>
            ))}
            <div className="sheet__contact">
              <Link href="/contact" className="btn">תיאום פגישה</Link>
              <a href={phoneHref} className="btn btn--ghost"><span className="ltr num">{phone}</span></a>
            </div>
          </nav>
        </div>
      </dialog>
    </header>
  );
}
