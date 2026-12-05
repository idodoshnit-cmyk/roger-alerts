# fetch imageinfo (url, licence, author, size) for Commons files and download a 1280px thumb: python3 -I imginfo.py outdir "File:A" "File:B" ...
import json, sys, time, urllib.request, urllib.parse, os
UA = "GrandKifisiaResearchBot/1.0 (game research; non-commercial)"
def get(url, raw=False):
    wait=10
    for i in range(12):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA}), timeout=60) as r:
                return r.read() if raw else json.load(r)
        except urllib.error.HTTPError as e:
            if e.code==429: time.sleep(max(wait,int(e.headers.get('retry-after') or 0))); wait=min(wait*2,300); continue
            raise
out=sys.argv[1]; os.makedirs(out,exist_ok=True); info={}
for i,t in enumerate(sys.argv[2:]):
    q=dict(action='query',titles=t,prop='imageinfo',iiprop='url|extmetadata|size',iiurlwidth=1280,format='json')
    d=get("https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(q)); time.sleep(7)
    p=list(d['query']['pages'].values())[0]; ii=p['imageinfo'][0]; em=ii.get('extmetadata',{})
    rec=dict(title=t,url=ii['descriptionurl'],thumb=ii.get('thumburl'),w=ii['width'],h=ii['height'],licence=em.get('LicenseShortName',{}).get('value'),
             author=em.get('Artist',{}).get('value'),date=em.get('DateTimeOriginal',{}).get('value'),desc=em.get('ImageDescription',{}).get('value'))
    info[t]=rec; print(json.dumps(rec,ensure_ascii=False)[:600])
    fn=os.path.join(out,'c%02d.jpg'%i); open(fn,'wb').write(get(rec['thumb'],raw=True)); time.sleep(7)
json.dump(info,open(os.path.join(out,'info.json'),'w'),ensure_ascii=False,indent=1)
