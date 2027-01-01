"""Apgujeong Rodeo, Galleria West. See station_facades.md for sources.

Each pane spans a cell of a staggered lattice. A shallow crown in the centre
of the cell and radially shaded glass inside the perimeter give separate
reflections along the two round corners. Packed UVs select the glass tint
and a different LED colour at night.
"""
from math import cos, hypot, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy
from PIL import ImageDraw

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_facades import Building, Layer, SIZE, UP, UV, beam, edges, frame, gradient, mix, panel, region, scale


COLS, ROWS = 145, 31
LEFT, RIGHT, FRONT, REAR = -22, 51.2, 19, -11.8
WEST, EAST = 2.75, 3.86
A = WEST*pi/2
B = A+(RIGHT-LEFT-WEST-EAST)
C = B+EAST*pi/2
RUN = C+FRONT-REAR-EAST
LOW, HIGH = 5.97, 26.35
DX, DY = RUN/(COLS+.5), (HIGH-LOW)/(ROWS+.4)
TIP = (DY/2+DX*DX/(8*DY))
SHOULDER = DY-TIP


def shell(s, y, offset=0):
    if s < A:
        t = s/WEST
        return (LEFT+WEST-(WEST+offset)*cos(t), y, FRONT-WEST+(WEST+offset)*sin(t))
    if s < B:
        return (LEFT+WEST+s-A, y, FRONT+offset)
    if s < C:
        t = (s-B)/EAST
        return (RIGHT-EAST+(EAST+offset)*sin(t), y, FRONT-EAST+(EAST+offset)*cos(t))
    return (RIGHT+offset, y, FRONT-EAST-(s-C))


def radial(s):
    x, _, z = shell(s, 0)
    u, _, v = shell(s, 0, 1)
    return u-x, 0, v-z


def tint(colours, f):
    t = min(len(colours)-1.001, max(0, f*(len(colours)-1)))
    return mix(colours[int(t)], colours[int(t)+1], t%1)


def glass_tile(im, key, x, y, size, col, night=False):
    # The radial mask is in metres. The lattice is slightly taller than it is wide.
    px = im.load()
    for j in range(size):
        v = (2*(j+.5)/size-1)*2*TIP/DX
        for i in range(size):
            u = 2*(i+.5)/size-1
            r = hypot(u, v)
            if r > .994:
                rgb = scale(col, .47) if night else (126, 144, 145)
                if abs(u) < .16:
                    rgb = scale(col, .31) if night else (103, 121, 122)
            elif night:
                rgb = scale(col, 1-.27*r*r)
                if r < .38:
                    rgb = mix(rgb, (244, 248, 244), .88*(1-r/.38)**2)
                if r > .92:
                    rgb = scale(rgb, .91)
            else:
                # Milky centre, tinted bottom edge, steel gasket and polished upper lip.
                rgb = scale(col, 1-.061*v-.027*u-.048*r*r)
                if .825 < r < .961:
                    rgb = mix(rgb, (250, 251, 246), max(.0, -.45*v-.18*u))
                if r >= .946:
                    rgb = scale(rgb, .81)
                if abs(u) > .86 and abs(v) < .11:
                    rgb = (101, 108, 108)
            px[x+i, y+j] = rgb
    region(key, x, y, size, size, 0)


def skin_sheet(im):
    pearl = [(152, 199, 208), (168, 213, 202), (210, 226, 215), (231, 217, 198),
             (213, 197, 205), (183, 201, 218)]
    led = [(56, 103, 210), (62, 175, 215), (58, 229, 202), (168, 228, 218),
           (234, 206, 210), (212, 117, 178), (131, 92, 210), (61, 105, 216)]
    for i in range(64):
        glass_tile(im, ('film', i), (i%8)*64, (i//8)*64, 64, tint(pearl, i/63))
    for i in range(144):
        glass_tile(im, ('led', i), 512+i%12*42, i//12*42, 42, tint(led, i/143), True)
    # A small original abstract lightbox in the break in the screen.
    d = ImageDraw.Draw(im)
    gradient(d, (0, 512, 205, 767), (33, 45, 72), (186, 192, 202))
    for j in range(25):
        d.ellipse((23+j*3, 547+j, 174-j, 701+j), outline=(218, 214, 200), width=2)
    d.ellipse((126, 592, 151, 617), fill=(254, 218, 175))
    region('print', 0, 512, 206, 256)
    for start in (208,):
        gradient(d, (start, 512, start+255, 767), (141, 146, 142), (85, 86, 87))
        for k in range(-3, 6):
            u = start+k*64
            for sign in (-1, 1):
                for j in range(256):
                    x = u+sign*j
                    if start <= x < start+254:
                        d.line((x, j+512, x+1, j+512), (56, 59, 62))
        region('seams', start, 512, 256, 256)


class Screen(Layer):
    def add_disc(self, s, y, day, led):
        # Fit each crown to its own six neighbours. The perimeter follows the
        # facade's arclength so the pitch is continuous around both corners.
        ring = [(0, -TIP), (DX/2, -SHOULDER), (DX/2, SHOULDER),
                (0, TIP), (-DX/2, SHOULDER), (-DX/2, -SHOULDER)]
        uv = [(.5+u/DX, .5+v/(2*TIP)) for u, v in ring]
        self.panel([shell(s+u, y+v) for u, v in ring], radial(s), day, uv, led)
        points = self.faces.pop()
        x, h, z = shell(s, y, .028)
        n = len(self.verts)
        self.verts.append((x, -z, h))
        for buf, k in [(self.base, day), (self.night, led)]:
            a, b, w, d = UV[k]
            buf.append(((a+w/2)/SIZE, 1-(b+d/2)/SIZE))
        for i in range(6):
            self.faces.append((points[i-1], points[i], n))

    def build(self, tex):
        # Blender stores UVs per face corner, even for shared fan vertices.
        self.base = [self.base[i] for face in self.faces for i in face]
        self.night = [self.night[i] for face in self.faces for i in face]
        super().build(tex)
        mesh = bpy.data.meshes[self.name]
        mesh.polygons.foreach_set('use_smooth', [True]*len(self.faces))


def screen(b):
    discs = Screen('Pearl glazing', .39, .04, 1.14)
    rng = Random(4330)
    for j in range(ROWS):
        y = LOW+TIP+j*DY
        v = j/ROWS
        for i in range(COLS):
            if 21 <= i < 32 and 11 <= j < 26:
                continue
            s = (i+.5+(j%2)*.5)*DX
            u = s/RUN
            day = .427+.171*sin(12*u+2*v)+.123*sin(22*u-3.8*v)+.088*cos(21*u+19*v)
            led = .45+.25*sin(u*8.6+v*2.9)+.155*cos(u*6.5-v*3.64)+.089*sin(u*21+v*6.1)
            k = max(0, min(63, round(63*(day+rng.uniform(-.078, .078)))))
            l = max(0, min(143, round(143*(led+rng.uniform(-.025, .025)))))
            discs.add_disc(s, y, ('film', k), ('led', l))
    assert len(discs.faces) == 4330*6
    b.extra.append(discs)
    # Flat backing and sheet metal flashings follow the rounded corners.
    bends = [A*i/9 for i in range(10)] + [B+(C-B)*i/12 for i in range(13)] + [RUN]
    for a, e in zip(bends, bends[1:]):
        n = radial((a+e)/2)
        for y, top, off, key in [(LOW, HIGH, -.095, 'steel'), (HIGH-.08, 26.5, .01, 'aluminium'),
                                 (LOW-.22, LOW+.075, .01, 'nickel')]:
            b.trim.panel([shell(a, y, off), shell(e, y, off), shell(e, top, off), shell(a, top, off)], n, key)
        for y, sign in [(26.5, 1), (LOW-.22, -1)]:
            b.stone.panel([shell(a, y, .01), shell(e, y, .01), shell(e, y, -2.3),
                           shell(a, y, -2.3)], (0, sign, 0), 'soffit')
    # Light box with a deep trim and downlights.
    cx = shell(26.75*DX, 0)[0]
    p = frame(cx, FRONT)
    w, h = DX*11.65, DY*15.46
    y = LOW+TIP+(18*DY)-h/2
    b.trim.box(0, y, .085, w, h, .31, 'coal', p)
    panel(b.glass, p, -w/2+.39, w/2-.39, y+.37, y+h-.37, .248, 'print')
    for side in (-1, 1):
        b.trim.box(side*(w/2-.09), y, .266, .187, h, .222, 'nickel', p)
        b.trim.box(0, y+h*(1+side)/2-.06, .26, w, .14, .35, 'aluminium', p)
    for i in range(6):
        b.lamp.box((i-2.5)*1.16, y+h-.28, .31, .49, .092, .125, 'lamp', p)


def displays(im):
    d = ImageDraw.Draw(im)
    for i, wall in enumerate([(151,129,99), (112,97,93), (149,137,126), (83,102,103)]):
        x = 464+140*i
        gradient(d, (x,512,x+139,767), scale(wall,.61), scale(wall,.27))
        for u in ((x+37,x+105) if i%2 else (x+70,)):
            for j in range(48,1,-1):
                d.ellipse((u-j,627-2*j,u+j,627+2*j), fill=scale(wall,1.02-.61*j/48))
            d.ellipse((u-5,517,u+5,520), fill=(255,241,203))
        d.polygon([(x,767),(x+8,727),(x+131,727),(x+139,767)], scale(wall,.9))
        for k in range(2,139,9):
            d.line((x+k,540,x+k,719), scale(wall,.49))
        region('window'+str(i),x,512,140,256,1)


def arrangement(layer, p, u, y, size, variant):
    # A different still life in each recess. Plinths, turned stoneware,
    # or a stitched bag with a loop handle. Colours come from the one atlas.
    height = (.73, .98, 1.31)[variant%3]
    layer.box(u, y, .32, size*1.46, height, .55, ('ash','soffit','limestone')[variant%3], p, wall=True)
    layer.box(u, y+height-.027, .32, size*1.51, .046, .57, 'porcelain', p, wall=True)
    y += height+.019
    col = ('zinc','porcelain','granite','coal','soffit')[variant%5]
    if variant%2:
        w = size*.47
        layer.box(u,y,.32,2*w,.49*size,.229,col,p)
        layer.box(u,y+.18*size,.453,2*w,.28*size,.055,'steel' if variant%3 else 'limestone',p)
        layer.box(u,y+.158*size,.481,size*.12,.1*size,.032,'lamp',p)
        for k in range(6):
            a,b = pi*k/6,pi*(k+1)/6
            beam(layer,p,u+.57*w*cos(a),y+size*(.48+.32*sin(a)),
                 u+.57*w*cos(b),y+size*(.48+.32*sin(b)),.33,.029,.047,col)
    else:
        def point(k,r,h):
            a = pi*k/4
            return p(u+r*size*cos(a),y+h*size,.32+r*size*sin(a))
        profile = [(.18,0),(.41,.4),(.17,.72),(.17,1.28 if variant%4 else .89),(.11,.86)]
        for k in range(8):
            for (r0,h0),(r1,h1) in zip(profile,profile[1:]):
                pts = [point(k,r0,h0),point(k+1,r0,h0),point(k+1,r1,h1),point(k,r1,h1)]
                a = pi*(k+.5)/4
                n = tuple(r-s for r,s in zip(p(cos(a),0,sin(a)),p(0,0,0))) if h1>h0 else UP
                layer.panel(pts,n,col)


def vitrines(b, p, width, count, lo, seed):
    layer = b.extra[0]
    for i in range(count):
        a,e = width*(i/count-.5),width*((i+1)/count-.5)
        index = seed+i
        mid = (a+e)/2
        panel(b.glass,p,a,e,lo,5.76,0,'window'+str(index//2%4))
        for u in ((a,e) if i == count-1 else (a,)):
            b.trim.box(u,lo,.317,.052,5.76-lo,.634,'nickel',p,wall=True)
        # Low sill, head, pin lights and a thin gasket at the glass line.
        for y,key in ((lo,'soffit'),(5.53,'steel')):
            b.trim.box(mid,y,.316,e-a,.082,.65,key,p,wall=True)
        b.lamp.box(mid,5.44,.364,.31,.048,.094,'lamp',p,wall=True)
        if index%4 == 1:
            panel(layer,p,mid-.81,mid+.81,lo+.36,5.29,.13,'print')
        elif index%3:
            arrangement(layer,p,mid-.46,lo+.08,.59,index)
            arrangement(layer,p,mid+.47,lo+.08,.49,index+5)
        else:
            arrangement(layer,p,mid,lo+.08,.68,index)
    for y,h in [(lo-.04,.19),(5.46,.29)]:
        b.trim.box(0,y,.647,width,h,.106,'steel',p,wall=True)


def doors(b, x, width, steps):
    p = frame(x, 17.32)
    floor, reach = 1.82, 4.31
    b.lobby(p, width, floor, 5.76, 8, bars='nickel')
    b.entrance(p, width, floor, reach, 3, steps, 3.45, 'aluminium')
    for u in (-width*.49, width*.49):
        a, e = reach*.55, reach*.55+steps*.36
        rail = frame(x+u, 17.32, pi/2)
        beam(b.trim, rail, -e, floor+1-.16*steps, -a, floor+1, 0, .079, .084, 'aluminium')
        b.trim.box(u, floor+.927, a/2, .079, .075, a, 'aluminium', p)
        for i in range(steps+1):
            if i%3 == 0 or i == steps:
                b.trim.box(u, floor-.16*i, a+.36*i-.1, .057, 1.02, .065, 'nickel', p)
        b.stone.box(u, floor, .415, .45, 3.89, 1.32, 'limestone', p)


def service(b):
    # End flashings close both returns of the rounded rainscreen. A lower
    # metal apron closes the gap below each recessed display.
    b.trim.box(-21.05,5.705,15.18,2.01,20.796,2.24,'zinc')
    b.trim.box(-21.04,22.19,1.24,2.00,4.213,25.93,'zinc')
    b.trim.box(50.18,5.728,-11.69,2.107,20.78,.28,'nickel')
    for x,z,w in [(-35.59,14.32,28.42),(14.53,17.346,69.438)]:
        b.stone.box(x,-3.61,z,w,5.073 if x<0 else 5.47,1.186,'granite')
    b.stone.box(49.696,-3.61,2.746,.806,5.515,29.399,'granite')
    # Cladding modules on the service elevations, grouped loading doors
    # and louvres under a continuous parapet coping.
    for x,z,a,w,h in [(31.86,-11.82,pi,34.98,26.43), (-6.5,-25.38,pi,41.71,23.01),
                      (14.42,-18.612,pi/2,13.6,23.02), (-27.44,-20.25,-pi/2,10.18,23.01)]:
        p = frame(x,z,a)
        panel(b.stone,p,-w/2,w/2,-3.59,h,0,'ash')
        n = round(w/3.42)
        for i in range(n+1):
            u = w*(i/n-.5)
            b.trim.box(u,1.69,.03,.084,h-1.69,.12,'nickel',p,wall=True,ends=False)
        for y in (5.63,10.5,14.77,18.58,h-.18):
            b.trim.box(0,y,.053,w,.163,.142,'zinc',p,wall=True)
        for i in range(n):
            if i%4 in (1,2):
                u = w*((i+.5)/n-.5)
                b.trim.box(u,h-2.517,.066,w/n-.21,1.74,.223,'grille',p,wall=True)
            if i%6 == 2:
                u = w*((i+.5)/n-.5)
                b.trim.box(u,.06,.091,w/n-.19,4.62,.204,'grille',p,wall=True)
                b.trim.box(u,4.43,.489,w/n+.07,.236,1.038,'steel',p,wall=True)
                b.lamp.box(u,4.387,.56,1.16,.057,.113,'lamp',p,wall=True)


def store(b):
    # Closed return and roof behind the rounded screen. Keep service volumes
    # inside the existing L-shaped site to clear the station entrance.
    b.stone.box(14.6, -3.62, 2.75, 69.6, 5.42, 29.51, 'granite')
    b.stone.box(14.6, 1.8, 2.74, 69.56, .08, 29.54, 'paving')
    b.stone.box(14.6, 1.88, 2.53, 69.44, 24.49, 28.27, 'zinc')
    # Back of the gallery and the grey west wing.
    b.stone.box(-6.5, -3.62, -18.43, 41.74, 26.64, 13.85, 'ash')
    b.stone.box(-35.59, -3.62, -.55, 28.42, 25.84, 29.1, 'zinc')
    b.stone.box(-21.21, -3.62, .42, 2.08, 25.84, 27.16, 'ash')
    for p, w in edges(-35.59, -.55, 28.44, 29.14):
        panel(b.trim, p, -w/2, w/2, 5.63, 22.14, .035, 'seams')
        b.trim.box(0, 22.09, .045, w, .114, .138, 'aluminium', p)
        b.trim.box(0, 5.41, .055, w, .233, .202, 'coal', p)
    vitrines(b, frame(-35.59, 14.14), 28.38, 9, 1.45, 1)
    vitrines(b, frame(11.07, 17.36), 39.78, 13, 1.86, 3)
    vitrines(b, frame(45.34, 17.36), 6.6, 2, 1.86, 1)
    vitrines(b, frame(49.47, 2.74, pi/2), 28.95, 9, 1.92, 0)
    doors(b, -14.43, 11.19, 12)
    doors(b, 36.5, 11.09, 4)
    for x in (-20.04, -8.81, 30.94, 42.02, 48.72):
        b.stone.box(x, 1.79, 17.38, .59, 3.98, .59, 'limestone')
    roof(b)


def roof_tones(im):
    # Three roof colours share the unused dark patch of the common sheet.
    x, y = 768, 896
    d = ImageDraw.Draw(im)
    for i, (key, rgb) in enumerate({'blue': (62, 80, 98), 'green': (118, 142, 122), 'terracotta': (176, 122, 112)}.items()):
        d.rectangle((x+21*i, y, x+21*i+20, y+63), rgb)
        region(key, x+21*i, y, 21, 64, 8)


def roof(b):
    """Pale membrane, a long blue skylight behind the street front and open plant, read by eye off a
    satellite picture. Heights are estimates and nothing stands higher than 3 m above the parapet."""
    b.stone.box(14.6, 26.37, 2.53, 68.6, .05, 27.4, 'ash')
    for x, z, w, d in [(14.6, 16.35, 69.44, .6), (14.6, -11.3, 69.44, .6), (-19.8, 2.53, .6, 27.1), (49.0, 2.53, .6, 27.1)]:
        b.stone.box(x, 26.37, z, w, .85, d, 'soffit')
    # Skylight: fourteen sloping panes between pale bars.
    b.stone.box(9, 26.42, 10.6, 47.4, .55, 8.2, 'ash')
    for i in range(14):
        x = -14.3+3.35*(i+.5)
        b.stone.panel([(x-1.5, 27.1, 14.4), (x+1.5, 27.1, 14.4), (x+1.5, 28.3, 6.8), (x-1.5, 28.3, 6.8)], (0, .99, .16), 'blue')
        b.stone.box(x+1.675, 26.97, 10.6, .3, .35, 7.9, 'soffit')
    b.stone.box(9, 26.97, 6.6, 47.2, 1.35, .4, 'ash')
    # Upper deck at the back with its stair head, then the plant rows.
    b.stone.box(24, 26.42, -2.2, 20, 1.1, 12, 'soffit')
    b.stone.box(38.6, 26.42, -2.6, 4.2, 2.9, 13, 'ash')
    for x, z, w, h, d in [(-14.5, 1.2, 5, 2.2, 5), (-7, .4, 5.6, 1.7, 4.6), (1, 0, 6, 2.0, 5), (-12, -7.4, 8, 1.5, 3.6), (-1, -7.6, 9, 1.8, 3.4), (8.6, -6, 4, 2.8, 7)]:
        b.stone.box(x, 26.42, z, w, h, d, 'granite')
        b.trim.box(x, 26.42+h, z, w*.8, .16, d*.8, 'grille')
    # Rear block and west wing: grey decks, a row of cooling units, green coating.
    b.stone.box(-6.5, 23.02, -18.43, 40.7, .05, 12.9, 'ash')
    for i in range(6):
        b.stone.box(-23+6.2*i, 23.07, -18.6, 4.4, 1.6, 5.5, 'soffit')
        b.trim.box(-23+6.2*i, 24.67, -18.6, 3.6, .14, 4.4, 'grille')
    b.stone.box(-35.9, 22.22, -.55, 26.6, .05, 27.6, 'ash')
    b.stone.box(-42.3, 22.27, -.5, 12.4, .04, 25, 'green')
    for z in (-9.6, -3.2, 3.2, 9.6):
        b.stone.box(-29.6, 22.27, z, 9, 1.9, 5.4, 'terracotta')


if __name__ == '__main__':
    gallery = Building('galleria-west', .76)
    skin_sheet(gallery.tex)
    displays(gallery.tex)
    roof_tones(gallery.tex)
    gallery.extra.append(Layer('Window displays', .49, .11, .67))
    store(gallery)
    service(gallery)
    screen(gallery)
    gallery.export()
