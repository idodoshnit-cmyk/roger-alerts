"""Bundle the whole static site into ONE self-contained HTML file for previewing
(e.g. inside the Claude app, by e-mail, or by double-clicking it on any computer).

All 207 pages are stored gzip-compressed inside the file; fonts, CSS, JS and the
portrait are inlined. Clicking an internal link swaps the page in place.

Usage:  python3 preview_bundle.py         ->  ../narkis-preview/narkis-site-preview.html        (dark version)
        python3 preview_bundle.py beige   ->  ../narkis-preview/narkis-site-beige-preview.html  (beige version)
"""
import base64
import glob
import gzip
import json
import os
import re
import sys

BEIGE = len(sys.argv) > 1 and sys.argv[1] == 'beige'
SITE = os.path.join(os.path.dirname(__file__), '..', 'narkis-site-beige' if BEIGE else 'narkis-site')
OUT = os.path.join(os.path.dirname(__file__), '..', 'narkis-preview',
                   'narkis-site-beige-preview.html' if BEIGE else 'narkis-site-preview.html')
TOAST = ('background:#2A231D;color:#FAF7F2;border:1px solid #A9865A;padding:12px 20px;font:15px Rubik,sans-serif' if BEIGE else
         'background:#0E0F11;color:#F3EFE7;border:1px solid #C9A46A;padding:12px 20px;font:15px Heebo,sans-serif')


def b64(path):
    with open(path, 'rb') as f:
        return base64.b64encode(f.read()).decode()


def read(rel):
    with open(os.path.join(SITE, rel), encoding='utf8') as f:
        return f.read()


# ---------- shared assets ----------
css = read('assets/css/site.css')
css = re.sub(r'url\(\.\./fonts/([\w.-]+\.woff2)\)',
             lambda m: 'url(data:font/woff2;base64,%s)' % b64(os.path.join(SITE, 'assets/fonts', m.group(1))), css)
js = read('assets/js/site.js')
js = js.replace('new URLSearchParams(location.search)',
                'new URLSearchParams((window.__PV && window.__PV.search) || location.search)')
IMG = {
    'portrait': 'data:image/webp;base64,' + b64(os.path.join(SITE, 'assets/img/shlomi-narkis-1000.webp')),
    'favicon': 'data:image/svg+xml;base64,' + b64(os.path.join(SITE, 'assets/img/favicon.svg')),
}
for s in (css, js):
    assert '</script' not in s and '</style' not in s

ROUTER = r"""(function(){
var PV=window.__PV; if(!PV) return;
function toast(msg){var t=document.createElement('div');t.setAttribute('role','status');t.textContent=msg;
 t.style.cssText='position:fixed;left:50%;bottom:24px;transform:translateX(-50%);z-index:999;__TOAST__;border-radius:999px;box-shadow:0 10px 30px rgba(0,0,0,.35)';
 document.body.appendChild(t);setTimeout(function(){t.remove()},2600);}
PV.toast=toast;
function jump(hash){var id=decodeURIComponent(hash.replace(/^#/,''));var el=id&&document.getElementById(id);
 if(el){el.scrollIntoView();if(el.tabIndex<0&&!/^(A|BUTTON|INPUT|SELECT|TEXTAREA)$/.test(el.tagName))el.setAttribute('tabindex','-1');try{el.focus({preventScroll:true})}catch(_){}}}
document.addEventListener('click',function(e){
 var a=e.target.closest&&e.target.closest('a[href]'); if(!a) return;
 var href=a.getAttribute('href');
 if(/^(mailto:|tel:|javascript:|waze:)/i.test(href)) return;
 if(href.charAt(0)==='#'){e.preventDefault();jump(href);return;}
 var u; try{u=new URL(href,'https://pv.local/'+PV.cur);}catch(_){return;}
 if(u.host!=='pv.local'){a.target='_blank';a.rel='noopener';return;}
 e.preventDefault();
 var p=decodeURIComponent(u.pathname.slice(1)); if(p===''||p.slice(-1)==='/') p+='index.html';
 PV.go(p,u.hash,u.search);
},true);
if(PV.hash){var h=PV.hash;PV.hash='';setTimeout(function(){jump(h)},30);}
})();"""
ROUTER = ROUTER.replace('__TOAST__', TOAST)


def process(html):
    html = re.sub(r'<link rel="preload"[^>]*>\s*', '', html)
    html = re.sub(r'<link rel="icon"[^>]*>', '<link rel="icon" href="__IMG_favicon__" type="image/svg+xml">', html)
    html = re.sub(r'<link rel="stylesheet" href="(?:\.\./)*assets/css/site\.css">', '<style>/*__CSS__*/</style>', html)
    html = re.sub(r'<script src="(?:\.\./)*assets/js/site\.js" defer></script>\s*', '', html)
    html = re.sub(r'(?<![\w/.:])(?:\.\./)*assets/img/shlomi-narkis-\d+\.(?:jpg|webp)', '__IMG_portrait__', html)
    html = html.replace('</body>', '<script>/*__JS__*/</script><script>/*__ROUTER__*/</script></body>')
    left = re.findall(r'(?<![\w/.:])(?:\.\./)*assets/[\w./-]+', html)
    assert not left, left[:5]
    return html


pages = {}
for f in sorted(glob.glob(os.path.join(SITE, '*.html')) + glob.glob(os.path.join(SITE, 'articles', '*.html'))):
    rel = os.path.relpath(f, SITE).replace(os.sep, '/')
    pages[rel] = process(read(rel))

packed = base64.b64encode(gzip.compress(json.dumps(pages, ensure_ascii=False).encode(), 9)).decode()

BOOT = r"""window.__PV={cur:'index.html',img:%s,routerSrc:%s,
 css:document.getElementById('pv-css').textContent,js:document.getElementById('pv-js').textContent};
(function(PV){
 PV.assemble=function(h){return h.split('/*__CSS__*/').join(PV.css).split('/*__JS__*/').join(PV.js)
  .split('/*__ROUTER__*/').join(PV.routerSrc).split('__IMG_portrait__').join(PV.img.portrait).split('__IMG_favicon__').join(PV.img.favicon);};
 PV.go=function(p,hash,search){
  if(!PV.pages){PV.pending=[p,hash,search];return;}
  var h=PV.pages[p]; if(!h){PV.toast&&PV.toast('העמוד אינו כלול בתצוגה המקדימה');return;}
  PV.cur=p;PV.hash=hash||'';PV.search=search||'';
  var html=PV.assemble(h);document.open();document.write(html);document.close();
  try{window.scrollTo(0,0)}catch(_){}
 };
 if(!('DecompressionStream' in window)){return;}
 var b=atob('%s'),u=new Uint8Array(b.length);for(var i=0;i<b.length;i++)u[i]=b.charCodeAt(i);
 new Response(new Blob([u]).stream().pipeThrough(new DecompressionStream('gzip'))).text().then(function(t){
  PV.pages=JSON.parse(t);if(PV.pending){var q=PV.pending;PV.pending=null;PV.go(q[0],q[1],q[2]);}
 });
})(window.__PV);""" % (json.dumps(IMG), json.dumps(ROUTER).replace('</', '<\\/'), packed)

home = pages['index.html']
# images first: BOOT itself contains the placeholder tokens and must not be touched
home = home.replace('__IMG_portrait__', IMG['portrait']).replace('__IMG_favicon__', IMG['favicon'])
home = home.replace('<style>/*__CSS__*/</style>', '<style id="pv-css">' + css + '</style>', 1)
home = home.replace('<script>/*__JS__*/</script><script>/*__ROUTER__*/</script>',
                    '<script id="pv-js">' + js + '</script><script>' + BOOT + '</script><script>' + ROUTER + '</script>', 1)
assert BOOT in home

os.makedirs(os.path.dirname(OUT), exist_ok=True)
with open(OUT, 'w', encoding='utf8') as f:
    f.write(home)
print('pages', len(pages), 'size', os.path.getsize(OUT) // 1024, 'KB ->', os.path.normpath(OUT))
