import json,sys,time,urllib.request,urllib.parse
UA="GrandKifisiaResearchBot/1.0 (hobby game research; python urllib)"
def get(params):
  u="https://commons.wikimedia.org/w/api.php?"+urllib.parse.urlencode(dict(params,format='json'))
  for k in range(4):
    try:
      r=urllib.request.urlopen(urllib.request.Request(u,headers={'User-Agent':UA}),timeout=40);return json.load(r)
    except Exception as e:
      print('retry',e,file=sys.stderr);time.sleep(20*(k+1))
  return {}
if __name__=='__main__':
  for q in sys.argv[1:]:
    d=get({'action':'query','list':'search','srnamespace':6,'srlimit':50,'srsearch':q})
    print('==',q,d.get('query',{}).get('searchinfo'))
    for x in d.get('query',{}).get('search',[]): print(x['title'])
    time.sleep(7)
