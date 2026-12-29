"""Draws the one-line lettering into page.html and writes ../index.html.   python3 build.py"""
import os, re
from letters import G, lay, path, shift
here = os.path.dirname(os.path.abspath(__file__))

def line(word, top=0, bottom=100, **k):
    p, w = path(word, **k)
    return f'<svg class="line" viewBox="-1 {top - 1:g} {w + 2:.0f} {bottom - top + 2:g}" aria-hidden="true"><path d="{p}"/></svg>'

def name():
    """the wordmark: its samekh is a lamp on a cable, so it is a group of its own"""
    l, w = lay('סיטי הול'); rest = ''.join(shift(G[c][1], x) for c, x in l if c != 'ס'); cx = next(x for c, x in l if c == 'ס') + 50
    fade = '<linearGradient id="cable" gradientUnits="userSpaceOnUse" x1="0" x2="0" y1="0" y2="-560"><stop stop-color="#f1ece3"/><stop offset=".45" stop-color="#f1ece3" stop-opacity=".55"/><stop offset="1" stop-color="#f1ece3" stop-opacity="0"/></linearGradient>'
    return (f'<svg class="line name" viewBox="-1 -63 {w + 2:.0f} 164" aria-hidden="true"><defs>{fade}</defs><path d="{rest}"/>'
            f'<g class="lamp" style="transform-origin:{cx:g}px -560px"><path class="cable" d="M{cx:g} 0V-560"/><circle cx="{cx:g}" cy="50" r="50"/></g></svg>')

ICON = {
 'whatsapp': '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.6 21.4l1.5-5.2a9.4 9.4 0 1 1 3.8 3.7z"/><path d="M8.6 7.6c.5-.5 1.1-.4 1.4.2l.6 1.4c.2.4.1.7-.2 1l-.6.7c.7 1.5 1.8 2.6 3.3 3.3l.7-.7c.3-.3.6-.4 1-.2l1.4.6c.6.3.7.9.2 1.4-.8.9-2 1.1-3.1.7-2.8-1-4.6-2.8-5.5-5.4-.3-1.1-.1-2.2.8-3z"/></svg>',
 'speaker': '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M2.5 9.3h3.8L12 4.5v15l-5.7-4.8H2.5z"/><path class="waves" d="M15.3 9.2a4 4 0 0 1 0 5.6M18 6.5a7.8 7.8 0 0 1 0 11"/><path class="cross" d="M16 9.5l5 5M21 9.5l-5 5"/></svg>',
 'pin': '<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 21.2s-6.6-6.1-6.6-11.2a6.6 6.6 0 0 1 13.2 0c0 5.1-6.6 11.2-6.6 11.2z"/><circle cx="12" cy="10" r="2.3"/></svg>',
 'phone': '<bdi dir="ltr">+972 52-860-0930</bdi>',
 'ratio': f"{(path('בר מצווה')[1] + 1) / 102:.3f}"}                                  # how wide the longer title is, in title heights

def word(m):
    a = m.group(1).split('|')
    return name() if a[0] == 'name' else line(a[0], **{k: True if k == 'ltr' else float(v) for k, v in (x.split('=') for x in a[1:])})

html = open(os.path.join(here, 'page.html'), encoding='utf-8').read()
html = re.sub(r'\{\{(.+?)\}\}', word, html)
html = re.sub(r'\[\[sound (.+?)\]\]', lambda m: f'<button class="sound" type="button" data-sound-for="{m.group(1)}" aria-pressed="false" aria-label="קול, {"חינה" if "henna" in m.group(1) else "בר מצווה"}">{ICON["speaker"]}<span class="on">קול</span><span class="off">השתקה</span></button>', html)
html = re.sub(r'\[\[(\w+)\]\]', lambda m: ICON[m.group(1)], html)
open(os.path.join(here, '..', 'index.html'), 'w', encoding='utf-8').write(html); print('index.html', len(html.encode()))
