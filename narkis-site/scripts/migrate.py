#!/usr/bin/env python3
"""One-off migration: legacy narkis.advlaw.net crawl -> content/ files.

Usage: python3 scripts/migrate.py <audit-dir>
<audit-dir> holds inventory.json, articles_meta.json and pages/ produced by the crawl.
The script is kept as a migration record; day-to-day content is edited through the CMS.
"""
import json, re, html, os, subprocess, sys, shutil, urllib.parse

A = sys.argv[1]
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
C = os.path.join(ROOT, 'content')
inv = json.load(open(A + '/inventory.json'))
meta = json.load(open(A + '/articles_meta.json'))

BOOKS = '13 14 19 62 92 142 156 177 178 183 185 200 209 233 236 237 246 297 298 299 300 301 302 303 304 305'.split()
FOREWORDS = '29 30 31 32 33 66'.split()
LAWS = '152 174 175 255 256'.split()
CATS = {'5': 'inheritance', '1': 'family', '6': 'poa'}
STATIC = {'2': '/about', '3': '/contact', '4': '/contact', '5': '/search', '6': '/articles', '144': '/articles',
          '35': '/articles/category/family', '220': '/articles/category/poa', '65': '/sitemap',
          '118': '/about#attorneys', '120': '/practice/notary', '141': '/judgments', '221': '/judgments',
          '222': '/judgments', '77': '/videos#lectures', '218': '/videos', '270': '/faq', '284': '/accessibility',
          '11': '/press', '12': '/press#cited', '96': '/press', '179': '/magazine', '180': '/magazine',
          '196': '/books', '197': '/books', '198': '/books'}

def text(h):
    h = re.sub(r'<(script|style).*?</\1>', '', h, flags=re.S)
    h = re.sub(r'<(br|/p|/div|/li|/h\d|/tr)[^>]*>', '\n', h)
    t = html.unescape(re.sub(r'<[^>]+>', '', h)).replace('\xa0', ' ')
    return re.sub(r'\n\s*\n+', '\n', re.sub(r'[ \t]+', ' ', t)).strip()

def iso(d):
    m = re.match(r'(\d{1,2})\.(\d{1,2})\.(\d{2,4})$', d.strip())
    if not m: return ''
    y = int(m.group(3)); y = y + 2000 if y < 100 else y
    return f'{y:04d}-{int(m.group(2)):02d}-{int(m.group(1)):02d}'

used = set()
def slug(t, fallback):
    t = re.split(r'\s*//', t)[0]
    t = re.sub(r'\s+-\s+(עו"ד )?(שלומי נרקיס|נרקיס שלומי|איריס מרקוס).*$', '', t)
    t = re.sub(r'[^\u05d0-\u05eaA-Za-z0-9 \-]', ' ', t.replace('"', '').replace("'", ''))
    w = [x for x in re.split(r'[\s\-]+', t) if x][:9]
    s = '-'.join(w) or fallback
    if s in used: s = f'{s}-{fallback}'
    used.add(s); return s

def clean(h):
    h = re.sub(r'<(script|style|iframe).*?</\1>', '', h, flags=re.S)
    h = re.sub(r'<!--.*?-->', '', h, flags=re.S)
    h = h.replace('&nbsp;', ' ').replace('\xa0', ' ')
    h = re.sub(r'</?(span|font|o:p|g:plusone)[^>]*>', '', h)
    h = re.sub(r'<(p|div|strong|b|em|i|u|ul|ol|li|table|tbody|tr|td|th|h\d|sup|blockquote)\s[^>]*>', r'<\1>', h)
    h = re.sub(r'<a\s[^>]*name=[^>]*>(.*?)</a>', r'\1', h, flags=re.S)
    h = re.sub(r'<a\s[^>]*href="#[^"]*"[^>]*>(.*?)</a>', r'\1', h, flags=re.S)
    h = re.sub(r'<a\s[^>]*href="([^"]*)"[^>]*>', lambda m: '<a href="%s">' % m.group(1), h)
    h = re.sub(r'<b>(.*?)</b>', r'<strong>\1</strong>', h, flags=re.S)
    for _ in range(3):
        h = re.sub(r'</strong>(\s*)<strong>', r'\1', h)
        h = re.sub(r'<strong>(\s*)</strong>', r'\1', h)
    h = re.sub(r'<u>(.*?)</u>', r'\1', h, flags=re.S)
    # a table holding a single cell is a boxed section heading in the legacy markup
    def onecell(m):
        cells = re.findall(r'<t[dh]>(.*?)</t[dh]>', m.group(0), flags=re.S)
        if len(cells) == 1:
            plain = text(cells[0])
            return f'<h2>{plain}</h2>' if 2 < len(plain) < 140 else f'<div>{cells[0]}</div>'
        return m.group(0)
    h = re.sub(r'<table>.*?</table>', onecell, h, flags=re.S)
    # paragraph that is one short bold run -> heading
    def head(m):
        inner = m.group(1).strip()
        plain = text(inner)
        if 3 < len(plain) < 110 and not plain.startswith('©') and not plain.endswith(('.', ';', ',')):
            return f'<h2>{plain}</h2>'
        return m.group(0)
    h = re.sub(r'<(?:p|div)>\s*<strong>((?:(?!</?strong>|</p>|</div>).)*)</strong>\s*:?\s*</(?:p|div)>', head, h, flags=re.S)
    h = re.sub(r'<p>\s*<strong>\s*©.*?</p>', '', h, flags=re.S)
    h = re.sub(r'<p>\s*©.*?</p>', '', h, flags=re.S)
    h = re.sub(r'<(p|div)>\s*</\1>', '', h)
    return h

links_seen = {}
def md(h):
    h = clean(h)
    r = subprocess.run(['pandoc', '-f', 'html', '-t', 'gfm-raw_html', '--wrap=none'], input=h, capture_output=True, text=True)
    m = r.stdout
    if '[TABLE]' in m:  # layout tables: unwrap cells into paragraphs and convert again
        h2 = re.sub(r'</?(table|tbody|thead|tr)>', '', h)
        h2 = re.sub(r'<(td|th)>', '<div>', h2); h2 = re.sub(r'</(td|th)>', '</div>', h2)
        m = subprocess.run(['pandoc', '-f', 'html', '-t', 'gfm-raw_html', '--wrap=none'], input=h2, capture_output=True, text=True).stdout
    m = re.sub(r'^\*\*\\\*\*\*\s*', '- ', m, flags=re.M)
    m = re.sub(r'!\[[^\]]*\]\([^)]*(tochen|noteyon|narkismagzin)[^)]*\)', '', m)
    m = re.sub(r'\n{3,}', '\n\n', m).strip()
    # a legacy in-page contents list becomes a run of headings that repeat later: drop the first copies
    lines = m.split('\n'); heads = [(i, l[3:].strip()) for i, l in enumerate(lines) if l.startswith('## ')]
    texts = [t for _, t in heads]; drop = set()
    for k, (i, t) in enumerate(heads):
        nxt = next((l for l in lines[i + 1:] if l.strip()), '')
        if texts.count(t) > 1 and texts.index(t) == k and nxt.startswith('## '): drop.add(i)
    if drop:
        # also the last item of such a run (followed by body text, but duplicated later right after the run)
        last = max(drop); j = next((x for x in range(last + 1, len(lines)) if lines[x].strip()), None)
        if j is not None and lines[j].startswith('## ') and texts.count(lines[j][3:].strip()) > 1 and heads[texts.index(lines[j][3:].strip())][0] == j: drop.add(j)
        m = '\n'.join(l for i, l in enumerate(lines) if i not in drop); m = re.sub(r'\n{3,}', '\n\n', m).strip()
    m = re.sub(r'^\\- ', '- ', m, flags=re.M)
    m = re.sub(r'^\\?\*\s+', '- ', m, flags=re.M)
    return m

def fix_links(m, table):
    def rep(mm):
        u = html.unescape(mm.group(1))
        q = re.search(r'index2\.php\?(?:.*&)?id=(\d+)', u)
        if q:
            return '(' + table.get(q.group(1), '/') + ')'
        if re.match(r'https?://(www\.)?(narkis\.advlaw\.net|advlaw\.net/narkis)/?$', u): return '(/)'
        if 'loadedFiles' in u and re.search(r'\.(png|jpe?g|gif)$', u, re.I):
            name = urllib.parse.unquote(u.rsplit('/', 1)[1]).replace(' ', '_')
            return '(/media/legacy/' + name + ')'
        u = re.sub(r'^http://(www\.)?(narkis\.advlaw\.net|advlaw\.net/narkis)/', 'https://narkis.advlaw.net/', u)
        u = u.replace(' ', '%20')
        links_seen[u] = links_seen.get(u, 0) + 1
        return '(' + u + ')'
    return re.sub(r'\((<?(?:https?:|//|index2)[^)\s]*>?)\)', lambda mm: rep(re.match(r'<?([^>]*)>?', mm.group(1))), m)

def q(s): return json.dumps(s, ensure_ascii=False)
def write(path, fm, body):
    os.makedirs(os.path.dirname(path), exist_ok=True)
    lines = ['---']
    for k, v in fm.items():
        if v is None or v == '': continue
        lines.append(f'{k}: {q(v) if isinstance(v, str) else json.dumps(v, ensure_ascii=False)}')
    lines += ['---', '', body.strip(), '']
    open(path, 'w', encoding='utf-8').write('\n'.join(lines))

def excerpt(m, n=190):
    t = re.sub(r'^#+ .*$', '', m, flags=re.M)
    t = re.sub(r'!\[[^\]]*\]\([^)]*\)', '', t)
    t = re.sub(r'\[([^\]]*)\]\([^)]*\)', r'\1', t)
    t = re.sub(r'[*_>`|\\]', '', t)
    t = re.sub(r'\s+', ' ', t).strip()
    if len(t) <= n: return t
    c = t[:n]; return c[:c.rfind(' ')].rstrip(' ,;:-') + '…'

for d in ['articles', 'books', 'legislation', 'forewords']  # 'pages' also holds hand-written files (about.md) — never wiped:
    shutil.rmtree(os.path.join(C, d), ignore_errors=True)
os.makedirs(os.path.join(C, 'data'), exist_ok=True)

# ---------- pass 1: decide slugs ----------
table = dict(STATIC); docs = []
for i in sorted(inv, key=int):
    p = inv[i]; h = p['html']
    if 'pageTextPrint' in h:
        m = meta.get(i, {})
        title = p['h1'] or m.get('title', '')
        s = slug(title, i); table[i] = '/articles/' + s
        docs.append(('article', i, s, title))
    elif i in BOOKS:
        s = slug(p['h1'], i); table[i] = '/books/' + s; docs.append(('book', i, s, p['h1']))
    elif i in LAWS:
        s = slug(p['h1'], i); table[i] = '/legislation/' + s; docs.append(('law', i, s, p['h1']))
    elif i in FOREWORDS:
        s = slug(p['h1'], i); table[i] = '/books/forewords#' + i; docs.append(('foreword', i, s, p['h1']))

# ---------- pass 2: write ----------
stats = {}
for kind, i, s, title in docs:
    p = inv[i]; h = p['html']
    stats[kind] = stats.get(kind, 0) + 1
    if kind == 'article':
        m = meta.get(i, {})
        d = re.search(r'פורסם : ([\d.]+)', h)
        a = re.search(r'class="pageTextSm">\s*מאת:\s*(.*?)</p>', h, re.S)
        k = h.find('class="pageTextSm"'); k = h.find('</p>', k) + 4 if k > 0 else h.find('</h1>') + 5
        e = h.find('<div class="essayLinks"'); e = e if e > 0 else len(h)
        body = fix_links(md(h[k:e]), table)
        date = iso(d.group(1)) if d else iso(m.get('date', ''))
        author = text(a.group(1)) if a else m.get('author', '')
        who = 'iris-marcus' if 'מרקוס' in author else 'shlomi-narkis'
        cat = CATS.get((m.get('cats') or [''])[0], 'general')
        write(f'{C}/articles/{s}.md', {'title': title.strip(), 'date': date, 'author': who, 'category': cat,
              'excerpt': excerpt(body), 'legacyId': int(i)}, body)
    elif kind == 'book':
        t = title; pub = ''; author = 'shlomi-narkis'
        mm = re.search(r'\(([^()]*\d{4})\)\s*$', t)
        if mm and '//' in t: pub = mm.group(1); t = t[:mm.start()].strip()
        if 'מרקוס' in t: author = 'iris-marcus'
        t = re.split(r'\s*//', t)[0]
        t = re.sub(r'\s+-\s+(עו"ד )?(שלומי נרקיס|נרקיס שלומי|איריס מרקוס).*$', '', t).strip()
        t = t.replace('מדריף', 'מדריך')
        body = fix_links(md(h), table)
        cover = ''
        im = re.search(r'!\[[^\]]*\]\((/media/legacy/[^)]+)\)', body)
        if im: cover = im.group(1); body = body.replace(im.group(0), '').strip()
        write(f'{C}/books/{s}.md', {'title': t, 'author': author, 'published': pub, 'cover': cover,
              'excerpt': excerpt(body, 220), 'legacyId': int(i)}, body)
    elif kind == 'law':
        body = fix_links(md(h), table)
        write(f'{C}/legislation/{s}.md', {'title': title.strip(), 'legacyId': int(i)}, body)
    elif kind == 'foreword':
        body = fix_links(md(h), table)
        write(f'{C}/forewords/{s}.md', {'title': title.strip(), 'legacyId': int(i)}, body)

# ---------- simple pages kept as markdown ----------
for i, name, title in [('2', 'about-legacy', None), ('120', 'notary', None), ('11', 'press', None), ('12', 'cited', None),
                       ('179', 'magazine', None), ('180', 'magazine-issue-1', None), ('284', 'accessibility-legacy', None)]:
    p = inv[i]; body = fix_links(md(p['html']), table)
    write(f'{C}/pages/{name}.md', {'title': p['h1'], 'legacyId': int(i)}, body); stats['page'] = stats.get('page', 0) + 1

# ---------- judgments ----------
J = {}
for i, area in [('221', 'inheritance'), ('222', 'family'), ('141', '')]:
    for mm in re.finditer(r'<a href="([^"]+\.pdf)"[^>]*>(.*?)</a>(.*?)</p>', inv[i]['html'], re.S):
        u = html.unescape(mm.group(1)); t = text(mm.group(2)); d = re.search(r'\(([\d.]+)\)', text(mm.group(3)))
        if not d:
            d2 = re.search(r'\(([\d.]+)\)\s*$', t)
            if d2: d = d2; t = t[:d2.start()].strip()
        key = u.rsplit('/', 1)[1]
        j = J.setdefault(key, {'title': t, 'date': iso(d.group(1)) if d else '', 'area': area, 'file': re.sub(r'^http://(www\.)?(narkis\.advlaw\.net|advlaw\.net/narkis)/', 'https://narkis.advlaw.net/', u)})
        if area and not j['area']: j['area'] = area
jl = sorted(J.values(), key=lambda x: x['date'], reverse=True)
json.dump({'items': jl}, open(f'{C}/data/judgments.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
stats['judgment'] = len(jl)

# ---------- FAQ ----------
t = text(inv['270']['html']); faq = []
for part in re.split(r'(?:^|\n)\s*שאלה:', t)[1:]:
    qa = re.split(r'תשובה:', part, 1)
    if len(qa) == 2: faq.append({'q': qa[0].strip(), 'a': re.sub(r'\s*\n\s*', '\n\n', qa[1].strip()), 'topic': 'inheritance'})
json.dump({'items': faq}, open(f'{C}/data/faq.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
stats['faq'] = len(faq)

# ---------- lectures ----------
lec = []
for line in text(inv['77']['html']).split('\n'):
    mm = re.match(r'(.*?)\s+-\s+([\d.]+)\s+-\s+(.*?)\s*\((.*?)\)', line)
    if mm: lec.append({'title': mm.group(1).strip(), 'date': iso(mm.group(2)), 'venue': mm.group(3).strip()})
    elif line.strip(): print('lecture line not parsed:', line[:80])
json.dump({'items': lec}, open(f'{C}/data/lectures.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
stats['lecture'] = len(lec)

# ---------- videos ----------
vid = []; intro = ''
segs = re.split(r'(<video.*?</video>)', inv['218']['html'], flags=re.S)
pending = ''
for sgm in segs:
    if sgm.startswith('<video'):
        src = html.unescape(re.search(r'src="([^"]+)"', sgm).group(1)).replace(' ', '%20').replace('http://', 'https://')
        tx = [l for l in text(pending).split('\n') if l.strip()]
        if not vid and len(tx) > 2:
            intro = md(pending); vid.append({'title': tx[0], 'description': '', 'src': src})
        else:
            vid.append({'title': tx[0] if tx else '', 'description': ' '.join(tx[1:]), 'src': src})
        pending = ''
    else: pending += sgm
json.dump({'intro': intro, 'items': vid}, open(f'{C}/data/videos.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
stats['video'] = len(vid)

json.dump({k: table[k] for k in sorted(table, key=int)}, open(f'{C}/data/legacy-map.json', 'w', encoding='utf-8'), ensure_ascii=False, indent=1)
json.dump(links_seen, open(A + '/external_links.json', 'w'), ensure_ascii=False, indent=0)
print(stats, 'mapped ids:', len(table))
