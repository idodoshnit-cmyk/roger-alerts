#!/usr/bin/env python3
# this folder's page -> OUT/public, the version for its own public address (Netlify project cityhall-events)
# use: python3 city-hall/netlify/build.py OUT     (OUT: a new folder outside the repository)
import hashlib,os,re,shutil,sys
H=os.path.dirname(os.path.abspath(__file__)); S=os.path.dirname(H); D=sys.argv[1]; URL='https://cityhall-events.netlify.app/'
if os.path.exists(D): sys.exit(D+' is already there')
os.makedirs(D+'/public')
# the films and pictures get a folder name of their own for every version, so that a phone may keep them for good
M='m-'+hashlib.sha256(b''.join(open(f'{S}/media/{f}','rb').read() for f in sorted(os.listdir(S+'/media')))).hexdigest()[:8]
shutil.copytree(f'{S}/fonts',f'{D}/public/fonts'); shutil.copytree(f'{S}/media',f'{D}/public/{M}')
def read(f):
    t=open(f'{S}/{f}',encoding='utf-8').read().strip(); assert '</style' not in t and '</script' not in t and '<!--' not in t,f; return t
C=hashlib.sha256(open(H+'/card.jpg','rb').read()).hexdigest()[:6]      # a new share picture gets a new address
# every page in the folder (there is one)
for P in sorted(f for f in os.listdir(S) if f.endswith('.html')):
    h=open(f'{S}/{P}',encoding='utf-8').read()
    h,n=re.subn(r'<meta name="claude:search"[^>]*>\n','',h); assert n==1
    desc=re.search(r'<meta name="description" content="([^"]*)">',h).group(1)
    og=f'''<link rel="canonical" href="{URL}">
<link rel="apple-touch-icon" href="touch.png">
<meta property="og:type" content="website">
<meta property="og:locale" content="he_IL">
<meta property="og:site_name" content="סיטי הול ירושלים">
<meta property="og:title" content="סיטי הול ירושלים">
<meta property="og:description" content="אולם בוטיק לאירועים, 160 איש. סינימה סיטי ירושלים">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{URL}card.jpg?v={C}">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="סיטי הול ירושלים">
<meta name="twitter:card" content="summary_large_image">
'''
    a='<meta name="theme-color"'; assert h.count(a)==1; h=h.replace(a,og+a)
    # letters, looks and movement go into the page itself: one request instead of six, so the first picture is there right away
    sheets=re.findall(r'<link rel="stylesheet" href="([^":]+)">\n',h); assert sheets
    h=h.replace(f'<link rel="stylesheet" href="{sheets[0]}">\n','<style>\n'+'\n'.join(read(f) for f in sheets)+'\n</style>\n',1)
    for f in sheets[1:]: h=h.replace(f'<link rel="stylesheet" href="{f}">\n','')
    scripts=re.findall(r'<script src="([^":]+)"[^>]*></script>\n',h); assert scripts
    for f in scripts: h=re.sub(r'<script src="'+re.escape(f)+r'"[^>]*></script>\n',lambda m:'<script>\n'+read(f)+'\n</script>\n',h,count=1)
    h=h.replace('"media/',f'"{M}/').replace("'media/",f"'{M}/"); assert 'media/' not in h
    open(f'{D}/public/{P}','w',encoding='utf-8').write(h)
for f in ('card.jpg','touch.png'): shutil.copy(f'{H}/{f}',f'{D}/public/{f}')
open(f'{D}/public/_headers','w').write(f'''/*
  X-Robots-Tag: noindex
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
/{M}/*
  Cache-Control: public, max-age=31536000, immutable
'''+''.join(f'/{M}/{f}\n  Content-Type: image/avif\n' for f in sorted(os.listdir(S+'/media')) if f.endswith('.avif')))
open(f'{D}/netlify.toml','w').write('[build]\n  publish = "public"\n')
tot=0
for r,_,fs in os.walk(D):
    for f in fs: p=os.path.join(r,f); s=os.path.getsize(p); tot+=s; print(f'{s/1e6:7.2f} MB  {p}')
print(f'{tot/1e6:.1f} MB altogether')
