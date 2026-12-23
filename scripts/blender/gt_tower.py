"""GT Tower East over the retained Gangnam Station commercial block.

Local Y up, Z south. See gt_tower.md for sources, dimensions and fit.
Run Blender from the project root, followed by compress-heroes.mjs.
"""
from math import pi, sin, cos
from pathlib import Path
import sys

import bpy
from mathutils import Vector, geometry

ROOT = Path(__file__).resolve().parents[2]
sys.path.insert(0, str(ROOT/'scripts/blender'))
from sky_hyperion import Plane, Surface, linear
from gt_tower_glass import BAYS, ROWS, Glass, face_uv, tile_uv
from gt_tower_plan import D, W, TOP, ID, START, U, V, project, ring

OUTPUT = ROOT/'public/models/heroes'/(ID+'.glb')
class Fins(Surface):
    # Share the vertices along each curved ribbon. Keep sharp returns at the
    # edges so that a highlight flows up a fin without wrapping onto its web.
    def __init__(self):
        super().__init__('Graphite_Fins', .295,.45)
        self.continuous = []

    def strip(self, rows, side, color):
        self.continuous.append(range(len(self.faces),len(self.faces)+len(rows)-1))
        first = len(self.points)
        for j,row in enumerate(rows):
            self.points.extend((x,-z,y) for x,y,z in row[side:side+2])
            self.colors.extend([linear(color,1)]*2)
            if j:
                a = first+2*(j-1)
                self.faces.append((a,a+1,a+3,a+2))

    def emit(self):
        n = super().emit()
        mesh = bpy.data.meshes[self.name]
        smooth = [False]*len(mesh.polygons)
        for indexes in self.continuous:
            for index in indexes:
                smooth[index] = True
        mesh.polygons.foreach_set('use_smooth',smooth)
        mesh.update()
        return n


bronze = Fins()
base = Surface('Granite_and_garden', .71,.075)
glass = Glass()
GRAPHITE, SHADE, ALLOY = 0x2c3743, 0x151e2b, 0x969e9f
SLATE, SILL, LINTEL = 0x424c52, 0x78888d, 0x5a6468
PALE, CEILING, CEDAR = 0xc2c6bf, 0x827966, 0x8c6447
AXES = (1,0), (0,-1), (-1,0), (0,1)
SLICES = 26
EAVE = TOP-.28
RIM = .986


def world(u,y,v):
    x,z = project(u,v)
    return x,y,z


plan = Plane(world)


def curve(u,v,t):
    """Two gentle reverse bends. The four corners have different inclinations
    while each glass course is ruled, with the published office grid inside.
    The amplitude and phasing are visual estimates from street photographs.
    """
    p,q = (u-U)*2/W,(v-V)*2/D
    s,h = sin(4*pi*t),sin(8*pi*t)
    du = -s*(1.98+.17*p+.26*q) + .29*h*q
    dv = .67*s + (1.63-.21*p-.15*q)*(cos(4*pi*t)-(2*t-1)**12) + .28*h*p
    return u+du, v+dv


def wall(k, along, t, depth=0, rise=0):
    a,b = AXES[k]
    length = W if k%2 else D
    u = U+along*a-b*length/2
    v = V+along*b+a*length/2
    x,z = curve(u,v,t)
    return world(x-b*depth,START+(EAVE-START)*t+rise,z+a*depth)


def mix(a, b, t):
    return tuple(x+(y-x)*t for x,y in zip(a,b))


def band(at, low, high, outer, inner, face, back, ends=()):
    # Four sides of a continuous belt. Adjacent walls share the mitres.
    a,b = at(low,outer)
    c,d = at(high,outer)
    e,f = at(low,inner)
    g,h = at(high,inner)
    bronze.add([a,b,d,c],face)
    bronze.add([f,e,g,h],back)
    bronze.add([c,d,h,g],face)
    bronze.add([e,f,b,a],back)
    for i in ends:
        bronze.add(([e,a,c,g],[b,f,h,d])[i],face)


def curtain(k):
    count = BAYS[k]
    length = D if k%2 else W
    bay = length/count
    # Only four spans across each elevation. Floor seams, shadows and the
    # reflected skyline move continuously across the complete curtain.
    for j in range(SLICES):
        t,r = j/SLICES, (j+1)/SLICES
        if j == SLICES-1:
            r = RIM
        # A texel is about 54 cm tall. Split the glass at each estimated
        # 68 mm floor joint, preserving the ruling between the fins.
        def on_glass(u,h):
            a = length*(u-.5)
            return mix(wall(k,a,t),wall(k,a,r),(h-t)/(r-t))
        step = .068/(EAVE-START)
        lines = sorted([t,r]+[h for n in range(1,ROWS)
                              for h in (n/ROWS,n/ROWS+step) if t<h<r])
        for lo,hi in zip(lines,lines[1:]):
            for i in range(4):
                u,v = i/4,(i+1)/4
                coords = ((u,lo),(v,lo),(v,hi),(u,hi))
                pts = [on_glass(a,h) for a,h in coords]
                # Use the dark edge of the soffit swatch. Sharing the
                # glass positions keeps both sides on the same GLB grid.
                joint = ((lo+hi)*ROWS/2) % 1 < step*ROWS
                uv = [tile_uv(3,.06,.06)]*4 if joint else [face_uv(k,a,h) for a,h in coords]
                glass.add(pts,uv)
        # An opaque backing casts the silhouette and hides the upper slab
        # from below. The garden remains open to the sky through the top rim.
        l,r0 = -length/2,length/2
        base.add([wall(k,a,h,-.24) for a,h in
                  ((l,t),(r0,t),(r0,r),(l,r))], SHADE)
        if j>=SLICES-4:
            base.add([wall(k,a,h,-.24) for a,h in
                      ((r0,t),(l,t),(l,r),(r0,r))], 0x526b79)
    # Thin fins have a black web, a dark front and a brighter return. Their
    # varying inclination is geometry so grazing reflections switch as one
    # walks around the corner. Half-width corner ribs meet the next side.
    for i in range(count+1):
        a = -length/2+i*bay
        edge = i in (0,count)
        w = .067 if edge else .058
        depth = .395 if edge else .34
        left = SHADE if k%2==0 else 0x263545
        right = 0x687175 if k%2 else 0x435366
        section = ((-w,-.052),(-w,depth),(w,depth),(w,-.052))
        # Meet the final course of glass before turning in to the roof.
        def row(t,profile=section):
            return [wall(k,a+dx,t,d,.28 if t==1 else 0) for dx,d in profile]
        rows = [row(j/SLICES) for j in range(SLICES)] + [row(RIM),row(1)]
        for side,shade in enumerate((left,GRAPHITE,right)):
            bronze.strip(rows,side,shade)
        # The two fins at a corner share a diagonal across their caps.
        cap = section
        if i==0:
            cap = ((.052,-.052),(-w,w))+section[1:]
        elif i==count:
            cap = section[:3]+((w,w),(-.052,-.052))
        bronze.add(row(0,cap)[::-1], SHADE)
        bronze.add(row(1,cap), LINTEL)
        bronze.add([rows[-2][3],rows[-2][0],rows[-1][0],rows[-1][3]], GRAPHITE)
    # The owner's photos show slotted rails above the roof garden. Fit
    # the inside and outside of each band to the actual bend of the fins.
    rim = START+(EAVE-START)*RIM
    def rail(y,d):
        def end(side):
            s = side*length/2
            a = wall(k,s,RIM,d)
            b = wall(k,s,1,d,.28) if y>=rim else wall(k,s,1-1/SLICES,d)
            x,_,z = mix(a,b,(y-rim)/(b[1]-rim))
            dx,dz = project(*(side*d*v for v in AXES[k]))
            return x+dx,y,z+dz
        return end(-1),end(1)
    for y,h in ((rim-.12,.24),(EAVE-.87,.145),(EAVE-.14,.14)):
        band(rail,y,y+h,.095,-.21,SLATE,ALLOY)


def dome(x,y,z,rx,h,rz,color,seed):
    n = 6
    def rim(scale,lift,phase):
        return [world(x+rx*scale*cos(phase+2*pi*i/n),
                      y+h*(lift+.038*sin(i+seed)),z+rz*scale*sin(phase+2*pi*i/n)) for i in range(n)]
    bottom,middle,tip = rim(.92,0,seed),rim(.84,.46,seed+.27),world(x,y+h,z)
    for i in range(n):
        base.add([bottom[i-1],middle[i-1],middle[i],bottom[i]],color,.70+.1*cos(i))
        base.add([middle[i-1],tip,middle[i]],color,1+.23*sin(i+seed))


def garden():
    """Timber, a pale gravel court, hedges, a bench and an open steel canopy."""
    y = 119.18
    corners = [curve(U+i*W/2,V+j*D/2,(y-START)/(EAVE-START))
               for i,j in ((-1,-1),(-1,1),(1,1),(1,-1))]
    base.add([world(x,y,z) for x,z in corners],SLATE)
    def block(m,x,d,f,w,h,b,c):
        plan.box(m,U+x,y+f,V+d,w,h,b,c)
    block(base,-1,-1,0,26,.13,32,CEDAR)
    for i in range(50):
        block(base,-1,-16.55+.63*i,.13,26,.012,.027,0x644833)
    block(base,-1,3,.13,10.7,.04,13.3,0xcac9bb)
    for x in (-6.61,4.61):
        block(base,x,3,.14,.49,.10,14.2,PALE)
    for d in (-3.9,9.9):
        block(base,-1,d,.14,10.8,.10,.42,PALE)
    # Set back mechanical rooms and their shaded intake blades.
    block(base,1,-10,.14,22,5.8,9.2,LINTEL)
    for i in range(4):
        block(bronze,-6.8+5.2*i,-5.33,.66,3.96,3.24,.22,SHADE)
        for j in range(8):
            block(bronze,-6.8+5.2*i,-5.12,.72+j*.41,3.96,.069,.21,SILL)
    for i in range(2):
        block(base,-5+9*i,-9,5.94,6,1.06,5.6,SILL)
        block(bronze,-5+9*i,-9,7,5.55,.075,5.15,GRAPHITE)
    for i,x in enumerate((-10,9)):
        block(base,x,3,.14,3.9,.65,16.4,0x797f74)
        block(base,x,3,.79,3.36,.07,15.8,0x393d2d)
        for n in range(8):
            dome(U+x,y+.85,V-3.3+n*1.88,1.43,1.52+1.65*((n+i)%2),1.43,
                 [0x506546,0x617644,0x758459][(n+i)%3],i*7+n)
        block(base,x,13,.16,5.62,.48,.84,0x7b7160)
        block(base,x,13,.64,5.72,.090,.90,CEDAR)
        block(base,x,13.36,.73,5.72,.55,.11,CEDAR)
    for x in (-7.2,5.2):
        for d in (-3.9,10):
            block(bronze,x,d,.12,.28,4.59,.28,ALLOY)
        block(bronze,x,3,4.71,.31,.52,14.5,ALLOY)
    for n in range(13):
        block(bronze,-1,-3.9+1.15*n,5.22,13.42,.19,.22,PALE)
    for n in range(4):
        block(base,-1,9.4-n*3.65,.24,10.6,.026,.06,0xbebbaa)
    block(glass,1,-5.24,4.89,20,.07,.12,6)


def edges():
    # The 10 cm inside return at #12 disappears behind the glass offset.
    # Meet its two neighbours on their existing lines. Keep the short
    # outside facets at #7 (toward the avenue) and #10 (the stair).
    p = [Vector(q) for q in ring(23)]
    v = p[1]-p[0]
    w = p[12]-p[11]
    p[0] += v*((p[11]-p[0]).cross(w)/v.cross(w))
    p.pop()
    tangents = [(p[(i+1)%len(p)]-a).normalized() for i,a in enumerate(p)]
    turn = [tangents[i-1].cross(t)/(1+tangents[i-1].dot(t))
            for i,t in enumerate(tangents)]
    for j,a in enumerate(p):
        b = p[(j+1)%len(p)]
        plane = Plane(world,*b,*(-tangents[j]))
        yield j,plane,(a-b).length,turn[(j+1)%len(p)],turn[j]


def podium():
    # The south wall descends towards the street. Start its upper glazing
    # above the actual shop windows. On the other sides wait until all of
    # the existing perpendicular signs have cleared the fascia.
    for j,p,L,left_slope,right_slope in edges():
        lower = 3.52 if j==8 else 7.54
        def limits(d):
            return -left_slope*d,L+right_slope*d
        def section(y,d):
            return [p(x,y,d) for x in limits(d)]
        left,right = limits(.118)
        cols = max(1,round(L/2.12))
        gap = (20.6,23.7)
        for i in range(cols):
            a = i*L/cols if i else left
            b = (i+1)*L/cols if i+1<cols else right
            tile = (1,0,2,1,2,0,0)[(2*j+i//2)%7] if j in (0,8,9) else 1
            # Recess the pane between the two canopy sections. The sign
            # case starts at 12 cm, its mounting arms reach 13 cm.
            deep = j==8 and gap[0]<a and b<gap[1]
            p.panel(glass,a,b,lower,12.39,.098 if deep else .118,tile)
            p.box(bronze,a+.04,lower,.164,.085,12.39-lower,.155,GRAPHITE)
        for y,thick,color in ((lower-.15,.15,GRAPHITE),(10.68,.105,SHADE),
                              (12.32,.19,SLATE),(12.51,.11,SILL)):
            if j==8 and y<lower:
                # Set the sill back too. Otherwise it cuts across the
                # bottom of the blade in both viewing directions.
                for n in range(3):
                    def run(y,d):
                        lo,hi = limits(d)
                        xs = (lo,*gap,hi)
                        return [p(x,y,d) for x in xs[n:n+2]]
                    ends = ((0,),(),(1,))[n]
                    band(run,y,y+thick,.102,-.018,color,color,ends)
                    if n!=1:
                        band(run,y,y+thick,.292,.102,color,color,(0,1))
            else:
                ends = (int(j==9),) if j in (7,9) and y<lower else ()
                band(section,y,y+thick,.292,-.018,color,color,ends)
        if j==8:
            # Turn the clerestory back onto the shop wall at both ends.
            for n in (0,1):
                face = [section(t,d)[n] for t,d in
                        ((lower,-.018),(lower,.118),(7.39,.118),(7.39,-.018))]
                bronze.add(face[::-1] if n else face,GRAPHITE)
        if j in (0,8,9):
            p.box(glass,L/2,12.346,.3005,L-.16,.039,.029,6)
        if j==8:
            # A slim dark canopy like the entrance photograph. The wall's
            # projecting restaurant sign sits just beyond its right edge.
            for left,right in ((.36,gap[0]),(gap[1],L-.31)):
                w = right-left
                p.box(bronze,(left+right)/2,4.28,1.10,w,.31,2.31,GRAPHITE)
                p.box(bronze,(left+right)/2,4.50,2.26825,w,.09,.0265,ALLOY)
                n = max(1, round(w/2.2))
                for i in range(n):
                    u = left+w*(i+.5)/n
                    p.box(glass,u,4.245,1.41,.12,.045,.12,4)
                p.box(glass,(left+right)/2,4.334,2.256,w-.22,.033,.024,6)
            for y in (6.75,9.33):
                p.box(bronze,L/2,y,.20,L,.072,.168,SLATE)
    # Cover the actual stepped map roof rather than replacing it with the
    # much larger oriented bounding rectangle. Two inset service decks.
    pts = ring(23)
    for tri in geometry.tessellate_polygon([[Vector(q) for q in pts]]):
        a,b,c = (Vector(pts[i]) for i in tri)
        det = (b-a).cross(c-a)
        if abs(det)>.02:
            base.add([world(pts[i][0],12.475,pts[i][1]) for i in (tri[::-1] if det>0 else tri)],0x4f5c62)
    for u in (-13,-3,7):
        plan.box(base,u,12.48,28,8.0,.095,3.65,0x677276)
        plan.box(bronze,u,12.58,28,7.7,.12,3.38,0x36434c)
        for n in range(6):
            plan.box(bronze,u,12.70,26.64+n*.54,7.9,.076,.086,SILL)
    for u in (3,9):
        plan.box(base,u,12.475,-26,4,1,4.8,SILL)
        plan.box(bronze,u,13.475,-26,3.7,.16,4.55,GRAPHITE)
    # Over the open west return, the skin folds down into an illuminated
    # reveal. No new post or collision touches the retained stair volume.
    plan.box(bronze,U,START-.35,V,W+.30,.35,D+.30,GRAPHITE)
    plan.box(base,-11.81,START-.43,1,11.7,.08,39.12,0x464343)
    for n in range(12):
        z = -17+n*3.25
        plan.box(bronze,-11.79,START-.48,z,11.83,.06,.12,SHADE)
        for u in (-16,-8):
            plan.box(glass,u,START-.50,z+1.46,.24,.09,.24,4)
    for x in (-17.5,-15.65,-10.8,-6.4):
        plan.box(bronze,x,START-.56,1.3,.18,.17,39.65,SLATE)
    plan.box(glass,-17.62,START-.561,1.25,.062,.064,39.39,6)


def build(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    for i in range(4):
        curtain(i)
    podium()
    garden()
    for mat in (bronze,base,glass):
        print('GT Tower',mat.name,mat.emit(),'triangles')
        if bpy.data.meshes[mat.name].validate():
            raise ValueError('Invalid mesh '+mat.name)
    bpy.ops.export_scene.gltf(filepath=str(out),export_format='GLB',export_yup=True,
                              export_texcoords=True,export_tangents=False,export_animations=False,
                              export_materials='EXPORT',export_lights=False,export_cameras=False)


if __name__=='__main__':
    build(Path(sys.argv[sys.argv.index('--')+1]) if '--' in sys.argv else OUTPUT)
