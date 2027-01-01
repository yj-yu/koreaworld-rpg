"""Music Hall seen from Music Square, Seoul Arts Center.

References: https://www.sac.or.kr/site/main/content/musicSquare
(orginfo_img1-1 to 1-3, square paving, column line and stacked lanterns).
https://www.sac.or.kr/site/main/content/spaceGuideMap locates the hall foyer.
https://www.sac.or.kr/site/main/content/stairsSquare (orginfo_img3-1 and
orginfo_img3-2, pale wall panels, coping, retaining courses and stone paving).
All module counts, door positions, dimensions and colors are estimates. The
foyer thresholds follow the game terrain and are estimates.
Plan from OpenStreetMap contributors, way 303947127 v3, ODbL.
https://www.openstreetmap.org/way/303947127
"""

import math

STONE = 0xD7D0C3
JOINT = 0x81796B
FRAME = 0x574F46
BRASS = 0xBB9970


# Shared by the assembled campus study and the individual entrance models.
MUSIC_SQUARE = [(-45,72,-6,27), (72,141,-15,27), (72,141,27,51),
                (72,120,-33,-15), (120,141,-33,-15), (24,72,27,45),
                (159,198,-117,-39)]
SQUARE_LIGHTS = [(76,19),(96,19),(116,19),(133,19),(112,-10)]


def _lantern(granite, bronze, glow, x, y, z):
    """Paired square diffusion boxes on four alternating crossbars."""
    granite.box(x, y, z, .55, .18, .55, JOINT)
    bronze.box(x, y + .18, z, .32, .48, .32, FRAME)
    bronze.box(x, y + .66, z, .16, 6.86, .16, 0x393637)
    for i in range(4):
        base = y + 4.98 + .66 * i
        dx, dz = (0, 1) if i % 2 else (1, 0)
        bronze.box(x, base, z, .12 + dx, .09, .12 + dz, FRAME, cap_bot=True)
        for side in (-.51, .51):
            u, v = x + side * dx, z + side * dz
            bronze.box(u, base, v, .47, .09, .47, FRAME, cap_bot=True)
            glow.box(u, base + .09, v, .40, .38, .40, 0xDCCFB0)
            bronze.box(u, base + .47, v, .49, .07, .49, FRAME, cap_bot=True)


# Local X,Z in metres, from west to east across the south face, then around
# the north wall. The rear drops to -15.5 m relative to the campus datum.
OUTLINE = [(-49.94, -25.39), (-43.76, -21.28), (-33.11, -15.49),
           (-20.50, -9.51), (-5.71, -6.81), (11.40, -6.34),
           (24.01, -8.97), (35.55, -11.47), (45.91, -14.90),
           (56.91, -20.14), (66.66, -27.64), (68.32, -83.44),
           (-48.10, -87.04)]
PATINA = 0x7D908A
WALL = 0xD8D0C4


def _face(bucket, points, color):
    rgb = tuple(((color >> shift & 255) / 255 + .055) ** 2.4 / 1.055 ** 2.4
                for shift in (16, 8, 0))
    verts = [bucket._v(p, (*rgb, 1.0)) for p in points]
    bucket.bm.faces.new(verts)


def _course(bucket, loop, y0, y1, color, cap=False, scale0=1, scale1=1):
    # Linear slope along the long axis for the rising concert hall roof.
    def level(y, z):
        return y(z) if callable(y) else y

    def ring(y, scale):
        return [(9 + (x - 9) * scale, level(y, z), -46 + (z + 46) * scale)
                for x, z in loop]

    low, high = ring(y0, scale0), ring(y1, scale1)
    for i in range(len(loop)):
        _face(bucket, [low[i-1], low[i], high[i], high[i-1]], color)
        if cap:
            _face(bucket, [(9, level(y1, -46), -46), high[i-1], high[i]], color)


def _gallery(granite, bronze, glass, glow, grade):
    # Follow the actual changes in bearing of the fan-shaped frontage.
    for i, ((x, z), (x1, z1)) in enumerate(zip(OUTLINE, OUTLINE[1:11])):
        length = math.hypot(x1-x, z1-z)
        dx, dz = (x1-x)/length, (z1-z)/length

        def panel(bucket, start, end, y0, y1, depth, color):
            def p(u, y):
                return (x + u*dx - depth*dz, y, z + u*dz + depth*dx)
            _face(bucket, [p(start, y0), p(end, y0), p(end, y1), p(start, y1)], color)

        # Dark window recesses, upper fascia, bronze gridded glazing.
        bottom = -.85 if i in (4, 5) else 1.10
        panel(glass, .10, length-.10, bottom, 8.30, .04, 0x344750)
        panel(granite, .10, length-.10, 4.68, 5.34, .14, STONE)
        panel(glow, .10, length-.10, 7.84, 8.12, .12, 0xA88B60)
        panel(bronze, .10, length-.10, 3.80, 3.92, .12, FRAME)
        divisions = max(4, round(length / 1.4))
        for j in range(1, divisions):
            u = j * length / divisions
            panel(bronze, u-.055, u+.055, bottom, 7.84, .10, FRAME)
        if i in (4, 5):
            for center in (.25*length, .75*length):
                y = grade(x+dx*center,z+dz*center)+.08
                panel(bronze, center-1.51, center+1.51, y+2.55, y+2.73, .23, BRASS)
                panel(glass, center-1.43, center+1.43, bottom, y+2.55, .17, 0x597985)
                for u in (center-1.45, center, center+1.45):
                    panel(bronze, u-.05, u+.05, bottom, y+2.55, .21, BRASS)
                for u in (center-.12, center+.12):
                    panel(bronze, u-.025, u+.025, y+.80, y+1.44, .24, 0xDAC396)

        for j in range(2):
            u = length * j / 2
            cx, cz = x + dx*u - dz*.43, z + dz*u + dx*.43
            granite.box(cx, -10, cz, .99, 18.42, .99, WALL)
            granite.box(cx, 8.12, cz, 1.36, .33, 1.36, STONE, cap_bot=True)

    # Low retaining bands and slit windows on the downhill side.
    for y in (-9.6, -5.4, -1.2, 3.0):
        for j in range(24):
            u = -47.0 + j * 4.78
            a = -87.04 + (u + 48.10) * 3.60 / 116.42 - .06
            _face(glass, [(u+4.16, y, a+.129), (u, y, a), (u, y+1.78, a),
                          (u+4.16, y+1.78, a+.129)], 0x44565A)


def _east_podium(granite, bronze, skirt, grade):
    """Return of the stone wall above Stairs Square.

    Follow the angle of the footprint downhill. Its exact panel spacing is
    estimated. Keep the wall solid where the references do not show access.
    """
    (x, z), (x1, z1) = OUTLINE[10:12]
    length = math.hypot(x1-x, z1-z)
    dx, dz = (x1-x)/length, (z1-z)/length

    def point(u, y, depth):
        return (x + dx*u - dz*depth, y, z + dz*u + dx*depth)

    def course(bucket, u0, u1, y0, y1, depth, col):
        _face(bucket, [point(u0,y0,depth), point(u1,y0,depth),
                       point(u1,y1,depth), point(u0,y1,depth)], col)

    # The low retaining courses step down the slope. Broad coping and
    # a recessed, warm bronze shadow line under the overhanging metal eave.
    def level(u):
        return grade(x+dx*u,z+dz*u)
    for y, h, d, color in ((.66,.22,.12,0x796F65),(.88,.27,.18,0xF1E6D4),
                           (6.52,.19,.12,0xEBE0CF),(6.71,1.48,.07,0x655D52),
                           (8.19,.25,.17,0xE0D4BF)):
        course(granite,0,length,y,y+h,d,color)
        for u in (0,length):
            _face(granite,[point(u,y,0),point(u,y,d),point(u,y+h,d),point(u,y+h,0)],color)
        if d>.15:
            _face(granite,[point(0,y,0),point(0,y,d),point(length,y,d),point(length,y,0)],JOINT)
            _face(granite,[point(0,y+h,d),point(0,y+h,0),point(length,y+h,0),point(length,y+h,d)],STONE)
    for i in range(-9, 6):
        y = .91+i*1.10
        if i:
            course(skirt,0,length,y,y+.044,.044,0xAB9D87 if i>0 else 0x908170)
    # Narrow mortar joints. Every fourth bay has a slightly deeper reveal.
    for i in range(1,32):
        u = length*i/32
        y = level(u)-.55
        course(skirt,u-.022,u+.022,y,6.55,.049,0xA29281)
        if i%4 == 0:
            course(granite,u-.40,u+.40,y,8.4,.24,0xEEE0CB)
            for side in (-.40,.40):
                a = u+side
                _face(granite, [point(a,y,.02), point(a,y,.24),
                                point(a,8.4,.24), point(a,8.4,.02)], 0xDACBB7)
            course(granite,u-.46,u+.46,7.95,8.37,.28,0xF4E4CE)
        else:
            course(bronze,u-.06,u+.06,6.69,8.25,.11,0xA38561)
    # Individual courses tinted by the distance from the ground, using
    # the same vertices for upper and lower limits of each wall strip.
    for i in range(16):
        a, b = i*length/16, (i+1)*length/16
        for y in (0,1):
            low, high = ((0xBDAE9B,0xDBCCB6),(0xF1E6D5,0xCEC0AC))[y]
            def edge(u, upper):
                height = (.98 if upper else level(u)-.25) if not y else (6.58 if upper else .98)
                col = high if upper else low
                tint = 1 - .025 * ((i*7) % 3)
                rgb = tuple((((col >> shift & 255) / 255 + .055) / 1.055) ** 2.4 * tint
                            for shift in (16,8,0))
                return granite._v(point(u,height,.022),(*rgb,1))
            granite.bm.faces.new([edge(a,False),edge(b,False),edge(b,True),edge(a,True)])


def _sail(granite, bronze, glass):
    # Rounded stone nose and rising side elevation, with recessed vertical
    # glazing below the copper barrel head seen above the foyer.
    loop = [(-19, -26), (-13, -23), (-6, -21), (2, -20), (11, -19.75),
            (19, -20), (27, -21), (34, -23), (39, -26), (39, -77), (-19, -77)]

    def top(z):
        return 32 + .245 * (z + 20)

    _course(granite, loop, 11.4, top, 0xDDD7CE, cap=True)
    _course(bronze, loop, top, lambda z: top(z)+.30, PATINA, cap=True,
            scale0=1.012, scale1=1.012)
    for i in range(1, 15):
        y = 11.56 + i * 1.33
        # Intersect each shadow joint with the inclined roof.
        rear = max(-77., -20 + (y+.07-32)/.245)
        for (x, z), (xx, zz) in zip(loop, loop[1:9]):
            if min(z, zz) >= rear:
                _face(granite, [(x, y, z+.022), (xx, y, zz+.022),
                                (xx, y+.05, zz+.022), (x, y+.05, z+.022)], 0xBDB6A9)
        if rear < -26:
            for x, sign in ((39, 1), (-19, -1)):
                edge = x + sign * .022
                points = [(edge, y, -26), (edge, y, rear),
                          (edge, y+.05, rear), (edge, y+.05, -26)]
                _face(granite, points[::sign], 0xBDB6A9)
    glass.box(10, 12, -19.55, 4.10, 15.70, 1.34, 0x42514E)
    for x in (7.90, 10, 12.10):
        bronze.box(x, 12, -18.83, .18, 15.70, .31, BRASS)
    # Two curved barrel caps at two different levels.
    for cx, cy, cz, radius, depth in ((10, 27.7, -18.64, 2.27, 2.00),
                                      (10, 18.1, -16, 6, 5.5)):
        for i in range(16):
            a, b = math.pi * i / 16, math.pi * (i+1) / 16
            def arc(t, z):
                return (cx + radius*math.cos(t), cy + radius*math.sin(t), z)
            _face(bronze, [arc(b, cz), arc(a, cz), arc(a, cz-depth), arc(b, cz-depth)], PATINA)
            _face(glass, [(cx, cy, cz), arc(a, cz), arc(b, cz)], FRAME)
    granite.box(10, 11.54, -19, 12, 6.56, 5.9, STONE)
    glass.box(10, 11.56, -16, 10.80, 6.3, .34, 0x3B4848)
    for x in range(5, 16, 2):
        bronze.box(x, 11.56, -15.8, .19, 6.3, .20, BRASS)


def build_frontage(granite, bronze, skirt, glass, warm_glow, fount_glow, grade):
    _course(skirt, OUTLINE, -17.2, .98, JOINT)
    _course(granite, OUTLINE, .98, 8.44, WALL)
    _gallery(granite, bronze, glass, warm_glow, grade)
    _east_podium(granite, bronze, skirt, grade)
    # Continuous double-roll metal eave and recessed light slot.
    for bucket, y0, y1, r0, r1, color in (
            (bronze, 8.42, 8.42, 1, 1.059, FRAME),
            (warm_glow, 8.42, 8.56, 1.059, 1.059, 0xB89258),
            (bronze, 8.56, 8.82, 1.062, 1.062, FRAME),
            (bronze, 8.82, 9.43, 1.062, 1.056, PATINA),
            (bronze, 9.43, 9.93, 1.056, 1.040, PATINA),
            (bronze, 9.93, 10.06, 1.040, 1.031, FRAME),
            (bronze, 10.06, 10.96, 1.031, 1.022, PATINA),
            (bronze, 10.96, 11.56, 1.022, 1.001, PATINA)):
        _course(bucket, OUTLINE, y0, y1, color, y1 == 11.56, r0, r1)
    _sail(granite, bronze, glass)

    # A grade-level foyer on the sloped square keeps the doors reachable.
    for x, z in ((-9, -2.4), (27, -3), (44, -7)):
        y = grade(x,z)+.08
        skirt.box(x, y-1.35, z, 4, 1.33, 1.22, JOINT)
        granite.box(x, y-.02, z, 4.06, .14, 1.26, STONE)
        granite.box(x+.57, y+.12, z, 2.25, .34, .61, JOINT)
        granite.box(x+.57, y+.46, z, 2.39, .10, .69, STONE)
        _lantern(granite, bronze, warm_glow, x-1.36, y+.12, z)
