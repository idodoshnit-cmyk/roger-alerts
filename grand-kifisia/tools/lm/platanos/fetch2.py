import urllib.request,urllib.parse,json,time,sys,os
UA='GrandKifisiaResearchBot/1.0 (open-source game research; non-commercial; python-urllib)'
OUT=sys.argv[1]
def get(url,binary=False):
    for k in range(12):
        try:
            r=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=60);d=r.read()
            if not binary:
                t=d.decode('utf8')
                if t.startswith('You are making too many'):raise Exception('429text')
                return json.loads(t)
            return d
        except Exception as e:
            w=min(900,90*(k+1));print('retry',k,e,'wait',w,flush=True);time.sleep(w)
    return None
API='https://commons.wikimedia.org/w/api.php?'
res={}
d=get(API+urllib.parse.urlencode({'action':'query','format':'json','generator':'geosearch','ggscoord':'38.0726|23.8119','ggsradius':160,'ggsnamespace':6,'ggslimit':60,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':1280}))
pages=(d or {}).get('query',{}).get('pages',{})
for p in pages.values():
    ii=(p.get('imageinfo') or [{}])[0];em=ii.get('extmetadata',{})
    res[p['title']]={'thumb':ii.get('thumburl'),'lic':em.get('LicenseShortName',{}).get('value'),'artist':em.get('Artist',{}).get('value'),'desc':(em.get('ImageDescription',{}).get('value') or '')[:200],'page':ii.get('descriptionurl')}
json.dump(res,open(OUT+'/geo.json','w'),ensure_ascii=False,indent=1);print('geo',len(res),flush=True)
time.sleep(10)
for q in ['Ταφικό μνημείο Κηφισιάς','Roman tomb Kifissia']:
    d=get(API+urllib.parse.urlencode({'action':'query','format':'json','generator':'search','gsrsearch':q,'gsrnamespace':6,'gsrlimit':10,'prop':'imageinfo','iiprop':'url|extmetadata','iiurlwidth':1280}))
    for p in (d or {}).get('query',{}).get('pages',{}).values():
        ii=(p.get('imageinfo') or [{}])[0];em=ii.get('extmetadata',{})
        res[p['title']]={'thumb':ii.get('thumburl'),'lic':em.get('LicenseShortName',{}).get('value'),'artist':em.get('Artist',{}).get('value'),'desc':(em.get('ImageDescription',{}).get('value') or '')[:200],'page':ii.get('descriptionurl'),'q':q}
    json.dump(res,open(OUT+'/geo.json','w'),ensure_ascii=False,indent=1);print(q,'ok',flush=True);time.sleep(10)
