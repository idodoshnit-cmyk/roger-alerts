#!/usr/bin/env python3
"""Fetch a few open-licence Commons photos near the Agora (reference for lm-agora). Polite: >=8 s between requests, long backoff on 429.
Usage: python3 -I fetch_commons.py <outdir>"""
import sys,os,json,time,urllib.request,urllib.parse
OUT=sys.argv[1];UA='GrandKifisiaResearchBot/1.0 (open-licence reference photos for a game; low volume)'
FILES=['File:Οικία Περράκη, Κηφισσιά 0914.jpg','File:Οδός Κολοκοτρώνη, Κηφισιά 0907.jpg']
def get(url,binary=False):
    for k in range(8):
        try:
            r=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=60);d=r.read()
            if not binary and d[:1]!=b'{': raise Exception('not json: '+d[:80].decode('utf8','ignore'))
            return d
        except Exception as e:
            w=60*(k+1);print('retry in',w,'s:',e,flush=True);time.sleep(w)
    raise SystemExit('gave up')
meta={}
for i,f in enumerate(FILES):
    q=urllib.parse.quote(f)
    d=json.loads(get('https://commons.wikimedia.org/w/api.php?action=query&titles='+q+'&prop=imageinfo&iiprop=url%7Cextmetadata&iiurlwidth=1280&format=json'))
    p=list(d['query']['pages'].values())[0];ii=p['imageinfo'][0];m=ii['extmetadata']
    lic=m.get('LicenseShortName',{}).get('value','?');art=m.get('Artist',{}).get('value','?')
    time.sleep(8);img=get(ii['thumburl'],True)
    name='commons_%02d_%s.jpg'%(i+3,'CCBYSA' if 'BY-SA' in lic else 'CCBY' if 'BY' in lic else 'REFONLY')
    open(os.path.join(OUT,name),'wb').write(img);meta[name]={'title':f,'url':ii['descriptionurl'],'licence':lic,'artist':art}
    print('saved',name,lic,flush=True);time.sleep(8)
json.dump(meta,open(os.path.join(OUT,'commons_meta.json'),'w'),ensure_ascii=False,indent=1)
