"""COEX north entrance and north half of the hall at Bongeunsa Station.

Keep the original 14,11 / 135 commercial shell. The south vault and this
skin share the .382 radian axis, 118 m span and same vertical datum.
Reference photos, measured inputs and estimates in station_coex.md.
"""
from math import cos, exp, pi, sin
from pathlib import Path
import random
import subprocess
import sys
import tempfile

import bpy
from PIL import Image, ImageDraw, ImageFont

sys.path.insert(0, str(Path(__file__).resolve().parent))
from station_coex import FONT, Layer, SIZE, UV, UP, direction, frame


class Skin(Layer):
    # Opaque trims share the window draw. UV1 samples a dark pad on those faces.
    def panel(self, pts, normal, key, uv=None, lit='off', uv2=None):
        super().panel(pts, normal, key, uv, lit, uv2)


skin = Skin('COEX North Hall', .37, .115, 1.06)
NORTH = (0, 0, -1)
BELOW = (0, -1, 0)


def swatch(c, t):
    return tuple(round(min(255, max(0, n*t))) for n in c)


def tile(k, x, y, w, h, pad=3):
    # The parent layer normalizes both axes to 1024. Use a half-height atlas.
    UV[k] = (x+pad, (y+pad)*2, w-2*pad, (h-2*pad)*2)


def foyer(im, d):
    """Three glazed gallery runs above the doors, behind a shallow bow.
    Mountain and tree shapes are drawn from scratch in reflected space.
    Gallery lights share the exact mullion pattern with the sunlit face.
    """
    rng = random.Random(198805)
    for night in (False, True):
        oy = 216*night
        tile('galleries' if night else 'reflections', 0, oy, 656, 212, 4)
        for y in range(212):
            t = y/212
            shade = .48+.56*sin(pi*t)**.5
            base = (17, 25, 36) if night else (44-18*t, 80-22*t, 101-28*t)
            d.line((0, oy+y, 655, oy+y), fill=swatch(base, shade))
        for lane in range(3):
            y = oy+5+lane*68
            # Soft projected ceiling light. Different galleries have different
            # colour temperatures. The middle mezzanine overlooks the lobby.
            for j in range(12):
                x = 4+j*54
                # Pools overlap between nearby windows on a single level.
                weight = ((.1,.4,.58,.76,.65,.2,.26,.17,.38,.74,.45,.14),
                          (.31,.66,.41,.15,.23,.54,.8,.57,.24,.1,.33,.24),
                          (.22,.46,.81,.68,.9,.59,.88,.75,.47,.79,.56,.12))[lane][j]
                lit = night and weight > .28
                base = ((217, 164, 109) if lane!=1 else (118, 167, 189)) if lit else (
                    (32, 48, 65) if night else (64, 97, 126))
                if night:
                    base = swatch(base, .35+.76*weight)
                for k in range(48):
                    t = .16+.46*exp(-.055*k)+.16*exp(-.5*((k-40)/7)**2)
                    d.line((x, y+4+k, x+53, y+4+k), fill=swatch(base, t))
                d.rectangle((x, y+18, x+52, y+47), fill=swatch(base, .32))
                for q in (1, 18, 36):
                    d.rectangle((x+q, y+22, x+q+13, y+45), fill=swatch(base, .20 if q==18 else .41))
                    d.line((x+q+2, y+24, x+q+11, y+24), fill=swatch(base, 1.08 if lit else .62))
                # Lines converge towards the back of the room.
                for i in (3, 32):
                    a = x+i
                    b = a+round((328-a)*.11)
                    d.line((a, y+6, b, y+17), fill=swatch(base, .78))
                    if lit:
                        d.line((a, y+8, a+14, y+8), fill=swatch(base, 1.38), width=2)
                for i in range(4):
                    a = x+rng.randrange(42)
                    d.rectangle((a, y+rng.randrange(34, 43), a+9, y+47), fill=swatch(base, .15))
                d.rectangle((x, y+47, x+54, y+63), fill=swatch(base, .17))
                d.line((x, y+48, x+54, y+48), fill=swatch(base, 1.14 if lit else .76))
                d.line((x, y+46, x+54, y+46), fill=swatch(base, .52))
                for k in range(9):
                    d.line((x+k*6, y+40, x+k*6, y+48), fill=swatch(base, .19))
                d.line((x, y+39, x+54, y+39), fill=swatch(base, .88))
        if not night:
            # The deep eave shades the top of the gallery. Broad panes
            # nearer the middle catch the open sky above the temple.
            # Tint only the day view to keep the room lights independent.
            reflection = Image.new('RGB', (656, 212))
            r = ImageDraw.Draw(reflection)
            for j in range(212):
                t = j/212
                r.line((0, j, 655, j), fill=swatch((111, 199, 218), .4+.70*sin(pi*t)))
            for x in range(656):
                horizon = 119+12*sin(x*.036)+5*cos(x*.09)+1.5*sin(x*.55)
                r.line((x, horizon, x, 211), fill=(46, 96, 105))
            for x in (4, 22, 48, 76, 108, 546, 569, 613, 641):
                y = rng.randrange(32, 83)
                r.rectangle((x, y, x+21, 152), fill=(62, 111, 135))
                for k in range(y+6, 146, 8):
                    r.line((x, k, x+21, k+1), fill=(152, 179, 192), width=2)
            for i in range(1150):
                x = rng.randrange(656)
                y = 151+11*sin(.053*x)+17*sin(.021*x)+rng.randrange(-7, 34)
                r.ellipse((x, y, x+rng.randrange(4, 14), y+9),
                          fill=swatch((29, 76, 77), rng.uniform(.7, 1.36)))
            for j in range(36):
                x = 4+j*18
                for i in range(8):
                    y = 4+round(i*25.5)
                    dx = rng.randrange(-2, 3)
                    t = rng.uniform(.403, .655)
                    rect = (x, y, x+18, y+26)
                    reflected = reflection.crop((x+dx, y, x+dx+18, y+26))
                    im.paste(Image.blend(im.crop(rect), reflected, t+.06), rect)
        for j in range(37):
            x = 4+18*j
            d.line((x-1, oy, x-1, oy+211), fill='#101b24' if not night else '#07111a', width=2)
            d.line((x+1, oy, x+1, oy+211), fill='#426072' if not night else '#192836')
        for i in range(9):
            y = oy+4+round(i*25.5)
            d.line((0, y, 655, y), fill='#122431' if not night else '#08101b')


def atlas():
    im = Image.new('RGB', (SIZE, SIZE//2), '#0a151e')
    d = ImageDraw.Draw(im)
    foyer(im, d)
    for night in (False, True):
        y = 136*night
        tile('doors-lit' if night else 'doors', 660, y, 234, 132)
        # Ticket hall. Reflected doorway lights appear on the inside floor.
        for j in range(132):
            t = j/132
            base = (126, 88, 54) if night else (96, 136, 160)
            d.line((660, y+j, 893, y+j), fill=swatch(base, .71-.59*t+.28*exp(-.04*(j-102)**2)))
        for u in (675, 717, 791, 846):
            d.polygon([(u, y+6), (u+4, y+6), (.74*u+204, y+40), (.74*u+201, y+40)],
                      fill='#d7ad79' if night else '#7f9baf')
        for k in range(5):
            x = 666+44*k
            d.rectangle((x, y+41, x+40, y+91), fill='#714833' if night else '#37576b')
            d.rectangle((x+3, y+49, x+37, y+89), fill='#231c1b' if night else '#1f4052')
            d.line((x+20, y+50, x+20, y+88), fill='#935831' if night else '#7898ac', width=2)
            d.line((x+4, y+54, x+36, y+54), fill='#ffd38f' if night else '#b2c4ca', width=2)
            d.polygon([(x+2, y+95), (x+27, y+95), (max(663, x+(x-745)*.21), y+127)], fill=swatch(base, .40))
        for x in (685, 748, 858):
            d.rectangle((x, y+34, x+9, y+94), fill='#c0834b' if night else '#768e93')
            d.line((x, y+35, x, y+90), fill='#ffe0a4' if night else '#b8cbd0', width=2)
        # A host desk, grille and warm downlights behind the entry glass.
        d.rectangle((776, y+78, 844, y+97), fill='#222327' if night else '#35556a')
        for j in range(778,844,4):
            d.line((j, y+79, j, y+95), fill='#754332' if night else '#4e6a73')
        d.line((776, y+79, 844, y+79), width=2, fill='#efb779' if night else '#71939c')
        d.rectangle((782, y+71, 793, y+77), fill='#171e22')
        d.rectangle((718, y+56, 735, y+89), fill='#122635')
        d.rectangle((720, y+58, 733, y+79), fill='#558ca7' if night else '#486c7f')
        for i in range(9):
            d.ellipse((666+26*i, y+34, 670+26*i, y+35), fill='#ffdba2' if night else '#9cb8be')
        for x in range(663, 892, 57):
            d.line((x, y, x, y+131), fill='#070e12', width=2)
            d.line((x+2, y+1, x+2, y+131), fill='#3b3a34' if night else '#67808e')
        for a in (41, 102):
            d.line((660, y+a, 893, y+a), fill='#08151f', width=2)
        # Long flanks alternate the light sources on two corridors.
        oy = 272+80*night
        tile('side-lit' if night else 'side', 660, oy, 212, 76)
        for j in range(8):
            x = 663+26*j
            col = ((162, 133, 105) if j in (1, 2, 5, 6, 7) else (37, 63, 82)) if night else (
                (59, 90, 113) if j%3 else (75, 110, 129))
            for i in range(62):
                d.line((x, oy+4+i, x+23, oy+4+i), fill=swatch(col, .44+.53*exp(-.046*i)))
            d.line((x+4, oy+14, x+20, oy+14), fill=swatch(col, 1.47), width=2)
            d.line((x+1, oy+28, x+21, oy+28), fill=swatch(col, .74))
            d.rectangle((x+4, oy+51, x+19, oy+65), fill=swatch(col, .29))
    for x, key, c in [(896, 'ashlar', (236, 226, 212)), (960, 'return', (129, 136, 140))]:
        tile(key, x, 0, 64, 188, 2)
        d.rectangle((x, 0, x+63, 187), fill=c)
        for j in range(0, 188, 8):
            d.line((x, j, x+63, j), fill=swatch(c, .76))
            d.line((x, j+1, x+63, j+1), fill=swatch(c, 1.09))
            for k in range(x+7, x+64, 14):
                d.line((k, j+2, k, j+7), fill=swatch(c, .91))
    tile('slats', 896, 192, 64, 76)
    for j in range(15):
        y = 192+j*5
        d.rectangle((896, y, 1023, y+4), fill='#253642')
        d.line((896, y, 1023, y), fill='#788891')
        d.line((896, y+1, 1023, y+1), fill='#60727e')
    tile('wash', 960, 192, 64, 76)
    # Inset lamps project through a narrow slot at the base of the pylons.
    # One texture samples the falloff up the wall in place of four lights.
    for i in range(64):
        for j in range(76):
            h = (71-j)/70
            w = .047+.33*max(.02, h)
            r = ((i-32)/60+.125) % .25-.125
            glow = .72*exp(-4.3*h)*exp(-.82*(r/w)**2) if h>=0 else .055
            d.point((960+i, 192+j), fill=swatch((145, 101, 64), glow+.06))
    for y, key, tone in [(272, 'word', '#91abb4'), (350, 'word-lit', '#03070b')]:
        tile(key, 876, y+17, 148, 46, 2)
        d.rectangle((876, y, 1023, y+75), fill=tone)
        face = ImageFont.truetype(FONT, 54, index=1)
        d.text((950, y+32), 'coex', font=face, anchor='mm', fill='#f5fbff')
    for x, w, key, tone in [(0, 272, 'roof', (215, 219, 220)),
                             (276, 188, 'soffit', (60, 74, 82)),
                             (468, 154, 'monitor', (62, 78, 92)),
                             (626, 216, 'stainless', (120, 139, 150))]:
        tile(key, x, 432, w, 80)
        for j in range(80):
            a = 1-.18*(j in (3, 4, 74))+.04*(j==5)-.064*cos(j*.079)
            d.line((x, 432+j, x+w-1, 432+j), fill=swatch(tone, a))
        step = 11 if key=='roof' else 35 if key=='monitor' else 22
        for i in range(x+4, x+w, step):
            d.line((i, 432, i, 511), fill=swatch(tone, .83))
            d.line((i+1, 432, i+1, 511), fill=swatch(tone, 1.055))
    for i, (k, hexcode) in enumerate({
        'off': '#03070b', 'joint': '#354955', 'dark': '#11212d', 'shade': '#3b4c59',
        'metal': '#c1cbd0', 'nose': '#d1d6d8', 'gold': '#987c64', 'rim': '#91abb4',
        'white': '#e4f3fe', 'amber': '#ffd390', 'vitrine': '#4b6d82', 'cove': '#644932',
        'blue': '#5788aa', 'ceramic': '#bcbebd', 'dim': '#202e3c',
    }.items()):
        x, y = 848+35*(i%5), 432+26*(i//5)
        d.rectangle((x, y, x+34, y+25), fill=hexcode)
        UV[k] = (x+16, 2*y+24, 0, 0)
    return im


def face(p, a, b, lo, hi, depth, key, lit='off', uv=None):
    skin.panel([p(a, lo, depth), p(b, lo, depth), p(b, hi, depth), p(a, hi, depth)],
               direction(p), key, uv=uv, lit=lit)


def north(x, y, reach=0):
    # The 99.66 m entrance wall runs 56 mm off the exact hall axis.
    return (x, y, -87.403+.00056*x-reach)


def wall(a, b, lo, hi, reach, key, lit='off'):
    skin.panel([north(b, lo, reach), north(a, lo, reach),
                north(a, hi, reach), north(b, hi, reach)], NORTH, key, lit=lit)


def lintel(a, b, lo, hi, reach, key, lit='off'):
    wall(a, b, lo, hi, reach, key, lit)
    for y, out in [(hi, UP), (lo, BELOW)]:
        skin.panel([north(a, y), north(b, y), north(b, y, reach),
                    north(a, y, reach)], out, 'metal' if y==hi else 'shade')


def frame_at(x, z, nx, nz):
    return lambda a, b, d=0: (x+nz*a+nx*d, b, z-nx*a+nz*d)


def stone(left, right, near, far):
    # Floor lines on the two limestone end pylons. Their footprint differs
    # at the two ends: the eastern one includes the actual 5.55 m return.
    width = right-left
    front = frame_at((left+right)/2, near, 0, -1)
    start = 2.33 if left<0 else .48
    face(front, -width/2, width/2, -2.6, start, 0, 'return')
    face(front, -width/2, width/2, start, 32.77, 0, 'ashlar', 'wash')
    for x, s in [(left, -1), (right, 1)]:
        side = frame_at(x, (near+far)/2, s, 0)
        face(side, -(far-near)/2, (far-near)/2, -2.6, 32.77, 0, 'return')
    for y, h, pad, key in [(-2.6, 3.23, .058, 'joint'), (32.76, .33, .13, 'metal')]:
        skin.box(0, y, .015, width+pad, h, .16, key, front)
    skin.panel([(x, 32.88, z) for x, z in [(left, near), (right, near),
                (right, far), (left, far)]], UP, 'shade')
    # Narrow grazing light. It stays on the stone side of the plinth.
    for j in range(4):
        a = -.5*width+width*(j+.5)/4
        face(front, a-.35, a+.35, start, start+.09, .085, 'gold', 'cove')


def gallery():
    """The lobby is covered by an upper gallery that bows towards the temple.
    Only the glass over the doors projects outside the original collision.
    """
    stone(-49.68, -39.35, -87.62, -87.22)
    stone(39.24, 49.78, -93.109, -87.14)
    for l, r in [(-60.47, -49.66), (49.77, 58.37)]:
        wall(l, r, -2.7, 6.73, .092, 'doors', 'doors-lit')
        wall(l, r, 6.73, 32.95, .098, 'return')
        for y in (8.0, 14.1, 20.2, 26.3):
            wall(l+.5, r-.5, y, y+4.4, .13, 'slats')
    for j in range(6):
        x = -39.38+j*13.127
        light = 'doors-lit' if j not in (0, 5) else 'off'
        # Keep the room behind the door continuous with its neighbours.
        # The paired opening frames below do not draw the interior again.
        a, b = (0, 1) if j%2 else (1, 0)
        skin.panel([north(u, v, .096) for u, v in
                    [(x+13.136, -2.6), (x, -2.6), (x, 6.61), (x+13.136, 6.61)]],
                   NORTH, 'doors', [(a, 0), (b, 0), (b, 1), (a, 1)], light)
        wall(x-.07, x+.07, -2.6, 6.61, .158, 'rim')
    for y, w, dep, key in [(6.52, .21, .26, 'metal'), (4.81, .18, .24, 'rim')]:
        lintel(-39.35, 39.37, y, y+w, dep, key)
    # The existing terrain rises westward. Drive the lower joint below
    # grade and let local ground set each door's sill, without new steps.
    for x, base in [(-18, 1.64), (-9, 1.46), (0, 1.08), (9, .59), (18, -.15)]:
        # Four recessed panes per portal, left and right posts,
        # paired central pulls and an illuminated track above the sliders.
        top = base+3.26
        for t in (-2.76, 2.76):
            # Shallow aluminium reveals, with the slider rail above them.
            side = frame_at(x+t, north(x+t, 0, .146)[2], 0, -1)
            skin.box(0, base-.58, 0, .21, top-base+.62, .17, 'rim', side)
        for t in (-1.39, 0, 1.39):
            width = .041
            wall(x+t-width, x+t+width, base-.64, top, .194, 'metal')
        lintel(x-2.93, x+2.93, top-.07, top+.158, .267, 'nose')
        wall(x-2.61, x+2.61, top-.043, top+.006, .286, 'metal', 'white')
        wall(x-2.6, x+2.6, base+2.57, base+2.66, .19, 'joint')
        wall(x-2.7, x+2.7, base+1.04, base+1.13, .19, 'rim')
        for t in (-2.66, 2.66):
            wall(x+t-.048, x+t+.048, base-.7, top, .238, 'nose')
        for t in (-.18, .18):
            wall(x+t-.031, x+t+.031, base+.73, base+1.77, .215, 'gold')

    def bow(i, y, offset=0):
        t = 1-i/18
        return north(39.34*t, y, .22+2.46*(1-t*t)+offset)

    for i in range(36):
        def panel(y, top, offset, key, lit='off', uv=None):
            skin.panel([bow(i, y, offset), bow(i+1, y, offset), bow(i+1, top, offset),
                        bow(i, top, offset)], NORTH, key, uv=uv, lit=lit)

        t0, t1 = i/36, (i+1)/36
        panel(6.81, 31.84, 0, 'reflections', 'galleries',
              [(t0, 0), (t1, 0), (t1, 1), (t0, 1)])
        for y, mat in [(6.61, 'metal'), (31.85, 'nose'), (32.53, 'metal')]:
            panel(y, y+.24, .105, mat)
        panel(32.09, 32.53, .125, 'metal', 'dim')
        for y, d, out, key in [(6.61, .105, BELOW, 'soffit'), (32.77, .105, UP, 'shade')]:
            skin.panel([bow(i, y, d), bow(i+1, y, d),
                        north(bow(i+1, y)[0], y, -.32), north(bow(i, y)[0], y, -.32)],
                       out, key)
        if i%3==0:
            skin.panel([bow(i, 6.8, .17), bow(i+.066, 6.8, .17),
                        bow(i+.066, 31.91, .17), bow(i, 31.91, .17)], NORTH, 'joint')
        if 2<=i<34:
            panel(31.81, 31.88, .131, 'nose', 'cove')
        panel(24.23, 24.38, .044, 'joint')
        panel(15.6, 15.75, .044, 'joint')


def canopy():
    """Crescent at the centre of the drop-off. Keep its lowest edge above
    the doors and leave clear air above both edges of the service road.
    """
    n = 48

    def edge(i, top=0, out=0):
        t = (i-n/2)/(n/2)
        a = 1-t*t
        # Mild two-way curvature, ends anchored to the foyer.
        return north(-26.3*t, 8.57-2.66*a+top*(.32+2.62*a), .28+6.75*a+out)

    for i in range(n):
        a, b = edge(i), edge(i+1)
        A, B = edge(i, 1), edge(i+1, 1)
        skin.panel([a, b, B, A], NORTH, 'rim')
        for margin, mat, shine in [(.015, 'metal', 'off'), (.116, 'nose', 'cove'), (.92, 'nose', 'off')]:
            skin.panel([edge(i, margin, .046), edge(i+1, margin, .046),
                        edge(i+1, margin+.036, .046), edge(i, margin+.036, .046)],
                       NORTH, mat, lit=shine)
        c, d = north(a[0], 8.16), north(b[0], 8.16)
        skin.panel([a, b, d, c], BELOW, 'stainless')
        skin.panel([A, B, north(b[0], 9.05), north(a[0], 9.05)], UP, 'monitor')
        if i%3==1 and 3<i<n-3:
            skin.panel([edge(i, -.04), edge(i+.13, -.04),
                        north(edge(i+.13)[0], 8.11), north(a[0], 8.11)],
                       BELOW, 'metal', lit='amber')
    # The only lettering is on the photographed shallow fascia, facing north.
    # Plain type takes the place of artwork. The curved face is not projected
    # across the road or repeated on any other side of the hall.
    skin.panel([north(2.84, 6.38, 7.15), north(-2.84, 6.38, 7.15),
                north(-2.84, 8.24, 7.15), north(2.84, 8.24, 7.15)],
               NORTH, 'word', lit='word-lit')


def sides():
    # Only the service wall at the west and the long wall behind ASEM Tower
    # are visible from the side. Keep the two short returns of the west bay.
    for a, b, side in [(-87.46, 67.68, -1), (-87.4, 87.2, 1)]:
        s = .0011 if side<0 else .0017
        x0 = -60.586 if side<0 else 58.25

        # Follow the small offset of the nearly 175 m wall on the map.
        def frame_side(position):
            return frame_at(x0-s*position, position, side, 0)
        n = round((b-a)/10)
        wide = (b-a)/n
        for i in range(n):
            p = frame_side(a+(i+.5)*wide)
            w = wide/2
            face(p, -w, w, -2.65, 6.28, .041, 'doors', 'doors-lit' if i%6 in (1, 2, 4) else 'dim')
            for h in (6.28, 12.6, 18.92):
                k = 'side-lit' if (i+round(h))%5 else 'off'
                face(p, -w, w, h, h+6.32, .04, 'side', k)
                face(p, -w, w, h, h+.36, .145, 'metal')
            face(p, -w, w, 25.24, 32.97, .04, 'slats')
            face(p, -w, w, 25.24, 25.73, .155, 'rim')
            face(p, -w, w, 31.4, 32.93, .15, 'ashlar')
            face(p, -w, w, 6.04, 6.58, .245, 'nose')
            face(p, -w, w, 6.08, 6.15, .25, 'metal', 'cove')
            # Horizontal brise-soleil and the opaque structural rhythm.
            if not i%3:
                skin.box(0, 6.55, .28, 1.46, 26.25, .49, 'ashlar', p)
            else:
                skin.box(0, 6.47, .21, .19, 24.89, .34, 'rim', p)
    for p, w in [(frame_at(-70.18, 72.46, -1, 0), 9.71),
                 (frame_at(-65.3, 67.55, 0, -1), 9.81),
                 (frame_at(-65.3, 77.21, 0, 1), 9.81),
                 (frame_at(-60.748, 82.21, -1, 0), 10.22)]:
        face(p, -w/2, w/2, -2.65, 32.69, 0, 'return')
        for y in (7, 14, 21, 28):
            face(p, -w/2+.3, w/2-.3, y, y+3.41, .072, 'slats')
    # A shadowed expansion joint, not a second entrance. A narrow 0.8 m
    # walkway remains between the original two ground collisions.
    p = frame(0, 87.23)
    face(p, -60.68, 58.12, -2.6, 32.98, .024, 'joint')


def vault():
    """Carry the south cross section over the hotel and ASEM sides.
    Drip edge over the north entrance, panel joints and twin rooflight rows.
    """
    front, rear = -94.25, 87.56
    width = 59

    def y(x):
        return 34.84+5.21*(1-(x/width)**2)

    for i in range(32):
        a, b = (i-16)*width/16, (i-15)*width/16

        def rib(near, far, h=0):
            return [(x, y(x)+h, z) for x, z in ((a, near), (b, near), (b, far), (a, far))]

        def edge(z, low, high, out, key, lit='off'):
            skin.panel([(a, y(a)+low, z), (b, y(b)+low, z),
                        (b, y(b)+high, z), (a, y(a)+high, z)], out, key, lit=lit)

        for j in range(14):
            lo = rear-(j+1)*(rear-front)/14
            hi = rear-j*(rear-front)/14
            u = (i%8)/8
            skin.panel(rib(lo, hi), UP, 'roof', [(u, 0), (u+.125, 0), (u+.125, 1), (u, 1)])
        # The exact same sheet height and section as station_coex.vault().
        # Cover the seam at the two end caps with a narrow pressed joint.
        skin.panel(rib(rear-.22, 87.89, .074), UP, 'metal')
        skin.panel(rib(front, -87.27, -.47), BELOW, 'soffit')
        skin.panel(rib(front+.42, front+.54, -.503), BELOW, 'metal', lit='cove')
        edge(front, -.46, 0, NORTH, 'metal')
        edge(front-.064, -.21, .035, NORTH, 'nose')
        for z, n in [(-87.535, NORTH), (87.295, (0, 0, 1))]:
            skin.panel([(a, 32.72, z), (b, 32.72, z), (b, y(b)-.41, z), (a, y(a)-.41, z)], n, 'shade')
        edge(rear, -.51, .009, (0, 0, 1), 'metal')
        if i%2:
            skin.box(a, y(a)-.67, -90.6, .13, .18, 6.92, 'joint')
    for sign in (-1, 1):
        x, end = sign*width, sign*60.91
        p = frame_at(x, (rear+front)*.5, sign, 0)
        face(p, -(rear-front)/2, (rear-front)/2, 32.82, y(x), 0, 'joint')
        # Thin outward gutter across the side parapet.
        for lo, normal in [(34.84, UP), (34.43, BELOW)]:
            skin.panel([(x, lo, front), (end, lo, front), (end, lo, rear),
                        (x, lo, rear)], normal, 'metal' if normal==UP else 'joint')
        face(p, -(rear-front)/2, (rear-front)/2, 34.41, 34.86, 1.91, 'nose')
        for z, n in [(front, NORTH), (rear, (0, 0, 1))]:
            skin.panel([(x, 34.43, z), (end, 34.43, z), (end, 34.84, z), (x, 34.84, z)], n, 'metal')
        for k in range(14):
            z0 = -87.5+k*12.5
            for at in (46.5, 50.1):
                a, b = sign*(at-1.17), sign*(at+1.17)
                for delta, dz, inset, key in [(.10, .22, 0, 'metal'), (.146, .48, .17, 'monitor')]:
                    L, R = a+sign*inset, b-sign*inset
                    skin.panel([(u, y(u)+delta, z) for u, z in [(L, z0+dz), (R, z0+dz),
                                 (R, z0+12.5-dz), (L, z0+12.5-dz)]], UP, key)


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp)/'north.png'
        atlas().save(png)
        gallery()
        canopy()
        sides()
        vault()
        skin.build(bpy.data.images.load(str(png)))
        m = bpy.data.objects[skin.name].data
        m.materials[0]['receiveShadow'] = True
        contact = m.color_attributes.new(name='AO', type='BYTE_COLOR', domain='POINT')
        for i, pt in enumerate(m.vertices):
            x, z, y = pt.co
            gain = .63+.37*min(1, max(0, (y+.6)/4))
            if z>87 and abs(x)<40:
                gain *= 1-.35*exp(-abs(6.25-y)/1.5)
            if y<33.5:
                gain *= 1-.35*exp(-abs(y-32.8)/2.65)
            contact.data[i].color = (gain, gain, gain, 1)
        raw = Path(tmp)/'north.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_vertex_color='ACTIVE', export_extras=True, export_animations=False,
                                  export_cameras=False, export_lights=False)
        subprocess.run(['node_modules/.bin/gltfpack', '-i', raw, '-o', out, '-ke', '-km',
                        '-vp', '16', '-vt', '14', '-vn', '8'], check=True)


if __name__ == '__main__':
    export(sys.argv[sys.argv.index('--')+1] if '--' in sys.argv else 'public/models/heroes/coex-north.glb')
