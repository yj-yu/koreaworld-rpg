"""Select roadside walls and railings beside civilian housing."""
import json
from pathlib import Path
from collections import Counter
import math

import osmium
import shapely as sg

from sources import FILES, verified, project, country
from streets import road_spec


def candidates():
    src = 'north-korea.osm.pbf'
    verified((src, FILES[src]))
    region = country()
    sg.prepare(region)

    def geometry(w, closed=False):
        pts = [(n.lon, n.lat) for n in w.nodes if n.location.valid()]
        if closed and len(pts) >= 4 and pts[0] == pts[-1]:
            poly = project(sg.Polygon(pts))
            return poly if poly.is_valid else poly.buffer(0)
        if len(pts) >= 2:
            return project(sg.LineString(pts))

    fences, gates = [], []
    kinds = ['wall', 'fence', 'hedge', 'gate', 'lift_gate', 'entrance', 'swing_gate']
    for o in (osmium.FileProcessor(src).with_locations('flex_mem')
              .with_filter(osmium.filter.TagFilter(*(('barrier', k) for k in kinds)))):
        kind = o.tags.get('barrier')
        if o.is_node() and kind in kinds[3:] and o.location.valid():
            gates.append(project(sg.Point(o.location.lon, o.location.lat)))
        if not o.is_way() or kind not in kinds[:3] or len(o.nodes) < 2:
            continue
        if any(k in o.tags for k in ('military', 'boundary', 'access', 'historic',
                                     'natural', 'building', 'tourism', 'name', 'operator')):
            continue
        if o.tags.get('landuse') not in (None, 'residential', 'farmyard', 'allotments'):
            continue
        if o.tags.get('fence_type') in ('barbed_wire', 'razor_wire', 'chain_link'):
            continue
        if not o.nodes[0].location.valid():
            continue
        x, y = o.nodes[0].lon, o.nodes[0].lat
        if ((x - 125.755) * 86)**2 + ((y - 39.03) * 111)**2 < 24**2:
            continue
        if not sg.contains_xy(region, x, y):
            continue
        line = geometry(o)
        if line is None or not 6 <= line.length < 1000:
            continue
        fences.append((o.id, kind, line))
    print('edges', len(fences), Counter(q[1] for q in fences), flush=True)
    idx = sg.STRtree([p for _, _, p in fences])
    towns, estates = set(), set()
    homes = Counter()
    streets, avoid = {}, set()
    housing = ['residential', 'detached', 'house', 'apartments', 'semidetached_house',
               'dormitory', 'terrace', 'bungalow']
    paths = ['residential', 'service', 'track', 'living_street', 'unclassified', 'tertiary',
             'secondary', 'footway', 'path', 'pedestrian', 'steps', 'cycleway', 'primary']
    managed = ['industrial', 'commercial', 'military', 'construction', 'railway', 'cemetery']
    tags = [('building', k) for k in housing]
    tags += [('highway', k) for k in paths]
    tags += [('landuse', k) for k in ['residential', 'farmyard'] + managed]
    tags += [('amenity', k) for k in ['school', 'hospital', 'prison', 'kindergarten']]
    for way in (osmium.FileProcessor(src).with_locations('flex_mem')
                .with_filter(osmium.filter.EntityFilter(osmium.osm.WAY))
                .with_filter(osmium.filter.TagFilter(*tags))):
        t = dict(way.tags)
        residential = t.get('building') in housing
        road = t.get('highway') in paths
        line = geometry(way, not road)
        if line is None or line.is_empty:
            continue
        found = idx.query(line, predicate='dwithin', distance=31 if residential else 19 if road else 6)
        if not len(found):
            continue
        if t.get('landuse') in managed or 'military' in t or t.get('amenity') in ('prison', 'school', 'hospital', 'kindergarten'):
            avoid.update(map(int, found))
        elif t.get('landuse') in ('residential', 'farmyard'):
            dest = towns if t.get('landuse') == 'residential' else estates
            dest.update(map(int, found))
        elif residential:
            homes.update(map(int, found))
        elif road:
            spec = road_spec(t)
            for j in found:
                streets.setdefault(int(j), []).append((way.id, t['highway'], spec, line))
    keep = [i for i in range(len(fences)) if i in streets and i not in avoid
            and (i in towns or i in estates or homes[i] > 0)]
    print('housing',len(towns),len(estates),len(homes),'roads',len(streets),'keep',len(keep),
          Counter(fences[i][1] for i in keep),flush=True)
    return fences,gates,streets,keep,towns,estates,homes

def frontages(walls, gates):
    # Leave the two sides of each junction open. Cut before shortening long
    # runs so no panel can span a gate, a footpath or a vehicle entrance.
    entries = sg.STRtree(gates)
    pieces = []
    for fid, kind, source, streets, residential, farm, houses in walls:
        outer = sg.LineString(source)
        nearby = [(key, k, spec, sg.LineString(pts)) for key, k, spec, pts in streets]
        cuts, sides = [], []
        for key, k, spec, line in nearby:
            width = .05 * spec[2] if spec else 1.5
            if line.distance(outer) > max(17, width+14):
                continue
            cuts.append(line.buffer(1.6+width, quad_segs=3))
            if spec and k not in ('steps', 'path') and spec[0] >= 2:
                sides.append((key, line, width, k))
        if not sides:
            continue
        doors = entries.query(outer, predicate='dwithin', distance=3.75)
        for j in doors:
            cuts.append(gates[j].buffer(2.9, quad_segs=6))
        line = outer.difference(sg.union_all(cuts))
        if line.is_empty:
            continue
        for edge in sg.get_parts(line):
            # Keep long edges in their mapped direction. Any chord here stays
            # within 20 cm of the recorded line before rounding to the grid.
            pts = list(edge.simplify(.19).coords)
            for a, b in zip(pts, pts[1:]):
                size = math.dist(a,b)
                if size < 7.45:
                    continue
                vx, vz = (b[0]-a[0])/size, (b[1]-a[1])/size
                count = math.ceil(size / 20.8)
                room = size / count
                length = min(17.4,room - (3.4 if count > 1 else 1.86))
                if length < 5.5:
                    continue
                for i in range(count):
                    x = round(a[0]+vx*room*(i+.5), 1)
                    z = round(a[1]+vz*room*(i+.5), 1)
                    mid = sg.Point(x,z)
                    best = None
                    for key,road,w,k in sides:
                        d = mid.distance(road)
                        gap = d-w
                        if gap < 1.59 or gap > 13.5:
                            continue
                        p = road.interpolate(road.project(mid))
                        side = (vx*(p.y-z)-vz*(p.x-x))/d
                        if abs(side) < .947:
                            continue
                        ux, uz = (vx,vz) if side>0 else (-vx,-vz)
                        pair=(gap,ux,uz,key,k)
                        if best is None or best[0]>gap:
                            best=pair
                    if best is None:
                        continue
                    gap,ux,uz,key,k=best
                    heading=round(math.atan2(uz,ux)*32768/math.pi)&65535
                    along = sg.LineString([(x+t*ux,z+t*uz) for t in (-length/2,length/2)])
                    if any(c.distance(along)<.13 for c in cuts):
                        continue
                    pieces.append([fid,kind,x,z,heading,math.floor(length*10),round(10*gap),
                                   key,k,int(farm),int(residential),min(houses,10)])
    return pieces


def main():
    fences, gates, streets, keep, towns, estates, homes = candidates()
    walls = []
    for i in keep:
        key, kind, line = fences[i]
        near = [[u, v, t, list(s.coords)] for u, v, t, s in streets[i]]
        walls.append([key, kind, list(line.coords), near, i in towns, i in estates, homes[i]])
    rows = frontages(walls, gates)
    Path('wall-frontages.json').write_text(json.dumps(rows, separators=(',', ':')))
    print(len(rows), 'roadside sections')


if __name__ == '__main__':
    main()
