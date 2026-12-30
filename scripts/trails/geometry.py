"""Offline OSM geometry. Only join ways sharing an endpoint, never bridge gaps."""
from math import cos, radians, hypot, ceil

def distance(a,b):
    return hypot((b[0]-a[0])*111195,(b[1]-a[1])*111195*cos(radians((a[0]+b[0])/2)))

def project(point, a, b):
    scale = 111195*cos(radians(point[0]))
    dx, dy = (b[1]-a[1])*scale,(b[0]-a[0])*111195
    x, y = (point[1]-a[1])*scale,(point[0]-a[0])*111195
    u = min(1,max(0,(x*dx+y*dy)/(dx*dx+dy*dy or 1)))
    return hypot(x-u*dx,y-u*dy),u

def simplify(points, tolerance=4):
    """Iterative Douglas-Peucker, then bound edge length for the spatial index."""
    keep = {0,len(points)-1}
    stack = [(0,len(points)-1)]
    while stack:
        i,j = stack.pop()
        error,split = max(((project(points[k],points[i],points[j])[0],k)
                           for k in range(i+1,j)), default=(0,0))
        if error>tolerance:
            keep.add(split)
            stack.extend([(i,split),(split,j)])
    result = [points[0]]
    for i in sorted(keep)[1:]:
        a,b = result[-1],points[i]
        n = max(1,ceil(distance(a,b)/90))
        for k in range(1,n+1):
            p = tuple(round((x+(y-x)*k/n)*1e5)/1e5 for x,y in zip(a,b))
            if distance(p,result[-1])>.5:
                result.append(p)
    result[0] = tuple(round(v*1e5)/1e5 for v in points[0])
    return result

def chains(relation,tags):
    """Consume each member once. Prefer adjacent members in route order."""
    bike = relation['tags']['route']=='bicycle'
    paths, adjacent = {},{}
    for i,m in enumerate(relation['members']):
        if m['type']!='way' or m['role'] not in ('','forward','backward','main'):
            continue
        t=tags.get(m['ref'],{})
        if (t.get('highway') in ('motorway','construction','proposed') or
            t.get('route')=='ferry' or not t.get('highway') or
            t.get('bicycle' if bike else 'foot',t.get('access')) in ('no','private','military')):
            continue
        pts=[(q['lat'],q['lon']) for q in m.get('geometry',[])]
        if len(pts)<2 or pts[0]==pts[-1]:
            continue
        paths[i]=pts
        for p in (pts[0],pts[-1]):
            adjacent.setdefault(p,[]).append(i)
    while paths:
        start=next(iter(paths))
        run=paths.pop(start)
        for direction in (1,-1):
            last=start
            while True:
                options=[i for i in adjacent[run[-1]] if i in paths]
                if not options:
                    break
                i=min(options,key=lambda k:abs(k-last-direction))
                segment=paths.pop(i)
                if segment[0]!=run[-1]:
                    segment.reverse()
                run.extend(segment[1:])
                last=i
            run.reverse()
        yield run

def lengths(path):
    ds=[0]
    for a,b in zip(path,path[1:]):
        ds.append(ds[-1]+distance(a,b))
    return ds

def stages(path,limit):
    """Split long paths into roughly equal legs with identical shared endpoints."""
    points=simplify(path)
    ds=lengths(points)
    if ds[-1]<450:
        return
    n=ceil(ds[-1]/limit)
    last=0
    for k in range(1,n):
        idx=min(range(last+1,len(ds)),key=lambda i:abs(ds[i]-ds[-1]*k/n))
        yield points[last:idx+1]
        last=idx
    yield points[last:]

def amenities(points, nodes):
    ds=lengths(points)
    marks=[]
    ys,xs=zip(*points)
    south,north=min(ys)-.001,max(ys)+.001
    west,east=min(xs)-.001,max(xs)+.001
    for n in nodes:
        y,x=n['lat'],n['lon']
        if not (south<=y<=north and west<=x<=east):
            continue
        t=n['tags']
        if t.get('access') in ('no','private'):
            continue
        kind=t.get('tourism') if t.get('tourism')=='viewpoint' else t.get('amenity','guidepost')
        if kind not in ('bench','viewpoint','shelter','drinking_water','guidepost'):
            continue
        d,at=min((dist,ds[i]+u*(ds[i+1]-ds[i])) for i,(a,b) in enumerate(zip(points,points[1:]))
                 for dist,u in [project((y,x),a,b)])
        if d<=(60 if kind=='viewpoint' else 35):
            marks.append([round(at),kind,n['id'],round(y*1e5),round(x*1e5)])
    return sorted(marks)
