"""West complex detail in the local frame of gen_a72_express_bus_terminal.

Sinbanpo-ro facade (Korea Times, 2025-12-05):
https://newsimg.koreatimes.co.kr/2025/12/05/cc251b32-f9fd-4d8d-9bdc-31ff6b8a65bc.jpg
Hotel strip windows and sparse lit suites:
https://www.timeout.com/seoul/hotels/jw-marriott-hotel-seoul
South lobby glazing and stone courses:
https://www.haeahn.com/en/project/detail.do?prjctSeq=3123
Hotel location: https://www.openstreetmap.org/node/933102389
All bay counts, colors, dimensions and lighting patterns are visual estimates.
The independent annex occupies the south driveway. Do not build through it.
"""
import math

ROSE = 0x946E66
TRIM = 0xAD8980
PLINTH = 0x594544
METAL = 0x413F3F
GLASS = 0x375566
STEEL = 0x96948D
BRASS = 0xB4956F
CREAM = 0xCDC8BF
CX = -52.8


def _quad(bucket, points, color):
    rgb = tuple((((color >> shift & 255) / 255 + .055) / 1.055) ** 2.4
                for shift in (16, 8, 0))
    bucket.bm.faces.new([bucket._v(p, (*rgb, 1.0)) for p in points])


def _tower(lime, glass, skirt, glow):
    # Thin perimeter skin beyond the old two-storey bands. Shadow reveals
    # between window strips give a separate sill and lintel to each floor.
    for stage, (bottom, top, hw, hd, floors) in enumerate((
            (44.04, 117.42, 20.61, 33.39, 20),
            (119.19, 134.84, 17.15, 27.34, 4))):
        pitch = (top-bottom)/floors
        glass.box(CX, bottom, 65, hw*2, top-bottom, hd*2, 0x405467)
        for i in range(floors):
            y = bottom + i*pitch
            lime.box(CX, y, 65, 2*hw+.30, pitch*.49, 2*hd+.30,
                     CREAM, .96+.012*(i % 3), cap_bot=True)
            skirt.box(CX, y+pitch*.49, 65, 2*hw+.17, .12, 2*hd+.17, STEEL)
        # Clockwise corner order, facing out. A narrow reveal between
        # panes preserves the dark glass backing and highlights mullions.
        for face, (ax, az, dx, dz, length, count) in enumerate((
                (-hw, hd, 1, 0, 2*hw, 10),
                (hw, hd, 0, -1, 2*hd, 16),
                (hw, -hd, -1, 0, 2*hw, 10),
                (-hw, -hd, 0, 1, 2*hd, 16))):
            def wall(s, y, depth):
                return (CX+ax+s*dx-depth*dz, y, 65+az+s*dz+depth*dx)
            step = length/count
            for bay in range(count):
                a, b = bay*step+.09, (bay+1)*step-.09
                for i in range(floors):
                    y = bottom+i*pitch
                    low, high = y+.49*pitch+.15, y+pitch-.085
                    key = (17*bay+31*i+13*face+7*stage+bay*i) % 29
                    lit = key in (1, 4, 15)
                    col = 0xBD9866 if lit else (0x344B58, 0x46616F, 0x536C78)[key % 3]
                    _quad(glow if lit else glass,
                          [wall(a, low, .045), wall(b, low, .045),
                           wall(b, high, .045), wall(a, high, .045)], col)
                # Continuous bronze line recessed behind the projecting stone.
                mid = (a+b)*.5
                _quad(skirt, [wall(mid-.048, bottom, .088), wall(mid+.048, bottom, .088),
                               wall(mid+.048, top, .088), wall(mid-.048, top, .088)], METAL)

    # Vertical grille shielding the existing penthouse lantern.
    for n in range(4):
        skirt.box(CX, 137.16+n*.69, 65, 27.78, .17, 44.44, METAL, cap_bot=True)
    for s in (-1, 1):
        for j in range(17):
            skirt.box(CX+s*13.99, 137, 44.6+j*2.55, .21, 4.8, .19, STEEL)
        for j in range(11):
            skirt.box(CX-12.5+j*2.5, 137, 65+s*22.31, .19, 4.8, .21, STEEL)


def _north(lime, glass, skirt, glow):
    # Sinbanpo-ro: paired rose-stone blocks flank the dark central reveal.
    # Keep the lower shop entrance on the sloped street, below the old plinth.
    for sign in (-1, 1):
        x = CX+sign*20.3
        lime.box(x, -.7, -98.22, 19.4, 45.60, 2.04, ROSE)
        skirt.box(x, -.72, -99.29, 19.48, 5.87, .33, PLINTH)
        for j in range(14):
            lime.box(x, 5.1+j*2.68, -99.285, 19.42, .095, .13, TRIM)
        for j in range(5):
            sx = x+(j-2)*3.52
            glass.box(sx, 41.63, -99.32, 1.51, 2.3, .19, 0x372F30)
            glass.box(sx, 5.51, -99.33, 1.96, 1.61, .19, METAL)
            skirt.box(sx, 5.36, -99.4, 2.19, .13, .38, TRIM)
        for j in range(10):
            glass.box(x-sign*8.94, 8.4+2.95*j, -99.32, .77, 1.18, .18, PLINTH)
        # Recessed display frames, no tenant signs or advertising artwork.
        skirt.box(x+sign*1.25, 13.6, -99.39, 8.25, 14.9, .34, 0x674C45)
        glass.box(x+sign*1.25, 13.94, -99.61, 7.63, 14.24, .18, 0x304350)
        lime.box(x+sign*1.25, 13.43, -99.61, 8.60, .22, .59, TRIM)
        # Recessed bronze light channels around the two display cases.
        for u in (-3.93, 3.93):
            glow.box(x+sign*1.25+u, 13.91, -99.68, .094, 14.35, .11, BRASS)
        for j in (0, 2, 3):
            glow.box(x+(j-2)*3.52, 5.79, -99.44, 1.63, 1.17, .08, 0x816e5d)
        # Return the same stone around the corner to the first atrium.
        side = CX+sign*30.42
        lime.box(side, 2.96, -79, 1.18, 41.89, 40.60, ROSE)
        for j in range(10):
            glass.box(side+sign*.62, 41.62, -96+j*3.86, .23, 2.25, 1.53, METAL)
        for j in range(12):
            lime.box(side+sign*.62, 5.1+j*2.68, -79, .13, .095, 40.63, TRIM)
        glass.box(side, 3, -55.35, 1.25, 41.24, 6.73, GLASS)
        for j in range(11):
            skirt.box(side+sign*.65, 4+j*3.66, -55.35, .27, .19, 6.76, STEEL)

    glass.box(CX, .40, -98.08, 21.24, 43.65, 1.14, 0x263B40)
    for j in range(13):
        skirt.box(CX, 5.24+j*3.03, -98.74, 21.15, .17, .21, STEEL)
    for j in range(9):
        skirt.box(CX+(j-4)*2.33, .51, -98.86, .13, 43.52, .19, METAL)
    glass.box(CX, 28.86, -99.21, 21.28, 9.35, 1.16, 0x577483)
    for j in range(11):
        skirt.box(CX+(j-5)*2.06, 28.86, -99.87, .14, 9.35, .21, STEEL)
    for j in range(4):
        skirt.box(CX, 28.86+j*3.08, -99.89, 21.28, .14, .25, STEEL)
    for j in (0, 1, 4, 7, 8):
        glow.box(CX+(j-4)*2.25, 27.79, -98.94, 2.08, .39, .10, 0x6c615b)
    # Curved glass canopy returns to the stone piers at the spring line.
    def canopy(angle, z):
        return (CX+8.76*math.cos(angle), 4.34+3.68*math.sin(angle), z)
    for i in range(18):
        a, b = i*math.pi/18, (i+1)*math.pi/18
        _quad(glass, [canopy(a,-105.6), canopy(b,-105.6),
                      canopy(b,-98.75), canopy(a,-98.75)], 0x54716D)
        # Inner shell, visible while looking up from the entrance.
        _quad(glass, [(x, y-.08, z) for x, y, z in
                      [canopy(b,-105.6), canopy(a,-105.6),
                       canopy(a,-98.75), canopy(b,-98.75)]], 0x4D5C5A)
        for z in (-105.65, -102.22, -99.06):
            def rim(t, h):
                x, y, _ = canopy(t,z)
                return x, y+h, z
            _quad(skirt, [rim(a,-.16), rim(b,-.16), rim(b,.12), rim(a,.12)], METAL)
    for s in (-1,1):
        for z in (-105.38,-102.22,-99.22):
            skirt.box(CX+s*8.76, -.3, z, .21, 4.73, .23, METAL)
        for j in range(3):
            x = CX+s*(1.34+2.63*j)
            glass.box(x, .61, -99.10, 2.51, 3.12, .22, 0x50686C)
            for u in (-1.26, 0, 1.26):
                skirt.box(x+u, .55, -99.27, .09, 3.26, .14, BRASS)
            glow.box(x, 3.83, -99.27, 2.55, .10, .20, 0xC59761)


def _east(lime, glass, skirt, glow):
    # The central entry is below the existing canopy. Project only onto
    # the facade, keeping the footway clear along its eastern edge.
    # The stock canopy columns begin at the podium datum. Continue them
    # down to the actual street grade instead of leaving them suspended.
    for z in (-11, -3.6, 3.6, 11):
        skirt.box(-20.2, -.4, z, .66, 3.42, .66, METAL, cap_top=False)
        skirt.box(-20.2, 2.82, z, .72, .18, .72, BRASS)
    for j in range(4):
        z = -8.2+j*6.8
        glass.box(-23.01, .23, z, .36, 9.99, 6.68, 0x3D5358)
        for u in (-3.29,-1.52,0,1.52,3.29):
            skirt.box(-22.75, .22, z+u, .20, 10, .11, BRASS)
        for y in (3.56, 5.75, 8.0):
            skirt.box(-22.72, y, z, .21, .13, 6.6, METAL)
        for u in (-.19, .19):
            skirt.box(-22.56, 1.38, z+u, .16, .95, .055, BRASS)
        glow.box(-22.58, 3.70, z, .20, .08, 3.08, 0xAB845A)
    for j in range(15):
        skirt.box(-21.48, 10.18, -11+j*1.85, 3.64, .23, .13, BRASS, cap_bot=True)
    # Display windows with dark metal kickplates and brass reveals.
    for z in (-42, -35, -28, -21, 23, 30, 37, 44, 51, 58, 65, 72, 79, 86, 93):
        glass.box(-22.82, .06, z, .26, 9.80, 6.72, 0x34464D)
        skirt.box(-22.61, .02, z, .24, 2.29, 6.74, PLINTH)
        for u in (-3.33,-1.12,1.12,3.33):
            skirt.box(-22.58, 2.31, z+u, .26, 7.55, .092, METAL)
        lime.box(-22.45, 9.86, z, .93, .29, 6.94, BRASS, cap_bot=True)
        glow.box(-22.32, 9.69, z, .37, .17, 6.71, 0x9F7652, cap_bot=True)
        skirt.box(-22.65, 6.95, z, .18, .15, 6.70, STEEL)


def _south(lime, glass, skirt):
    # Curved glazed upper lobby above the independent entrance annex.
    for s in (-1, 1):
        x = CX+s*21.3
        lime.box(x, 3.05, 103.85, 16.9, 40.94, .82, 0xAA8F80)
        for j in range(14):
            lime.box(x, 5.7+2.66*j, 104.29, 16.90, .09, .12, TRIM)
        for j in range(5):
            glass.box(x+(j-2)*3.1, 34.86, 104.34, 1.67, 2.01, .14, METAL)
    for i in range(12):
        def pt(j, h):
            u = (j-6)/6
            return CX+12.96*u, h, 104.08+3.47*(1-u*u)
        _quad(glass, [pt(i,12.12),pt(i+1,12.12),pt(i+1,43.98),pt(i,43.98)], 0x567584)
        _quad(lime, [pt(i,43.98),pt(i+1,43.98),
                     (pt(i+1,44)[0],44,103.18),(pt(i,44)[0],44,103.18)], CREAM)
        for j in range(12):
            y = 12.16+2.82*j
            _quad(skirt, [(x,h,z+.065) for x,h,z in
                          [pt(i,y),pt(i+1,y),pt(i+1,y+.14),pt(i,y+.14)]], STEEL)
        x, y, z = pt(i,12.12)
        skirt.box(x,y,z,.086,31.86,.19,STEEL)


def detail(lime, glass, skirt, conc, warm_glow, transit_glow):
    _tower(lime, glass, skirt, warm_glow)
    _north(lime, glass, skirt, warm_glow)
    _east(lime, glass, skirt, warm_glow)
    _south(lime, glass, skirt)
