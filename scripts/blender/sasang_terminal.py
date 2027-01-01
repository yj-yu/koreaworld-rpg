"""Busan West terminal. Generate the glazed entrance and two shelters.

Call via node scripts/gen-nampo-details.mjs terminal-busan-sasang.
The existing JS outline and roof remain authoritative. Model in metres in
Blender, returning triangles in the game's axes to the usual GLB builder.
The operator plan and the photographs listed in sasang-terminal.mjs are
visual references only. The exact bay spacing and structure are estimates.
"""
import json
import math
import sys
from pathlib import Path

import bpy

source, output = sys.argv[sys.argv.index("--") + 1:]
cfg = json.loads(Path(source).read_text())
plan, curb = cfg["plan"], cfg["curb"]
walk, crossfall, rim = cfg["walkTop"], cfg["crossfall"], cfg["rim"]
front, west, north = cfg["wings"]
G, H = cfg["storey"], cfg["cornice"]
portal = cfg["portal"]
stone, reveal, seam = 0xDED0B7, 0xAB9984, 0xBCAD98
sill, alloy, chrome = 0x848581, 0xAEB7B4, 0xD2D6D0
steel, gasket, lintel = 0x596363, 0x263F40, 0x716F61
glass = [0x426658, 0x587966, 0x3D5E54, 0x577362]
door = [0x325655, 0x466A66, 0x3E605D]
warm, cool, line = 0xFFF0C9, 0xE5FAF5, 0xCAA249
tiles, pave, paving = 0xABA59A, 0xBDB7AA, 0xC7C1B6
verts, faces, finishes = [], [], []


def face(col, pts, fine=False):
    # Blender's Z points up, the game uses Y. A proper rotation preserves winding.
    faces.append(tuple(range(len(verts), len(verts) + len(pts))))
    verts.extend((x, -z, y) for x, y, z in pts)
    finishes.append((int(fine), col))


def level(x):
    return walk + crossfall * x


def frame(i):
    x, z = plan[i]
    dx, dz = (v - t for v, t in zip(plan[(i+1) % len(plan)], plan[i]))
    length = math.hypot(dx, dz)
    dx, dz = dx/length, dz/length

    def point(s, h, d, ground=False):
        u = x + dx*s + dz*d
        return (u, h + (level(u) if ground else 0), z + dz*s - dx*d)

    def wall(col, a, b, low, high, d, fine=False, foot=False):
        face(col, [point(a, low, d, foot), point(a, high, d),
                   point(b, high, d), point(b, low, d, foot)], fine)

    def lid(col, a, b, c, e, h, fine=False, ground=False, up=True):
        p = [point(s, h, d, ground) for s, d in ((a, c), (b, c), (b, e), (a, e))]
        face(col, p if up else p[::-1], fine)

    def beam(col, a, b, low, high, c, e, fine=False, foot=False, back=True):
        wall(col, a, b, low, high, e, fine, foot)
        if back:
            wall(col, b, a, low, high, c, fine, foot)
        for s, d, t in [(a, c, e), (b, e, c)]:
            face(col, [point(s, low, d, foot), point(s, high, d),
                       point(s, high, t), point(s, low, t, foot)], fine)
        lid(col, a, b, c, e, high, fine)
        if not foot:
            lid(col, a, b, c, e, low, fine, up=False)
    return point, wall, lid, beam


def pavement():
    # A continuous kerb wraps the corners. The three wider wings use the
    # same 2 percent gradient, both here and in the game walking plane.
    for i, (x, z) in enumerate(plan):
        j = (i+1) % len(plan)
        def p(q, h=0):
            return q[0], level(q[0]) + h, q[1]
        point, _, lid, _ = frame(i)
        wing = next((w for w in cfg["wings"] if i == w["i"]), None)
        def edge(a, b):
            face(sill, [a, b, (b[0], b[1]-.62, b[2]), (a[0], a[1]-.62, a[2])])
        if wing:
            a, b, d = (wing[key] for key in ("a", "b", "w"))
            # The rim and the longer wing must have the same vertices
            # at the join. Otherwise quantization opens hairline gaps.
            U=point(a,0,rim,True)
            V=point(b,0,rim,True)
            face(pave,[p(plan[i]),p(plan[j]),V,U])
            face(pave,[p(plan[i]),U,p(curb[i])])
            face(pave,[p(plan[j]),p(curb[j]),V])
            lid(paving, a, b, rim, d, 0, ground=True)
            pts = [point(s, 0, depth, True) for s, depth in
                   ((a, rim), (a, d), (b, d), (b, rim))]
            for p1, p2 in zip([p(curb[i])] + pts, pts + [p(curb[j])]):
                edge(p1, p2)
            lid(tiles, a, b, d-.34, d-.03, .007, True, True)
        else:
            face(pave, [p(plan[i]), p(plan[j]), p(curb[j]), p(curb[i])])
            edge(p(curb[i]), p(curb[j]))


def aperture():
    # Two rows of punched windows and a tall, green glazed return. The
    # face below the old roof follows the operator's approach from Sasang-ro.
    p, wall, lid, beam = frame(0)
    length = math.dist(plan[0], plan[1])
    wall(stone, 0, length, G, H, -.25)
    for s in (0, length):
        face(stone, [p(s, G, 0), p(s, H, 0), p(s, H, -.25), p(s, G, -.25)])
    for a, b in ((0, 2.5), (29.3, length)):
        beam(stone, a, b, G, H+.05, -.27, .14, back=False)
    # Cover only the masonry fields, leaving a shadow line in each reveal.
    for lo, hi in ((G, 8.25), (10.86, 14.16), (16.85, H)):
        wall(stone, 2.5, 29.3, lo, hi, .025)
        y = lo+1.38
        while y < hi-.15:
            wall(seam, 2.5, 29.3, y, y+.026, .045, True)
            y += 1.38
        for j in range(1, 13):
            s = 2.5 + j*26.8/13
            wall(seam, s-.014, s+.014, lo, hi, .045, True)
    # Recess, narrow pale lintel, dark lower opening lights.
    for k, (lo, hi) in enumerate(((8.25, 10.86), (14.16, 16.85))):
        lid(reveal, 2.5, 29.3, -.22, .025, lo)
        lid(lintel, 2.5, 29.3, -.22, .025, hi, up=False)
        for j in range(13):
            s, t = 2.5+j*26.8/13, 2.5+(j+1)*26.8/13
            a, b = s+.255, t-.255
            wall(stone, s, a, lo, hi, .025)
            wall(stone, b, t, lo, hi, .025)
            for u in (a, b):
                face(reveal, [p(u, lo, .025), p(u, hi, .025), p(u, hi, -.22), p(u, lo, -.22)])
            wall(glass[(j+2*k) % 4], a, b, lo, hi, -.196)
            wall(gasket, a, b, lo+.86, lo+.96, -.148, True)
            wall(alloy, a, b, lo+.88, lo+.925, -.132, True)
            wall(alloy, (a+b)/2-.035, (a+b)/2+.035, lo, lo+.87, -.139, True)
            wall(chrome, a, b, lo, lo+.11, -.166, True)
            wall(lintel, a, b, hi-.16, hi-.02, -.156, True)
    # The tall pane turns the eastern corner. Retain the original ring
    # outline at ground level, keeping all structure above the sidewalk.
    a, b = 30.14, length-.69
    for j in range(7):
        y = G + j*(H-G-.91)/7
        h = G + (j+1)*(H-G-.91)/7
        wall(glass[(j+1) % 4], a, b, y, h, .173)
        wall(gasket, a, b, y, y+.087, .201)
        if j % 2 == 0:
            wall(0x42605A, a, b, h-.51, h-.12, .184, True)
        # Deep transoms and the glow from landing lights behind the return.
        if j in (1, 3, 5):
            wall(alloy, a+.16, a+1.18, h-.17, h-.132, .2, True)
            wall(sill, a+.24, a+1.10, h-.135, h-.085, .216, True)
        wall(0x769183, b-.16, b-.11, y+.14, h-.14, .202, True)
    wall(gasket, (a+b)/2-.06, (a+b)/2+.06, G, H-.91, .206)
    beam(stone, a-.38, a, G-.15, H+.32, .13, .4, back=False)
    beam(stone, b, b+.42, G-.15, H+.32, .13, .4, back=False)
    beam(stone, a-.38, b+.42, H-.92, H-.15, .15, .4, back=False)
    for s in (1.24, 1.35, 1.47):
        wall(lintel, .38, 2.1, H-2.9+s, H-2.84+s, .16, True)
    # Rooftop frame and the muted green fabric visible over the entrance.
    for s in (10, 13.1, 16.2, 19.3, 22.4):
        beam(steel, s-.046, s+.046, H+.75, H+3.02, -.69, -.59, True)
        beam(steel, s-.045, s+.045, H+2.94, H+3.02, -2.36, -.59, True)
    for d in (-2.36, -.676):
        beam(steel, 10, 22.4, H+2.91, H+3.02, d, d+.09)
    face(0x427C6F, [p(16.23,H+2.93,-.78),p(19.25,H+2.93,-.78),
                    p(20.6,H+1.26,-1.06),p(17.56,H+1.26,-1.06)])

    # The photograph shows the tops of small roof terrace plantings
    # above the parapet. Break their outline with split leaf clusters.
    for k, s in enumerate([5.5,7.1,8.5,19.2,21.9,23.3,26.8]):
        y=H+1.18
        for j in range(4):
            d=-.96-.3*(j%2)
            w=.22+.17*((j+2*k)%3)
            h=.35+.23*((j+k)%5)
            t=s+.29*(j-1.5)
            c=[0x6D8052,0x59744C,0x435D43,0x385941][(j+k)%4]
            face(c,[p(t-w,y,d), p(t,y+h,d-.19), p(t+w,y+.05,d)], True)
            face(c,[p(t,y+h,d-.19),p(t+.16,y+.24,d-.47),p(t+w,y+.05,d)],True)
            face(c,[p(t-w,y,d),p(t+.16,y+.24,d-.47),p(t,y+h,d-.19)],True)


def doors(i, a, b, n, selected):
    p, wall, lid, beam = frame(i)
    length = math.dist(plan[i], plan[(i+1) % len(plan)])
    for s, t in ((0, a), (b, length)):
        if t-s > .01:
            wall(stone, s, t, -.025, G, 0, foot=True)
    W = (b-a)/n
    wall(0x7F8076, a, b, 3.87, G, 0)
    beam(stone, a-.12, b+.12, 4.35, G, -.08, .46, back=False)
    wall(gasket, a, b, 3.78, 4.35, .035)
    for j in range(n):
        s, t, m = a+j*W, a+(j+1)*W, a+(j+.5)*W
        active = j in selected
        wall(door[j%3], s, t, -.015, 3.87, -.215, foot=True)
        wall(0x5E8074, s, t, 3.11, 3.78, -.096)
        wall(chrome, s, t, 3.02, 3.11, -.076)
        wall(lintel, s, t, 3.72, 3.83, -.066, True)
        # Both door leaves have inset glass, a kick strip, rails and
        # pull handles. Vertical trims darken where they meet the frame.
        wall(gasket, m-.066, m+.066, -.014, 3.05, -.072, foot=True)
        if active:
            wall(0x487A73, s+.11, m-.075, .19, 3.01, -.13, foot=True)
            wall(0x47716F, m+.075, t-.11, .19, 3.01, -.13, foot=True)
            wall(chrome, m-.035, m+.035, 0, 3.05, -.042, foot=True)
            for k in (-1, 1):
                u = m+k*.265
                # Polished vertical pulls and a slim leaf reflection.
                v = m+k*.63
                face(0x6C9386,[p(v-.15,2.06,-.119),p(v-.11,2.95,-.119),
                     p(v+.025,2.95,-.119),p(v-.105,2.06,-.119)],True)
                wall(0x9DAA96, v-.15, v+.32, 2.93, 2.961, -.091, True)
                beam(chrome, u-.027, u+.027, 1.25, 2.03, -.13, .061, True)
                wall(steel,u-.031,u+.029,1.31,1.96,.077,True)
            # Recessed cove. A second stainless strip marks the lintel.
            beam(steel,s+.04,t-.04,3.87,4.12,-.05,.184,True,back=False)
            wall(gasket,s+.06,t-.06,3.92,4.075,.196,True)
            wall(chrome,s+.15,t-.15,3.875,3.916,.203,True)
            wall(warm, s+.27, t-.27, 4.21, 4.29, .075)
            wall(chrome, s+.11, t-.11, 1.64, 1.68, -.057, True)
        if not active:
            wall(0x3A5753, s+.15,t-.15,2.4,2.86,-.18,True)
            wall(0x56716A, s+.24,t-.24,2.78,2.82,-.16,True)
        if j == 0:
            beam(stone, s-.15, s+.113, -.015, 4.35, -.233, .052, foot=True)
        beam(chrome if active else alloy, t-.077, t+.077, -.015, 3.87, -.241, .035, foot=True)
        face(steel, [p(q,h,-.067,True) for q,h in ((s,0),(s,.18),(t,.18),(t,0))],True)
        # A narrow recess remains above the paving behind the sliders.
        lid(reveal, s, t, -.25, .01, .002, ground=True)
        lid(steel, s, t, -.25, .01, 3.87, True, up=False)
    for u in (a,b):
        beam(stone, u-.13, u+.13, -.016, G, -.247, .192, foot=True)

def shelters(g):
    i, a, b, d, posts = (g[k] for k in ("i","a","b","d","posts"))
    p, wall, lid, beam = frame(i)
    r, t, c, e, peak, low = g["roof"]
    main = i == 0
    # The canopy pitches away from a narrow central spine on both sides.
    # Divide the tinted panels at the principal frames, with a lighter lip.
    for j, (x,y) in enumerate(zip([r]+posts, posts+[t])):
        for h, k in [(c,d), (d,e)]:
            z0 = peak if h == d else peak-.27
            z1 = peak if k == d else peak-.27
            face([0x86B3AF, 0x91BBB5, 0x7BA5A3][j%3], [
                p(x,z0,h),p(y,z0,h),p(y,z1,k),p(x,z1,k)])
            m = (x+y)*.5
            face(0xC3D5CF, [p(m-.034,z0+.017,h),p(m+.034,z0+.017,h),
                            p(m+.034,z1+.017,k),p(m-.034,z1+.017,k)], True)
    for dep in (c,d,e):
        y=peak if dep==d else peak-.27
        beam(alloy, r,t,y-.14,y+.042, dep-.057, dep+.057)
    beam(steel, r,t,low+.09,low+.22,d-.5,d-.31, True)
    for j, m in enumerate(posts):
        # Octagonal brushed-steel uprights, dressed bases and narrow collars.
        for k in range(8):
            def column(q,z,foot):
                rad=q*math.pi/4
                return p(m+.155*math.cos(rad), z, d+.155*math.sin(rad), foot)
            face([chrome, alloy, sill, alloy][k%4], [column(k,0,True),column(k,low+.34,False),
                 column(k+1,low+.34,False),column(k+1,0,True)][::-1])
        radius=.185 if main else .327
        base=level(p(m,0,d)[0])+.37
        beam(0x8D857A, m-radius,m+radius,-.018,base,d-radius,d+radius,foot=True)
        lid(chrome, m-radius-.017,m+radius+.017,d-radius-.017,d+radius+.017,base+.017, True)
        if not main:
            # A sloping tubular brace on each kerb side, as in the
            # photograph of the old night platform.
            for u in (m-.031,m+.031):
                face(steel,[p(u,base+.03,d+.31),p(u,base+.08,d+.32),
                            p(u,base+.57,d+.16),p(u,base+.51,d+.14)],True)
            face(chrome,[p(m-.031,base+.065,d+.32),p(m+.031,base+.065,d+.32),
                         p(m+.031,base+.57,d+.16),p(m-.031,base+.57,d+.16)],True)
            for y in (base+.03, 2.78, 4.01):
                wall(steel,m+.168,m-.168,y,y+.07,d-.163,True)
                wall(alloy,m-.168,m+.168,y,y+.07,d+.163,True)
        # Pier brackets at the cantrail carry the glass towards both edges.
        for end in (c,e):
            inner=d+(.09 if end>d else -.09)
            for u in (m-.064,m+.064):
                face(alloy,[p(u,low,inner),p(u,peak-.015,inner),
                            p(u,peak-.27,end),p(u,peak-.43,end)])
            face(steel,[p(m-.064,low,inner),p(m+.064,low,inner),
                        p(m+.064,peak-.43,end),p(m-.064,peak-.43,end)],True)
        if j+1<len(posts):
            a,b=m+.5,posts[j+1]-.5
            # Continuous tube lights face the walk. No destinations or
            # services are invented for the drawing on either side.
            beam(sill,a,b,low+.046,low+.146,d-.75,d-.51,True)
            lid(cool,a,b,d-.73,d-.53,low+.026,up=False)
        if main or j==len(posts)-1:
            continue
        # Dark-framed plates face the walking direction on both sides
        # of each upright. The game picks routes at a separate stop.
        beam(lintel,m-.057,m+.057,3.15,3.97,d+.1,d+1.72)
        for k in (-1,1):
            def plate(col, start, end, lo, hi, offset, fine=False):
                t=m+offset*k
                face(col,[p(t,lo,d+start),p(t,hi,d+start),
                          p(t,hi,d+end),p(t,lo,d+end)],fine)
            plate(0x283638,.16,1.66,3.2,3.92,.07)
            plate(line,.28,1.55,3.46,3.489,.083,True)
            plate(alloy,.135,1.68,3.91,3.948,.074,True)
            plate(steel,-.12,.24,3.24,3.31,.167,True)
            plate(steel,-.12,.24,3.81,3.88,.167,True)
    if main:
        # One short length of the square's rail and wood seating.
        u,v,h,k,_=cfg["bench"]
        seat=level(p((u+v)/2,0,h)[0])+.46
        for x in (u+.2,v-.2):
            beam(steel,x-.057,x+.057,0,seat-.035,h+.07,k-.066,foot=True)
            beam(alloy,x-.037,x+.037,seat-.08,seat+.49,h,h+.075,True)
        for z in (h+.07,h+.24,h+.41):
            beam(0x916446,u,v,seat-.053,seat,z,z+.136)
        for y in (seat+.16,seat+.32):
            beam(0x866045,u,v,y,y+.135,h,h+.052,True)
        for x in (u+.15, (u+v)/2, v-.15):
            beam(chrome,x-.029,x+.029,seat,seat+.19,h+.15,k-.05,True)
        # Tactile line to the entrance. It stays beyond the last column.
        for delta in (-.115,-.038,.038,.115):
            lid(line,portal+delta-.035,portal+delta+.035,.33,g["w"]-.01,.014,False,True)
        lid(line,portal-.51,portal+.51,.22,.66,.018,True,True)
        lid(tiles,g["a"],g["b"],2.22,2.69,.012,True,True)
        # Keep daylight variation in the broad paved strip.
        for s in range(3,29,2):
            lid(tiles,s-.019,s+.019,.15,g["w"]-.38,.008,True,True)
    else:
        for j,s in enumerate(posts):
            lid(tiles,s-.24,s+.24,.01,g["w"]-.34,.008,False,True)
            if j+1<len(posts):
                x=(s+posts[j+1])*.5
                lid(0xCDC6B9,x-.34,x+.34,.24,g["w"]-.34,.006,True,True)
        lid(line,g["a"],g["b"],3.09,3.36,.014,False,True)
        # A few joints are enough to show the service strip crossing
        # the steel bays, without drawing individual tiles at distance.
        for z in (.47,1.36,1.85,2.35,2.84,3.8,4.31,4.82):
            lid(tiles,g["a"],g["b"],z,z+.02,.011,True,True)
        for j in (1,(len(posts)-1)//2,len(posts)-3):
            x=(posts[j]+posts[j+1])/2
            lid(line,x-.16,x+.16,.21,3.11,.015,False,True)
            lid(line,x-.32,x+.32,.25,.63,.018,True,True)


pavement()
aperture()
doors(0,portal-5.5*3.75,portal+1.5*3.75,7,(2,5))
p, wall, lid, beam = frame(0)
for s,t in ((.68,2.1),(30.1,32.46),(32.69,35.12)):
    wall(0x536F65,s,t,.22,4.22,.043,foot=True)
    wall(steel,s,t,4.21,4.33,.06)
for g in (west,north):
    i=g["i"]
    a,b=g["posts"][0],g["posts"][-1]
    n=len(g["posts"])-1
    doors(i,a,b,n,(1,n//2,n-2))
for wing in cfg["wings"]:
    shelters(wing)

bpy.ops.wm.read_factory_settings(use_empty=True)
mesh = bpy.data.meshes.new("Sasang concourse and coach walk")
mesh.from_pydata(verts, [], faces)
mesh.update()
if mesh.validate() or len(mesh.polygons) != len(finishes):
    raise ValueError("Invalid bus terminal mesh")
obj = bpy.data.objects.new(mesh.name, mesh)
bpy.context.collection.objects.link(obj)
mesh.calc_loop_triangles()
result = []
for tri in mesh.loop_triangles:
    if tri.area < .000001:
        raise ValueError("Degenerate terminal triangle")
    fine, col = finishes[tri.polygon_index]
    points = []
    for i in tri.vertices:
        x, y, z = mesh.vertices[i].co
        points.append([round(x,5), round(z,5), round(-y,5)])
    result.append([fine,col,*points])
Path(output).write_text(json.dumps(result,separators=(",",":")))
print("Sasang Blender triangles", len(result))
