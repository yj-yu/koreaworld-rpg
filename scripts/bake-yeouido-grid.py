# Python 3.10+, Shapely 2.1+. Run with the export from yeouido-grid-input.mjs.
# OSM contributors, ODbL 1.0. Save these api.openstreetmap.org/api/0.6/
# map.json?bbox= extracts and relation/7550666/full.json in the input directory.
from pathlib import Path
import sys,json,math,collections
import numpy as np
from scipy.ndimage import maximum_filter,gaussian_filter
import shapely as s
from shapely.geometry import Point,LineString,Polygon,box
root=Path(sys.argv[1])
out=Path(sys.argv[2])
def load(name):return json.loads((root/(name+'.json')).read_bytes())
def xy(n):return ((n['lon']-126.978)*88237.380641,(37.5665-n['lat'])*110950)
nodes={};ways={}
bounds={'northwest':[126.907,37.526,126.932,37.538],'southwest':[126.907,37.513,126.929,37.5265],
        'southeast':[126.928,37.513,126.948,37.529],'northeast':[126.931,37.5288,126.944,37.534]}
for name in ['boundary',*bounds]:
    for a in load(name)['elements']:
        if 'lon' in a:nodes[a['id']]=a
        if 'nodes' in a:ways[a['id']]=a
def line(w):return LineString([xy(nodes[i]) for i in w['nodes']])
park=Polygon(s.line_merge(s.MultiLineString([line(ways[i]) for i in [1339883015,522082053,1339883003]])).coords,[line(ways[522082054]).coords])
zone=park.buffer(70)
s.prepare(zone)
raw=load('gridraw')
def chunks(geom):
    a,b,c,d=geom.bounds
    for x in range(math.floor(a/50),math.floor(c/50)+1):
        for z in range(math.floor(b/50),math.floor(d/50)+1):
            yield x,z
cells={}
for x,z in chunks(zone):
    q=box(x*50,z*50,x*50+50,z*50+50)
    if zone.intersects(q):
        heights=[raw['terrain'][str(x*5+i)][z*5+j-320] for j in range(6) for i in range(6)]
        cells[x,z]=[x,z,heights,[],[],[],round(q.intersection(park).area,2)]
def parts(g,kind):
    if g.is_empty:return
    if g.geom_type==kind:yield g
    elif hasattr(g,'geoms'):
        for h in g.geoms:yield from parts(h,kind)
def local(x,z,p):return [round((p[0]-50*x)*100),round((p[1]-50*z)*100)]
# Avoid painting turf or pavement over the dedicated water plaza mesh.
source=Path(__file__).resolve().parents[1]/'public/hanriver/yeouido-data.js'
plaza=json.loads(source.read_text(encoding='utf8').split('export default ')[1].strip().rstrip(';'))
pool=s.union_all([Polygon([(pt[0],pt[2]) for pt in ring]).buffer(0) for ring in plaza['floors']]).buffer(.05)
def add(g,kind,key):
    if kind and pool.intersects(g):g=g.difference(pool)
    if g.is_empty:return
    for x,z in chunks(g):
        if (x,z) not in cells:continue
        q=s.clip_by_rect(g,50*x,50*z,50*x+50,50*z+50)
        for p in parts(q,'Polygon'):
            if p.area<.015:continue
            rings=[[k for a in list(r.coords)[:-1] for k in local(x,z,a)] for r in [p.exterior,*p.interiors]]
            cells[x,z][3].append([kind,key,*rings])
def marker(p,kind,angle=0):
    x,z=math.floor(p.x/50),math.floor(p.y/50)
    if (x,z) in cells:cells[x,z][4].append([kind,*local(x,z,p.coords[0]),round(angle,3)])
def pos(p):return list(zip(p[::2],p[1::2]))
obstacles=[];rows=[];cross=[];walk=[];drive=[];roadways=[]
for c,width,p in raw['roads']:
    l=LineString(pos(p))
    if not zone.intersects(l):continue
    obstacles.append(l.buffer(width/2+.85,quad_segs=2))
    if c<6:drive.append(l.buffer(width/2,quad_segs=2))
for p in raw['buildings']:
    if len(p)>=6:obstacles.append(Polygon(pos(p)).buffer(1.2))
for k,w in sorted(ways.items()):
    t=w.get('tags',{})
    if not t:continue
    l=line(w)
    if 628566372<=k<=628566376:
        add(Polygon(l).buffer(0) if l.is_closed else l.buffer(1.2,cap_style=2),17,k)
        if k in (628566373,628566374,628566375):
            p=l.interpolate(.5,normalized=True)
            marker(Point(p.x-9.2,p.y+3.5),10,-.31 if k==628566373 else .31)
        continue
    if not zone.intersects(l):continue
    if k in (1103219397,1103219398):
        basin=Polygon(l).buffer(0)
        obstacles.append(basin.buffer(1.8))
        add(basin.buffer(1.6).difference(basin),16,k)
        add(basin,15,k)
        continue
    h=t.get('highway');n=t.get('natural')
    if n=='tree_row':rows.append(l.intersection(zone));continue
    if t.get('name')=='여의동로' and h=='secondary' and k in [219690909,474507377]:roadways.append(l)
    if l.is_closed:
        kind=None
        if t.get('landuse')=='grass' or n=='grassland':kind=1
        if t.get('landuse')=='forest' or n in ('wood','scrub'):kind=2
        if t.get('amenity')=='parking' and k!=487940847:kind=3
        if t.get('leisure')=='pitch':kind=4
        if t.get('area')=='yes' and h in ('footway','pedestrian','path'):kind=5
        if kind:
            poly=Polygon(l).buffer(0).intersection(zone)
            if kind>=3:obstacles.append(poly)
            add(poly,kind,k)
            continue
    if h not in ['footway','pedestrian','cycleway','steps','path'] or t.get('bridge') or t.get('tunnel') or t.get('indoor') or t.get('layer','0')!='0':continue
    if k in (402253987,402253988):continue
    if t.get('footway')=='crossing':
        cross.append((l,k));continue
    width={'footway':2.6,'pedestrian':4.5,'cycleway':3.3,'steps':3.2,'path':1.8}[h]
    try:width=min(12,max(1,float(t.get('width',width))))
    except ValueError:pass
    l=l.intersection(zone)
    poly=l.buffer(width/2,quad_segs=3)
    obstacles.append(poly.buffer(.8));walk.append(poly)
    # Grey asphalt and pale edge lines on the photographed east cycle track.
    if k in (617983172,1413180615,1386092669,967754371,1413180620,1413180617):
        # Sandy promenade, drainage border and shaded inland paths.
        add(poly,18 if k in (617983172,1413180615,1386092669) else 19,k)
        if k in (617983172,1413180615,1386092669):
            add(l.offset_curve(width/2-.07).buffer(.075),20,k)
    elif k in {1386914384,1386914387,1386914392,636064595,828792400,538875760,
               925101301,925101302,925101313,224899188,633535416,359930766,585895789}:
        add(poly,12,k)
        for sign in (-1,1):add(l.offset_curve(sign*(width/2-.14)).buffer(.048),13,k)
    else:add(poly,6 if h=='cycleway' else (26 if t.get('surface')=='wood' else 7) if h=='steps' else 5,k)
    if h=='steps':
        for stair in parts(l,'LineString'):
            count=max(1,round(int(t['step_count'])*stair.length/line(w).length)) if t.get('step_count','').isdigit() else max(1,round(stair.length/.42))
            for i in range(count):
                a=stair.interpolate(i*stair.length/count);b=stair.interpolate(i*stair.length/count+.07)
                add(LineString([a,b]).buffer(width*.48,cap_style=2),10,k)
            if stair.length<8 or t.get('handrail')=='no':continue
            for side in (-1,1):
                sidepath=stair.offset_curve(side*(width/2-.12))
                n=max(1,math.ceil(sidepath.length/1.6))
                for i in range(n):
                    a=sidepath.interpolate(i/n,normalized=True)
                    b=sidepath.interpolate((i+1)/n,normalized=True)
                    tile=(math.floor(a.x/50),math.floor(a.y/50))
                    if tile in cells:
                        cells[tile][4].append([26,*local(*tile,(a.x,a.y)),round(math.atan2(b.y-a.y,b.x-a.x),5),round(a.distance(b),3),int(i==n-1)])
    if h=='cycleway':add(l.buffer(.048,quad_segs=1),8,k)
# Red safety paving on photographed stretches of Yeouiseo-ro.
# Limit paint to the mapped carriageway close to the selected samples.
import csv
with open(Path(__file__).with_name('yeouido-survey.csv'),encoding='utf8') as file:
    survey={int(row[0]):Point(int(row[1])*50+25,int(row[2])*50+25) for row in list(csv.reader(file))[1:]}
paintZone=s.union_all([survey[i].buffer(37) for i in (46,48,51,58,59,61,101,107,108,112,120,124)])
for c,w,p in raw['roads']:
    if c!=2 or w<8:continue
    for segment in parts(LineString(pos(p)).intersection(paintZone),'LineString'):
        if segment.length<6:continue
        add(segment.buffer(w/2-.35,cap_style=2),23,0)
        for side in [-1,1]:
            add(segment.offset_curve(side*.14).buffer(.071,cap_style=2),24,0)
            add(segment.offset_curve(side*(w/2-.54)).buffer(.063,cap_style=2),25,0)
# Parking rows follow mapped service aisles. Widths, occupancy and
# planted strips are estimated, never use the bridge deck as lot terrain.
lots=s.union_all([Polygon(line(ways[k])).buffer(0) for k in
                  [394095881,402253982,445157984,522082056,591814033]])
aisles=[line(w) for w in ways.values() if w.get('tags',{}).get('service')=='parking_aisle'
        and lots.intersects(line(w))]
clearance=s.STRtree([a.buffer(2.86) for a in aisles]+walk+drive)
occupied=[];medians=[]
for l in aisles:
    if l.length<24 or l.length>148 or len(l.simplify(.7).coords)!=2:continue
    (x0,z0),(x1,z1)=l.coords[0],l.coords[-1]
    angle=math.atan2(z1-z0,x1-x0)
    c,d=math.cos(angle),math.sin(angle)
    for sign in [-1,1]:
        def at(u,v):return (x0+c*u-sign*d*v,z0+d*u+sign*c*v)
        for j in range(int((l.length-7)/2.65)):
            u=4.8+j*2.65
            pad=Polygon([at(u+a,v) for a,v in [(-1.29,3.17),(1.29,3.17),(1.29,8.3),(-1.29,8.3)]])
            if not lots.contains(pad) or len(clearance.query(pad,predicate='intersects')):continue
            if any(g.intersects(pad) for g in occupied):continue
            occupied.append(pad)
            add(LineString([at(u-1.3,3.2),at(u-1.3,8.24),at(u+1.3,8.24),at(u+1.3,3.2)]).buffer(.05,cap_style=2),21,0)
            p=Point(at(u,5.72))
            if (j+round(x0)+sign)%6 not in (0,1):marker(p,18,-angle+(math.pi if sign<0 else 0))
            if x0>-3600 and sign==1:
                median=LineString([at(u-1.31,8.98),at(u+1.31,8.98)]).buffer(.51,cap_style=2)
                if lots.contains(median) and not len(clearance.query(median,predicate='intersects')):
                    medians.append((median,j%4==2))
stalls=s.STRtree(occupied)
for median,tree in medians:
    if len(stalls.query(median,predicate='intersects')):continue
    add(median,22,0)
    if tree:marker(median.centroid,1,6)
# Crossing stripes follow the walking direction. Exclude areas outside paved routes.
paved=s.union_all(drive+walk)
for l,k in cross:
    # Continue the walking surface through median refuges between carriageways.
    add(l.buffer(1.9 if l.length<10 else 3.4,cap_style=2).difference(paved),5,k)
    for j in range(math.floor(l.length)):
        a=l.interpolate(j+.25);b=l.interpolate(j+.77)
        add(LineString([a,b]).buffer(2 if l.length<10 else 3.5,cap_style=2).intersection(paved),9,k)
# The roadside promenade continues between the two park-side subway exits.
doors=[]
for i in range(4):
    p=Point(xy(nodes[3403232528+i]))
    marker(p,[13,12,11,14][i],.799)
    doors.append(p.buffer(5.8))
    add(p.buffer(5.5,quad_segs=4),5,3403232528+i)
for i in [0,1]:
    p=doors[i].centroid
    path=min(walk,key=lambda l:p.distance(l))
    from shapely.ops import nearest_points
    add(LineString(nearest_points(p,path)).buffer(2.5),5,3403232528+i)
# North fence, shade tents and seats, spacing estimated from street-level views.
for j in range(19):
    p=Point(-5198+j*9,3600+j*1.46)
    if not any(g.intersects(p.buffer(3.5)) for g in walk) and all(Polygon(line(ways[wid])).distance(p)>4 for wid in (1103219397,1103219398)):
        marker(p,9,.161)
        obstacles.append(p.buffer(3.1))
for j in range(0,154,4):
    marker(Point(-5215+j,3588+j*.16),15,.159)
for x,z in [(-4799,3694),(-4802,3693),(-4643,3750),(-4646,3749),(-4471,3865),(-4474,3864)]:
    if not any(g.intersects(Point(x,z).buffer(.8)) for g in walk):marker(Point(x,z),16,.39)
blocked=s.STRtree(obstacles+doors)
# Meta / WRI CHMv2, CC BY 4.0. Cells use the same metric raster, so
# boundary trees are not selected twice. Heights estimate crowns, not trunks.
canopy=np.load(root/'canopy.npy')
assert canopy.shape==(2600,3600) and int(canopy.max())<100
stats={}
for (x,z),cell in cells.items():
    u=x*50+6250;v=z*50-3250
    tile=canopy[v:v+50,u:u+50]
    stats[str(x)+','+str(z)]=[int((tile>=4).sum()),int(tile.max()),sum(k==1 for k,*_ in cell[4])]
placed=set()
def ground(p):
    x,z=math.floor(p.x/50),math.floor(p.y/50)
    if (x,z) not in cells:return 0
    return cells[x,z][2][round((p.y-z*50)/10)*6+round((p.x-x*50)/10)]/100
def crown(p):
    i,j=int(p.x+6250),int(p.y-3250)
    return int(canopy[j-1:j+2,i-1:i+2].max())

def plant(p):
    if not zone.contains(p) or ground(p)<4.5 or pool.intersects(p) or len(blocked.query(p,predicate='intersects')):return
    x,z=math.floor(p.x/4),math.floor(p.y/4)
    if any((x+i,z+j) in placed for i in [-1,0,1] for j in [-1,0,1]):return
    placed.add((x,z));marker(p,1,max(4,min(17,crown(p))))
    if crown(p)<=7 and min(p.distance(survey[i]) for i in (224,191,212,174,181,190,201,209,290,300))<37 and not len(blocked.query(p.buffer(1.25),predicate='intersects')):
        marker(p,28,p.x%6.28)
    if -3890<p.x<-3760 and 4400<p.y<4480 and crown(p)>=5 and not len(blocked.query(p.buffer(1.15),predicate='intersects')):
        marker(p,8)
for r in rows:
    for l in parts(r,'LineString'):
        for j in range(2,int(l.length),8):plant(l.interpolate(j))
openings=s.STRtree(walk+doors+[l.buffer(3) for l,k in cross])
for l in roadways:
    if l.coords[-1][0]<l.coords[0][0]:l=LineString(list(l.coords)[::-1])
    # Finish the verges alongside the game's 14 m roadway, leaving the junction open.
    for j in range(30,int(l.length)-30,3):
        p=l.interpolate(j)
        if not len(openings.query(p,predicate='intersects')) and p.x<-3940:marker(p,3)
    for side in [-1,1]:
        add(l.offset_curve(side*7.24).buffer(.125,cap_style=2),11,0)

        strip=l.offset_curve(side*10.6)
        add(strip.buffer(3.3,cap_style=2),5,0)
        for j in range(7,int(strip.length)-8,9):plant(strip.interpolate(j))
    edge=l.offset_curve(-7.5)
    for j in range(28,int(edge.length)-21,33):
        p=edge.interpolate(j);b=edge.interpolate(j+1)
        if not len(openings.query(p,predicate='intersects')):
            marker(p,2,math.atan2(b.y-p.y,b.x-p.x))
    for j in range(23,int(edge.length)-24,3):
        a=edge.interpolate(j);b=edge.interpolate(j+3)
        if len(openings.query(LineString([a,b]),predicate='intersects')):continue
        x,z=math.floor(a.x/50),math.floor(a.y/50)
        if (x,z) in cells:cells[x,z][5].append([*local(x,z,a.coords[0]),*local(x,z,b.coords[0])])
# Offset crossing next to Yeouinaru station. Endpoints inferred from the
# sidewalk and junction, not a surveyed crossing line.
for distance in (-19,19):
    for j in range(-7,7):
        def point_at(u,v):return (-4014.1+.71*u-.704*v,4400.2+.704*u+.71*v)
        add(Polygon([point_at(u,v) for u,v in [(distance-2,j),(distance+2,j),(distance+2,j+.52),(distance-2,j+.52)]]),9,0)
# Tactile paving and short steel bollards visible by the crossing.
for distance in (-19,19):
    for side in (-1,1):
        def pt(u,v):return (-4014.1+.71*u-.704*v,4400.2+.704*u+.71*v)
        add(Polygon([pt(distance+a,side*b) for a,b in [(-2,7.44),(2,7.44),(2,8.13),(-2,8.13)]]),14,0)
        for off in [-2.1,0,2.1]:marker(Point(pt(distance+off,side*8.34)),4)
        marker(Point(pt(distance+2.75*side,side*7.75)),5,.79 if side<0 else .79+math.pi)
for i in [357836060,357949079]:
    marker(Point(xy(nodes[i])),6,.79 if i==357836060 else .79+math.pi)
# Plant only short, discontinuous hedges along the photographed verge.
for wid in [1386914392,1386914387,1386914384]:
    route=line(ways[wid]).offset_curve(2.95)
    for i in range(3,int(route.length)-2,2):
        a=route.interpolate(i);b=route.interpolate(i+1.85)
        if i%28<6 or len(blocked.query(LineString([a,b]),predicate='intersects')):continue
        marker(a,7,math.atan2(b.y-a.y,b.x-a.x))
# Pick walkable edges near the photographed fixtures. Reject vehicle
# lanes, doors and water. These offsets are inferred, not surveyed.
def placeNear(i,kind,clearance,angle=0):
    p=survey[i]
    for r in range(0,24,2):
        for j in range(12):
            a=j*math.pi/6
            q=Point(p.x+math.cos(a)*r,p.y+math.sin(a)*r)
            if ground(q)<4.4 or not park.contains(q) or len(blocked.query(q.buffer(clearance),predicate='intersects')):continue
            if min(g.distance(q) for g in walk)>5:continue
            marker(q,kind,angle)
            return
placeNear(217,22,3.1,.69)
for i in (248,257,269,280):placeNear(i,23,.56)
for i in (153,160):placeNear(i,24,.75,.43)
for i in (277,290):placeNear(i,21,1.2,.64)
# Shallow tiered seating next to the riverside promenade. Individual
# blocks keep their bases on the slope. Skip the dedicated fountain mesh.
for ref in (174,181,195,206,373):
    middle=survey[ref]
    angle=.43 if ref!=373 else .78
    # Look inland for the first continuous unblocked row by a path.
    for depth in range(0,32,2):
        run=[]
        for offset in range(-18,19,2):
            q=Point(middle.x+offset*math.cos(angle)-depth*math.sin(angle),middle.y+offset*math.sin(angle)+depth*math.cos(angle))
            if (park.contains(q) and not pool.intersects(q.buffer(2.5)) and ground(q)>4.2
                    and not len(blocked.query(q.buffer(2.1),predicate='intersects'))
                    and len(openings.query(q.buffer(14),predicate='intersects'))):
                run.append(q)
            elif len(run)<4:run=[]
            else:break
        if len(run)>=4:
            for q in run:
                marker(q,27,angle)
                obstacles.append(q.buffer(2.15))
            break
blocked=s.STRtree(obstacles+doors)
# River-facing sections of the two mapped plaza boundaries. Leave
# openings next to connecting ramps. Posts follow the local terrain.
for wid in (1455693889,1455690891):
    ring=line(ways[wid])
    for j in range(0,int(ring.length)-3,3):
        a=ring.interpolate(j);b=ring.interpolate(j+3)
        if a.y>.54*(a.x+4535)+3759 or abs(a.x-b.x)<2:continue
        if min(a.distance(survey[i]) for i in (195,213,221))>45:continue
        if ground(a)<3.5 or len(openings.query(LineString([a,b]),predicate='intersects')):continue
        marker(a,25,math.atan2(b.y-a.y,b.x-a.x))
# Lower Han path and Saetgang access. Follow the actual mapped bends.
# The parallel planted shoulder stops before junctions.
for wid in (636064595,828792400,224899188,633535416,359930766):
    path=line(ways[wid])
    if path.coords[0][0]>path.coords[-1][0]:path=LineString(list(path.coords)[::-1])
    side=-1 if wid in (224899188,633535416) else 1
    verge=path.offset_curve(side*3.85)
    for j in range(4,int(verge.length)-4,3):
        a=verge.interpolate(j);b=verge.interpolate(j+2.85)
        if not zone.contains(a) or ground(a)<3.8:continue
        if len(blocked.query(LineString([a,b]).buffer(.5),predicate='intersects')):continue
        ang=math.atan2(b.y-a.y,b.x-a.x)
        if wid in (636064595,828792400):marker(a,20,ang)
        elif j%21<13:marker(a,19,ang)
# Low slatted seats by the bend near the park golf promenade.
for wid in (1386092669,1413180617):
    path=line(ways[wid])
    for step in (56,123,174):
        a=path.interpolate(step);b=path.interpolate(step+1)
        ang=math.atan2(b.y-a.y,b.x-a.x)
        for side in (-1,1):
            p=Point(a.x-side*math.sin(ang)*3.3,a.y+side*math.cos(ang)*3.3)
            if not park.contains(p) or ground(p)<4 or len(blocked.query(p.buffer(1.22),predicate='intersects')):continue
            marker(p,21,ang)
            break
# Irregular low shrubs on the inside of the lower riverside path.
for wid in (617983172,1413180615):
    l=line(ways[wid])
    for j in range(3,int(l.length)-3,3):
        p=l.interpolate(j)
        if p.y<4970 or math.sin(j*.092)<-.26:continue
        for side in [-1,1]:
            a=l.interpolate(j-1);b=l.interpolate(j+1)
            theta=math.atan2(b.y-a.y,b.x-a.x)
            q=Point(p.x-side*math.sin(theta)*4,p.y+side*math.cos(theta)*4)
            if park.contains(q) and ground(q)>3.8 and crown(q)>=3 and not len(blocked.query(q.buffer(.85),predicate='intersects')):
                marker(q,19,theta)
# The OSM fingers terminate in the basin. Join them to the curved deck
# using the crossbars visible on the marina map. Their widths are estimated.
for wid in [628566372,628566373,628566374,628566375]:
    l=line(ways[wid])
    start,end=sorted(l.coords,key=lambda pt:pt[1])
    angle=math.atan2(end[1]-start[1],end[0]-start[0])
    def offset(pt,d):return (pt[0]+math.sin(angle)*d,pt[1]-math.cos(angle)*d)
    if wid!=628566372:
        add(LineString([offset(start,-9),offset(start,9)]).buffer(1.22,cap_style=2),17,0)
    if wid>=628566374:
        mid=l.interpolate(.49,normalized=True)
        add(LineString([offset(mid.coords[0],-6),offset(mid.coords[0],6)]).buffer(.75),17,0)
    add(LineString([end,(-5860,3519)]).buffer(1.21),17,0)
deck=Polygon(line(ways[628566353])).buffer(4.4)
add(deck,17,628566353)
add(LineString([(-5861,3533),(-5861,3548)]).buffer(2),17,0)
marker(Point(-5861,3518),17)
for x,z in chunks(park):
    if (x,z) in cells and cells[x,z][6]>0:
        q=box(50*x,50*z,50*x+50,50*z+50)
        add(q.intersection(park),0,7550666)
# Local maxima over the full raster, strongest candidates first. Use a
# consistent tie break on flat crowns. Ignore buildings, paths and platforms.
smooth=gaussian_filter(canopy.astype(np.float32),1.1)
peaks=(smooth>=3.7)&(smooth==maximum_filter(smooth,size=9))
v,u=np.nonzero(peaks)
for n in np.argsort(-smooth[v,u],kind='stable'):
    plant(Point(int(u[n])-6249.5,int(v[n])+3250.5))
for (x,z),cell in cells.items():
    stats[str(x)+','+str(z)][2]=sum(k==1 for k,*_ in cell[4])
(root/'canopy-audit.json').write_text(json.dumps(stats),encoding='utf8')
values=list(cells.values())
print(len(values),sum(c[6]>0 for c in values),sum(len(c[4]) for c in values),sum(len(c[5])for c in values),collections.Counter(r[0]for c in values for r in c[3]))
out.write_text('// OpenStreetMap contributors, ODbL 1.0, relation 7550666. Meta and WRI CHMv2 (2026), CC BY 4.0, derived tree positions. See scripts/yeouido-grid.md.\nexport default [\n'+',\n'.join(json.dumps(c,separators=(',',':'))for c in values)+'\n];\n',encoding='utf8')
