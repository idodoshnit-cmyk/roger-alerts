# -*- coding: utf-8 -*-
"""Static site generator for the new site of נרקיס, מרקוס – משרד עורכי דין ונוטריון.
Two design versions share the same content:
  python3 build.py         -> dark version  -> ../narkis-site/
  python3 build.py beige   -> beige version -> ../narkis-site-beige/"""
import json, os, re, html, shutil, datetime, sys
from clean import clean_article, excerpt
import content as C

ROOT = os.path.dirname(os.path.abspath(__file__))
VARIANTS = {
    'dark': dict(out='narkis-site', theme='#0E0F11', preload='heebo-hebrew.woff2',
                 fav_bg='#0E0F11', fav_fg='#C9A46A', fav_font='Frank Ruhl Libre, Georgia, serif'),
    'beige': dict(out='narkis-site-beige', theme='#F1EAE0', preload='bona-nova-hebrew.woff2',
                  fav_bg='#F1EAE0', fav_fg='#2A231D', fav_font='Bona Nova, Georgia, serif'),
}
VARIANT = sys.argv[1] if len(sys.argv) > 1 else 'dark'
if VARIANT not in VARIANTS:
    sys.exit('usage: python3 build.py [dark|beige]')
V = VARIANTS[VARIANT]
OUT = os.path.join(ROOT, '..', V['out'])
SHARED = os.path.join(ROOT, '..', 'narkis-site', 'assets')   # js + photos are shared by both versions
E = html.escape

ARTS = json.load(open(os.path.join(ROOT, 'data/arts.json'), encoding='utf-8'))
ART_IDS = {a['id'] for a in ARTS}
FAQ = json.load(open(os.path.join(ROOT, 'data/faq.json'), encoding='utf-8'))
RULINGS = json.load(open(os.path.join(ROOT, 'data/rulings.json'), encoding='utf-8'))
VIDEOS = json.load(open(os.path.join(ROOT, 'data/videos.json'), encoding='utf-8'))


def dkey(d):
    try:
        dd, mm, yy = d.split('.')
        return (int(yy), int(mm), int(dd))
    except Exception:
        return (0, 0, 0)


for a in ARTS:
    a['date'] = a['date'].strip()
    a['title'] = re.sub(r'\s+', ' ', a['title']).strip()
    a['title'] = re.sub(r'!{2,}', '!', a['title'])
ARTS.sort(key=lambda a: dkey(a['date']), reverse=True)
ART_BY_ID = {a['id']: a for a in ARTS}

# ------------------------------------------------------------------ icons
I = {
 'phone': '<path d="M5 4h3l2 5-2.5 1.5a11 11 0 0 0 6 6L15 14l5 2v3a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
 'mobile': '<rect x="7" y="2.5" width="10" height="19" rx="2"/><path d="M11 18h2"/>',
 'mail': '<rect x="3" y="5" width="18" height="14" rx="1.5"/><path d="m3.5 6 8.5 7 8.5-7"/>',
 'pin': '<path d="M12 21s-7-6.2-7-11.5A7 7 0 0 1 19 9.5C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/>',
 'fax': '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="9" rx="1.5"/><path d="M7 14h10v7H7z"/>',
 'arrow': '<path d="M19 12H5M11 6l-6 6 6 6"/>',
 'book': '<path d="M4 4.5A1.5 1.5 0 0 1 5.5 3H20v15H5.5A1.5 1.5 0 0 0 4 19.5z"/><path d="M4 19.5A1.5 1.5 0 0 0 5.5 21H20v-3"/><path d="M8 7h8M8 10.5h6"/>',
 'shield': '<path d="M12 3 4 6v6c0 4.5 3.4 8.3 8 9 4.6-.7 8-4.5 8-9V6z"/><path d="m9 12 2 2 4-4"/>',
 'user': '<circle cx="12" cy="8" r="4"/><path d="M4 21a8 8 0 0 1 16 0"/>',
 'scale': '<path d="M12 3v18M7 21h10M5 7h14"/><path d="m5 7-3 7a3.5 3.5 0 0 0 6 0zM19 7l-3 7a3.5 3.5 0 0 0 6 0z"/>',
 'columns': '<path d="M3 21h18M4 10h16M12 3 3 8h18z"/><path d="M6 10v8M10 10v8M14 10v8M18 10v8"/>',
 'a11y': '<circle cx="12" cy="4.5" r="2"/><path d="M4 8.5c3 .8 5.5 1 8 1s5-.2 8-1"/><path d="M12 9.5V14m0 0-3.5 7M12 14l3.5 7"/>',
 'menu': '<path class="l1" d="M4 7h16"/><path class="l2" d="M4 12h16"/><path class="l3" d="M4 17h16"/>',
 'print': '<path d="M7 9V3h10v6"/><rect x="3" y="9" width="18" height="8" rx="1.5"/><path d="M7 14h10v7H7z"/>',
 'share': '<circle cx="18" cy="5" r="2.5"/><circle cx="6" cy="12" r="2.5"/><circle cx="18" cy="19" r="2.5"/><path d="m8.2 10.8 7.6-4.4M8.2 13.2l7.6 4.4"/>',
 'calendar': '<rect x="3" y="5" width="18" height="16" rx="1.5"/><path d="M3 10h18M8 3v4M16 3v4"/>',
 'tag': '<path d="M3 12V3h9l9 9-9 9z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
 'play': '<circle cx="12" cy="12" r="10"/><path d="m10 8 6 4-6 4z" fill="currentColor"/>',
 'file': '<path d="M14 3H6v18h12V7z"/><path d="M14 3v4h4M9 13h6M9 17h6"/>',
 'nav': '<path d="m3 11 18-8-8 18-2-8z"/>',
 'text-up': '<path d="M4 18 9 6l5 12M5.5 14h7M17 9h4M19 7v4"/>',
 'text-down': '<path d="M4 18 9 6l5 12M5.5 14h7M17 9h4"/>',
 'contrast': '<circle cx="12" cy="12" r="9"/><path d="M12 3v18a9 9 0 0 0 0-18z" fill="currentColor"/>',
 'gray': '<circle cx="12" cy="12" r="9"/><path d="M12 3v18M3 12h18"/>',
 'link': '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
 'font': '<path d="M5 20 11 4h2l6 16M7.5 14h9"/>',
 'spacing': '<path d="M4 6h16M4 12h16M4 18h16"/><path d="M2 9v6M22 9v6"/>',
 'cursor': '<path d="m5 3 14 8-6 1.5L10 19z"/>',
 'heading': '<path d="M6 4v16M18 4v16M6 12h12"/>',
 'pause': '<rect x="6" y="5" width="4" height="14"/><rect x="14" y="5" width="4" height="14"/>',
 'reset': '<path d="M4 4v6h6"/><path d="M5.5 15A8 8 0 1 0 6 8.3L4 10"/>',
 'facebook': '<path d="M14 8h3V4h-3a4 4 0 0 0-4 4v2H7v4h3v7h4v-7h3l1-4h-4V8z" fill="currentColor" stroke="none"/>',
 'instagram': '<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/><circle cx="17.5" cy="6.5" r="1" fill="currentColor"/>',
 'youtube': '<rect x="2.5" y="5.5" width="19" height="13" rx="3.5"/><path d="m10 9 5 3-5 3z" fill="currentColor"/>',
 'help': '<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.7.3-1 .9-1 1.7v.5"/><circle cx="12" cy="17" r=".6" fill="currentColor"/>',
 'quote': '<path d="M10 8H6a2 2 0 0 0-2 2v4h5v5H4M20 8h-4a2 2 0 0 0-2 2v4h5v5h-5"/>',
}


def icon(name, cls=''):
    c = f' class="{cls}"' if cls else ''
    return (f'<svg{c} viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" '
            f'stroke-linejoin="round" aria-hidden="true" focusable="false">{I[name]}</svg>')


NAV = [('about.html', 'המשרד'), ('practice.html', 'תחומי עיסוק'), ('notary.html', 'נוטריון'), ('books.html', 'ספרים'),
       ('articles/', 'מרכז הידע'), ('contact.html', 'צור קשר')]


def brand(p, extra=''):
    return (f'<a class="brand" href="{p}index.html"{extra}><span class="brand-name">{E(C.FIRM_SHORT)}</span>'
            f'<span class="brand-sub">משרד עורכי דין ונוטריון</span><span class="visually-hidden"> – לעמוד הבית</span></a>')


def header(p, active):
    items = []
    for i, (href, label) in enumerate(NAV):
        cur = ' aria-current="page"' if active == href else ''
        items.append(f'<li><a href="{p}{href}"{cur}><span class="mi" style="--i:{i}" aria-hidden="true">{i + 1:02d}</span>'
                     f'<span class="mt" style="--i:{i}">{label}</span></a></li>')
    return f'''<a class="skip-link" href="#main">דילוג לתוכן העמוד</a>
<div class="progress" aria-hidden="true"><span></span></div>
<header class="site-header">
  <div class="header-main">
    {brand(p)}
    <div class="header-end">
      <a class="pill pill--tel" href="tel:{C.PHONE_INTL}" aria-label="חיוג למשרד {C.PHONE}">{icon("phone")}<span dir="ltr">{C.PHONE}</span></a>
      <button class="menu-btn" type="button" aria-expanded="false" aria-controls="site-menu"><span class="menu-btn-label">תפריט</span><span class="menu-btn-icon" aria-hidden="true"><i></i><i></i></span></button>
      <a class="menu-btn menu-nojs" href="#site-menu"><span class="menu-btn-label">תפריט</span><span class="menu-btn-icon" aria-hidden="true"><i></i><i></i></span></a>
    </div>
  </div>
</header>
<div class="site-menu" id="site-menu" role="dialog" aria-modal="true" aria-label="תפריט ראשי" hidden>
  <div class="menu-top">
    {brand(p)}
    <button class="menu-btn menu-close" type="button"><span class="menu-btn-label">סגירה</span><span class="menu-btn-icon" aria-hidden="true"><i></i><i></i></span><span class="visually-hidden"> של התפריט</span></button>
    <a class="menu-btn menu-close menu-nojs" href="#main"><span class="menu-btn-label">סגירה</span><span class="menu-btn-icon" aria-hidden="true"><i></i><i></i></span><span class="visually-hidden"> של התפריט</span></a>
  </div>
  <div class="menu-body">
    <nav class="menu-nav" aria-label="ניווט ראשי"><ol>{"".join(items)}</ol></nav>
    <div class="menu-side">
      <div>
        <h2>למשרד</h2>
        <a class="menu-tel" href="tel:{C.PHONE_INTL}" dir="ltr">{C.PHONE}</a>
        <ul style="margin-top:.6rem">
          <li>נייד: <a href="tel:{C.MOBILE_INTL}" dir="ltr">{C.MOBILE}</a></li>
          <li><a href="mailto:{C.EMAIL}">{C.EMAIL}</a></li>
          <li>{E(C.ADDRESS)}</li>
        </ul>
      </div>
      <div>
        <h2>במרכז הידע</h2>
        <ul><li><a href="{p}articles/">מאמרים</a></li><li><a href="{p}rulings.html">פסיקה</a></li><li><a href="{p}faq.html">שאלות ותשובות</a></li><li><a href="{p}videos.html">סרטונים</a></li></ul>
      </div>
      <ul class="menu-legal">
        <li><a href="{p}accessibility.html">הצהרת נגישות</a></li><li><a href="{p}privacy.html">מדיניות פרטיות</a></li><li><a href="{p}terms.html">תנאי שימוש</a></li>
      </ul>
    </div>
  </div>
</div>'''


def a11y_widget(p):
    def b(key, ic, label):
        pressed = '' if key in ('fs-up', 'fs-down') else ' aria-pressed="false"'
        return f'<button type="button" data-a11y="{key}"{pressed}>{icon(ic)}<span>{label}</span></button>'
    return f'''<button class="a11y-toggle" type="button" aria-expanded="false" aria-controls="a11y-panel" aria-label="תפריט נגישות">{icon("a11y")}</button>
<div class="a11y-panel" id="a11y-panel" role="dialog" aria-modal="false" aria-labelledby="a11y-title" hidden>
  <button class="a11y-close" type="button" aria-label="סגירת תפריט הנגישות">×</button>
  <h2 id="a11y-title" tabindex="-1">התאמות נגישות</h2>
  <p class="a11y-sub">גודל טקסט נוכחי: <span data-fs-state>100%</span>. ההגדרות נשמרות בדפדפן שלך בלבד.</p>
  <div class="a11y-grid">
    {b("fs-up", "text-up", "הגדלת טקסט")}
    {b("fs-down", "text-down", "הקטנת טקסט")}
    {b("contrast", "contrast", "ניגודיות גבוהה")}
    {b("gray", "gray", "גווני אפור")}
    {b("links", "link", "הדגשת קישורים")}
    {b("readable", "font", "גופן קריא")}
    {b("spacing", "spacing", "ריווח טקסט")}
    {b("headings", "heading", "סימון כותרות")}
    {b("cursor", "cursor", "סמן מוגדל")}
    {b("nomotion", "pause", "עצירת אנימציות")}
  </div>
  <div class="a11y-foot">
    <button type="button" data-a11y="reset">{icon("reset")} איפוס</button>
    <a href="{p}accessibility.html">להצהרת הנגישות</a>
  </div>
  <p class="visually-hidden" id="a11y-live" role="status" aria-live="polite"></p>
</div>'''


def footer(p):
    areas = ''.join(f'<li><a href="{p}{a.get("href", a["slug"] + ".html")}">{E(a["nav"])}</a></li>' for a in C.AREAS)
    return f'''<footer class="site-footer">
  <div class="wrap">
    <div class="footer-cta">
      <p>רוצים שנחזור אליכם?</p>
      <div class="footer-cta-actions">
        <a class="footer-tel" href="tel:{C.PHONE_INTL}" dir="ltr" aria-label="חיוג למשרד {C.PHONE}">{C.PHONE}</a>
        <a class="link-arrow" href="{p}contact.html">השארת פרטים{icon("arrow")}</a>
      </div>
    </div>
    <div class="footer-grid">
      <div class="footer-brand">
        {brand(p)}
        <p>ייצוג וליווי משפטי אישי בדיני ירושה, צוואות ועזבונות, בדיני משפחה ובענייני נוטריון.</p>
        <div class="social">
          <a href="{C.FACEBOOK}" rel="noopener" aria-label="עמוד הפייסבוק של עו&quot;ד שלומי נרקיס">{icon("facebook")}</a>
          <a href="{C.INSTAGRAM}" rel="noopener" aria-label="עמוד האינסטגרם של עו&quot;ד שלומי נרקיס">{icon("instagram")}</a>
          <a href="{C.YOUTUBE}" rel="noopener" aria-label="ערוץ היוטיוב של עו&quot;ד שלומי נרקיס">{icon("youtube")}</a>
        </div>
      </div>
      <nav aria-labelledby="f-areas"><h2 id="f-areas">תחומי עיסוק</h2><ul>{areas}</ul></nav>
      <nav aria-labelledby="f-site"><h2 id="f-site">באתר</h2><ul>
        <li><a href="{p}about.html">המשרד ועורכי הדין</a></li><li><a href="{p}books.html">ספרים</a></li>
        <li><a href="{p}articles/">מאמרים</a></li><li><a href="{p}rulings.html">פסיקה</a></li>
        <li><a href="{p}faq.html">שאלות ותשובות</a></li><li><a href="{p}videos.html">סרטונים</a></li>
        <li><a href="{p}contact.html">צור קשר</a></li></ul></nav>
      <div><h2>פרטי התקשרות</h2><ul>
        <li>{E(C.ADDRESS)}</li>
        <li>טלפון: <a href="tel:{C.PHONE_INTL}" dir="ltr">{C.PHONE}</a></li>
        <li>נייד: <a href="tel:{C.MOBILE_INTL}" dir="ltr">{C.MOBILE}</a></li>
        <li>פקס: <span dir="ltr">{C.FAX}</span></li>
        <li><a href="mailto:{C.EMAIL}">{C.EMAIL}</a></li></ul></div>
    </div>
    <p class="footer-note">{E(C.DISCLAIMER)} אין להעתיק ו/או להפיץ תכנים מהאתר, בכל צורה שהיא, ללא אישור מראש ובכתב של עו"ד שלומי נרקיס.</p>
    <p class="footer-word" aria-hidden="true">{E(C.FIRM_SHORT)}</p>
    <div class="footer-bottom">
      <p>© <span data-year>2026</span> כל הזכויות שמורות לעו"ד שלומי נרקיס.</p>
      <ul>
        <li><a href="{p}accessibility.html">הצהרת נגישות</a></li><li><a href="{p}privacy.html">מדיניות פרטיות</a></li>
        <li><a href="{p}terms.html">תנאי שימוש</a></li><li><a href="{p}sitemap.html">מפת האתר</a></li>
      </ul>
    </div>
  </div>
</footer>
<nav class="quickbar" aria-label="פעולות מהירות">
  <a href="tel:{C.PHONE_INTL}">{icon("phone")}חיוג למשרד <span dir="ltr">{C.PHONE}</span></a>
</nav>'''


def jsonld_org(p_url):
    data = {
        "@context": "https://schema.org", "@type": "LegalService", "name": C.FIRM,
        "url": C.BASE_URL + '/', "telephone": C.PHONE_INTL, "faxNumber": "+97235753431", "email": C.EMAIL,
        "image": C.BASE_URL + "/assets/img/shlomi-narkis-1000.jpg",
        "address": {"@type": "PostalAddress", "streetAddress": "דרך בן גוריון דוד 34, בית הלפיד", "addressLocality": "רמת גן", "addressCountry": "IL"},
        "areaServed": "IL", "knowsLanguage": "he",
        "employee": [{"@type": "Person", "name": "שלומי נרקיס", "jobTitle": "עורך דין ונוטריון"},
                     {"@type": "Person", "name": "איריס מרקוס", "jobTitle": "עורכת דין"}],
        "sameAs": [C.FACEBOOK, C.INSTAGRAM, C.YOUTUBE],
    }
    return '<script type="application/ld+json">' + json.dumps(data, ensure_ascii=False) + '</script>'


def page(path, title, desc, body, active=None, extra_head='', og_type='website', prefix=None, pre_body=''):
    depth = path.count('/')
    p = '../' * depth if prefix is None else prefix
    canonical = C.BASE_URL + '/' + (path[:-10] if path.endswith('index.html') else path)
    full_title = f'{title} | {C.FIRM}' if title else f'{C.FIRM} | עו"ד שלומי נרקיס – ירושה, צוואות ועזבונות'
    doc = f'''<!DOCTYPE html>
<html lang="he" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>{E(full_title)}</title>
<meta name="description" content="{E(desc)}">
<link rel="canonical" href="{E(canonical)}">
<meta name="theme-color" content="{V["theme"]}">
<meta property="og:type" content="{og_type}">
<meta property="og:locale" content="he_IL">
<meta property="og:site_name" content="{E(C.FIRM)}">
<meta property="og:title" content="{E(title or C.FIRM)}">
<meta property="og:description" content="{E(desc)}">
<meta property="og:url" content="{E(canonical)}">
<meta property="og:image" content="{C.BASE_URL}/assets/img/og.jpg">
<link rel="icon" href="{p}assets/img/favicon.svg" type="image/svg+xml">
<link rel="preload" href="{p}assets/fonts/{V["preload"]}" as="font" type="font/woff2" crossorigin>
<link rel="stylesheet" href="{p}assets/css/site.css">
<script>try{{var s=JSON.parse(localStorage.getItem('nm-a11y')||'{{}}'),d=document.documentElement;d.className+=' js';for(var k in s){{if(s[k]&&k!=='fs')d.className+=' a11y-'+k}}if(s.fs)d.className+=' a11y-fs-'+s.fs}}catch(e){{}}</script>
{extra_head}
</head>
<body>
{pre_body}{header(p, active)}
<main id="main" tabindex="-1">
{body}
</main>
{footer(p)}
{a11y_widget(p)}
<script src="{p}assets/js/site.js" defer></script>
</body>
</html>'''
    dest = os.path.join(OUT, path)
    os.makedirs(os.path.dirname(dest), exist_ok=True)
    with open(dest, 'w', encoding='utf-8') as f:
        f.write(doc)
    PAGES.append((path, title or 'דף הבית'))


PAGES = []


def page_hero(p, crumbs, title, lead='', eyebrow='', extra=''):
    cr = ''.join(f'<li><a href="{p}{h}">{E(t)}</a></li>' if h else f'<li aria-current="page">{E(t)}</li>' for t, h in crumbs)
    eb = f'<p class="eyebrow">{E(eyebrow)}</p>' if eyebrow else ''
    ld = f'<p class="lead">{lead}</p>' if lead else ''
    plain = html.unescape(re.sub(r'<[^>]+>', '', title))
    mod = ' page-hero--long' if len(plain) > 34 else ''
    return f'''<section class="page-hero{mod}">
  <div class="wrap">
    <nav class="breadcrumbs" aria-label="פירורי לחם"><ol><li><a href="{p}index.html">דף הבית</a></li>{cr}</ol></nav>
    {eb}<h1>{title}</h1>{ld}{extra}
  </div>
</section>'''


def aside_contact(p, title='לשיחה עם המשרד'):
    return f'''<div class="aside-box">
  <h2>{title}</h2>
  <p>נשמח לשמוע את פרטי העניין ולחזור אליכם בהקדם.</p>
  <a class="tel" href="tel:{C.PHONE_INTL}">{C.PHONE}</a>
  <a class="btn" href="{p}contact.html">השארת פרטים</a>
</div>'''


def article_link(p, aid):
    a = ART_BY_ID.get(aid)
    if not a:
        return ''
    return f'<li><a href="{p}articles/{aid}.html">{E(a["title"])}</a></li>'


def article_card(p, a, show_ex=True):
    ex = f'<p>{E(a.get("excerpt", ""))}</p>' if show_ex and a.get('excerpt') else ''
    return f'''<a class="card reveal" href="{p}articles/{a["id"]}.html">
  <span class="card-meta"><span class="tag">{C.CAT_NAMES[a["cat"]]}</span><time datetime="{iso(a["date"])}">{a["date"]}</time></span>
  <h3>{E(a["title"])}</h3>{ex}
  <span class="link-arrow">לקריאת המאמר{icon("arrow")}</span>
</a>'''


def iso(d):
    y, m, dd = dkey(d)
    return f'{y:04d}-{m:02d}-{dd:02d}' if y else ''


def contact_form(p, idp='cf', heading='נשמח לעמוד לרשותכם', level='h2'):
    topics = ['עריכת צוואה', 'התנגדות לצוואה', 'הגנה על צוואה', 'צו ירושה / צו קיום צוואה', 'ניהול עזבון', 'סכסוך ירושה / גישור',
              'ייפוי כוח מתמשך', 'דיני משפחה', 'שירותי נוטריון', 'אחר']
    opts = ''.join(f'<option>{E(t)}</option>' for t in topics)
    return f'''<form class="form" data-contact novalidate aria-labelledby="{idp}-title" data-endpoint="">
  <{level} id="{idp}-title">{heading}</{level}>
  <p class="req-note">שדות המסומנים ב-<span aria-hidden="true">*</span><span class="visually-hidden">כוכבית</span> הם שדות חובה.</p>
  <div class="fields">
    <div class="field">
      <label for="{idp}-name">שם מלא<span class="req" aria-hidden="true">*</span></label>
      <input id="{idp}-name" name="name" type="text" autocomplete="name" required aria-required="true" aria-describedby="{idp}-name-err">
      <p class="error" id="{idp}-name-err" role="alert"></p>
    </div>
    <div class="field">
      <label for="{idp}-phone">טלפון<span class="req" aria-hidden="true">*</span></label>
      <input id="{idp}-phone" name="phone" type="tel" inputmode="tel" autocomplete="tel" dir="ltr" required aria-required="true" pattern="^[0-9+\\-\\s]{{9,15}}$" aria-describedby="{idp}-phone-err">
      <p class="error" id="{idp}-phone-err" role="alert"></p>
    </div>
    <div class="field">
      <label for="{idp}-email">דואר אלקטרוני</label>
      <input id="{idp}-email" name="email" type="email" autocomplete="email" dir="ltr" aria-describedby="{idp}-email-err">
      <p class="error" id="{idp}-email-err" role="alert"></p>
    </div>
    <div class="field">
      <label for="{idp}-topic">נושא הפנייה</label>
      <select id="{idp}-topic" name="topic"><option value="">בחירת נושא (לא חובה)</option>{opts}</select>
    </div>
    <div class="field field--full">
      <label for="{idp}-msg">תיאור קצר של הפנייה</label>
      <textarea id="{idp}-msg" name="message" rows="5" aria-describedby="{idp}-msg-hint"></textarea>
      <p class="hint" id="{idp}-msg-hint">מומלץ לתאר את העניין בכלליות. פרטים רגישים נשמח לשמוע בשיחה או בפגישה.</p>
    </div>
    <div class="hp" aria-hidden="true"><label for="{idp}-company">לא למילוי</label><input id="{idp}-company" name="company" type="text" tabindex="-1" autocomplete="off"></div>
    <div class="privacy-notice" id="{idp}-privacy">
      <p><strong>הודעה לפי חוק הגנת הפרטיות:</strong> אינך חייב/ת על-פי חוק למסור את הפרטים, אולם בלעדיהם לא נוכל לחזור אליך. הפרטים ישמשו את המשרד אך ורק לצורך מענה לפנייתך ותיאום פגישה, לא ישמשו לשליחת דברי פרסומת, ולא יועברו לאחרים – למעט ספקי שירות טכניים הפועלים מטעם המשרד (כגון שירותי דואר אלקטרוני ואחסון) ובמידה הנדרשת לכך.</p>
      <p>עומדת לך הזכות לעיין במידע שנשמר עליך ולבקש את תיקונו או את מחיקתו. לפרטים נוספים: <a href="{p}privacy.html">מדיניות הפרטיות</a>.</p>
    </div>
    <div class="consent">
      <input id="{idp}-consent" name="consent" type="checkbox" required aria-required="true" aria-describedby="{idp}-consent-err {idp}-privacy">
      <div><label for="{idp}-consent">קראתי את ההודעה ואת <a href="{p}privacy.html">מדיניות הפרטיות</a>, ואני מאשר/ת שהמשרד ייצור עמי קשר בעניין פנייתי.<span class="req" aria-hidden="true">*</span></label>
      <p class="error" id="{idp}-consent-err" role="alert" style="margin:.3rem 0 0"></p></div>
    </div>
    <div class="form-actions">
      <button class="btn btn--dark" type="submit">שליחת הפנייה {icon("arrow")}</button>
      <span class="hint">או בטלפון <a href="tel:{C.PHONE_INTL}" dir="ltr">{C.PHONE}</a></span>
    </div>
    <p class="form-status" role="status" aria-live="polite" tabindex="-1"></p>
  </div>
</form>'''


# ================================================================== pages
def split_words(text, start=0):
    """Wrap each word in a span so the statement can rise word by word (pure CSS, see .w)."""
    out = []
    for i, w in enumerate(text.split(' ')):
        out.append(f'<span class="w" style="--i:{start + i}">{w}</span>')
    return ' '.join(out), start + len(out)


def area_rows(p, level='h3'):
    rows = ''
    for i, a in enumerate(C.AREAS, 1):
        href = a.get('href', a['slug'] + '.html')
        rows += f'''<a class="area reveal" href="{p}{href}">
  <span class="area-num" aria-hidden="true">{i:02d}</span>
  <{level}>{E(a["title"])}</{level}>
  <p>{E(a["short"])}</p>
  <span class="area-go" aria-hidden="true">{icon("arrow")}</span>
</a>'''
    return f'<div class="areas">{rows}</div>'


def build_home():
    p = ''
    latest = ''.join(article_card(p, a) for a in ARTS[:3])
    faq = ''.join(f'''<details><summary>{E(q["q"])}<span class="pm" aria-hidden="true"></span></summary><div class="answer"><p>{E(q["a"])}</p></div></details>'''
                  for q in [FAQ[0], FAQ[1], FAQ[2], FAQ[10]])
    books = ''.join(f'''<article class="book"><span class="book-author">שלומי נרקיס, עו"ד ונוטריון</span><span class="book-orn" aria-hidden="true"></span><h3>{E(b["t"])}</h3>
  <span class="book-foot"><span>{E(b.get("y", ""))}</span><span>{E(b["k"])}</span></span></article>''' for b in C.BOOKS[:10])
    s1, n = split_words('כשעומדים בפני צמתים חשובים בחיים –')
    s2, n = split_words('חשוב לדעת שאינכם לבד.', n + 1)
    intro = '''<div class="intro" aria-hidden="true">
  <div class="intro-name"><span>נרקיס, מרקוס</span></div>
  <div class="intro-line"></div>
  <div class="intro-sub">משרד עורכי דין ונוטריון</div>
</div>
'''
    intro_js = ("<script>try{var m=matchMedia('(prefers-reduced-motion: reduce)').matches,s=JSON.parse(localStorage.getItem('nm-a11y')||'{}');"
                "if(!m&&!s.nomotion&&!sessionStorage.getItem('nm-intro')){sessionStorage.setItem('nm-intro','1');document.documentElement.className+=' has-intro'}}catch(e){}</script>")
    body = f'''
<section class="hero" aria-labelledby="hero-title">
  <div class="hero-text">
    <p class="hero-kicker">משרד עורכי דין ונוטריון · רמת גן</p>
    <h1 id="hero-title"><span class="ln"><span style="--i:0">שלומי</span></span><span class="ln"><span style="--i:1">נרקיס</span></span><span class="ln ln--title"><span style="--i:2">עורך דין ונוטריון</span></span></h1>
    <p class="hero-sub"><strong>ירושה, צוואות ועזבונות ודיני משפחה.</strong> שירות משפטי אישי ודיסקרטי, מבית המשפט לענייני משפחה ועד לבית המשפט העליון.</p>
    <div class="hero-actions">
      <a class="btn" href="tel:{C.PHONE_INTL}">{icon("phone")}חיוג למשרד <span dir="ltr">{C.PHONE}</span></a>
      <a class="btn btn--ghost" href="#areas-title">תחומי העיסוק</a>
    </div>
    <span class="hero-scroll" aria-hidden="true"></span>
  </div>
  <figure class="hero-photo">
    <picture>
      <source type="image/webp" srcset="assets/img/shlomi-narkis-640.webp 640w, assets/img/shlomi-narkis-1000.webp 1000w" sizes="(max-width: 900px) 100vw, 41vw">
      <img src="assets/img/shlomi-narkis-1000.jpg" srcset="assets/img/shlomi-narkis-640.jpg 640w, assets/img/shlomi-narkis-1000.jpg 1000w" sizes="(max-width: 900px) 100vw, 41vw" width="1000" height="1250" alt="עו&quot;ד ונוטריון שלומי נרקיס" fetchpriority="high">
    </picture>
    <figcaption><b>עו"ד ונוטריון שלומי נרקיס</b><span>בית הלפיד, רמת גן</span></figcaption>
  </figure>
</section>

<section class="section section--paper" aria-labelledby="about-title">
  <div class="wrap">
    <p class="eyebrow"><span class="idx">01</span>המשרד</p>
    <h2 id="about-title" class="statement-text reveal">{s1} <em>{s2}</em></h2>
    <div class="intro-grid">
      <div class="intro-copy reveal">
        <p class="lead">משרד עורכי הדין נרקיס, מרקוס מעניק שירות משפטי אישי ודיסקרטי, המותאם באופן פרטני לכל לקוח – תוך שילוב ידע מעמיק, ניסיון רב שנים ובקיאות במגוון תחומי משפט.</p>
        <p>עורכי הדין שלומי נרקיס ואיריס מרקוס עוסקים בייצוג משפטי מקיף בכלל הערכאות, מבית המשפט לענייני משפחה ועד לבית המשפט העליון, והם מחבריהם של ספרים רבים בתחום דיני הירושה והעזבון.</p>
        <a class="link-arrow" href="about.html">על המשרד ועורכי הדין{icon("arrow")}</a>
      </div>
      <dl class="stats reveal">
        <div class="stat"><dt>ספרים מקצועיים פרי עטו של עו"ד נרקיס</dt><dd>20<small>+</small></dd></div>
        <div class="stat"><dt>מאמרים מקצועיים במרכז הידע</dt><dd>180<small>+</small></dd></div>
        <div class="stat"><dt>ייצוג מבית המשפט לענייני משפחה ועד לבית המשפט העליון</dt><dd class="word">כל הערכאות</dd></div>
        <div class="stat"><dt>שירותי נוטריון במשרד, ברמת גן</dt><dd class="word">נוטריון</dd></div>
      </dl>
    </div>
  </div>
</section>

<section class="section section--ivory" aria-labelledby="areas-title" id="areas">
  <div class="wrap">
    <div class="section-head section-head--split reveal">
      <p class="eyebrow"><span class="idx">02</span>תחומי עיסוק</p>
      <h2 id="areas-title" class="section-title">ירושה, צוואות ועזבונות. <em>דיני משפחה ונוטריון.</em></h2>
      <p class="lead">המשרד עוסק בדיני ירושה, צוואות ועזבונות, בדיני משפחה ובשירותי נוטריון.</p>
    </div>
    {area_rows(p)}
  </div>
</section>

<section class="section on-ink section--books" aria-labelledby="books-title">
  <div class="wrap">
    <div class="section-head section-head--split reveal">
      <p class="eyebrow"><span class="idx">03</span>ספרים</p>
      <h2 id="books-title" class="section-title">ספרים רבים בתחום, <em>פרי עטו של עו"ד נרקיס.</em></h2>
      <p class="lead">ספרים בדיני ירושה, צוואות, עזבונות ומשפחה, המשמשים עורכי דין ומשפטנים – ובראשם "הפרשנות לחוק הירושה ודיני עזבונות".</p>
    </div>
  </div>
  <div class="shelf shelf--strip" tabindex="0" role="region" aria-label="מבחר מספריו של עו&quot;ד נרקיס – ניתן לגלול לצדדים" data-strip>{books}</div>
  <div class="wrap">
    <div class="strip-ui">
      <div class="strip-bar" aria-hidden="true"><span></span></div>
      <div class="strip-btns">
        <button type="button" class="prev" data-strip-prev aria-label="הספרים הקודמים">{icon("arrow")}</button>
        <button type="button" class="next" data-strip-next aria-label="הספרים הבאים">{icon("arrow")}</button>
      </div>
      <a class="link-arrow" href="books.html">לכל הספרים{icon("arrow")}</a>
    </div>
    <figure class="foreword reveal">
      <blockquote><p>{E(C.FOREWORD)}</p></blockquote>
      <figcaption><footer>{E(C.FOREWORD_SRC)}</footer></figcaption>
    </figure>
  </div>
</section>

<section class="section section--paper" aria-labelledby="why-title">
  <div class="wrap">
    <div class="section-head section-head--split reveal">
      <p class="eyebrow"><span class="idx">04</span>הגישה שלנו</p>
      <h2 id="why-title" class="section-title">ידע מעמיק. יחס אישי. <em>נחישות.</em></h2>
      <p class="lead">גישה מקצועית המשלבת נחישות למען התוצאה המיטבית ללקוח, לצד רגישות ואחריות אישית לאורך כל הדרך.</p>
    </div>
    <div class="pillars">
      <div class="pillar reveal">{icon("book")}<h3>ידע שנכתב בספרים</h3><p>עו"ד נרקיס חיבר למעלה מעשרים ספרים מקצועיים בדיני ירושה, עזבון ומשפחה, ומרצה בפני קהלים מקצועיים.</p></div>
      <div class="pillar reveal">{icon("user")}<h3>יחס אישי ודיסקרטי</h3><p>שירות משפטי אישי ודיסקרטי, המותאם באופן פרטני לכל לקוח.</p></div>
      <div class="pillar reveal">{icon("scale")}<h3>נחישות לצד רגישות</h3><p>פעולה נחושה למען התוצאה המיטבית ללקוח, ברגישות הנדרשת בעניינים משפחתיים.</p></div>
      <div class="pillar reveal">{icon("columns")}<h3>ייצוג בכלל הערכאות</h3><p>מבית המשפט לענייני משפחה ועד לבית המשפט העליון.</p></div>
    </div>
  </div>
</section>

<section class="section section--ivory" aria-labelledby="kn-title">
  <div class="wrap">
    <div class="section-head section-head--split reveal">
      <p class="eyebrow"><span class="idx">05</span>מרכז הידע</p>
      <h2 id="kn-title" class="section-title">מאמרים <em>אחרונים</em></h2>
      <p class="lead">למעלה מ-180 מאמרים מקצועיים בדיני ירושה, צוואות, עזבונות ומשפחה – פרי כתיבתו של עו"ד נרקיס.</p>
    </div>
    <div class="cards">{latest}</div>
    <p style="margin-top:2.75rem"><a class="link-arrow" href="articles/">לכל המאמרים{icon("arrow")}</a></p>
  </div>
</section>

<section class="section section--paper" aria-labelledby="faq-title">
  <div class="wrap faq-layout">
    <div class="section-head reveal">
      <p class="eyebrow"><span class="idx">06</span>שאלות ותשובות</p>
      <h2 id="faq-title" class="section-title">שאלות <em>שחוזרות על עצמן</em></h2>
      <p><a class="link-arrow" href="faq.html">לכל השאלות והתשובות{icon("arrow")}</a></p>
    </div>
    <div class="faq reveal">{faq}</div>
  </div>
</section>

<section class="section section--ivory" aria-labelledby="contact-title">
  <div class="wrap contact-home">
    <div class="reveal">
      <p class="eyebrow"><span class="idx">07</span>צור קשר</p>
      <h2 id="contact-title" class="section-title">נשמח <em>לשמוע מכם.</em></h2>
      <p class="lead">השאירו פרטים ונחזור אליכם בהקדם, או פנו אלינו ישירות.</p>
      {contact_details(p)}
    </div>
    <div class="reveal">{contact_form(p, "cf", "השארת פרטים", "h3")}</div>
  </div>
</section>
'''
    page('index.html', '', 'משרד עורכי הדין נרקיס, מרקוס ברמת גן – עו"ד ונוטריון שלומי נרקיס. עריכת צוואות, התנגדות לצוואה, צו ירושה, ניהול עזבונות, ייפוי כוח מתמשך, דיני משפחה ושירותי נוטריון.',
         body, active='index.html', extra_head=jsonld_org('') + '\n' + intro_js, pre_body=intro)


def build_home_beige():
    """Beige version of the home page: light, centred and serif-led. Same verified content as build_home()."""
    p = ''
    latest = ''.join(article_card(p, a) for a in ARTS[:3])
    faq = ''.join(f'''<details><summary>{E(q["q"])}<span class="pm" aria-hidden="true"></span></summary><div class="answer"><p>{E(q["a"])}</p></div></details>'''
                  for q in [FAQ[0], FAQ[1], FAQ[2], FAQ[10]])
    books = ''.join(f'''<article class="book"><span class="book-author">שלומי נרקיס, עו"ד ונוטריון</span><span class="book-orn" aria-hidden="true"></span><h3>{E(b["t"])}</h3>
  <span class="book-foot"><span>{E(b.get("y", ""))}</span><span>{E(b["k"])}</span></span></article>''' for b in C.BOOKS[:10])
    s1, n = split_words('כשעומדים בפני צמתים חשובים בחיים –')
    s2, n = split_words('חשוב לדעת שאינכם לבד.', n + 1)
    intro = '''<div class="intro" aria-hidden="true">
  <div class="intro-arch"></div>
  <div class="intro-name"><span>נרקיס, מרקוס</span></div>
  <div class="intro-line"></div>
  <div class="intro-sub">משרד עורכי דין ונוטריון</div>
</div>
'''
    intro_js = ("<script>try{var m=matchMedia('(prefers-reduced-motion: reduce)').matches,s=JSON.parse(localStorage.getItem('nm-a11y')||'{}');"
                "if(!m&&!s.nomotion&&!sessionStorage.getItem('nm-intro')){sessionStorage.setItem('nm-intro','1');document.documentElement.className+=' has-intro'}}catch(e){}</script>")
    ring = 'נרקיס, מרקוס · משרד עורכי דין ונוטריון · רמת גן · '
    body = f'''
<section class="hero" aria-labelledby="hero-title">
  <div class="wrap hero-in">
    <p class="hero-kicker">משרד עורכי דין ונוטריון · רמת גן</p>
    <div class="hero-stage">
      <h1 id="hero-title" class="hero-name"><span class="hn hn--a"><span style="--i:0">שלומי</span></span> <span class="hn hn--b"><span style="--i:1">נרקיס</span></span> <span class="hero-role"><span>עורך דין ונוטריון</span></span></h1>
      <div class="arch">
        <div class="arch-frame">
          <picture>
            <source type="image/webp" srcset="assets/img/shlomi-narkis-640.webp 640w, assets/img/shlomi-narkis-1000.webp 1000w" sizes="(max-width: 760px) 72vw, 30vw">
            <img src="assets/img/shlomi-narkis-1000.jpg" srcset="assets/img/shlomi-narkis-640.jpg 640w, assets/img/shlomi-narkis-1000.jpg 1000w" sizes="(max-width: 760px) 72vw, 30vw" width="1000" height="1250" alt="עו&quot;ד ונוטריון שלומי נרקיס" fetchpriority="high">
          </picture>
        </div>
        <svg class="seal" viewBox="0 0 200 200" aria-hidden="true" focusable="false" data-spin>
          <defs><path id="seal-path" d="M100,100 m-78,0 a78,78 0 1,1 156,0 a78,78 0 1,1 -156,0"/></defs>
          <circle cx="100" cy="100" r="99" class="seal-bg"/>
          <text class="seal-text"><textPath href="#seal-path" textLength="488" lengthAdjust="spacing">{ring}</textPath></text>
          <text x="100" y="121" text-anchor="middle" class="seal-mark">נ</text>
        </svg>
      </div>
    </div>
    <p class="hero-sub"><strong>ירושה, צוואות ועזבונות ודיני משפחה.</strong> שירות משפטי אישי ודיסקרטי, מבית המשפט לענייני משפחה ועד לבית המשפט העליון.</p>
    <div class="hero-actions">
      <a class="btn" href="tel:{C.PHONE_INTL}">{icon("phone")}חיוג למשרד <span dir="ltr">{C.PHONE}</span></a>
      <a class="btn btn--ghost" href="#areas-title">תחומי העיסוק</a>
    </div>
  </div>
</section>

<section class="section section--paper home-intro" aria-labelledby="about-title">
  <div class="wrap">
    <p class="eyebrow eyebrow--center">המשרד</p>
    <h2 id="about-title" class="statement-text reveal">{s1} <em>{s2}</em></h2>
    <div class="home-intro-copy reveal">
      <p class="lead">משרד עורכי הדין נרקיס, מרקוס מעניק שירות משפטי אישי ודיסקרטי, המותאם באופן פרטני לכל לקוח – תוך שילוב ידע מעמיק, ניסיון רב שנים ובקיאות במגוון תחומי משפט.</p>
      <p>עורכי הדין שלומי נרקיס ואיריס מרקוס עוסקים בייצוג משפטי מקיף בכלל הערכאות, מבית המשפט לענייני משפחה ועד לבית המשפט העליון, והם מחבריהם של ספרים רבים בתחום דיני הירושה והעזבון.</p>
      <a class="link-arrow" href="about.html">על המשרד ועורכי הדין{icon("arrow")}</a>
    </div>
    <dl class="stats stats--row reveal">
      <div class="stat"><dt>ספרים מקצועיים פרי עטו של עו"ד נרקיס</dt><dd>20<small>+</small></dd></div>
      <div class="stat"><dt>מאמרים מקצועיים במרכז הידע</dt><dd>180<small>+</small></dd></div>
      <div class="stat"><dt>ייצוג מבית המשפט לענייני משפחה ועד לבית המשפט העליון</dt><dd class="word">כל הערכאות</dd></div>
      <div class="stat"><dt>שירותי נוטריון במשרד, ברמת גן</dt><dd class="word">נוטריון</dd></div>
    </dl>
  </div>
</section>

<section class="section section--ivory" aria-labelledby="areas-title" id="areas">
  <div class="wrap">
    <div class="section-head section-head--center reveal">
      <p class="eyebrow eyebrow--center">תחומי עיסוק</p>
      <h2 id="areas-title" class="section-title">ירושה, צוואות ועזבונות. <em>דיני משפחה ונוטריון.</em></h2>
      <p class="lead">המשרד עוסק בדיני ירושה, צוואות ועזבונות, בדיני משפחה ובשירותי נוטריון.</p>
    </div>
    {area_rows(p)}
  </div>
</section>

<section class="section section--sand section--books" aria-labelledby="books-title">
  <div class="wrap">
    <div class="section-head section-head--center reveal">
      <p class="eyebrow eyebrow--center">ספרים</p>
      <h2 id="books-title" class="section-title">ספרים רבים בתחום, <em>פרי עטו של עו"ד נרקיס.</em></h2>
      <p class="lead">ספרים בדיני ירושה, צוואות, עזבונות ומשפחה, המשמשים עורכי דין ומשפטנים – ובראשם "הפרשנות לחוק הירושה ודיני עזבונות".</p>
    </div>
  </div>
  <div class="shelf shelf--strip" tabindex="0" role="region" aria-label="מבחר מספריו של עו&quot;ד נרקיס – ניתן לגלול לצדדים" data-strip>{books}</div>
  <div class="wrap">
    <div class="strip-ui">
      <div class="strip-bar" aria-hidden="true"><span></span></div>
      <div class="strip-btns">
        <button type="button" class="prev" data-strip-prev aria-label="הספרים הקודמים">{icon("arrow")}</button>
        <button type="button" class="next" data-strip-next aria-label="הספרים הבאים">{icon("arrow")}</button>
      </div>
      <a class="link-arrow" href="books.html">לכל הספרים{icon("arrow")}</a>
    </div>
    <figure class="foreword reveal">
      <blockquote><p>{E(C.FOREWORD)}</p></blockquote>
      <figcaption><footer>{E(C.FOREWORD_SRC)}</footer></figcaption>
    </figure>
  </div>
</section>

<section class="section section--paper" aria-labelledby="why-title">
  <div class="wrap">
    <div class="section-head section-head--center reveal">
      <p class="eyebrow eyebrow--center">הגישה שלנו</p>
      <h2 id="why-title" class="section-title">ידע מעמיק. יחס אישי. <em>נחישות.</em></h2>
      <p class="lead">גישה מקצועית המשלבת נחישות למען התוצאה המיטבית ללקוח, לצד רגישות ואחריות אישית לאורך כל הדרך.</p>
    </div>
    <div class="pillars">
      <div class="pillar reveal">{icon("book")}<h3>ידע שנכתב בספרים</h3><p>עו"ד נרקיס חיבר למעלה מעשרים ספרים מקצועיים בדיני ירושה, עזבון ומשפחה, ומרצה בפני קהלים מקצועיים.</p></div>
      <div class="pillar reveal">{icon("user")}<h3>יחס אישי ודיסקרטי</h3><p>שירות משפטי אישי ודיסקרטי, המותאם באופן פרטני לכל לקוח.</p></div>
      <div class="pillar reveal">{icon("scale")}<h3>נחישות לצד רגישות</h3><p>פעולה נחושה למען התוצאה המיטבית ללקוח, ברגישות הנדרשת בעניינים משפחתיים.</p></div>
      <div class="pillar reveal">{icon("columns")}<h3>ייצוג בכלל הערכאות</h3><p>מבית המשפט לענייני משפחה ועד לבית המשפט העליון.</p></div>
    </div>
  </div>
</section>

<section class="section section--ivory" aria-labelledby="kn-title">
  <div class="wrap">
    <div class="section-head section-head--center reveal">
      <p class="eyebrow eyebrow--center">מרכז הידע</p>
      <h2 id="kn-title" class="section-title">מאמרים <em>אחרונים</em></h2>
      <p class="lead">למעלה מ-180 מאמרים מקצועיים בדיני ירושה, צוואות, עזבונות ומשפחה – פרי כתיבתו של עו"ד נרקיס.</p>
    </div>
    <div class="cards">{latest}</div>
    <p class="center-link"><a class="link-arrow" href="articles/">לכל המאמרים{icon("arrow")}</a></p>
  </div>
</section>

<section class="section section--paper" aria-labelledby="faq-title">
  <div class="wrap faq-center">
    <div class="section-head section-head--center reveal">
      <p class="eyebrow eyebrow--center">שאלות ותשובות</p>
      <h2 id="faq-title" class="section-title">שאלות <em>שחוזרות על עצמן</em></h2>
    </div>
    <div class="faq reveal">{faq}</div>
    <p class="center-link"><a class="link-arrow" href="faq.html">לכל השאלות והתשובות{icon("arrow")}</a></p>
  </div>
</section>

<section class="section section--ivory" aria-labelledby="contact-title">
  <div class="wrap">
    <div class="contact-home contact-home--panel">
      <div class="reveal">
        <p class="eyebrow">צור קשר</p>
        <h2 id="contact-title" class="section-title">נשמח <em>לשמוע מכם.</em></h2>
        <p class="lead">השאירו פרטים ונחזור אליכם בהקדם, או פנו אלינו ישירות.</p>
        {contact_details(p)}
      </div>
      <div class="reveal">{contact_form(p, "cf", "השארת פרטים", "h3")}</div>
    </div>
  </div>
</section>
'''
    page('index.html', '', 'משרד עורכי הדין נרקיס, מרקוס ברמת גן – עו"ד ונוטריון שלומי נרקיס. עריכת צוואות, התנגדות לצוואה, צו ירושה, ניהול עזבונות, ייפוי כוח מתמשך, דיני משפחה ושירותי נוטריון.',
         body, active='index.html', extra_head=jsonld_org('') + '\n' + intro_js, pre_body=intro)


def contact_details(p):
    def row(ic, label, val):
        return f'<li>{icon(ic)}<div><span class="cd-label">{label}</span><span class="cd-val">{val}</span></div></li>'
    return ('<ul class="contact-details">' +
            row('pin', 'כתובת המשרד', E(C.ADDRESS)) +
            row('phone', 'טלפון', f'<a href="tel:{C.PHONE_INTL}" dir="ltr">{C.PHONE}</a>') +
            row('mobile', 'נייד', f'<a href="tel:{C.MOBILE_INTL}" dir="ltr">{C.MOBILE}</a>') +
            row('fax', 'פקס', f'<span dir="ltr">{C.FAX}</span>') +
            row('mail', 'דואר אלקטרוני', f'<a href="mailto:{C.EMAIL}">{C.EMAIL}</a>') + '</ul>')


def render_blocks(blocks):
    out = ''
    for kind, val in blocks:
        if kind == 'h2':
            out += f'<h2>{E(val)}</h2>'
        elif kind == 'p':
            out += f'<p>{E(val)}</p>'
        elif kind == 'ul':
            out += '<ul class="check-list">' + ''.join(f'<li>{E(x)}</li>' for x in val) + '</ul>'
        elif kind == 'dl':
            out += '<dl class="defs">' + ''.join(f'<dt><strong>{E(t)}</strong></dt><dd>{E(d)}</dd>' for t, d in val) + '</dl>'
    return out


def area_nav(p, current):
    items = ''.join(f'<li><a href="{p}{a.get("href", a["slug"] + ".html")}"' + (' aria-current="page"' if a['slug'] == current else '') +
                    f'>{E(a["nav"])}</a></li>' for a in C.AREAS)
    return f'<nav class="aside-nav" aria-labelledby="an-{current}"><h2 id="an-{current}">כל תחומי העיסוק</h2><ul>{items}</ul></nav>'


def build_areas():
    p = ''
    for a in C.AREAS:
        if a.get('href'):
            continue
        rel = ''.join(article_link(p, i) for i in a['related'] if i in ART_BY_ID)
        rel_html = f'<h2>מאמרים בנושא</h2><ul>{rel}</ul>' if rel else ''
        body = page_hero(p, [('תחומי עיסוק', 'practice.html'), (a['title'], None)], E(a['title']), E(a['lead']), 'תחומי עיסוק') + f'''
<section class="section section--paper">
  <div class="wrap content-grid">
    <div class="prose">
      {render_blocks(a["body"])}
      {rel_html}
      <p class="note">{E(C.DISCLAIMER)}</p>
    </div>
    <aside class="aside" aria-label="מידע נוסף">{aside_contact(p)}{area_nav(p, a["slug"])}</aside>
  </div>
</section>'''
        page(a['slug'] + '.html', a['title'], a['short'], body, active='practice.html')

    # overview
    body = page_hero(p, [('תחומי עיסוק', None)], 'תחומי עיסוק', 'דיני ירושה, צוואות ועזבונות, דיני משפחה ושירותי נוטריון – שירות משפטי אישי ודיסקרטי, בכלל הערכאות.', 'המשרד') + f'''
<section class="section section--ivory"><div class="wrap">{area_rows(p, "h2")}</div></section>'''
    page('practice.html', 'תחומי עיסוק', 'תחומי העיסוק של משרד עורכי הדין נרקיס, מרקוס: עריכת צוואות, צו ירושה וצו קיום צוואה, התנגדות לצוואה, הגנה על צוואה, ניהול עזבונות, גישור, ייפוי כוח מתמשך, דיני משפחה ונוטריון.',
         body, active='practice.html')


def build_notary():
    p = ''
    body = page_hero(p, [('שירותי נוטריון', None)], 'שירותי נוטריון', 'עו"ד שלומי נרקיס משמש גם כנוטריון. המשרד מעניק שירותי נוטריון במגוון נושאים, ובהם עריכת צוואה נוטריונית, אישור הסכם ממון ואישור נוטריוני על ייפוי כוח.', 'נוטריון') + f'''
<section class="section section--paper">
  <div class="wrap content-grid">
    <div class="prose">
      <h2>השירותים במשרד</h2>
      <ul class="check-list">
        <li><strong>עריכת צוואה נוטריונית</strong> – צוואה הנעשית בפני נוטריון, כצוואה בפני רשות, ומהווה ראיה חזקה לרצונו של המצווה.</li>
        <li><strong>אישור הסכם ממון</strong> – אישור הסכם ממון הנערך לפני הנישואין בין בני זוג.</li>
        <li><strong>אישור נוטריוני על ייפוי כוח</strong> – הנוטריון מזהה את מייפה הכוח ומאשר זאת בחותמו; ביטולו של ייפוי כוח נוטריוני נעשה בכתב ובפני נוטריון.</li>
        <li><strong>אימות חתימה, אישור העתק נאמן למקור ותרגום נוטריוני</strong> – בהתאם לסמכויות הנוטריון לפי חוק הנוטריונים.</li>
      </ul>
      <h2>סמכויות הנוטריון – בקצרה</h2>
      <p>נוטריון הוא עורך דין בעל ותק של עשר שנים לפחות בעריכת דין בישראל, שקיבל רישיון לשמש כנוטריון מטעם משרד המשפטים. חותמו של הנוטריון משמש אישור מוכר לאמיתותם של מסמכים ותעודות, בישראל ובחו"ל.</p>
      <p>בין סמכויותיו: אישור חתימה על מסמך; אישור כי אדם מסוים נמצא בחיים; אישור קבלת תצהיר והצהרה; אישור נכונות העתק מסמך; עריכת צוואה בפני רשות; אישור תרגום; ואישור הסכם ממון שנחתם בין בני זוג לפני הנישואין.</p>
      <h2>צוואה נוטריונית</h2>
      <p>לצורך עשיית צוואה, דין נוטריון כדין שופט (סעיף 22 לחוק הירושה). תקנות הנוטריונים מחייבות את הנוטריון לברר כי הניצב בפניו כשיר לעשות את הפעולה, פועל מרצונו החופשי ומבין את משמעותה – ובמקרים מסוימים, כגון מצווה המאושפז בבית חולים, להצטייד בתעודה רפואית עדכנית. הנוטריון מוסר את מקור הצוואה לידי המצווה, ואם סירב לקבלה – מפקידה אצל הרשם לענייני ירושה.</p>
      <h2>ספר בנושא</h2>
      <p>בחודש ינואר 2015 ראה אור ספרו של עו"ד שלומי נרקיס <strong>"הנוטריונים (דין, הלכה ומעשה)"</strong> – ניתוח חוק הנוטריונים על-פי סעיפיו, לצד הפסיקה ודברי המלומדים.</p>
      <h2>מאמרים בנושא</h2>
      <ul>{article_link(p, 119)}{article_link(p, 169)}{article_link(p, 214)}</ul>
      <p class="note">אגרות השירותים הנוטריוניים נקבעות בתקנות הנוטריונים (שכר שירותים). {E(C.DISCLAIMER)}</p>
    </div>
    <aside class="aside" aria-label="מידע נוסף">{aside_contact(p, "שירותי נוטריון במשרד")}{area_nav(p, "notary")}</aside>
  </div>
</section>'''
    page('notary.html', 'שירותי נוטריון ברמת גן', 'שירותי נוטריון ברמת גן – עו"ד ונוטריון שלומי נרקיס: צוואה נוטריונית, אישור הסכם ממון, אישור ייפוי כוח, אימות חתימה ותרגום נוטריוני.',
         body, active='notary.html')


def build_about():
    p = ''
    atts = ''
    for at in C.ATTORNEYS:
        pts = ''.join(f'<li>{E(x)}</li>' for x in at['points'])
        bio = ''.join(f'<p>{E(x)}</p>' for x in at['bio'])
        atts += f'''<article class="attorney reveal"><p class="attorney-role">{E(at["role"])}</p><h3>{E(at["name"])}</h3>{bio}<ul>{pts}</ul></article>'''
    lect = ''.join(f'<li><span>{E(t)}</span><span>{d} · {E(w)}</span></li>' for d, t, w in C.LECTURES)
    body = page_hero(p, [('המשרד ועורכי הדין', None)], 'שילוב של ידע, ניסיון ויחס אישי',
                     'משרד עורכי הדין נרקיס, מרקוס מעניק שירות משפטי אישי ודיסקרטי בדיני ירושה, צוואות ועזבונות ובדיני משפחה, ושירותי נוטריון.', 'המשרד') + f'''
<section class="section section--paper">
  <div class="wrap about-split">
    <div class="reveal about-photo">
      <figure class="portrait">
        <div class="portrait-frame"><picture>
          <source type="image/webp" srcset="assets/img/shlomi-narkis-640.webp 640w, assets/img/shlomi-narkis-1000.webp 1000w" sizes="400px">
          <img src="assets/img/shlomi-narkis-640.jpg" width="640" height="800" alt="עו&quot;ד שלומי נרקיס" loading="lazy"></picture></div>
      </figure>
    </div>
    <div class="prose reveal">
      <p class="eyebrow">אודות המשרד</p>
      <h2>ייצוג מקיף, בכלל הערכאות</h2>
      <p>עורכי הדין שלומי נרקיס ואיריס מרקוס עוסקים בייצוג משפטי מקיף ומקצועי בכלל הערכאות, מבית המשפט לענייני משפחה ועד לבית המשפט העליון. המשרד מעניק שירות משפטי אישי ודיסקרטי, המותאם באופן פרטני לכל לקוח, תוך שילוב ידע מעמיק, ניסיון רב שנים ובקיאות במגוון תחומי משפט.</p>
      <p>עורכי הדין נרקיס ומרקוס תרמו רבות לשיח המשפטי בישראל באמצעות כתיבה ענפה, והם מחבריהם של ספרים רבים בתחום דיני הירושה והעזבון.</p>
      <p>המשרד חרט על דגלו גישה מקצועית המשלבת בין נחישות להשגת התוצאה המיטבית ללקוח, לבין רגישות ואחריות אישית ללוות את הלקוח לאורך כל הדרך.</p>
    </div>
  </div>
</section>
<section class="section section--ivory" aria-labelledby="team-title">
  <div class="wrap">
    <div class="section-head reveal"><p class="eyebrow">עורכי הדין</p><h2 id="team-title" class="section-title">עורכי הדין במשרד</h2></div>
    <div class="attorneys">{atts}</div>
  </div>
</section>
<section class="section section--paper" id="lectures" aria-labelledby="lec-title">
  <div class="wrap content-grid">
    <div class="prose">
      <h2 id="lec-title">הרצאות</h2>
      <p>עו"ד שלומי נרקיס מרצה בנושאי ירושה ועזבון בפני קהלים מקצועיים. בין ההרצאות שהתקיימו:</p>
      <ul class="access-list">{lect}</ul>
      <h2>סרטונים</h2>
      <p>סרטוני הסבר קצרים בנושאי צוואות וירושה זמינים <a href="videos.html">בעמוד הסרטונים</a> ובערוץ היוטיוב של עו"ד נרקיס.</p>
    </div>
    <aside class="aside" aria-label="קישורים">{aside_contact(p)}</aside>
  </div>
</section>'''
    page('about.html', 'המשרד ועורכי הדין', 'משרד עורכי הדין נרקיס, מרקוס – עו"ד ונוטריון שלומי נרקיס ועו"ד איריס מרקוס. ייצוג בכלל הערכאות בדיני ירושה, צוואות, עזבונות ומשפחה.',
         body, active='about.html')


def build_books():
    p = ''
    shelf = ''
    for b in C.BOOKS:
        shelf += f'''<article class="book reveal"><span class="book-author">שלומי נרקיס, עו"ד ונוטריון</span><span class="book-orn" aria-hidden="true"></span><h2>{E(b["t"])}</h2>
  <span class="book-foot"><span>{E(b.get("y", ""))}</span><span>{E(b["k"])}</span></span></article>'''
    detailed = ''.join(f'<h3>{E(b["t"])}</h3><p>{E(b["d"])}</p>' for b in C.BOOKS if b.get('d'))
    body = page_hero(p, [('ספרים', None)], 'ספרים פרי עטו של עו"ד שלומי נרקיס',
                     f'{len(C.BOOKS)} ספרים מקצועיים בדיני ירושה, צוואות, עזבונות, משפחה ונוטריונים – כל אחד מהם נכתב מתוך ניסיון מעשי, במטרה להעניק לקורא את הכלים המשפטיים והידע הנדרשים.', 'ספרים') + f'''
<section class="section on-ink" aria-label="רשימת הספרים">
  <div class="wrap">
    <div class="shelf">{shelf}</div>
    <figure class="foreword reveal">
      <blockquote><p>{E(C.FOREWORD)}</p></blockquote>
      <figcaption><footer>{E(C.FOREWORD_SRC)}</footer></figcaption>
    </figure>
  </div>
</section>
<section class="section section--paper">
  <div class="wrap content-grid">
    <div class="prose">
      <h2>על חלק מהספרים</h2>
      {detailed}
      <p class="note">לרכישת הספרים: <a href="https://www.ozar-law.co.il/index2.php?id=30001&amp;lang=HEB&amp;shop=1&amp;shop_catId=883" rel="noopener">חנות הספרים של "אוצר המשפט"</a> (אתר חיצוני).</p>
    </div>
    <aside class="aside" aria-label="יצירת קשר">{aside_contact(p)}</aside>
  </div>
</section>'''
    page('books.html', 'ספרים', 'ספריו של עו"ד ונוטריון שלומי נרקיס בדיני ירושה, צוואות, עזבונות ומשפחה, ובהם "הפרשנות לחוק הירושה ודיני עזבונות".',
         body, active='books.html')


def build_articles():
    p = '../'
    # article pages
    for a in ARTS:
        raw = open(os.path.join(ROOT, f'data/raw/{a["id"]}.html'), encoding='utf-8', errors='replace').read()
        body_html, toc = clean_article(raw, ART_IDS, prefix=p)
        a['excerpt'] = excerpt(body_html)
        a['_body'] = body_html
        a['_toc'] = toc
    for a in ARTS:
        toc_html = ''
        if len(a['_toc']) >= 3:
            toc_html = '<nav class="toc" aria-labelledby="toc-t"><h2 id="toc-t">תוכן העניינים</h2><ol>' + \
                       ''.join(f'<li><a href="{h}">{E(t)}</a></li>' for h, t in a['_toc']) + '</ol></nav>'
        same = [x for x in ARTS if x['cat'] == a['cat'] and x['id'] != a['id']][:6]
        rel = ''.join(f'<li><a href="{x["id"]}.html">{E(x["title"])}</a></li>' for x in same)
        cat = C.CAT_NAMES[a['cat']]
        meta = f'''<div class="article-meta"><span>{icon("user")}שלומי נרקיס, עו"ד ונוטריון</span><span>{icon("calendar")}<time datetime="{iso(a["date"])}">{a["date"]}</time></span><span>{icon("tag")}<a href="./?cat={C.CAT_SLUGS[a["cat"]]}" style="color:inherit">{cat}</a></span></div>'''
        ld = {"@context": "https://schema.org", "@type": "Article", "headline": a['title'][:110], "inLanguage": "he",
              "datePublished": iso(a['date']), "author": {"@type": "Person", "name": "שלומי נרקיס"},
              "publisher": {"@type": "Organization", "name": C.FIRM}, "mainEntityOfPage": f'{C.BASE_URL}/articles/{a["id"]}.html'}
        body = page_hero(p, [('מרכז הידע', 'articles/'), (cat, f'articles/?cat={C.CAT_SLUGS[a["cat"]]}'), (a['title'] if len(a['title']) < 60 else a['title'][:57] + '…', None)],
                         E(a['title']), '', 'מאמר', meta) + f'''
<section class="section section--paper">
  <div class="wrap content-grid">
    <article class="prose" aria-labelledby="art-title">
      <h2 id="art-title" class="visually-hidden">{E(a["title"])}</h2>
      {toc_html}
      {a["_body"]}
      <div class="article-tools">
        <button type="button" data-print>{icon("print")}<span>הדפסת המאמר</span></button>
        <button type="button" data-share>{icon("share")}<span>שיתוף</span></button>
      </div>
      <p class="disclaimer">{E(C.DISCLAIMER)}</p>
    </article>
    <aside class="aside" aria-label="מידע נוסף">{aside_contact(p)}
      <nav class="aside-nav" aria-labelledby="rel-t"><h2 id="rel-t">מאמרים נוספים – {cat}</h2><ul>{rel}</ul></nav>
    </aside>
  </div>
</section>'''
        page(f'articles/{a["id"]}.html', a['title'], a['excerpt'] or a['title'], body, active='articles/', og_type='article',
             extra_head='<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>')

    # index
    counts = {k: sum(1 for a in ARTS if a['cat'] == k) for k in C.CAT_NAMES}
    chips = f'<button type="button" class="chip" data-filter="all" aria-pressed="true">הכול<span class="count">({len(ARTS)})</span></button>' + \
            ''.join(f'<button type="button" class="chip" data-filter="{C.CAT_SLUGS[k]}" aria-pressed="false">{v}<span class="count">({counts[k]})</span></button>'
                    for k, v in C.CAT_NAMES.items())
    items = ''.join(f'''<li data-cat="{C.CAT_SLUGS[a["cat"]]}"><a href="{a["id"]}.html"><time datetime="{iso(a["date"])}">{a["date"]}</time><span class="t">{E(a["title"])}</span><span class="c">{C.CAT_NAMES[a["cat"]]}</span></a></li>'''
                    for a in ARTS)
    hub = f'''<div class="pillars" style="margin-top:2.5rem">
      <a class="pillar" href="../rulings.html" style="text-decoration:none">{icon("columns")}<h2 style="font-size:1.35rem">פסיקה</h2><p>{len(RULINGS)} פסקי דין והחלטות נבחרים בירושה ובמשפחה.</p></a>
      <a class="pillar" href="../faq.html" style="text-decoration:none">{icon("help")}<h2 style="font-size:1.35rem">שאלות ותשובות</h2><p>{len(FAQ)} שאלות נפוצות בענייני ירושה וצוואות.</p></a>
      <a class="pillar" href="../videos.html" style="text-decoration:none">{icon("play")}<h2 style="font-size:1.35rem">סרטונים</h2><p>סרטוני הסבר קצרים בנושאי צוואות וירושה.</p></a>
      <a class="pillar" href="#legislation" style="text-decoration:none">{icon("book")}<h2 style="font-size:1.35rem">חקיקה</h2><p>קישורים לנוסח החוקים והתקנות המרכזיים.</p></a>
    </div>'''
    leg = ''.join(f'<li><a href="{u}" rel="noopener">{E(t)}</a></li>' for t, u in C.LEGISLATION)
    body = page_hero(p, [('מרכז הידע', None)], 'מרכז הידע',
                     f'{len(ARTS)} מאמרים מקצועיים בדיני ירושה, צוואות, עזבונות ומשפחה – פרי כתיבתו של עו"ד שלומי נרקיס.', 'מאמרים ומידע', hub) + f'''
<section class="section section--paper">
  <div class="wrap">
    <div class="filters">
      <div class="chips" role="group" aria-label="סינון לפי תחום">{chips}</div>
      <form class="search" role="search" onsubmit="return false"><label for="article-search">חיפוש מאמר</label><input id="article-search" type="search" placeholder="לדוגמה: צוואה הדדית" autocomplete="off"></form>
    </div>
    <p class="results-status" id="results-status" role="status" aria-live="polite">{len(ARTS)} מאמרים</p>
    <ul class="article-list" data-articles>{items}</ul>
    <p class="empty" id="no-results" hidden>לא נמצאו מאמרים מתאימים. נסו מילת חיפוש אחרת, או <a href="../contact.html">פנו אלינו</a>.</p>
  </div>
</section>
<section class="section--tight section--ivory" id="legislation" aria-labelledby="leg-t">
  <div class="wrap prose"><h2 id="leg-t">חקיקה</h2><p>נוסח החוקים והתקנות המרכזיים בתחום (באתר ויקיטקסט, מאגר החקיקה הפתוח):</p><ul>{leg}</ul></div>
</section>'''
    page('articles/index.html', 'מרכז הידע – מאמרים', 'מאמרים מקצועיים בדיני ירושה, צוואות, עזבונות, ייפוי כוח מתמשך ודיני משפחה מאת עו"ד שלומי נרקיס.',
         body, active='articles/')


def build_rulings():
    p = ''
    secs = ''
    for n, (key, label) in enumerate(C.RULING_SECTIONS, 1):
        lis = ''
        for r in [x for x in RULINGS if x['sec'] == key]:
            pdf = re.sub(r'^https?://(www\.)?advlaw\.net/narkis/', 'https://narkis.advlaw.net/', r['pdf']).replace('http://', 'https://')
            d = r.get('date', '')
            lis += f'''<li><p>{E(r["title"])}</p><span class="r-meta">{f"<span>{d}</span>" if d else ""}<a href="{E(pdf)}" rel="noopener">לפסק הדין <span class="visually-hidden">({E(r["title"][:40])}…)</span>(PDF)</a></span></li>'''
        secs += f'<h2 id="r-{n}">{E(label)}</h2><ol class="rulings">{lis}</ol>'
    body = page_hero(p, [('מרכז הידע', 'articles/'), ('פסיקה', None)], 'פסיקה נבחרת',
                     'פסקי דין והחלטות נבחרים בענייני ירושה, עזבון ומשפחה, בצירוף תקציר קצר.', 'מרכז הידע') + f'''
<section class="section section--paper">
  <div class="wrap content-grid">
    <div class="prose" style="max-width:none">{secs}
      <p class="note">פסקי הדין מוצגים כפי שפורסמו. חלק ממסמכי ה-PDF הם מסמכים סרוקים שאינם נגישים במלואם; ניתן לקבל נוסח נגיש בפנייה למשרד. {E(C.DISCLAIMER)}</p>
    </div>
    <aside class="aside" aria-label="מידע נוסף">{aside_contact(p)}</aside>
  </div>
</section>'''
    page('rulings.html', 'פסיקה נבחרת', 'פסקי דין והחלטות נבחרים בענייני ירושה, עזבון, משפחה ולשון הרע בתוך המשפחה.', body, active='articles/')


def build_faq():
    p = ''
    items = ''.join(f'''<details><summary>{E(q["q"])}<span class="pm" aria-hidden="true"></span></summary><div class="answer"><p>{E(q["a"])}</p></div></details>''' for q in FAQ)
    ld = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": [
        {"@type": "Question", "name": q['q'], "acceptedAnswer": {"@type": "Answer", "text": q['a']}} for q in FAQ]}
    body = page_hero(p, [('מרכז הידע', 'articles/'), ('שאלות ותשובות', None)], 'שאלות ותשובות בענייני ירושה',
                     'תשובות לשאלות נפוצות בענייני צוואות, צוואות הדדיות, התנגדות לצוואה ועזבונות.', 'מרכז הידע') + f'''
<section class="section section--paper">
  <div class="wrap content-grid">
    <div><div class="faq">{items}</div><p class="disclaimer">{E(C.DISCLAIMER)}</p></div>
    <aside class="aside" aria-label="מידע נוסף">{aside_contact(p, "יש לכם שאלה אחרת?")}</aside>
  </div>
</section>'''
    page('faq.html', 'שאלות ותשובות בענייני ירושה', 'שאלות ותשובות בענייני ירושה, צוואות, צוואה הדדית, התנגדות לצוואה ועזבון – עו"ד שלומי נרקיס.',
         body, active='articles/', extra_head='<script type="application/ld+json">' + json.dumps(ld, ensure_ascii=False) + '</script>')


def build_videos():
    p = ''
    cards = ''
    for i, (v, (t, d)) in enumerate(zip(VIDEOS, C.VIDEO_TITLES), 1):
        dur = int(round(v.get('duration') or 0))
        mm, ss = divmod(dur, 60)
        cards += f'''<article class="card reveal" aria-labelledby="v{i}-t">
  <div class="video-box" style="position:relative;aspect-ratio:16/9;background:var(--ink);border:1px solid var(--ink-line);display:grid;place-items:center">
    <video controls preload="none" playsinline style="width:100%;height:100%;background:#000" aria-labelledby="v{i}-t"><source src="{E(v["https"])}" type="video/mp4">
      <a href="{E(v["https"])}">צפייה בסרטון</a></video>
  </div>
  <span class="card-meta"><span class="tag">סרטון</span><span>{mm}:{ss:02d} דקות</span></span>
  <h2 id="v{i}-t" style="font-size:1.3rem;margin:0">{E(t)}</h2>
  <p>{E(d)}</p>
</article>'''
    body = page_hero(p, [('מרכז הידע', 'articles/'), ('סרטונים', None)], 'סרטונים',
                     'סרטוני הסבר קצרים בנושאי צוואות וירושה.', 'מרכז הידע') + f'''
<section class="section section--ivory">
  <div class="wrap">
    <div class="cards">{cards}</div>
    <p class="disclaimer">תמלול של הסרטונים ניתן לקבל בפנייה למשרד. סרטונים נוספים זמינים <a href="{C.YOUTUBE}" rel="noopener">בערוץ היוטיוב</a>. {E(C.DISCLAIMER)}</p>
  </div>
</section>'''
    page('videos.html', 'סרטונים', 'סרטוני הסבר בנושאי צוואות וירושה – עו"ד שלומי נרקיס.', body, active='articles/')


def build_contact():
    p = ''
    body = page_hero(p, [('צור קשר', None)], 'צור קשר',
                     'מעוניינים לערוך צוואה, להגיש התנגדות לצו ירושה או לצו קיום צוואה, או להתייעץ בכל עניין אחר הקשור לירושה ולמשפחה? השאירו פרטים ונחזור אליכם בהקדם.', 'נשמח לעמוד לרשותכם') + f'''
<section class="section section--paper">
  <div class="wrap contact-grid">
    <div>
      <h2 class="section-title" style="font-size:2rem">פרטי המשרד</h2>
      {contact_details(p)}
      <div class="nav-links">
        <a class="btn btn--ghost" href="{C.WAZE}" rel="noopener">{icon("nav")}ניווט ב-Waze</a>
        <a class="btn btn--ghost" href="{C.MAPS}" rel="noopener">{icon("pin")}פתיחה במפות Google</a>
      </div>
    </div>
    {contact_form(p, "cp", "השארת פרטים")}
  </div>
</section>
<section class="section section--paper" aria-labelledby="arrive-t">
  <div class="wrap">
    <div class="location">
      <div>
        <p class="eyebrow">הגעה למשרד</p>
        <h2 id="arrive-t" style="font-size:2rem">בית הלפיד, רמת גן</h2>
        <p>{E(C.ADDRESS)}. פגישות במשרד מתקיימות בתיאום מראש.</p>
        <h3 style="font-size:1.2rem;margin-top:1.6rem">נגישות המשרד</h3>
        <ul class="access-list">
          <li><span>חניית נכים בצמוד לכניסה לבניין</span><b>יש</b></li>
          <li><span>גישה נגישה לכיסא גלגלים</span><b>יש</b></li>
          <li><span>מעליות</span><b>יש</b></li>
          <li><span>שירותי נכים</span><b>אין</b></li>
        </ul>
      </div>
      <div class="map-art" aria-hidden="true">
        <svg viewBox="0 0 400 300" preserveAspectRatio="xMidYMid slice">
          <defs><pattern id="g" width="24" height="24" patternUnits="userSpaceOnUse"><path d="M24 0H0v24" fill="none" style="stroke:var(--map-grid,rgba(243,239,231,.06))"/></pattern></defs>
          <rect width="400" height="300" fill="url(#g)"/>
          <path d="M-10 210 C 90 180, 170 200, 230 150 S 360 80, 420 70" style="stroke:var(--map-road,rgba(201,164,106,.55))" stroke-width="10" fill="none"/>
          <path d="M60 -10 L 140 310" style="stroke:var(--map-street,rgba(243,239,231,.12))" stroke-width="5"/>
          <path d="M300 -10 L 250 310" style="stroke:var(--map-street,rgba(243,239,231,.12))" stroke-width="5"/>
          <circle cx="232" cy="150" r="34" style="fill:var(--map-halo,rgba(201,164,106,.14))"/><circle cx="232" cy="150" r="9" style="fill:var(--map-pin,#C9A46A)"/>
          <text x="232" y="112" text-anchor="middle" style="fill:var(--map-label,#F3EFE7);font-family:var(--sans)" font-size="15" font-weight="500">דרך בן גוריון 34</text>
        </svg>
      </div>
    </div>
  </div>
</section>'''
    page('contact.html', 'צור קשר', f'צרו קשר עם משרד עורכי הדין נרקיס, מרקוס: {C.ADDRESS}. טלפון {C.PHONE}, נייד {C.MOBILE}.', body, active='contact.html')


def legal_page(path, title, lead, sections, crumbs_label):
    p = ''
    toc = ''.join(f'<li><a href="#s{i}">{E(h)}</a></li>' for i, (h, _) in enumerate(sections, 1))
    secs = ''.join(f'<h2 id="s{i}">{E(h)}</h2>{b}' for i, (h, b) in enumerate(sections, 1))
    body = page_hero(p, [(crumbs_label, None)], title, lead) + f'''
<section class="section section--paper">
  <div class="wrap content-grid">
    <div class="prose">
      <nav class="toc" aria-labelledby="ltoc"><h2 id="ltoc">בעמוד זה</h2><ol>{toc}</ol></nav>
      {secs}
    </div>
    <aside class="aside" aria-label="מידע נוסף">{aside_contact(p, "שאלות בנושא?")}</aside>
  </div>
</section>'''
    page(path, title, lead, body)


def build_legal():
    contact_block = f'''<ul><li>בטלפון: <a href="tel:{C.PHONE_INTL}" dir="ltr">{C.PHONE}</a></li><li>בדואר אלקטרוני: <a href="mailto:{C.EMAIL}">{C.EMAIL}</a></li><li>בדואר: {E(C.ADDRESS)}</li></ul>'''
    # ---------- accessibility statement
    legal_page('accessibility.html', 'הצהרת נגישות',
               f'משרד עורכי הדין נרקיס, מרקוס רואה חשיבות רבה במתן שירות שוויוני לכלל הציבור, ובכלל זה לאנשים עם מוגבלות. עודכן לאחרונה: {C.UPDATED}.', [
        ('מחויבות לנגישות', '<p>אנו פועלים כדי שאתר זה יהיה נגיש, ידידותי ונוח לשימוש עבור כלל המשתמשים, ובהם אנשים עם מוגבלויות מוטוריות, לקויות ראייה ועיוורון, עיוורון צבעים, לקויות שמיעה, לקויות קוגניטיביות, וכן אזרחים ותיקים.</p>'),
        ('רמת הנגישות באתר', '<p>האתר תוכנן ונבנה כך שיעמוד בדרישות תקנות שוויון זכויות לאנשים עם מוגבלות (התאמות נגישות לשירות), התשע"ג-2013, ובדרישות התקן הישראלי ת"י 5568 – "קווים מנחים לנגישות תכנים באינטרנט" – ברמה AA. התקן מבוסס על הנחיות WCAG 2.0 של ארגון W3C; בבניית האתר יושמו, במידת האפשר, גם המלצות WCAG 2.1 ו-2.2.</p><p>האתר מיועד לגרסאות העדכניות של הדפדפנים הנפוצים (Chrome, Firefox, Safari ו-Edge), בתצוגת מחשב ובתצוגת טלפון נייד, ונבנה בקוד תקני התומך בשימוש בתוכנות הקראת מסך. האתר נבדק באמצעות כלי בדיקה אוטומטיים (axe-core) ובבדיקות ידניות של ניווט במקלדת.</p>'),
        ('התאמות הנגישות שבוצעו באתר', '<ul class="check-list"><li>מבנה סמנטי וכותרות היררכיות (H1, H2, H3) בכל העמודים, ואזורי ניווט מוגדרים (כותרת, ניווט, תוכן ראשי, כותרת תחתונה).</li><li>קישור "דילוג לתוכן העמוד" בראש כל עמוד.</li><li>ניווט מלא באמצעות המקלדת (Tab, Shift+Tab, Enter, רווח ו-Esc לסגירת תפריטים וחלונות), עם סימון פוקוס בולט.</li><li>ניגודיות צבעים העומדת ביחס של 4.5:1 לפחות לטקסט רגיל.</li><li>טקסט חלופי לתמונות בעלות משמעות; רכיבים דקורטיביים מוסתרים מטכנולוגיות מסייעות.</li><li>טפסים עם תוויות מפורשות, סימון שדות חובה, והודעות שגיאה ברורות המוקראות על-ידי קוראי מסך.</li><li>תמיכה בהגדלת טקסט עד 200% ללא אובדן תוכן, ותצוגה מותאמת למסכים בכל הגדלים.</li><li>כיבוד הגדרת המערכת "הפחתת תנועה" – אנימציות מבוטלות אוטומטית למי שבחר בכך.</li><li>שפת העמודים מוגדרת (עברית, מימין לשמאל), וכותרת ייחודית לכל עמוד.</li><li>האתר אינו כולל תוכן מהבהב, חלונות קופצים או השמעת קול אוטומטית.</li></ul>'),
        ('תפריט הנגישות', '<p>בפינת המסך מוצב כפתור "תפריט נגישות", המאפשר: הגדלה והקטנה של הטקסט, ניגודיות גבוהה, תצוגה בגווני אפור, הדגשת קישורים, מעבר לגופן קריא, הגדלת ריווח הטקסט, סימון כותרות, סמן עכבר מוגדל ועצירת אנימציות. ההגדרות נשמרות בדפדפן שלכם בלבד, וניתן לאפס אותן בכל עת.</p><p>חשוב לציין: נגישות האתר אינה תלויה בתפריט זה – האתר עצמו נבנה כנגיש, והתפריט מהווה כלי עזר נוסף.</p>'),
        ('סייגים לנגישות', '<p>למרות מאמצינו להנגיש את כלל הדפים והרכיבים באתר, ייתכן שיתגלו חלקים שטרם הונגשו במלואם. בין היתר:</p><ul><li>מסמכי PDF של פסקי דין (בעמוד "פסיקה") הם מסמכים סרוקים שהתקבלו מצדדים שלישיים, ואינם נגישים במלואם. ניתן לקבל נוסח נגיש בפנייה לרכז הנגישות.</li><li>סרטוני ההסבר שבעמוד "סרטונים" אינם כוללים עדיין כתוביות מלאות. אנו פועלים להוסיף כתוביות, ובינתיים ניתן לקבל תמלול בפנייה לרכז הנגישות.</li><li>מאמרים ותיקים שהועברו מהאתר הקודם עשויים לכלול עיצוב טקסט שאינו מיטבי; אנו ממשיכים לשפר אותם.</li><li>קישורים לאתרים חיצוניים (כגון מאגרי חקיקה ורשתות חברתיות) – נגישותם באחריות מפעיליהם.</li></ul>'),
        ('נגישות המשרד', f'<p>המשרד ממוקם ב{E(C.ADDRESS)}.</p><ul class="access-list"><li><span>חניית נכים בצמוד לכניסה לבניין</span><b>יש</b></li><li><span>גישה נגישה לכיסא גלגלים</span><b>יש</b></li><li><span>מעליות</span><b>יש</b></li><li><span>שירותי נכים</span><b>אין</b></li></ul><p>לקבלת שירות בהתאמה אישית (לדוגמה, פגישה בסיוע מלווה או התאמת מסמכים), אנא פנו אלינו מראש ונשמח לסייע.</p>'),
        ('פניות בנושא נגישות', f'<p>נתקלתם בבעיית נגישות באתר או במשרד? נשמח לקבל הערות ובקשות. רכז הנגישות: <strong>עו"ד שלומי נרקיס</strong>.</p>{contact_block}<p>כדי שנוכל לטפל בפנייה בצורה הטובה ביותר, מומלץ לפרט: תיאור הבעיה, הפעולה שניסיתם לבצע, קישור לעמוד, סוג הדפדפן וגרסתו, מערכת ההפעלה, וסוג הטכנולוגיה המסייעת (אם נעשה בה שימוש). נשתדל להשיב לפניות בתוך זמן סביר.</p>'),
        ('עדכון ההצהרה', f'<p>הצהרת נגישות זו עודכנה לאחרונה בתאריך {C.UPDATED}.</p>'),
    ], 'הצהרת נגישות')

    # ---------- privacy policy
    legal_page('privacy.html', 'מדיניות פרטיות',
               f'מדיניות זו מפרטת כיצד משרד עורכי הדין נרקיס, מרקוס אוסף, משתמש ושומר מידע אישי באתר, בהתאם לחוק הגנת הפרטיות, התשמ"א-1981 ותקנותיו, לרבות תיקון מס׳ 13 לחוק. עודכנה לאחרונה: {C.UPDATED}.', [
        ('מי אחראי על המידע', f'<p>האחראי על המידע הנאסף באתר הוא משרד עורכי הדין {E(C.FIRM)} (להלן: "המשרד"), שכתובתו {E(C.ADDRESS)}.</p>{contact_block}'),
        ('איזה מידע נאסף', '<ul><li><strong>מידע שאתם מוסרים בטופס יצירת קשר:</strong> שם מלא, מספר טלפון, ולפי בחירתכם – כתובת דואר אלקטרוני, נושא הפנייה ותיאור קצר שלה.</li><li><strong>מידע טכני:</strong> שרתי האחסון של האתר עשויים לשמור באופן אוטומטי נתוני גלישה בסיסיים (כגון כתובת IP, סוג הדפדפן ומועד הביקור) לצורכי אבטחה ותפעול בלבד.</li><li><strong>הגדרות נגישות:</strong> ההגדרות שבחרתם בתפריט הנגישות נשמרות בדפדפן שלכם בלבד (Local Storage), ואינן מועברות למשרד.</li></ul><p>האתר אינו משתמש בכלי מעקב, בפרסום ממוקד או בעוגיות (Cookies) לצורכי שיווק או ניתוח סטטיסטי.</p>'),
        ('האם חובה למסור את המידע', '<p>אינכם חייבים על-פי חוק למסור מידע כלשהו באתר. מסירת הפרטים בטופס יצירת הקשר נעשית מרצונכם ובהסכמתכם; ללא שם ומספר טלפון לא נוכל לחזור אליכם.</p>'),
        ('מטרות השימוש במידע', '<ul><li>מענה לפנייתכם, חזרה אליכם ותיאום פגישה.</li><li>תפעול האתר, אבטחתו ומניעת שימוש לרעה.</li><li>עמידה בחובות המוטלות על המשרד על-פי דין.</li></ul><p>המשרד לא ישתמש במידע לשליחת דברי פרסומת, ולא ימכור אותו לאחרים.</p>'),
        ('העברת מידע לאחרים', '<p>המשרד לא יעביר את המידע לצדדים שלישיים, למעט: ספקי שירות טכניים הפועלים מטעם המשרד ובמידה הנדרשת לכך בלבד (כגון שירותי אחסון האתר ושירותי דואר אלקטרוני), אשר מחויבים לשמירה על סודיות המידע ואבטחתו; ובמקרים שבהם המשרד מחויב לכך על-פי דין או על-פי צו שיפוטי.</p>'),
        ('אבטחת מידע', '<p>המשרד נוקט אמצעים סבירים לאבטחת המידע, בהתאם לתקנות הגנת הפרטיות (אבטחת מידע), התשע"ז-2017, ובהם הצפנת התקשורת עם האתר (HTTPS) והגבלת הגישה למידע. עם זאת, אין אפשרות להבטיח חסינות מוחלטת מפני גישה בלתי מורשית.</p><p>מטעמי זהירות וחיסיון, אנו ממליצים שלא לכלול בטופס יצירת הקשר מידע רגיש או פרטים מהותיים על העניין המשפטי – את אלה נשמח לשמוע בשיחה או בפגישה.</p>'),
        ('משך שמירת המידע', '<p>פניות שהתקבלו באתר נשמרות לתקופה הנדרשת למתן מענה ולטיפול בהן, ובהתאם לחובות החלות על המשרד על-פי דין. פנייה שלא הבשילה לטיפול משפטי תימחק בתוך פרק זמן סביר, או מוקדם יותר לבקשתכם.</p>'),
        ('הזכויות שלכם', '<p>על-פי חוק הגנת הפרטיות, עומדת לכם הזכות לעיין במידע שנשמר עליכם, לבקש את תיקונו אם אינו נכון, שלם, ברור או מעודכן, ולבקש את מחיקתו – בכפוף לדין. ניתן לפנות אלינו בכל אחת מדרכי ההתקשרות המפורטות לעיל.</p><p>אם לדעתכם נפגעה פרטיותכם, תוכלו לפנות גם לרשות להגנת הפרטיות במשרד המשפטים.</p>'),
        ('קישורים לאתרים אחרים', '<p>באתר קיימים קישורים לאתרים חיצוניים (כגון רשתות חברתיות, מאגרי חקיקה ומפות). השימוש באתרים אלה כפוף למדיניות הפרטיות של מפעיליהם. נגני הסרטונים באתר נטענים רק לאחר לחיצה על "הפעלה".</p>'),
        ('שינויים במדיניות', f'<p>המשרד רשאי לעדכן מדיניות זו מעת לעת. הנוסח המחייב הוא הנוסח המפורסם באתר. עדכון אחרון: {C.UPDATED}.</p>'),
    ], 'מדיניות פרטיות')

    # ---------- terms of use
    legal_page('terms.html', 'תנאי שימוש',
               f'השימוש באתר זה כפוף לתנאים המפורטים להלן. הגלישה באתר מהווה הסכמה לתנאים אלה. עודכנו לאחרונה: {C.UPDATED}.', [
        ('כללי', f'<p>אתר זה מופעל על-ידי משרד עורכי הדין {E(C.FIRM)} (להלן: "המשרד"). התנאים מנוסחים בלשון זכר מטעמי נוחות בלבד, והם מתייחסים לכל המגדרים.</p>'),
        ('המידע באתר אינו ייעוץ משפטי', f'<p>{E(C.DISCLAIMER)}</p><p>המידע, המאמרים, השאלות והתשובות והסרטונים באתר נכתבו במועדים שונים ועשויים שלא לשקף את המצב המשפטי העדכני. אין להסתמך עליהם לצורך קבלת החלטות, ויש להתייעץ עם עורך דין בטרם נקיטת כל פעולה.</p>'),
        ('יחסי עורך דין–לקוח', '<p>פנייה למשרד באמצעות האתר, בטלפון או בדואר אלקטרוני אינה יוצרת יחסי עורך דין–לקוח ואינה מחייבת את המשרד לטפל בעניין. יחסי עורך דין–לקוח ייווצרו רק לאחר הסכמה מפורשת וחתימה על הסכם התקשרות.</p>'),
        ('קניין רוחני', '<p>כל הזכויות בתכני האתר – לרבות המאמרים, הטקסטים, העיצוב, הסמלים, התמונות והסרטונים – שמורות לעו"ד שלומי נרקיס ולמשרד, אלא אם צוין אחרת. אין להעתיק, להפיץ, לשכפל, לפרסם, לתרגם או לעשות שימוש מסחרי בתכנים, בכל צורה ובכל אמצעי – לרבות צילום, הקלטה והקלדה – ללא אישור מראש ובכתב של עו"ד שלומי נרקיס. מותר לשתף קישור לעמודי האתר ולצטט קטעים קצרים לשימוש אישי, תוך ציון המקור.</p>'),
        ('פסקי דין וחקיקה', '<p>פסקי הדין המוצגים באתר מובאים כפי שפורסמו, לצורכי מידע בלבד. נוסחי החקיקה מוצגים באמצעות קישורים למאגרים חיצוניים; הנוסח המחייב הוא הנוסח הרשמי כפי שפורסם ברשומות.</p>'),
        ('קישורים חיצוניים', '<p>האתר כולל קישורים לאתרים של צדדים שלישיים. המשרד אינו אחראי לתוכנם, לזמינותם או למדיניות הפרטיות שלהם.</p>'),
        ('אחריות', '<p>המשרד עושה מאמצים לשמור על אתר מדויק, זמין ומאובטח, אך אינו מתחייב שהאתר יפעל ללא תקלות או הפרעות. המשרד לא יישא באחריות לכל נזק שייגרם כתוצאה מהסתמכות על המידע באתר או מהשימוש בו.</p>'),
        ('פרטיות ונגישות', '<p>השימוש במידע אישי באתר כפוף ל<a href="privacy.html">מדיניות הפרטיות</a>. פרטים על נגישות האתר והמשרד מופיעים ב<a href="accessibility.html">הצהרת הנגישות</a>.</p>'),
        ('דין וסמכות שיפוט', '<p>על תנאי שימוש אלה ועל השימוש באתר יחולו דיני מדינת ישראל בלבד. סמכות השיפוט הייחודית בכל עניין הנוגע לאתר נתונה לבתי המשפט המוסמכים במחוז תל אביב-יפו.</p>'),
        ('יצירת קשר', contact_block),
    ], 'תנאי שימוש')


def build_sitemap_and_misc():
    p = ''
    groups = [
        ('עמודים ראשיים', [('index.html', 'דף הבית'), ('about.html', 'המשרד ועורכי הדין'), ('practice.html', 'תחומי עיסוק'), ('notary.html', 'שירותי נוטריון'),
                          ('books.html', 'ספרים'), ('contact.html', 'צור קשר')]),
        ('תחומי עיסוק', [(a.get('href', a['slug'] + '.html'), a['title']) for a in C.AREAS]),
        ('מרכז הידע', [('articles/', 'מאמרים'), ('rulings.html', 'פסיקה'), ('faq.html', 'שאלות ותשובות'), ('videos.html', 'סרטונים')]),
        ('מידע משפטי', [('accessibility.html', 'הצהרת נגישות'), ('privacy.html', 'מדיניות פרטיות'), ('terms.html', 'תנאי שימוש')]),
    ]
    html_groups = ''.join(f'<h2>{E(g)}</h2><ul>' + ''.join(f'<li><a href="{h}">{E(t)}</a></li>' for h, t in items) + '</ul>' for g, items in groups)
    art_groups = ''
    for k, v in C.CAT_NAMES.items():
        art_groups += f'<h3>{E(v)}</h3><ul>' + ''.join(f'<li><a href="articles/{a["id"]}.html">{E(a["title"])}</a></li>' for a in ARTS if a['cat'] == k) + '</ul>'
    body = page_hero(p, [('מפת האתר', None)], 'מפת האתר') + f'''
<section class="section section--paper"><div class="wrap prose" style="max-width:none">{html_groups}<h2>מאמרים</h2>{art_groups}</div></section>'''
    page('sitemap.html', 'מפת האתר', 'מפת האתר של משרד עורכי הדין נרקיס, מרקוס.', body)

    body = page_hero('/', [('העמוד לא נמצא', None)], 'העמוד המבוקש לא נמצא',
                     'ייתכן שהקישור שגוי או שהעמוד הועבר. אפשר לחזור לדף הבית, לחפש במרכז הידע או ליצור איתנו קשר.') + f'''
<section class="section section--paper"><div class="wrap" style="display:flex;gap:1rem;flex-wrap:wrap">
<a class="btn btn--dark" href="/index.html">לדף הבית</a><a class="btn btn--line" href="/articles/">למרכז הידע</a><a class="btn btn--line" href="/contact.html">צור קשר</a></div></section>'''
    page('404.html', 'העמוד לא נמצא', 'העמוד המבוקש לא נמצא.', body, prefix='/', extra_head='<meta name="robots" content="noindex">')


def write_static():
    # favicon
    fav = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="{V["fav_bg"]}"/>'
           f'<text x="32" y="45" text-anchor="middle" font-family="{V["fav_font"]}" font-size="36" font-weight="400" fill="{V["fav_fg"]}">נ</text></svg>')
    open(os.path.join(OUT, 'assets/img/favicon.svg'), 'w', encoding='utf-8').write(fav)
    # robots + sitemap.xml
    open(os.path.join(OUT, 'robots.txt'), 'w').write(f'User-agent: *\nAllow: /\n\nSitemap: {C.BASE_URL}/sitemap.xml\n')
    urls = ''.join(f'<url><loc>{C.BASE_URL}/{(pth[:-10] if pth.endswith("index.html") else pth)}</loc></url>\n' for pth, _ in PAGES if pth != '404.html')
    open(os.path.join(OUT, 'sitemap.xml'), 'w', encoding='utf-8').write(
        f'<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n{urls}</urlset>\n')
    # redirects from old URLs (for hosts that support _redirects, e.g. Netlify / Cloudflare Pages)
    lines = []
    for a in ARTS:
        lines.append(f'/index2.php id={a["id"]} /articles/{a["id"]}.html 301')
    from clean import PAGE_MAP
    for k, v in PAGE_MAP.items():
        lines.append(f'/index2.php id={k} /{v} 301')
    open(os.path.join(OUT, '_redirects'), 'w').write('\n'.join(lines) + '\n')


def copy_shared():
    """The beige version keeps its own css + fonts; js and photos come from the dark version's assets."""
    if VARIANT == 'dark':
        return
    for sub in ('js', 'img'):
        os.makedirs(os.path.join(OUT, 'assets', sub), exist_ok=True)
        for f in os.listdir(os.path.join(SHARED, sub)):
            if f in ('favicon.svg', 'og.jpg'):
                continue
            shutil.copy2(os.path.join(SHARED, sub, f), os.path.join(OUT, 'assets', sub, f))


if __name__ == '__main__':
    copy_shared()
    for sub in ('articles',):
        d = os.path.join(OUT, sub)
        if os.path.isdir(d):
            shutil.rmtree(d)
    for f in os.listdir(OUT):
        if f.endswith('.html'):
            os.remove(os.path.join(OUT, f))
    build_articles()   # first: computes excerpts used on the home page
    (build_home_beige if VARIANT == 'beige' else build_home)(); build_areas(); build_notary(); build_about(); build_books()
    build_rulings(); build_faq(); build_videos(); build_contact(); build_legal(); build_sitemap_and_misc()
    write_static()
    print(VARIANT, 'pages:', len(PAGES), '->', os.path.normpath(OUT))
