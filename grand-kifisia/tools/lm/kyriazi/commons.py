import json,time,urllib.request,urllib.parse,sys
UA='GrandKifisiaResearch/1.0 (open-licence reference search for a hobby game; python urllib)'
out=sys.argv[1]
def get(params):
  url='https://commons.wikimedia.org/w/api.php?'+urllib.parse.urlencode(params)
  for k in range(6):
    try:
      r=urllib.request.urlopen(urllib.request.Request(url,headers={'User-Agent':UA}),timeout=40)
      return json.load(r)
    except urllib.error.HTTPError as e:
      if e.code==429: time.sleep(30*(k+1)); continue
      raise
  return {}
res={}
qs=[('search','Κυριαζή Κηφισιά'),('search','Kyriazi Kifisia'),('search','Kyriazi Kifissia'),('search','Κυριαζή Κηφισιάς'),('geo','38.0714|23.8136'),('geo','38.0708|23.8132'),('search','Kifisia shopping street'),('search','Κηφισιά καταστήματα')]
for kind,q in qs:
  if kind=='search': d=get({'action':'query','list':'search','srsearch':q,'srnamespace':6,'format':'json','srlimit':50}); res[q]=[x['title'] for x in d.get('query',{}).get('search',[])]
  else: d=get({'action':'query','list':'geosearch','gscoord':q,'gsradius':200,'gsnamespace':6,'gslimit':100,'format':'json'}); res[q]=[(x['title'],x['lat'],x['lon']) for x in d.get('query',{}).get('geosearch',[])]
  json.dump(res,open(out,'w'),ensure_ascii=False,indent=1); time.sleep(12)
print('done')
