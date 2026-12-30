#!/usr/bin/env python3
# this folder's page -> OUT/public, the version for its own public address (Netlify project cityhall-events)
# use: python3 city-hall/netlify/build.py OUT     (OUT: a new folder outside the repository)
import os,re,shutil,sys
H=os.path.dirname(os.path.abspath(__file__)); S=os.path.dirname(H); D=sys.argv[1]; URL='https://cityhall-events.netlify.app/'
if os.path.exists(D): sys.exit(D+' is already there')
os.makedirs(D+'/public')
for f in ('style.css','fonts.css','main.js'): shutil.copy(f'{S}/{f}',f'{D}/public/{f}')
for d in ('fonts','media'): shutil.copytree(f'{S}/{d}',f'{D}/public/{d}')
h=open(f'{S}/index.html',encoding='utf-8').read()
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
<meta property="og:image" content="{URL}card.jpg">
<meta property="og:image:type" content="image/jpeg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="סיטי הול ירושלים">
<meta name="twitter:card" content="summary_large_image">
'''
a='<meta name="theme-color"'; assert h.count(a)==1; h=h.replace(a,og+a)
open(f'{D}/public/index.html','w',encoding='utf-8').write(h)
for f in ('card.jpg','touch.png'): shutil.copy(f'{H}/{f}',f'{D}/public/{f}')
open(f'{D}/public/_headers','w').write('''/*
  X-Robots-Tag: noindex
  X-Content-Type-Options: nosniff
  Referrer-Policy: strict-origin-when-cross-origin
''')
open(f'{D}/netlify.toml','w').write('[build]\n  publish = "public"\n')
tot=0
for r,_,fs in os.walk(D):
    for f in fs: p=os.path.join(r,f); s=os.path.getsize(p); tot+=s; print(f'{s/1e6:7.2f} MB  {p}')
print(f'{tot/1e6:.1f} MB altogether')
