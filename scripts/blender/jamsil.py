"""Seoul Olympic Stadium, prior to the 2023 works. Metres, +Z south.

Plan data and collision in gen_hero_stadiums.py. References in jamsil_paint.py.
Oblique roof view: https://www.admagazine.fr/galerie/plus-beaux-stades-olympiques-monde
Cauldron and stands: https://www.architecturaldigest.com/gallery/best-olympic-architecture-beijing-athens-barcelona-slideshow
The section, sector colours, gate spacing and equipment positions are estimates.
"""
import math

import numpy as np

FIELD = .36
CAULDRON = 58.5


def band(m, a, b, material, *, flip=False, v=(0, 1), panels=1, shade=(1., 1.), tint=None,
         mirror=False, inserts=None, portals=(), gates=False):
    """Connect profile rings with one UV repeat per group of contiguous bays.
    By default the normal faces the infield on walls, upwards on terraces.
    """
    n = len(a[0])
    def ring(loop, y):
        return np.column_stack((loop[:, 0], np.broadcast_to(y, n), loop[:, 1]))
    lo, hi = ring(*a), ring(*b)
    normals = np.cross(np.roll(lo, -1, axis=0)-np.roll(lo, 1, axis=0), hi-lo)
    normals /= np.linalg.norm(normals, axis=1, keepdims=True)
    if flip:
        normals *= -1
    for i in range(n):
        j = (i+1) % n
        u0, u1 = (i % panels)/panels, (i % panels+1)/panels
        if mirror and i % 2:
            u0, u1 = u1, u0
        uv = [(u0, v[0]), (u1, v[0]), (u1, v[1]), (u0, v[1])]
        points = [lo[i], lo[j], hi[j], hi[i]]
        nn = [normals[i], normals[j], normals[j], normals[i]]
        colour = tint[i] if tint is not None else 1.
        ss = [colour*k for k in (shade[0], shade[0], shade[1], shade[1])]
        order = slice(None, None, -1 if flip else 1)
        mat = material if isinstance(material, str) else material[i]
        if inserts and i in inserts:
            mat, uv = inserts[i]
        if gates and i in (78, 79, 0, 1):
            # The ground floor between the east frames opens onto the foyer.
            # Leave the lintel and two side panels around each door.
            def at(t, r):
                return (lo[i]*(1-t)+lo[j]*t)*(1-r)+(hi[i]*(1-t)+hi[j]*t)*r
            for l, r, h in [(0, .22, 0), (.78, 1, 0), (.22, .78, .73)]:
                m.face([at(l, 1), at(r, 1), at(r, h), at(l, h)], 'wall', shade=.77)
        elif (i if i % 2 else j) in portals:
            # A sloping seat sheet behind a painted door would cut through
            # the flight. Leave a real slot beneath the hood and close it
            # again over the ceiling, where the upper rows resume.
            f = 1.86/np.linalg.norm(lo[j]-lo[i])
            t = 5.58/np.linalg.norm((hi[i]-lo[i])[[0, 2]])
            def patch(l, r, low, high):
                pts, tex = [], []
                for q, a in [(l, low), (r, low), (r, high), (l, high)]:
                    pts.append((1-a)*((1-q)*lo[i]+q*lo[j])+a*((1-q)*hi[i]+q*hi[j]))
                    tex.append((u0+(u1-u0)*q, a))
                m.face(pts, mat, tex, nn, ss)
            patch(f if i % 2 else 0, 1 if i % 2 else 1-f, 0, t)
            patch(0, 1, t, 1)
        else:
            m.face(points[order], mat, uv[order], nn[order], ss[order])


def athletics(m, plan, toe):
    # Two straights with concentric semicircular ends. Approximate radius,
    # 400 m along the measuring line 30 cm out into the first lane.
    radius = 38.5
    half = (400-math.tau*(radius+.3))/4
    across, along = plan.dirs[0], plan.dirs[plan.n//4]
    # At the bends the UV cross sections point towards the two curve
    # centres. More vertices here keep all eight lane lines concentric.
    t = np.arange(64)
    angle = np.clip((t-8)/48, 0, 1)*math.pi
    sign = np.repeat([1., -1.], 64)
    outward = np.tile(np.cos(angle), 2)*sign
    forward = np.tile(np.sin(angle), 2)*sign
    centre = np.tile(np.minimum(t, np.minimum(8, 64-t))/8, 2)*half*sign
    def oval(r):
        return np.column_stack((outward*r, centre+forward*r))

    def world(loop):
        return plan.c+loop @ np.array([across, along])

    # Clip the grass corners at the curb. All surfaces share edges and
    # elevation, with no overlapping disks to flicker at long range.
    inset = oval(radius-.28)
    turf = inset/np.maximum(1, np.abs(inset/[37.5, 55]).max(1, keepdims=True))
    edge = world(turf)
    # Four exact quadrants, double the linear texel density for the lines.
    # Both axes are edges of the fan, so no triangle crosses a UV fold.
    uv = np.abs(turf)/[37.5, 55]
    for i in range(len(edge)):
        j = (i+1) % len(edge)
        m.flat([plan.c, edge[i], edge[j]], FIELD, 'pitch',
               [(0., 0.), uv[i, ::-1], uv[j, ::-1]])
    curb, finish, border = [world(oval(r)) for r in (radius, radius+8*1.22, radius+8*1.22+2)]
    def apron(a, b, mat, **kwargs):
        band(m, (a, FIELD), (b, FIELD), mat, **kwargs)
    apron(edge, curb, 'green')
    # The west straight runs south. Read lane one on the runner's left.
    apron(curb, finish, 'track', panels=4, inserts={
        57: ('finish', [(0, 1), (0, 0), (1, 0), (1, 1)])})
    apron(finish, border, 'apron')
    # Subdivide the chords of the 80-section front wall at the turns.
    k = np.where(t < 8, t, np.where(t < 56, 8+(t-8)/2, t-24))
    k = np.r_[k, k+40]
    i, weight = k.astype(int), (k % 1)[:, None]
    rail = toe[i]*(1-weight)+toe[(i+1) % plan.n]*weight

    # Inlay the long jump strips in the apron. Even a small overlap
    # flickers when the stadium is seen from high above the river.
    runway, width, length = 53.2, 2.9, 76
    for start, side in [(0, 1), (64, -1)]:
        sections = []
        for t in range(-8, 9):
            j = start+t
            centre = plan.c+side*(across*runway+along*t*length/16)
            offset = side*across*width/2
            sections.append([border[j], centre-offset, centre+offset, rail[j]])
        for a, b in zip(sections, sections[1:]):
            for col, mat in enumerate(('green', 'apron', 'green')):
                m.flat([a[col], b[col], b[col+1], a[col+1]], FIELD, mat,
                       shade=[.89, .89, .64, .64] if col == 2 else .97)
        for a in (sections[0], sections[-1]):
            m.flat([a[0], a[1], a[2], a[3]], FIELD, 'green')
        for j in range(start+8, start+56):
            m.flat([border[j], border[j+1], rail[j+1], rail[j]], FIELD, 'green',
                   shade=[.97, .97, .64, .64])

    # Stagger marks and two regulation goal frames.
    def point(u, v):
        return plan.c+u*across+v*along
    def mark(u, v, w, d, mat='white', height=.018):
        m.flat([point(u, v), point(u+w, v), point(u+w, v+d), point(u, v+d)], FIELD+height, mat)
    for i in range(8):
        mark(-radius-(i+1)*1.22, half-12-i*2.9, 1.22, .12)
    # Sand pits, parallel jump runways, take-off boards and finish ticks.
    for end in (-1, 1):
        x = end*runway
        for offset in (-1.28, 0, 1.28):
            mark(x+offset, -length/2, .09, length, height=.042)
        for z in (-44, 38):
            mark(x-2, z, 4, 6, 'wall')
            mark(x-1.84, z+.16, 3.68, 5.68, 'sand', .042)
        for z in (-34, 34):
            mark(x-1.3, z, 2.6, .25, height=.042)
        # Pole vault runway on the D, clear of the grass and track.
        mark(-21, end*61-.7, 42, 1.4, 'apron')
        for dz in (-.7, .62):
            mark(-21, end*61+dz, 42, .08, height=.041)
        mark(end*22-2.5, end*61-2, 5, 4, 'sand', .045)

        def post(u, y, depth=0):
            px, pz = point(u, end*(52.5+depth))
            return np.array([px, y+FIELD, pz])
        goal(m, post)
        for u in (-34, 34):
            m.rod(post(u, 0), post(u, 1.57), .028, 'white')
            pennant = [post(u, 1.56), post(u+.52, 1.44, .12), post(u, 1.2)]
            for face in (pennant, pennant[::-1]):
                m.face(face, 'flag')


def goal(m, at):
    # Thin, two-sided ribbons leave real holes in the net without adding
    # a transparent material. Slightly coarser than a match net for distance.
    def cord(a, b, span):
        side = span*.012
        quad = [a-side, b-side, b+side, a+side]
        for face in (quad, quad[::-1]):
            m.face(face, 'white', shade=.76)

    w, h, base, top = 3.66, 2.44, 2.04, .96
    lateral = at(1, 0)-at(0, 0)
    vertical = np.array([0., 1., 0.])
    m.rod(at(-w, h), at(w, h), .081, 'white')
    for x in (-w, w):
        m.rod(at(x, 0), at(x, h+.055), .081, 'white')
        m.rod(at(x, h), at(x, h, top), .045, 'steel')
        m.rod(at(x, h, top), at(x, 0, base), .04, 'steel')
        m.rod(at(x, .035), at(x, .035, base), .05, 'white')
        for t in np.arange(1, 7)/7:
            cord(at(x, h, t*top), at(x, .03, t*base), at(0, 0, 1)-at(0, 0))
    m.rod(at(-w, .035, base), at(w, .035, base), .045, 'white')
    for x in np.linspace(-w, w, 41)[1:-1]:
        cord(at(x, h), at(x, h, top), lateral)
        cord(at(x, h, top), at(x, .03, base), lateral)
    for t in np.arange(1, 14)/13:
        d, y = base+(top-base)*t, h*t
        cord(at(-w, y, d), at(w, y, d), vertical)
        for x in (-w, w):
            cord(at(x, y), at(x, y, d), vertical)
    for d in np.arange(1, 5)*top/5:
        cord(at(-w, h, d), at(w, h, d), at(0, 0, 1)-at(0, 0))


def stands(m, p, toe, lift):
    # Red behind each end, blue on the straights, gold and pale seats at
    # the shoulders. The central passage of each two-bay section is grey.
    colours = np.array(['blue', 'ivory', 'gold', 'red'])
    sector = np.abs((np.arange(p.n)//2*2+1+20) % 40-20)
    zone = np.searchsorted([7, 9, 13], sector)
    shades = np.random.default_rng(88).uniform(.83, 1, p.n)
    mid = p.ellipse(85, 115.8)
    balcony = p.ellipse(81, 113)
    back = p.ellipse(110, 128.5)
    band(m, (toe, FIELD), (toe, 2.15), 'rail')
    for k, (a, b, y0, y1, palette) in enumerate([
            (toe, mid, 2.15, 13.1, zone),
            (balcony, back, 16.25, 32.3+lift, np.searchsorted([5, 9, 11], sector))]):
        # Break the rake with a horizontal cross aisle and framed entrances.
        aisle = a*.55+b*.45
        h = y0*.55+y1*.45
        after = aisle+p.dirs*1.05
        seats = colours[palette]
        # Two mirrored half-blocks meet at a stair. Reset the seat UV
        # above the walkway so each chair gets both a back and a pan.
        band(m, (a, y0), (aisle, h), seats, mirror=True,
             tint=shades, shade=(1., .86) if not k else (.81, .54))
        band(m, (aisle, h), (after, h), 'paving', v=(0, .12), shade=(.85, .6))
        openings = (1,) if k else (1, 79)
        band(m, (after, h), (b, y1), seats, mirror=True, portals=openings,
             tint=shades, shade=(.88, .28) if not k else (.55, .12))
        for i in range(1, p.n, 2):
            center, side = aisle[i], p.dirs[i]
            tang = np.array([-side[1], side[0]])
            y = float(np.broadcast_to(h, p.n)[i])
            def local(x, z):
                return center-x*tang*(1 if i in openings else .61)+z*side
            # Single hood. Its back is buried in the rake. Avoid overlapping
            # boxes and hidden triangles inside the entry.
            left, right = local(-1.97, .96), local(1.97, .96)
            rear_l, rear_r = local(-1.97, 5.72), local(1.97, 5.72)
            jamb_l, jamb_r = local(-1.68, 1.51), local(1.68, 1.51)
            if i not in openings:
                m.wall(jamb_r, jamb_l, y-.04, y+2.36, 'entry', shade=.72)
            m.wall(right, jamb_r, y-.04, y+2.36, 'wall', shade=.47)
            m.wall(jamb_l, left, y-.04, y+2.36, 'wall', shade=.47)
            m.wall(right, left, y+2.19, y+2.36, 'wall', v=(0, .1))
            m.wall(left, rear_l, y-.04, y+2.36, 'wall', shade=.72)
            m.wall(rear_r, right, y-.04, y+2.36, 'wall', shade=.72)
            m.flat([left, right, rear_r, rear_l], y+2.36, 'paving', shade=.72)
    band(m, (mid, 13.1), (mid, 15.65), 'gallery', panels=2)
    band(m, (balcony, 15.42), (mid, 15.65), 'soffit', flip=True, v=(.1, .25))
    band(m, (balcony, 15.42), (balcony, 16.25), 'fascia')
    band(m, (balcony, 16.25), (balcony, 16.95), 'guard')
    band(m, (back, 32.3+lift), (back, 34.5+lift), 'gallery', panels=2, shade=(.57, .43))
    # Covered track access at the four corners. The player boundary
    # stays at the closed gate, level with the front rail.
    for i in (13, 27, 53, 67):
        a = toe[i]
        along = toe[i-1]-toe[i+1]
        along /= np.linalg.norm(along)
        out = np.array([-along[1], along[0]])
        def portal(x, z):
            return a+x*along+z*out
        m.wall(portal(3.8, -.57), portal(-3.8, -.57), FIELD, 4.85, 'tunnel')
        m.box(portal, 0, 2.75, 8.55, 4.84, 5.3, 6.9, 'wall', shade=.77)
        for sign in (-1, 1):
            m.box(portal, sign*3.98, 2.72, .42, FIELD, 4.85, 6.78, 'wall', top=False, shade=.77)
        m.wall(portal(3.82, -.6), portal(-3.82, -.6), FIELD, 1.97, 'rail')
    return back


def frame_strip(m, points, region, side_shade=.68):
    """Open-backed rectangular section through (left, right, return) stations."""
    for (a, b, c, d, v0), (e, f, g, h, v1) in zip(points, points[1:]):
        for face, shade in [([a, b, f, e], 1), ([c, a, e, g], side_shade), ([b, d, h, f], side_shade)]:
            m.face(face, region, [(0, v0), (1, v0), (1, v1), (0, v1)], shade=shade)


def shell(m, p, lift, back):
    # The upper lip dips at each end. Roof panels and supporting ribs line
    # up with the facade, including at the four changes of curvature.
    inner, outer = p.ellipse(86, 110), p.ellipse(121.5, 135.8)
    rear = p.ellipse(118, 132.6)
    def roof(t):
        return inner*(1-t)+outer*t
    weather = np.random.default_rng(1984).uniform(.84, 1., p.n)
    rings = [(0, 38.45), (.61, 38.2), (.63, 37.62), (.75, 37.25), (.77, 37.95), (1, 35.75)]
    for (u, y), (v, h) in zip(rings, rings[1:]):
        band(m, (roof(u), y+lift), (roof(v), h+lift), 'roof', v=(u, v), tint=weather)
    band(m, (outer, 34.6+lift), (outer, 35.75+lift), 'steel', flip=True)
    band(m, (rear, 34.6+lift), (outer, 34.6+lift), 'soffit', flip=True, v=(.7, .85))
    band(m, (inner, 37.7+lift), (inner, 38.45+lift), 'steel')
    band(m, (inner, 37.7+lift), (roof(.04), 36.55+lift), 'flood', flip=True)
    band(m, (roof(.04), 36.55+lift), (back, 34.5+lift), 'soffit', flip=True)

    # Real setbacks at the galleries, including the underside of each deck.
    profile = [(-4., 103, 120, 0), (0., 103, 120, 0), (4.5, 103.4, 120.4, 0),
               (10., 104.4, 121.5, .05), (15.5, 106.1, 123, .18), (19.6, 107.8, 124.5, .33),
               (26., 111.6, 127.5, .6), (30., 115.3, 130.5, .82), (34.6, 118, 132.6, 1)]
    stations = [(p.ellipse(x, z), y+lift*k, max(0, y/34.6)) for y, x, z, k in profile]
    for j, ((a, y0, u), (b, y1, v)) in enumerate(zip(stations, stations[1:])):
        if j in (2, 3, 4):
            rim = a+p.dirs*1.15
            band(m, (a, y0), (rim, y0), 'wall', flip=True, shade=(.32, .67))
            band(m, (rim, y0), (rim, y0+1.45), 'wall', flip=True, v=(0, .3))
        band(m, (a, y0), (b, y1), 'bay' if j else 'wall', flip=True, panels=2, gates=j == 1,
             v=(u*34.6/32, min(1, v*34.6/32)) if j else (0, 1), tint=weather)
    band(m, (stations[0][0], .12), (p.ellipse(115, 130), .08), 'paving', shade=(.48, 1.))
    # East forecourt gate signs, canopies and steel supports. The screen
    # and the physical plaques share the same four PBR textures.
    for i in (-2, -1, 0, 1):
        a, b = stations[2][0][i], stations[2][0][i+1]
        across = (a-b)/np.linalg.norm(a-b)
        out = np.array([-across[1], across[0]])
        def gate(x, z):
            return (a+b)*.5+across*x+out*z
        m.box(gate, 0, 1.95, 6.45, 3.59, 3.83, 3.98, 'steel', bottom=True)
        m.box(gate, 0, 3.92, 6.5, 3.41, 3.64, .26, 'black', bottom=True)
        for x in (-2.7, 2.7):
            m.box(gate, x, 1.88, .2, 3.36, 3.59, 3.75, 'black', top=False, bottom=True)
        m.wall(gate(-1.02, 1.28), gate(1.02, 1.28), 4.64, 5.83, 'gate'+str(i+2))
    for i, radial in enumerate(p.dirs):
        across = np.array([-radial[1], radial[0]])
        def vertex(center, y, offset):
            x, z = center+offset*across
            return x, y, z
        rib = []
        for pos, h, t in stations:
            depth, width = 1.95+1.35*t**4, .86+.79*t**4
            foot = pos[i]-.23*radial
            tip = foot+depth*radial
            rib.append((vertex(tip, h[i], width), vertex(tip, h[i], -width),
                        vertex(foot, h[i], width), vertex(foot, h[i], -width), t))
        # Below the first gallery the frame is straight to the footing.
        frame_strip(m, [rib[0], *rib[2:]], 'rib')
        # Raised caps bridge the ventilation slot. Soffit beams grow deeper
        # towards the outer support and sit between the floodlight banks.
        cap, beam = [], []
        for t, y, base in [(.58, 38.44, 38.05), (.81, 38.21, 37.33)]:
            a = roof(t)[i]
            cap.append((*[vertex(a, h+lift[i], w) for h in (y, base) for w in (-.63, .63)], t))
        frame_strip(m, cap, 'steel')
        for a, y, depth, v in [(roof(.04)[i], 36.55, .34, .05), (back[i], 34.5, 1.7, .94)]:
            beam.append((*[vertex(a, h+lift[i], w) for h in (y-depth, y+.12) for w in (.32, -.32)], v))
        frame_strip(m, beam, 'rib')


def fittings(m, p):
    east, south = p.dirs[0], p.dirs[p.n//4]
    # The video board is set into the southern end.
    def at(x, z):
        return p.c+east*x+south*z
    m.box(at, 0, 115., 29, 17.1, 29.4, 5.2, 'black', bottom=True)
    m.wall(at(13.75, 112.31), at(-13.75, 112.31), 18.1, 28.5, 'screen')
    m.box(at, 0, 115, 29.5, 29.4, 29.83, 5.75, 'steel')
    for x in (-10, 10):
        m.box(at, x, 116.2, 1.75, 12, 17.1, 2, 'wall')
    # Unlit torch on the infield side of the east stand. A fluted stem,
    # spreading collar, dark burner and separate rolled metal lip.
    x, z = at(CAULDRON, 0)
    m.lathe(x, z, [(2, .3), (2, .9), (1.44, 1.1), (1.15, 4), (1.15, 19.4),
                   (1.75, 21.6), (2.68, 22.65)], 20, 'steel', repeat=5)
    m.lathe(x, z, [(2.68, 22.65), (2.93, 22.75), (2.93, 23.2), (2.53, 23.2),
                   (2.12, 22.52), (0, 22.52)], 20, 'bronze', repeat=5)
    for t in np.arange(12)*math.tau/12:
        dx, dz = math.cos(t), math.sin(t)
        m.rod((x+1.14*dx, 4, z+1.14*dz), (x+1.14*dx, 19.4, z+1.14*dz), .094, 'bronze')


def build(m, plan):
    lift = 4.55*np.cos(plan.t)**2
    toe = plan.ellipse(60, 103, 2.3)
    athletics(m, plan, toe)
    back = stands(m, plan, toe, lift)
    shell(m, plan, lift, back)
    fittings(m, plan)
