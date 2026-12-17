"""Convert an article page from the old site into clean, semantic, accessible HTML."""
import re
from bs4 import BeautifulSoup, NavigableString, Comment

ALLOWED = {'p', 'h2', 'h3', 'h4', 'strong', 'em', 'u', 'ul', 'ol', 'li', 'blockquote', 'a', 'br',
           'table', 'thead', 'tbody', 'tr', 'td', 'th', 'sup', 'sub'}
RENAME = {'b': 'strong', 'i': 'em', 'h1': 'h2', 'h5': 'h4', 'h6': 'h4'}

# old-site page id -> new-site path (relative to site root)
PAGE_MAP = {2: 'about.html', 3: 'contact.html', 120: 'notary.html', 141: 'rulings.html', 221: 'rulings.html',
            222: 'rulings.html', 270: 'faq.html', 6: 'articles/', 144: 'articles/', 35: 'articles/?cat=family',
            220: 'articles/?cat=poa', 77: 'about.html#lectures', 218: 'videos.html', 284: 'accessibility.html',
            65: 'sitemap.html', 156: 'books.html', 178: 'books.html', 183: 'books.html', 200: 'books.html',
            209: 'books.html', 233: 'books.html', 92: 'books.html', 297: 'books.html', 298: 'books.html',
            299: 'books.html', 300: 'books.html', 301: 'books.html', 302: 'books.html', 303: 'books.html',
            304: 'books.html', 305: 'books.html'}

NBSP = '\xa0'


def norm_text(s):
    return re.sub(r'\s+', ' ', (s or '').replace(NBSP, ' ')).strip()


DEAD_HOSTS = ('otzar1.inwise.net', 'ozar-law')


def clean_article(raw_html, article_ids, prefix='../'):
    soup = BeautifulSoup(raw_html, 'lxml')
    area = soup.find(id='printArea')
    if area is None:
        return '', []
    # drop title + byline (rendered by the template)
    h1 = area.find('h1')
    if h1:
        h1.decompose()
    by = area.find('p', class_='pageTextSm')
    if by:
        by.decompose()
    for c in area.find_all(string=lambda t: isinstance(t, Comment)):
        c.extract()
    for t in area.find_all(['script', 'style', 'iframe', 'img', 'form', 'input', 'button', 'object', 'embed', 'video']):
        t.decompose()

    # anchors used as in-page targets: <a name="x"> -> keep id on parent element later
    targets = set()
    for a in area.find_all('a'):
        name = a.get('name') or (a.get('id') if not a.get('href') else None)
        if name and not a.get('href'):
            targets.add(name)
            a.name = 'span'
            a.attrs = {'id': name}

    # links
    for a in area.find_all('a'):
        href = (a.get('href') or '').strip()
        if any(d in href for d in DEAD_HOSTS):
            li = a.find_parent('li')
            (li or a).decompose()
            continue
        new = None
        if href.startswith('#'):
            new = href
        else:
            m = re.search(r'index2\.php\?[^"]*?\bid=(\d+)', href)
            if m:
                pid = int(m.group(1))
                if pid in article_ids:
                    new = f'{prefix}articles/{pid}.html'
                elif pid in PAGE_MAP:
                    new = prefix + PAGE_MAP[pid]
            elif re.match(r'https?://', href) and 'advlaw.net' not in href:
                new = href
            elif 'loadedFiles' in href:
                new = re.sub(r'^https?://(www\.)?advlaw\.net/narkis/', 'https://narkis.advlaw.net/', href)
                new = new.replace('http://', 'https://')
        if new:
            a.attrs = {'href': new}
        else:
            a.unwrap()

    # rename + strip attributes
    for t in area.find_all(True):
        if t.name in RENAME:
            t.name = RENAME[t.name]
        if t.name == 'span' and t.get('id'):
            continue
        if t.name not in ALLOWED and t.name != 'span':
            if t.name in ('div', 'center', 'font', 'section'):
                t.name = 'p' if not t.find(['p', 'div', 'table', 'ul', 'ol', 'h2', 'h3']) else 'div'
                if t.name == 'div':
                    t.unwrap()
                    continue
            else:
                t.unwrap()
                continue
        keep = {}
        if t.name == 'a' and t.get('href'):
            keep['href'] = t['href']
        if t.name in ('td', 'th'):
            for k in ('colspan', 'rowspan'):
                if t.get(k):
                    keep[k] = t[k]
        t.attrs = keep
    for s in area.find_all('span'):
        if not s.get('id'):
            s.unwrap()

    # u -> strong (underline reads as a link)
    for u in area.find_all('u'):
        u.name = 'strong'

    # layout tables with a single cell -> unwrap
    for tbl in area.find_all('table'):
        cells = tbl.find_all(['td', 'th'])
        if len(cells) <= 1:
            for x in tbl.find_all(['tbody', 'thead', 'tr', 'td', 'th']):
                x.unwrap()
            tbl.unwrap()

    # remove empty paragraphs
    for p in area.find_all(['p', 'li', 'strong', 'em']):
        if not norm_text(p.get_text()) and not p.find(['span']) and not p.find('br', recursive=False) or \
                (not norm_text(p.get_text()) and not p.find('span')):
            p.decompose()

    # paragraph-level promotion to headings / TOC collection
    blocks = []
    toc = []
    for el in list(area.children):
        if isinstance(el, NavigableString):
            txt = norm_text(str(el))
            if txt:
                p = soup.new_tag('p')
                p.string = txt
                el.replace_with(p)
            else:
                el.extract()
    # wrap stray top-level inline elements into paragraphs
    INLINE = {'strong', 'em', 'a', 'sup', 'sub', 'span', 'br'}
    buf = []
    def flush(before):
        if not buf:
            return
        p = soup.new_tag('p')
        before.insert_before(p) if before is not None else area.append(p)
        for n in buf:
            p.append(n.extract())
        buf.clear()
    for c in list(area.children):
        if getattr(c, 'name', None) in INLINE:
            buf.append(c)
        else:
            flush(c)
    flush(None)
    # anchor-only paragraphs: move the id to the next block
    for p in area.find_all('p', recursive=False):
        if not norm_text(p.get_text()) and p.find('span', id=True):
            nid = p.find('span', id=True)['id']
            nxt = p.find_next_sibling()
            if nxt is not None:
                nxt.insert(0, soup.new_tag('span', id=nid))
            p.decompose()
        elif not norm_text(p.get_text()):
            p.decompose()
    children = [c for c in area.children if getattr(c, 'name', None)]
    i = 0
    out = []
    while i < len(children):
        el = children[i]
        txt = norm_text(el.get_text())
        links = el.find_all('a', href=True) if el.name == 'p' else []
        if el.name == 'p' and links and all(l['href'].startswith('#') for l in links) and len(txt) < 200 and \
                norm_text(''.join(l.get_text() for l in links)) and len(norm_text(''.join(l.get_text() for l in links))) > len(txt) * 0.5:
            # TOC line
            for l in links:
                toc.append((l['href'], re.sub(r'^\d+\.\s*', '', norm_text(l.get_text()))))
            i += 1
            continue
        if el.name == 'p':
            strong_txt = norm_text(''.join(s.get_text() for s in el.find_all('strong')))
            is_all_strong = strong_txt and strong_txt == txt
            if is_all_strong and 3 < len(txt) <= 140 and not txt.endswith((',', ';')) and not re.match(r'^(שאלה|תשובה)\s*:', txt):
                h = soup.new_tag('h2')
                ids = [s['id'] for s in el.find_all('span', id=True)]
                if ids:
                    h['id'] = ids[0]
                h.string = txt.rstrip(':')
                out.append(h)
                i += 1
                continue
            # short numbered line followed by text -> heading
            nxt = children[i + 1] if i + 1 < len(children) else None
            if re.match(r'^\d{1,2}\.\s+\S', txt) and len(txt) <= 90 and not txt.endswith(('.', ',', ';', ':')) and \
                    nxt is not None and nxt.name == 'p' and len(norm_text(nxt.get_text())) > len(txt):
                h = soup.new_tag('h2')
                ids = [s['id'] for s in el.find_all('span', id=True)]
                if ids:
                    h['id'] = ids[0]
                h.string = txt
                out.append(h)
                i += 1
                continue
            # dash bullets -> list
            if re.match(r'^[-–•*]\s+', txt):
                ul = soup.new_tag('ul')
                while i < len(children) and children[i].name == 'p' and re.match(r'^[-–•*]\s+', norm_text(children[i].get_text())):
                    li = soup.new_tag('li')
                    node = children[i]
                    # strip leading dash from first text node
                    for d in node.descendants:
                        if isinstance(d, NavigableString) and d.strip():
                            d.replace_with(re.sub(r'^\s*[-–•*]\s+', '', str(d)))
                            break
                    for ch in list(node.children):
                        li.append(ch.extract())
                    ul.append(li)
                    i += 1
                out.append(ul)
                continue
        out.append(el)
        i += 1

    html_parts = []
    for el in out:
        s = str(el)
        s = s.replace(NBSP, ' ')
        s = re.sub(r'(<br/?>\s*){3,}', '<br/><br/>', s)
        s = re.sub(r'\s{2,}', ' ', s)
        if el.name == 'table':
            s = '<div class="table-wrap">' + s + '</div>'
        html_parts.append(s)
    body = '\n'.join(html_parts)
    # ensure TOC anchors resolve: if an anchor target missing, drop toc entry link
    ids_present = set(re.findall(r'id="([^"]+)"', body))
    toc = [(h, t) for h, t in toc if h.lstrip('#') in ids_present]
    return body, toc


def excerpt(body_html, n=170):
    t = norm_text(BeautifulSoup(body_html, 'lxml').get_text(' '))
    if len(t) <= n:
        return t
    cut = t[:n].rsplit(' ', 1)[0]
    return cut + '…'
