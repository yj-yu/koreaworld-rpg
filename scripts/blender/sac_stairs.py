"""Seoul Arts Center, the outdoor square on the north approach.

https://www.sac.or.kr/site/main/content/stairsSquare
Photos orginfo_img3-1 to 3 show stone paving, trimmed beds, a broad flight
beside an unstepped route, and pairs of lights on a single arm. The exact
alignment, post spacing and number of steps are estimates for the game DEM.
The Vitamin Station interior and seasonal event booths are not assumed.
"""
import math

CELL = (312, 960)  # One existing 10 m HDEM square, in grid coordinates.
LIFT = .04


def steps(stone, corner, grade, rgb):
    """Replace one cell of the paving. The rest stays walkable on either side."""
    i, j = CELL
    runs = 24
    left, right = i+.034, i+.966

    # Split at the native terrain diagonal. Keep the short crossfall of
    # each tread's uphill edge, even after the GLB is quantized.
    def cuts(v):
        diagonal = i+1-(v-j)
        return [diagonal] if left < diagonal < right else []

    def level(u, v):
        return grade(*corner(u,v)) + LIFT

    def vertex(u, v, y, col, tint=1):
        x, z = corner(u,v)
        return stone._v((x,y,z), (*rgb(col,tint),1))

    face = stone.bm.faces.new
    for k in range(runs):
        a, b = j+k/runs, j+(k+1)/runs
        # A slight rake keeps the riser closed after 16-bit compression.
        # The first course returns 10 mm over the neighbouring floor.
        lip = a+.0008 if k else a-.001
        foot = a if k else a-.0018
        for u in (left,i+.5,right):
            rise = level(u,b)-level(u,a)
            if not .12 <= rise <= .15:
                raise ValueError('Recheck Stairs Square against the current HDEM')
        tint = .96 if k%3 == 0 else 1
        edges = [left,*cuts(b),right]
        for x,y in zip(edges,edges[1:]):
            face([vertex(x,lip,level(x,b),0xEEE4D1,tint),
                  vertex(x,b,level(x,b),0xD5C7B8,tint),
                  vertex(y,b,level(y,b),0xD5C7B8,tint),
                  vertex(y,lip,level(y,b),0xEEE4D1,tint)])
        # Use exactly the vertices of both adjacent treads. Adding a third
        # split on a long shared edge leaves submillimetre cracks in the GLB.
        face([vertex(x,lip,level(x,b),0xF4E6CE) for x in edges] +
             [vertex(x,foot,level(x,a),0xB6A894) for x in (right,*cuts(a),left)])

    # Narrow stone cheeks. Side faces terminate below the terrain. Stop
    # short of a full-height wall so the lateral approaches remain open.
    for x,y in ((i-.001,left+.001), (right-.001,i+1+.001)):
        a, b = j-.001, j+1.001
        def row(u,v):
            h = level(u,min(j+1,max(j,v)))
            return (vertex(u,v,h-.115,0xAD9682), vertex(u,v,h+.162,0xE1CDB6))
        tl,tr,bl,br = row(x,a),row(y,a),row(x,b),row(y,b)
        face([tl[1],bl[1],br[1],tr[1]])
        for p,q in ((tl,bl),(bl,br),(br,tr),(tr,tl)):
            face([p[0],q[0],q[1],p[1]])


def post(stone, bronze, glow, x, z, grade, rgb):
    """Twin downlights above a planted stone base inside the old footprint."""
    y = max(grade(x+a,z+b) for a in (-1.25,1.25) for b in (-1.25,1.25)) + .21
    # A recessed shadow line under the cap and a dark at-grade course.
    def course(delta, color, foot=False):
        def vertex(a, b):
            h = grade(x+a,z+b) if foot else y
            return stone._v((x+a,h+delta,z+b), (*rgb(color),1))
        return [vertex(a,b) for a,b in ((-1.2,1.2),(1.2,1.2),(1.2,-1.2),(-1.2,-1.2))]
    lower = course(-.12,0x736658,True)
    for upper in (course(-.045,0xDECFBC), course(0,0x96816C)):
        for k in range(4):
            stone.bm.faces.new([lower[k-1],lower[k],upper[k],upper[k-1]])
        lower = upper
    stone.box(x,y,z,2.5,.095,2.5,0xEBDFCA,cap_bot=True)
    bronze.box(x,y+.095,z,.42,.55,.42,0x54514A)
    bronze.box(x,y+.645,z,.19,7.35,.19,0x443F38)
    bronze.box(x,y+7.97,z,2.02,.12,.26,0x5A5244,cap_bot=True)
    for side in (-1,1):
        cx = x+side*.77
        bronze.box(cx,y+7.88,z,.66,.13,.56,0x433E34,cap_bot=True)
        glow.box(cx,y+7.63,z,.53,.25,.46,0xF4E1B0,cap_bot=True,cap_top=False)
        bronze.box(x+side*.09,y+5.15,z,.074,.74,.08,0xAD9771)

    # Bake small differences into the upper silhouette and stone contact.
    # Keep the canopy inside the existing plinth even at the corners.
    n = 16
    low, edge, top = [], [], []
    for i in range(n):
        t = 2*math.pi*i/n
        a, b = math.cos(t), math.sin(t)
        r = (1.015+.055*math.sin(i*2.4+z))/max(abs(a),abs(b))
        delta = .068*math.cos(i*4.9+x+z)
        def leaf(radius, level, shade):
            return stone._v((x+radius*a, y+level, z+radius*b), (*rgb(shade),1))
        low.append(leaf(r*.87,.075,0x31472B))
        edge.append(leaf(r,.45+delta,0x637A41 if i%3 else 0x839042))
        top.append(leaf(r*.72,.63+delta,0x889C50 if i%4 else 0xA7AD5B))
    center = stone._v((x,y+.57,z), (*rgb(0x4A632C),1))
    for i in range(n):
        for bottom, upper in ((low,edge),(edge,top)):
            stone.bm.faces.new([bottom[i],bottom[i-1],upper[i-1],upper[i]]).smooth = True
        stone.bm.faces.new([top[i],top[i-1],center]).smooth = True


def entry(stone, grade, rgb):
    """Flare the 2.6 m footway into the first course of the north approach.

    The two points are the terminal edge of the class 7 strip in c_6_19,
    measured on the built near chunk in the local campus frame. Join its
    65 mm lift to the lower paving. Leave the museum and B1 off this apron.
    """
    left, right = (177.0373,-119.2558), (179.6138,-119.6082)
    y0, y1 = grade(*left)+.065,grade(*right)+.065
    def p(x,y,z,c):
        return stone._v((x,y,z), (*rgb(c),1))

    # Keep the paving flush where it meets the path. A shallow bevel at the
    # two outer edges dies out at the square, leaving all 2.6 m unobstructed.
    prev = None
    for k in range(7):
        t = k/6
        x = left[0]+(right[0]-left[0])*t
        z = left[1]+(right[1]-left[1])*t
        y = y0+(y1-y0)*t
        front = 174+9*t
        # The footway is a straight chord over a change in slope. Hide the
        # quantization seam under its final centimetre.
        ribbon = [p(x,y-.018,z-.012,0x9D8972),p(x,y,z,0xE5D6C1)]
        course = []
        for q, col in ((0,0),(.065,0xC6B7A4),(.075,0x958778),(.086,0xD5C6B3),
                       (.5,0xE5D9C8),(1,0xDFD4C2)):
            u,v = x+(front-x)*q,z+(-117-z)*q
            h = grade(u,v)+LIFT+.025*(1-q)
            h += (y-grade(x,z)-.065)*max(0,1-2*q)
            course.append((u,h,v))
            if q:
                ribbon.append(p(u,h,v,col))
        if prev:
            for a,b,c,d in zip(prev,prev[1:],ribbon[1:],ribbon):
                stone.bm.faces.new([a,b,c,d])
        prev = ribbon

        if k in (0,6):
            # The edge is entirely outside the path. The narrow returns
            # close the apron below grade on the exposed flanks.
            side = 1 if k else -1
            prev_edge = None
            for j in range(len(course)):
                u,h,v = course[j]
                rise = (0 if j==5 else .032)
                edge = [ribbon[j+1],p(u+side*.035,h+rise,v,0xB79F83),
                        p(u+side*.245,h+rise,v,0xD9CAAD),
                        p(u+side*.245,h-.23,v,0x76634E)]
                if prev_edge:
                    for a,b,c,d in zip(prev_edge,edge,edge[1:],prev_edge[1:]):
                        stone.bm.faces.new([a,b,c,d][::side])
                if j in (0,5):
                    cap = edge + [p(u,h-.23,v,0x76634E)]
                    stone.bm.faces.new(cap[::side if j==0 else -side])
                prev_edge = edge
