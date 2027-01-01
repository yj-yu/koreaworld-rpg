"""Seoul Dragon City, Yongsan (Blender 4.3). Original exterior, no images or logos.

Run blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/gen_seoul_dragon_city.py
Then use gltfpack -i FILE -o TEMP -km -vpi -vp 16 -vn 8, replace FILE,
stamp with scripts/watermark-assets.mjs and refresh its registry entry.

Local +Z faces the river, +X the station. The placement axis and the shared
podium follow processed game buildings 263 and 265 (OpenStreetMap contributors).
The upper outlines refer to ways 454119919, 454119920 and 454119921.
https://junglim.com/seoul-dragon-city/ views 1, 2, 4 and 6 for the arch,
folded vertical bays, rear event screen, corner braces and roof silhouette.
https://www.seouldragoncity.com/web/kr/floor_guide.asp for the floor groups.
https://www.seouldragoncity.com/web/kr/aboutus.asp for both evening fronts.
Heights, recesses, glazing, lit rooms and service roofs are approximations.
"""
import math
import os
import sys

import bpy

# Share the adjacent station's offline PBR and linear vertex-colour authoring.
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
from gen_a56_yongsan_station import BucketBuilder, OUT_DIR, fade


def wall(bucket, a, b, y, top, low, high=None):
    """Upright strip between two XZ points in visible left-to-right order."""
    x, z = a
    u, v = b
    fade(bucket, (x, y, z), (u, y, v), (u, top, v), (x, top, z), low, high or low)


def face(bucket, left, right, y, top, z, low, high=None):
    # Front/back of long faces. All south elevations are at positive Z.
    a, b = [(left, z), (right, z)]
    wall(bucket, a if z > 0 else b, b if z > 0 else a, y, top, low, high)


def end(bucket, x, side, lo, hi, y, top, low, high=None):
    wall(bucket, (x, hi if side > 0 else lo), (x, lo if side > 0 else hi),
         y, top, low, high)


def block(bucket, l, r, bot, top, n, s, col, bottom=False):
    bucket.box((l+r)/2, bot, (s+n)/2, r-l, top-bot, s-n, col, cap_bot=bottom)


def grid(l, r, n):
    step = (r-l) / n
    for i in range(n):
        yield i, l + i*step, l + (i+1)*step


def room(i, j, seed, percent):
    # Stable light groups on different floors. Repeated bays share geometry
    # and five materials throughout the three towers, including the canopy.
    n = (i+seed)*73856093 ^ (j+31)*19349663 ^ (seed+j//3)*83492791
    n = ((n >> 11) ^ n) * 2654435761
    return ((amber if n % 3 else linen) if ((n >> 13) % 100) < percent else glass)


def ground_at(x, samples):
    """Piecewise profile of the existing game terrain at each entrance."""
    for (a, y), (b, v) in zip(samples, samples[1:]):
        if x <= b:
            return y + (v-y) * (x-a) / (b-a)
    return samples[-1][1]


def lobby(l, r, z, count, grade, header, high, doors):
    """Clear the sloping pavement and keep handles just above waist height."""
    f = 1 if z > 0 else -1
    face(glass, l, r, -5.7, high, z, 0x18252c, 0x334654)
    for i, a, b in grid(l+.16, r-.16, count):
        x = (a+b)/2
        floor = ground_at(x, grade)
        sill = min(ground_at(a, grade), ground_at(b, grade)) - .16
        opening = i in doors
        # Warm side reveals are small unlit colour accents by day.
        face(glass if opening else room(i, 0, count, 21), a+.09, b-.09,
             sill, header, z+f*.08, 0x243338, 0x557186)
        if not opening:
            face(glass, a+.115, b-.115, sill, floor+.79+(i*5 % 7)*.11, z+f*.12, 0x222d34, 0x405561)
        face(amber if i % 3 else glass, a+.08, b-.08, header+.12, high-.18,
             z+f*.08, 0x384552, 0x809099)
        cladding.box(a, sill, z+f*.14, .12, high-sill, .22, 0x878e8c)
        if opening:
            face(cladding, x-.045, x+.045, sill, header+.09, z+f*.11, 0x7f878a)
            for p in (x-.18, x+.18):
                cladding.box(p, floor+.94, z+f*.17, .05, .81, .09, 0xc6ae8a)
            cladding.box(x, header, z+f*.36, b-a+.08, .13, .73, 0xb8bab6)
            face(linen, a+.07, b-.07, header-.06, header, z+f*.69, 0xc8d5cc)
            face(cladding, a+.09, b-.09, floor+.91, floor+.965, z+f*.12, 0x857f77)
        else:
            face(linen, a+.18, b-.18, header-.52, header-.36, z+f*.14, 0x7a9096)
    face(linen, l, r, high-.16, high-.075, z+f*.14, 0xc7b59c)


def silver_tower(west):
    # Edge of the west game block is 140 m above a sloping footprint whose
    # average is 2.57 m below the asset's anchor. The shell covers its roof.
    l, r, n, s = ((-123.86, -82.23, -15.81, 14.93) if west
                  else (-42.81, -5.12, -15.8, 15.05))
    bottom = -5.8 if west else 31.14
    block(glass, l, r, bottom, 138.0, n, s, 0x354b5b)
    # The second tower's lower outline belongs to the ballroom block.
    if not west:
        block(glass, -43.35, -2.34, -5.8, 31.48, -18.21, 15.79, 0x364450)
        block(cladding, -46.66, -43.33, -5.8, 31.48, 6.38, 14.1, 0x7b858b)
        block(cladding, r, -3.03, 31.4, 139.9, -5.13, 5.2, 0x435565)

    for f in (-1, 1):
        z = s if f == 1 else n
        a, b = (l, r) if west else (-43.35, -2.34)
        g = z if west else (15.79 if f == 1 else -18.21)
        if west:
            grade = ([(-124,-1.38),(-104,-2.48),(-84,-3.73)] if f > 0 else
                     [(-124,-1.04),(-104,-2.4),(-84,-3.06)])
            header = .54
        else:
            grade = ([(-43,-2.17),(-27,-.3),(-3,-.14)] if f > 0 else
                     [(-43,-1.36),(-32,-.69),(-21,-1.53),(-3,-.86)])
            header = 2.62 if f > 0 else 1.8
        lobby(a+.07, b-.07, g+f*.04, 12, grade, header, 3.3, (5,6))
        # Keep the glass module tall and the two folded aluminium faces
        # continuous at distance. Interrupt their rhythm at plant floors.
        seed = 23 + f + 5*west
        for level in (0, 1):
            x0, x1, depth = (a, b, g) if level == 0 else (l, r, z)
            count = 12 if (west or not level) else 11
            y0, y1 = (3.36, 31.48) if not level else (31.48, 137.85)
            for i, u, v in grid(x0+.15, x1-.15, count):
                edge = (v-u) * (.36 if level else .41)
                p, q, t = (u, depth+f*.09), (u+edge*.69, depth+f*.36), (u+edge, depth+f*.095)
                wall(cladding, *((p,q) if f>0 else (q,p)), y0, y1, 0xb8b9ae, 0xf4efdc)
                wall(cladding, *((q,t) if f>0 else (t,q)), y0, y1, 0x717c83, 0xacb4b9)
                x = u+edge+.043
                for j, y, top in grid(y0, y1, 27 if level else 7):
                    dark = (level and j in (3, 14, 25) and i % 4 in (0,1))
                    mat = glass if dark else room(i, j+level*19, seed, 33 if level else 27)
                    curtain = .28 if mat != glass and (i*7+j+seed) % 3 == 1 else 0.
                    face(mat, x+curtain, v-.10, y+.24, top-.34, depth+f*.068,
                         0x293137 if dark else 0x416177 if level else 0x2d414f,
                         0x303639 if dark else (0x92a9b5 if i%3 == 1 else 0x879fab))
                face(cladding, (x+v)/2-.05, (x+v)/2+.04, y0, y1,
                     depth+f*.096, 0x263945, 0x586977)
            face(cladding, x0, x1, y1-.12, y1, depth+f*.39, 0x909a9f)
        if not west:
            cladding.box((a+b)/2, 31.38, g, b-a, .24, 1.0, 0xb6babc)
    for side, x in [(-1, l), (1, r)]:
        interior = side > 0 if west else side < 0
        # Inward faces of the arch have a wide, predominantly solid spine.
        end(cladding, x+side*.06, side, n+.02, s-.02, bottom, 138,
            0x636b71 if interior else 0x344657, 0xa3a5a1 if interior else 0x617180)
        for j, lo, hi in grid(n+.35, s-.35, 11):
            if interior and j not in (1, 9):
                continue
            if not interior and j in (3,4,5,6,7):
                continue
            end(glass, x+side*.11, side, lo, hi-.13, bottom, 137.7, 0x253849, 0x4c647a)
            for i, y, top in grid(3.36 if west else 31.6, 130, 32 if west else 25):
                if not interior or i%2 == 1:
                    end(room(i, j, 14+side, 23), x+side*.16, side, lo+.26, hi-.37,
                        y+.48, top-.50, 0x3e5b70, 0x7291a5)
        if interior:
            # The deep returns are predominantly opaque. Recess two narrow
            # service reveals inside a lighter inner frame, ending short of
            # the bridge soffit. Keep the passage free at pedestrian height.
            foot = 31.66 if not west else 4.64
            for u in (n+.36, s-.60):
                end(cladding, x+side*.15, side, u, u+.22, foot, 110.1, 0x666b6f, 0xd3d4c8)
            for u in (-7.77, 6.96):
                end(glass, x+side*.116, side, u, u+.29, foot, 110.1, 0x444b53, 0x75818a)
            end(cladding, x+side*.19, side, n+.17, s-.17, 109.49, 110.53, 0x687478)
        if not west:
            xx = -43.4 if side < 0 else -2.27
            end(cladding, xx, side, -18.2, 15.78, -5.8, 31.48, 0x5b676f, 0xb1b2ab)
    if not west:
        # Return the existing corner projection to the concrete lift core.
        # Softly lit slots follow the rhythm of the main window groups.
        for i, a, b in grid(6.46, 14., 3):
            end(cladding, -46.75, -1, a+.03, b-.03, -4.3, 31.4, 0x39454b, 0xa5abad)
            for j, y, top in grid(3.33, 31.45, 7):
                end(room(i, j, 18, 18), -46.81, -1, a+.56, b-.59,
                    y+.38, top-.27, 0x293b46, 0x5a7080)
        for f, depth in [(-1, 6.3), (1, 14.18)]:
            # Both faces are south of the origin, order the vertices explicitly.
            a, b = ((-46.68,depth), (-43.36,depth))
            wall(cladding, *((a,b) if f>0 else (b,a)), -4.8, 31.51, 0x4e5962, 0xb0b7b8)
    # Recessed service roof, with a taller dark cap on the centre core.
    top = 140.27 if west else 145.2
    block(cladding, l+1.5, r-1.3, 137.94, top, n+2, s-3.4, 0x40505b)
    for i in range(5):
        block(glass, l+2.5+i*4.9, l+6.35+i*4.9, top, top+.09, n+3, s-4.5, 0x263238)
    for f in (-1, 1):
        z = s-3.35 if f>0 else n+1.95
        for i in range(3 if west else 9):
            face(glass, l+2.2, r-2.2, 138.25+i*.67, 138.58+i*.67, z, 0x26343f)


def sky_kingdom():
    # Four occupied levels from 31F to 34F. The opening below the soffit
    # stays empty. No low connector or pillar across the pedestrian axis.
    l, r = -82.32, -42.73
    block(cladding, l, r, 110.6, 137.32, -14.42, 13.65, 0x414e58, True)
    for i, u, v in grid(l, r, 12):
        cladding.box((u+v)/2, 110.33, -.38, .13, .29, 27.9, 0x273944)
    for f,z in [(-1,-14.42),(1,13.65)]:
        for i, u, v in grid(l+.18, r-.18, 12):
            for j, y, top in grid(112.12, 136.82, 4):
                mat = linen if j == 1 else room(i, j, 7+f, 71)
                face(mat, u+.18, v-.13, y+1.01, top-.65, z+f*.05,
                     0x516b7c, 0x91acb6)
                face(cladding, (u+v)/2-.06, (u+v)/2+.06, y+.06, top,
                     z+f*.075, 0x283545, 0x72858f)
                if j in (0,3):
                    face(cladding, u-.01, u+1.02, y+.10, top, z+f*.15,
                         0xb9bfbc, 0xe6e5df)
        for y in (112.07, 118.13, 124.28, 130.43):
            face(linen, l, r, y, y+.26, z+f*.11, 0xa2b4bc)
        face(cladding, l, r, 136.93, 137.32, z+f*.2, 0xc7cbc8)
    # A recessed roof between the two higher cores.
    block(glass, l+.75, r-.75, 137.3, 137.39, -9, 8.4, 0x648493)
    for z in (-14., 13.2):
        cladding.box((l+r)/2, 137.3, z, r-l, .52, .39, 0x999f9e)


def brace(a, b, y, top, z, radius):
    # Slanted steel columns, with a dark back edge and a brushed highlight.
    def rim(x, t):
        return (x + radius*math.cos(t), z + radius*math.sin(t))
    for i, t, u in grid(0, 2*math.pi, 8):
        low, high = (0x777b7e, 0xd5d2cc) if i%4 != 2 else (0x9c9992, 0xe9dfcb)
        p, q, r, s = rim(a, u), rim(a, t), rim(b, t), rim(b, u)
        fade(cladding, (p[0],y,p[1]), (q[0],y,q[1]),
             (r[0],top,r[1]), (s[0],top,s[1]), low, high)


def arcade(l, r, z, count, foot, top):
    f = 1 if z > 0 else -1
    for _, a, b in grid(l, r, count):
        m = (a+b)*.5
        for i in (-1, 1):
            brace(m+i*.48, m+i*(b-a)*.39, foot, top, z+f*.50, .41)
        cladding.box(m, foot-.95, z+f*.5, 2.75, 1.2, 1.16, 0x858882)
        face(amber, m-1.13, m+1.13, foot+.21, foot+.28, z+f*1.10, 0xd5c1a4)
    cladding.box((l+r)/2, top-.2, z+f*.53, r-l, .28, 1.62, 0x6a7277, cap_bot=True)
    face(linen, l+.21, r-.21, top-.27, top-.15, z+f*1.18, 0xb4b2a4)


def novotel():
    l, r = 60.42, 123.73
    n, s = -19.88, 15.79
    # Footway 77 hugs the north-east arcade. Leave its streamed shops
    # exposed at grade. The larger edge is an overhang, clear of pedestrians.
    block(glass, l, r, 4.68, 145.52, n, s, 0x283849, True)
    block(glass, l, r, -5.8, 4.68, -19.10, s, 0x2b3842)
    # Off-centre shaft faces the station, with the dark vertical return
    # visible from the railway and the open service frame above the roof.
    block(cladding, 114.87, r+.25, 14.25, 149.72, n-.61, s+.54, 0x374854, True)
    for f, z in [(-1, n), (1, s)]:
        a = l+.09
        if f > 0:
            lobby(a, r-.13, z+.05, 19, [(60,-1.89),(78,-2.),(124,-2.)],
                  1.07, 4.69, (4,5,13,14))
        else:
            lobby(a, 78.52, z-.05, 6, [(60,-.39),(78,.09)], 2.98, 4.69, (2,3))
            cladding.box(78.42, -3.8, -19.61, .42, 8.5, 1.27, 0x4d5960)
        for j, y, top in grid(4.74, 14.14, 2):
            for i,u,v in grid(a, r-.16, 27):
                face(amber if (i+j)%4 else glass, u+.056, v-.056, y+.13, top-.27,
                     z+f*.07, 0x293d4c, 0x79939f)
                # A reflected horizon breaks the tall lobby panes. Lit
                # ceiling strips are visible across the dark centres.
                h = y + 1.62 + (i//4+j)%3*.43
                face(glass, u+.065, v-.07, y+.17, h, z+f*.11, 0x1c303a, 0x587885)
                face(linen, u+.19, v-.17, top-.65, top-.49, z+f*.13, 0x8a9596)
            face(cladding, a, r, top-.11, top, z+f*.16, 0x828f92)
        # The low full-height curtain wall is framed by a deep return.
        cladding.box((l+r)*.5, 13.81, z+f*.51, r-l+.19, .57, 1.68, 0xb0b2b1, cap_bot=True)
        face(linen, l+.04, r, 13.73, 13.85, z+f*1.23, 0x9c8974)
        b = 114.9
        for j, y, top in grid(14.3, 144.72, 36):
            if j >= 22:
                # Broad glazed band across the suites on the upper floors.
                face(glass, a, b, y+.07, top-.06, z+f*.048, 0x42647a, 0x7093a9)
            elif j < 8:
                face(cladding, a, b, y+.05, top-.04, z+f*.048, 0x232d35, 0x37474e)
            else:
                # A staggered edge to the spandrel, visible in the south view.
                cut = a + (b-a) * ((j*17+f)%13) / 14
                if cut > a:
                    face(cladding, a, cut, top-.86, top-.12, z+f*.059, 0x233646)
            for i, u, v in grid(a, b, 16):
                mat = room(i, j, 21+f, 35 if j<22 else 29)
                inset = .38 if j<8 else .16
                face(mat, u+inset, v-inset, y+.53, top-(1.14 if j<22 else .46), z+f*.114,
                     0x273744 if j<8 else 0x3b576c, 0x455865 if j<8 else 0x738c9a)
                if mat != glass:
                    q = u + (v-u)*(.36 if i%3 else .64)
                    face(cladding, q-.056, q+.056, y+.54, top-.5, z+f*.14, 0x45525d)
            for u,v in [(116.22,117.36), (120.81,121.91)]:
                face(room(j, int(u), 2+f, 18), u, v, y+.39, top-.91, z+f*.695,
                     0x1d3042, 0x45596b)
        for i, u, v in grid(a, b, 16):
            mid = (u+v)/2
            face(cladding, mid-.042, mid+.042, 14.3, 144.74, z+f*.15, 0x223340, 0x516576)
        face(cladding, l+.02, b, 144.77, 145.5, z+f*.15, 0x444f56)
        for y in [43.07, 94.28]:
            face(cobalt, a, b, y, y+.16, z+f*.18, 0x456273)
    for side,x in [(-1,l-.06),(1,r+.37)]:
        for i,u,v in grid(n+.1,s-.1,10):
            if i in (3,4,5):
                end(cladding, x, side, u, v-.08, 14.29, 145.44, 0x25303c, 0x4d5865)
            else:
                end(glass, x, side, u, v-.11, 13.91, 145.44, 0x254358, 0x58788d)
                for j,y,top in grid(14.36,144.71,36):
                    m = room(i, j, 10+side, 19)
                    end(m, x+side*.06, side, u+.14, v-.19, y+.32, top-.61,
                        0x283f55, 0x637e8f)
        for i,u,v in grid(-19.08,s-.2,12):
            end(room(i, 7, side, 54), x, side, u, v-.16, -1.17, 13.48,
                0x213741, 0x486479)
    for z in [n+.23, s-.23]:
        for x in [l+.5, l+5.6, 103.5, 113.89]:
            cladding.box(x, 145.52, z, .49, 3.9, 1.45, 0x435367)
        cladding.box(87.7, 149.32, z, 54.5, .67, 1.5, 0x354657, cap_bot=True)
    block(cladding, 67.2, 107, 145.49, 148.46, -9.6, 9.15, 0x37424c)
    for _, u, v in grid(68, 106, 8):
        block(glass, u, v-.59, 148.45, 148.62, -7.5, 6.5, 0x202f38)
    # Keep the whole footway to the east, including its turn, free at grade.
    arcade(105.8, 123.64, 15.96, 2, -2.52, 4.73)
    # Return the visible end of the brace row to the east, alongside
    # the station approach. A deeper northern post would block the footway.
    for z in [-15.8, -4.84, 6.12]:
        for x in [121.42,127.18]:
            brace(124.31,x,-2.34,4.88,z,.37)
    block(cladding, 123.5,127.77,4.74,5.1,-18.59,12.34,0x777e82,True)
    end(linen,127.82,1,-18.41,12.26,4.74,4.87,0xd3c5ac)


def ballroom():
    l, r = -2.38, 60.52
    block(cladding, l, r, -5.8, 31.46, -21.56, 15.78, 0x334250)
    # North side: hanging dark screen over the steel V braces. Static
    # points use the two existing light materials without an animated map.
    lobby(l, r, -21.61, 21,
          [(-2,-1.52),(18,-.71),(30,-1.49),(46,-1.37),(60,-.71)],
          1.98, 5.54, (7,8,14,15))
    arcade(l, r, -21.69, 3, -1.35, 6.04)
    block(cladding, l+.35, r-.34, 5.87, 31.39, -22.93, -21.43, 0x383e46, True)
    for j,y,top in grid(6.33, 30.64, 15):
        for i,u,v in grid(l+1.31, r-1.33, 33):
            light = amber if (i-5*math.sin(j*.19)) % 21 < 9 else linen
            face(light, u+.54, v-.54, y+.52, top-.52, -22.99, 0x798285)
    # South facing gallery: reflective lower stories, two blue horizontal
    # rails and a warm lattice roof, seen behind the railway.
    lobby(l, 27.5, 15.84, 10, [(-2,-.12),(18,.47),(22,.39),(27.5,-1.3)],
          3.26, 4.78, (3,4))
    lobby(27.5, r, 15.84, 10, [(27.5,-1.3),(30,-1.95),(60,-1.89)],
          1.4, 4.78, (2,3))
    for j,y,top in grid(4.94, 14.75, 2):
        for i,u,v in grid(l+.11,r-.14,20):
            face(room(i, j, 38, 51), u+.09, v-.08, y+.11, top-.12, 15.95,
                 0x294454, 0x718e9d)
            face(glass, u+.13, v-.15, y+.17, y+1.82+(i%3)*.32, 16.02, 0x233c4d, 0x597583)
            face(linen, u+.17, v-.19, top-.7, top-.48, 16.07, 0x94a4ab)
    for i,u,v in grid(l+.14, r-.12, 36):
        face(amber if i%3!=1 else glass, u+.085, v-.12, 15.31, 24.92,
             15.94, 0x4d575a, 0x80989c)
    for y in [14.6, 24.92]:
        cladding.box(29.05, y, 15.92, 62.89, .63, 1.28, 0x697e88, cap_bot=True)
        face(cobalt, l, r, y+.19, y+.62, 16.59, 0x6da6b9)
    for j,y,top in grid(26.,31.38,4):
        for i,u,v in grid(l+1.39, r-1.39, 39):
            face(linen if (i+j)%2 else amber, u+.14, v-.12, y+.13, top-.1,
                 15.97, 0x7a7c72, 0x9b9d90)
    # The raised open vent screen does not imply another occupied storey.
    for z in [-16.2,10.86]:
        for x in [3.51,16.08,28.65,41.22,53.79]:
            cladding.box(x,31.44,z,.48,6.05,.46,0x384149)
        for i in range(8):
            cladding.box(28.65,31.76+.72*i,z,50.86,.31,.28,0x3a4349)
    block(cladding,1.25,45.55,31.4,33.72,-12.97,8.08,0x53605f)


def canopy():
    # A vaulted stainless entrance at the electronics-market side. The
    # supports stop at the entrance wall, away from the public through-route.
    l, r, n, s = -39.71, -12.18, -24.55, -17.83
    for i,u,v in grid(l,r,2):
        for j,p,q in grid(0,math.pi,13):
            x = u + (v-u)*p/math.pi
            xx = u + (v-u)*q/math.pi
            h = 4.28 + 1.34*math.sin(p)
            hh = 4.28 + 1.34*math.sin(q)
            fade(cladding,(x,h,s),(xx,hh,s),(xx,hh,n),(x,h,n),0x516571,0xb1bcca)
            fade(cladding,(x,h-.31,n),(xx,hh-.31,n),(xx,hh-.31,s),(x,h-.31,s),
                 0x98896c,0x4e4941)
            fade(cladding,(xx,hh-.31,n),(x,h-.31,n),(x,h,n),(xx,hh,n),0x454844,0xbfc7c8)
            fade(linen,(xx,hh-.36,n+.02),(x,h-.36,n+.02),
                 (x,h-.30,n+.02),(xx,hh-.30,n+.02),0xb3b09d,0xdedbd2)
    for x in [l+.28, (r+l)/2, r-.28]:
        brace(x,x,-4.8,4.15,-18.78,.24)


def main():
    global cladding, glass, amber, linen, cobalt
    bpy.ops.wm.read_factory_settings(use_empty=True)
    cladding = BucketBuilder('Folded_Aluminium', .42, .32)
    glass = BucketBuilder('Curtain_Wall', .21, .41)
    amber = BucketBuilder('Glow_Recessed_Warm', .29, .13, (1.,.54,.28), .39)
    linen = BucketBuilder('Glow_Rooms', .27, .11, (1.,.83,.65), .78)
    cobalt = BucketBuilder('Glow_Gallery', .24, .18, (.14,.55,1.), .89)
    silver_tower(True)
    silver_tower(False)
    sky_kingdom()
    novotel()
    ballroom()
    canopy()
    for b in [cladding, glass, amber, linen, cobalt]:
        o = b.to_object([])
        print(b.name, len(o.data.polygons), 'triangles')
    bpy.ops.export_scene.gltf(
        filepath=os.path.join(OUT_DIR, 'seoul-dragon-city.glb'), export_format='GLB',
        export_yup=True, export_apply=True, export_normals=True,
        export_attributes=True, export_materials='EXPORT', export_texcoords=False,
        export_tangents=False, export_lights=False, export_cameras=False,
        export_animations=False)


if __name__ == '__main__':
    main()
