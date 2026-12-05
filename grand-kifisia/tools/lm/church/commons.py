# Commons research helper for lm-church: geosearch + category + imageinfo with polite backoff.
import json, sys, time, urllib.request, urllib.parse, os
UA = "GrandKifisiaResearchBot/1.0 (game research; non-commercial)"
OUT = sys.argv[1]
def get(params, tries=12):
    url = "https://commons.wikimedia.org/w/api.php?" + urllib.parse.urlencode(params)
    wait = 10
    for i in range(tries):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": UA})
            with urllib.request.urlopen(req, timeout=40) as r:
                return json.load(r)
        except urllib.error.HTTPError as e:
            if e.code == 429:
                ra = int(e.headers.get('retry-after') or 0)
                time.sleep(max(wait, ra)); wait = min(wait * 2, 300); continue
            raise
    raise RuntimeError("gave up")
res = {}
res['geo'] = get(dict(action='query', list='geosearch', gscoord='38.07003|23.81222', gsradius=180, gslimit=100, gsnamespace=6, format='json'))
time.sleep(8)
for q in ['Αγίου Δημητρίου Κηφισιά', 'Agios Dimitrios Kifisia', 'Μητροπολιτικός ναός Κηφισιάς', 'Kifisia church', 'Αγίων Τεσσαράκοντα Κηφισιά']:
    res['s:' + q] = get(dict(action='query', list='search', srsearch=q, srnamespace=6, srlimit=50, format='json'))
    time.sleep(8)
json.dump(res, open(OUT, 'w'), ensure_ascii=False, indent=1)
print('ok')
