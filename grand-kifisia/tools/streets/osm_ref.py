#!/usr/bin/env python3
"""streets verification, step 1: independent reference vectors straight from OpenStreetMap (kif.osm), NOT from the game map pipeline.
Projection (docs/ARCHITECTURE.md): x = (lon - 23.8125) * 87716, z = -(lat - 38.0727) * 110998 (metres, origin Platanos square).
Output tools/streets/osm_ref.json: {ways:[{id,name,nameEn,hw,tags,pts}], nodes:{kind:[[x,z,id,tags]]}, kerbs:[...], sidewalkWays:[...]}"""
import xml.etree.ElementTree as ET, json, os, sys, collections
ROOT=os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))
SRC=os.path.join(ROOT,'kif.osm'); OUT=os.path.join(os.path.dirname(os.path.abspath(__file__)),'osm_ref.json')
X=lambda lon:(lon-23.8125)*87716; Z=lambda lat:-(lat-38.0727)*110998
B=[-700,-760,1230,400]  # map bounds + margin
nodes={};ntags={};ways=[]
for ev,el in ET.iterparse(SRC,events=('end',)):
    if el.tag=='node':
        i=el.get('id');x=X(float(el.get('lon')));z=Z(float(el.get('lat')));nodes[i]=(round(x,3),round(z,3))
        t={c.get('k'):c.get('v') for c in el.findall('tag')}
        if t: ntags[i]=t
        el.clear()
    elif el.tag=='way':
        t={c.get('k'):c.get('v') for c in el.findall('tag')};nd=[c.get('ref') for c in el.findall('nd')]
        if 'highway' in t or t.get('barrier') or t.get('area:highway') or t.get('railway'): ways.append((el.get('id'),t,nd))
        el.clear()
    elif el.tag=='relation': el.clear()
KEEPT=('highway','name','name:en','int_name','width','lanes','oneway','sidewalk','sidewalk:left','sidewalk:right','sidewalk:both','footway','surface','junction','est_width',
       'lanes:forward','lanes:backward','turn:lanes','cycleway','parking:lane:both','parking:both','parking:left','parking:right','parking:lane:left','parking:lane:right','maxspeed','area','barrier','kerb','area:highway','railway','crossing','layer','bridge','tunnel','service','access','sidewalk:width','sidewalk:both:width','sidewalk:left:width','sidewalk:right:width','width:carriageway','oneway:bicycle')
W=[]
for wid,t,nd in ways:
    pts=[nodes[n] for n in nd if n in nodes]
    if not pts: continue
    if all(not(B[0]<p[0]<B[2] and B[1]<p[1]<B[3]) for p in pts): continue
    W.append({'id':'w'+wid,'name':t.get('name',''),'nameEn':t.get('name:en') or t.get('int_name') or '','hw':t.get('highway') or ('area:'+t['area:highway'] if t.get('area:highway') else ('barrier:'+t['barrier'] if t.get('barrier') else 'rail:'+t.get('railway',''))),
              'tags':{k:v for k,v in t.items() if k in KEEPT},'nodes':['n'+n for n in nd],'pts':[[round(p[0],2),round(p[1],2)] for p in pts]})
# point features (street furniture etc.) -> kind
def kind(t):
    a=t.get('amenity');h=t.get('highway');b=t.get('barrier');l=t.get('leisure');m=t.get('man_made');n=t.get('natural');tou=t.get('tourism');hi=t.get('historic');s=t.get('shop')
    if h=='crossing' or t.get('railway')=='crossing': return 'crossing'
    if h=='traffic_signals': return 'signal'
    if h=='stop': return 'stop'
    if h=='give_way': return 'giveway'
    if h=='bus_stop' or t.get('public_transport')=='platform' and t.get('bus')=='yes': return 'bus'
    if h=='street_lamp': return 'lamp'
    if h=='speed_camera': return 'speed_camera'
    if h=='turning_circle': return None
    if a=='bench' or l=='picnic_table': return 'bench'
    if a=='waste_basket': return 'basket'
    if a=='recycling' or a=='waste_disposal': return 'recycle'
    if a in('fountain',): return 'fountain'
    if a=='drinking_water': return 'water'
    if a=='post_box': return 'post_box'
    if a=='telephone': return 'telephone'
    if a=='vending_machine': return 'vending'
    if a=='bicycle_parking': return 'bike_parking'
    if a=='motorcycle_parking': return 'moto_parking'
    if a=='atm': return 'atm'
    if a=='clock': return 'clock'
    if a=='taxi': return 'taxi'
    if a=='toilets': return 'toilets'
    if a=='shelter': return 'shelter'
    if a=='charging_station': return 'charging'
    if a=='bicycle_rental': return 'bike_rental'
    if s=='kiosk': return 'kiosk'
    if b in('bollard','kerb','gate','lift_gate','block','planter','cycle_barrier','entrance','swing_gate','sliding_gate','height_restrictor','chain','fence','wall'): return 'barrier_'+b
    if n=='tree': return 'tree'
    if m=='flagpole': return 'flagpole'
    if m=='manhole' or t.get('manhole'): return 'manhole'
    if m in ('street_cabinet','utility_pole') or t.get('power') in ('pole',): return 'cabinet' if m=='street_cabinet' else 'pole'
    if tou=='artwork': return 'artwork'
    if hi in ('memorial','monument'): return 'memorial'
    if tou=='information': return 'info'
    if t.get('railway') in ('subway_entrance','train_station_entrance') : return 'subway_entrance'
    if t.get('playground'): return 'play'
    if t.get('kerb') : return 'kerb'
    return None
N=collections.defaultdict(list)
for i,t in ntags.items():
    k=kind(t)
    if not k: continue
    x,z=nodes[i]
    if not(B[0]<x<B[2] and B[1]<z<B[3]): continue
    N[k].append([round(x,2),round(z,2),'n'+i,{kk:vv for kk,vv in t.items() if kk in ('name','crossing','crossing:markings','crossing_ref','kerb','tactile_paving','traffic_signals','direction','highway','amenity','barrier','species','genus','leaf_type','denotation','backrest','material','colour','shelter','bench','bin','route_ref','support','lamp_mount','light:method','operator','vending','capacity','height','width')}])
# node usage on ways (to know where crossings sit on which way)
onw=collections.defaultdict(list)
for w in W:
    for n in w['nodes']: onw[n].append(w['id'])
for k in N:
    for f in N[k]: f.append(onw.get(f[2],[]))
json.dump({'src':'kif.osm (OpenStreetMap, ODbL)','proj':'x=(lon-23.8125)*87716, z=-(lat-38.0727)*110998','ways':W,'nodes':N},open(OUT,'w'),ensure_ascii=False,separators=(',',':'))
c=collections.Counter(w['hw'] for w in W);print('ways',len(W),c.most_common(30))
print('nodes',{k:len(v) for k,v in sorted(N.items(),key=lambda a:-len(a[1]))})
tc=collections.Counter()
for w in W:
    for k in w['tags']: tc[k]+=1
print('tags',tc.most_common(60))
