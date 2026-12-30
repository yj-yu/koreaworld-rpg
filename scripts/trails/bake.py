"""Bake independently loadable ODbL trail stages. See docs/trails.md."""
import hashlib, json, re, sys
from pathlib import Path
from geometry import chains, stages, amenities, lengths
from terrain import elevation, prefetch

ROOT=Path(__file__).resolve().parents[2]
OUT=ROOT/'public/data/trails'
CYCLE='3868090,6374513,8288722,8283141'
WALK='3793206,3809942,3878188,4869085,5232945,5458299,6089470,6089589,9149294,9149725,9173551,9180869,10275760,10275761,10287476,11484965,11485443,11485444,11485470,11485471,11494404,15635353,15635389,15635509,15635510,15635568,15635696,15635697,15635698,15635711,15662694,15662861,15663108,15663109,15664473,15664838,15664903,15688853,15688948,15688970,15689317,15691452,16162516,16569254,16569670,16569672,16569674,17412311,17967618,18183918,18184377,18476749,22123162'

def download(cache):
    import urllib.parse,urllib.request
    for name,q in [('osmwalk',f'rel(id:{WALK});out geom;way(r);out tags;'),
                   ('osmcycle',f'rel(id:{CYCLE});out geom;way(r);out tags;'),
                   ('osmnodes',f'rel(id:{WALK},{CYCLE});way(r)->.w;'
                    "(node(around.w:65)[tourism=viewpoint];node(around.w:40)[amenity~'^(bench|shelter|drinking_water)$'];"
                    "node(around.w:25)[information=guidepost];);out body;")]:
        path=cache/(name+'.json')
        if path.exists():
            continue
        url='https://overpass-api.de/api/interpreter?'+urllib.parse.urlencode({'data':'[out:json][timeout:55];'+q})
        req=urllib.request.Request(url,headers={'User-Agent':'KoreaWorldRPG/1 (https://github.com/yj-yu/koreaworld-rpg)'})
        raw=urllib.request.urlopen(req,timeout=80).read()
        if not json.loads(raw).get('elements') or 'remark' in json.loads(raw):
            raise ValueError('Incomplete Overpass response')
        path.write_bytes(raw)

def category(name,bike):
    if bike: return 'cycle'
    if '올레' in name: return 'olle'
    if '비렁' in name: return 'island'
    if '지리산' in name: return 'jiri'
    if '평화' in name: return 'peace'
    if any(s in name for s in ('해안','마실길','아라메길')): return 'coast'
    return 'hill'

def write(file,data):
    text=json.dumps(data,ensure_ascii=False,separators=(',',':'))
    (OUT/file).write_bytes((text+'\n').encode())

def pack(key,points,cache,nodes,paths):
    ds=lengths(points)
    encoded=[]
    prev=[0,0,0]
    heights=[]
    for p in points:
        h=elevation(cache,p)
        heights.append(h)
        row=[round(v*1e5) for v in p]+[h]
        encoded.extend(x-y for x,y in zip(row,prev))
        prev=row
    # Ignore minor DEM noise until the vertical change reaches 5 m.
    last=heights[0]
    gain=0
    for h in heights:
        if abs(h-last)>=5:
            gain+=max(0,h-last)
            last=h
    marks=amenities(points,nodes)
    revision=hashlib.sha256(json.dumps(encoded).encode()).hexdigest()[:12]
    paths[key]=dict(version=1,key=key,revision=revision,path=encoded,marks=marks)
    return dict(key=key,revision=revision,lat=points[0][0],lon=points[0][1],
                length=round(ds[-1]),gain=gain,high=max(heights),views=sum(m[1]=='viewpoint' for m in marks))

def publish(rows,paths):
    # Group neighbouring stages to keep the site's bootstrap version table small.
    for i in range(0,len(rows),18):
        chunk=rows[i:i+18]
        number=i//18
        for row in chunk:
            row['pack']=number
        write(f'pack-{number}.json',dict(version=1,paths={r['key']:paths[r['key']] for r in chunk}))
    write('catalog.json',dict(version=1,rows=rows))

def bake(cache, reviewed=None):
    cache.mkdir(parents=True,exist_ok=True)
    dem=cache/'dem'
    dem.mkdir(exist_ok=True)
    OUT.mkdir(parents=True,exist_ok=True)
    download(cache)
    def read(name):
        return json.loads((cache/(name+'.json')).read_bytes())['elements']
    nodes=read('osmnodes')
    rows=[]
    paths={}
    for group in ('osmwalk','osmcycle'):
        raw=read(group)
        tags={e['id']:e.get('tags',{}) for e in raw if e['type']=='way'}
        for rel in raw:
            if rel['type']!='relation': continue
            name=re.split(' \\(Ollegil| \\(한티',rel['tags']['name'])[0].replace(chr(8211),'-')
            bike=group=='osmcycle'
            run=0
            for chain in chains(rel,tags):
                legs=list(stages(chain,12500 if bike else 5500))
                if not legs: continue
                run+=1
                prefetch(dem,(p for leg in legs for p in leg))
                for part,leg in enumerate(legs,1):
                    key=f"{rel['id']}-{run}-{part}"
                    row=pack(key,leg,dem,nodes,paths)
                    row.update(name=name,group=category(name,bike),run=run,part=part,parts=len(legs))
                    rows.append(row)
    if reviewed:
        from durunubi import append_reviewed
        append_reviewed(reviewed, rows, paths, dem, pack, prefetch)
    publish(rows, paths)
    print(len(rows),'legs',sum(r['length'] for r in rows)/1000,'km',sum(r['views'] for r in rows),'views')

if __name__=='__main__':
    import argparse
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('cache', type=Path)
    parser.add_argument('--durunubi', type=Path, help='Reviewed GPX manifest')
    args = parser.parse_args()
    bake(args.cache, args.durunubi)
