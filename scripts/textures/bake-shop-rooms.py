"""Bake illustrative Korean storefront interiors, facing down +Y, metres.
blender -b -t 2 --factory-startup -P scripts/textures/bake-shop-rooms.py -- /tmp/rooms [1 2 ...]
Then run node scripts/textures/pack-shop-rooms.mjs /tmp/rooms
"""
import math
import random
import sys
from collections import defaultdict
from pathlib import Path

import bpy
from mathutils import Vector, Euler

pi, sin, cos = math.pi, math.sin, math.cos
rng = random.Random()
pick, between = rng.choice, rng.uniform
boards = defaultdict(lambda: ([], []))
ink, iron, bronze = '202427', 'adb2af', 'bf8950'
white, china, cream = 'faf8f1', 'eae6d8', 'e6d7bf'
walnut, oak, ash = '734533', 'be895c', 'd7bc96'
forest, sage, teal, navy, wine = '28453e', '778277', '376063', '323d52', '753b38'
spines = [china, white, cream, sage, teal, wine, navy, 'd6ab62', 'b1c5c3', 'c85a40', '626064']
greens = ['244134', '456745', '5e813d', '748e4c', '366444', '324c2c']


def linear(hex_color):
    return [((int(hex_color[i:i+2], 16)/255 + .055)/1.055)**2.4 for i in (0, 2, 4)]


# Accumulate per material, avoiding thousands of separate scene nodes.
def solid(mat, vertices, faces):
    v, f = boards[mat]
    n = len(v)
    v.extend(vertices)
    f.extend(tuple(k + n for k in face) for face in faces)


def block(mat, x, y, z, w, d, h, turn=0):
    a, b = cos(turn), sin(turn)
    solid(mat, [(x + a*i*w/2 - b*j*d/2, y + b*i*w/2 + a*j*d/2, z + k*h/2)
                for k in (-1, 1) for i, j in ((-1, -1), (1, -1), (1, 1), (-1, 1))],
          [(3, 2, 1, 0), (4, 5, 6, 7), (0, 1, 5, 4), (1, 2, 6, 5), (2, 3, 7, 6), (3, 0, 4, 7)])


def rod(mat, a, b, r, end=None, n=12):
    a, b = Vector(a), Vector(b)
    axis = (b - a).normalized()
    u = axis.orthogonal().normalized()
    v = axis.cross(u)
    ring = [u*cos(i*2*pi/n) + v*sin(i*2*pi/n) for i in range(n)]
    points = [tuple(a + p*r) for p in ring] + [tuple(b + p*(r if end is None else end)) for p in ring]
    sides = [(i, (i+1) % n, n+(i+1) % n, n+i) for i in range(n)]
    solid(mat, points, sides + [tuple(reversed(range(n))), tuple(range(n, 2*n))])


def cyl(mat, x, y, base, r, h, end=None, n=18):
    rod(mat, (x, y, base), (x, y, base+h), r, end, n)


def oval(mat, p, r, angles=(0, 0, 0), n=8):
    m, c = Euler(angles).to_matrix(), Vector(p)
    v, f = [], []
    for j in range(6):
        b = (j/5-.5)*pi
        for i in range(n):
            a = i*2*pi/n
            v.append(tuple(m @ Vector((r[0]*cos(a)*cos(b), r[1]*sin(a)*cos(b), r[2]*sin(b))) + c))
            if j < 5:
                k, t = j*n+i, j*n+(i+1)%n
                f.append((k, t, t+n, k+n))
    solid(mat, v, f)


def area(p, target, power, size, tint='ffe5c6', height=None):
    data = bpy.data.lights.new('Bounce', 'AREA')
    data.energy, data.size, data.color = power, size, linear(tint)
    if height:
        data.shape, data.size_y = 'RECTANGLE', height
    o = bpy.data.objects.new('Light', data)
    bpy.context.collection.objects.link(o)
    o.location = p
    o.rotation_euler = (Vector(target) - Vector(p)).to_track_quat('-Z', 'Y').to_euler()


def room(wall, back, floor, ceiling=cream, tone='ffe3bf', watts=165):
    block(floor, 0, 2, -.06, 6, 6, .12)
    block(ceiling, 0, 2, 3.19, 5.8, 6, .18)
    block(back, 0, 4.25, 1.55, 5.4, .12, 3.1)
    for s in [-1, 1]:
        block(wall, s*2.52, 1.7, 1.55, .12, 5.6, 3.1)
        block(iron, s*2.44, 1.7, .045, .02, 5.5, .09)
    for i in range(-3, 4):
        block('746961', .75*i, 2, .002, .008, 5.7, .002)
        block('746961', 0, 1.9+.76*i, .002, 5.5, .008, .002)
    area((0, -1.5, 2.5), (0, 1.4, 1.1), 92, 3.4, 'e1ebff', 1.7)
    area((0, 1.62, 3.03), (0, 2.3, .1), watts, 3.3, tone, 1.25)
    area((0, 3.4, 2.97), (0, 4.1, 1.65), watts*.44, 3.65, tone, .3)


def recess(x, y, z=3.09):
    cyl(ink, x, y, z-.025, .105, .023)
    cyl('!ffefd5', x, y, z-.03, .074, .008)


def pendant(x, y, bottom, shade=bronze, radius=.18):
    cyl(ink, x, y, bottom+.13, .009, 3-bottom)
    cyl(ink, x, y, bottom+.14, .04, .09)
    cyl(shade, x, y, bottom, radius, .17, .035, 32)
    cyl('!ffdfa4', x, y, bottom-.008, radius*.91, .015)
    oval('!fff3d4', (x, y, bottom-.022), (.06, .06, .06))
    area((x, y, bottom-.07), (x, y, 0), 32, .38, 'ffda96')


def plant(x, y, z=0, height=1.3, pot=china):
    s = height
    cyl(pot, x, y, z, .109*s, .25*s, .145*s)
    cyl(pot, x, y, z+.221*s, .151*s, .039*s)
    cyl('49352c', x, y, z+.254*s, .14*s, .009*s)
    for _ in range(6):
        a = rng.random()*2*pi
        h, d = between(.55, .96)*s, between(.05, .24)*s
        q = (x+cos(a)*d, y+sin(a)*d, z+h)
        rod('455937', (x, y, z+.254*s), q, .008*s, .004*s, 7)
        for j in range(5):
            a0 = a + j*2.4
            b = .2 + .2*j
            p = (x+cos(a)*d*b+.063*s*cos(a0), y+sin(a)*d*b+.063*s*sin(a0), z+.254*s+b*(h-.254*s)+.03*s)
            oval(pick(greens), p, (.103*s, .046*s, .012*s), (between(-.5, .5), between(-1, .08), a0))


def bottle(x, y, z, h, color, r=.036):
    cyl(color, x, y, z, r, h*.71, n=9)
    cyl(color, x, y, z+h*.71, r, h*.12, r*.46, n=9)
    cyl(color, x, y, z+h*.83, r*.46, h*.15, n=9)
    cyl(pick([ink, bronze, white]), x, y, z+h*.96, r*.51, h*.06, n=9)
    cyl(pick(spines), x, y, z+h*.21, r+.001, h*.31, n=9)


def books(x, y, z, width, height=.34):
    at = 0
    while at < width-.05:
        w, h = between(.023, .067), height*between(.64, .99)
        col = pick(spines)
        block(col, x+at+w/2, y, z+h/2, w-.002, .21, h)
        for j in [.19, .76]:
            block(pick([ash, white, ink]), x+at+w/2, y-.107, z+h*j, w*.72, .006, .013)
        at += w


def chair(x, y, cloth, direction=1):
    for s in [-1, 1]:
        for r in [-1, 1]:
            rod(walnut, (x+.19*s, y+.2*r, .02), (x+.16*s, y+.16*r, .46), .022, .029)
        rod(walnut, (x+.18*s, y+.16*direction, .44), (x+.18*s, y+.24*direction, .87), .022)
    block(cloth, x, y, .455, .445, .441, .081)
    block(cloth, x, y+.23*direction, .763, .48, .074, .23)


def counter(x, y, w, fascia, worktop):
    block(ink, x, y, .49, w-.12, .68, .98)
    block(fascia, x, y, .53, w, .78, .878)
    block(worktop, x, y, 1, w+.085, .87, .072)
    block('!ffcc86', x, y-.4, .95, w, .014, .013)


def checkout(x, y):
    block(iron, x, y, 1.088, .13, .16, .1)
    block(ink, x, y, 1.25, .38, .054, .26)
    block('536572', x, y-.03, 1.25, .324, .005, .202)


def cafe():
    room('e2d8c8', forest, 'ac9578', 'ad8870', 'ffddad', 125)
    for x in (-1.48, -.08, 1.32):
        pendant(x, 1.55, 2.21)
    for z in [1.42, 1.86, 2.30]:
        block(walnut, -.98, 4.03, z, 2.67, .32, .05)
        block('!ffcf7d', -.98, 3.90, z-.034, 2.53, .02, .012)
        for i in range(12):
            x = -2.08+i*.193
            cyl(pick([china, '653d27', '977654', '4c392f']), x, 3.99, z+.035, .073, .23)
            cyl(bronze, x, 3.99, z+.265, .074, .012)
    block(ash, 1.37, 4.11, 1.98, 1.65, .08, 1.09)
    block('28302c', 1.37, 4.06, 1.98, 1.58, .036, 1.02)
    counter(-.15, 2.68, 4.49, walnut, cream)
    for i in range(66):
        block(oak, -2.34+i*.067, 2.28, .52, .047, .041, .82)
    # Espresso machine, steam wands, stacked cups, grinder.
    block(iron, -.85, 2.55, 1.33, 1.02, .48, .53)
    block(forest, -.85, 2.30, 1.34, .98, .05, .38)
    for i in range(6):
        x = -1.24+i*.151
        for j in range(2 + i%2):
            cyl(china, x, 2.58, 1.598+j*.061, .036, .068, .051)
    for x in [-1.28, -.47]:
        rod(iron, (x, 2.29, 1.37), (x, 2.21, 1.1), .014)
    cyl(ink, -1.65, 2.39, 1.04, .138, .405)
    cyl('523627', -1.65, 2.39, 1.445, .082, .218, .14)
    cyl(ink, -1.65, 2.39, 1.663, .146, .019)
    checkout(-.018, 2.53)
    for z in [1.07, 1.34, 1.61]:
        block(bronze, 1.11, 2.47, z, 1.42, .55, .036)
        if z < 1.6:
            for j in range(5):
                cyl(china, .58+j*.27, 2.44, z+.017, .121, .018)
                cyl(pick(['dc9063', '934d34', cream]), .58+j*.27, 2.44, z+.04, .1, .127)
    for x in [.409, 1.81]:
        block(bronze, x, 2.2, 1.33, .024, .026, .55)
    for x in [-1.68, .88]:
        cyl(ink, x, .86, .01, .28, .036)
        cyl(ink, x, .86, .04, .044, .68)
        cyl(oak, x, .86, .72, .40, .057, n=32)
        chair(x-.15, 1.39, sage)
        plant(x, .86, .78, .35, cream)
    plant(2.1, 1.42, 0, 1.58)


def dining():
    room('ac6b46', 'bb8560', '835a40', '574236', 'ffe4b0', 155)
    block(walnut, 0, 4.04, 1.51, 4.88, .11, 2.7)
    for i in range(38):
        block(oak, -2.39+i*.129, 3.93, 1.77, .06, .103, 2.16)
    block('!ffd096', 0, 3.855, 2.64, 4.79, .038, .03)
    block(wine, 0, 3.66, .455, 4.86, .621, .138)
    block(wine, 0, 3.76, .91, 4.86, .23, .84)
    for i in [-1, 0, 1]:
        x = i*1.65
        for y in [1.13, 2.94]:
            block(walnut, x, y, .39, .42, .45, .77)
            block(oak, x, y, .772, 1.19, .73, .075)
            cyl(iron, x, y, .812, .225, .012)
            cyl(ink, x, y, .828, .2, .009)
            for dx in [-.316, .316]:
                cyl(china, x+dx, y, .811, .071, .045, .1)
                chair(x+dx, y-.586, '6c3827', -1)
            block(walnut, x+.53, y+.18, .871, .11, .163, .12)
            for j in range(9):
                cyl(iron, x+.50+j*.007, y+.17, .934, .004, between(.11, .173), n=6)
            bottle(x-.48, y+.13, .815, .295, teal, .049)
            if y > 2:
                pendant(x, y, 2.047, wine, .21)
            else:
                cyl('78604e', x, y, 1.71, .086, 1.4)
                cyl(bronze, x, y, 1.51, .206, .25, .088)
                cyl('!ffa568', x, y, 1.5, .175, .018)
                for j in range(6):
                    cyl(ink, x, y, 1.79+j*.207, .091, .015)


def market():
    room('d4dfdf', 'aab8b1', 'b3aca2', white, 'f5ffff', 246)
    for y in (1.2, 2.73, 3.48):
        for x in (-1.14, 1.14):
            block('959b9f', x, y, 2.88, 1.84, .28, .084)
            block('!faffff', x, y, 2.83, 1.78, .245, .023)
    cans = ['e1b636', 'de3940', teal, '6ba9c8', china, navy, '478b50', 'db7358', 'ab6226', white]
    # A bank of open coolers, slim LED edges, trays and rows of chilled drinks.
    for i in range(5):
        x = (i-2)*.94
        block(ink, x, 3.85, 1.13, .93, .66, 2.26)
        block(iron, x, 3.49, 2.23, .93, .16, .29)
        block('!ceecf0', x, 3.4, 2.21, .865, .035, .135)
        for dx in (-.45, .45):
            block('!ecffff', x+dx, 3.47, 1.15, .018, .025, 1.79)
        for j in range(6):
            z = .254 + j*.305
            block('647672', x, 3.41, z, .87, .26, .036)
            colors = rng.sample(cans, 4)
            for k in range(8):
                x0 = x+(k-3.5)*.101
                if j < 3:
                    bottle(x0, 3.4, z+.022, .264, colors[k//2], .041)
                else:
                    cyl(colors[k//2], x0, 3.4, z+.022, .042, .188, n=8)
                    cyl(iron, x0, 3.4, z+.206, .042, .01, n=8)
                    cyl(cream, x0, 3.4, z+.12, .043, .034, n=8)
                if k%2:
                    block(white, x0, 3.272, z, .097, .005, .033)
    # The entrance on the right opens onto a clear aisle. The shader
    # mirrors this entire room for the bays with the door on the left.
    for x, y, w, n in [(-1.69, 1.64, 1.46, 5), (-.18, 1.11, 1.36, 4)]:
        h = .11 + n*.34
        block('c0c7c4', x, y, h*.5, w, .09, h)
        for j in range(n):
            z = .153 + .34*j
            block(china, x, y-.202, z, w+.036, .431, .055)
            block(pick(['f0af3e', '356b61']), x, y-.423, z, w+.022, .013, .041)
            for k in range(9):
                x0 = x + (k-4)*w/9
                h = between(.176, .292)
                col = pick(cans)
                block(col, x0, y-.286, z+.025+h/2, w/10, .159, h)
                block(pick([ink, cream]), x0, y-.37, z+h*.73, w/13, .008, .054)
                block(white, x0, y-.433, z, .121, .009, .041)
    area((0, 2.65, 2.49), (0, 3.6, 1), 91, 3.6, 'd6efff', .56)
    for j in range(4):
        z = .073+j*.154
        block('407265', -1.63, .56, z, .67, .426, .181)
        block(ink, -1.63, .56, z+.065, .688, .447, .03)
        for k in range(11):
            block('2c5547', -1.908+k*.055, .338, z-.021, .026, .009, .082)


def globe(x, y, z, width):
    cyl(bronze, x, y, z, .011, 3.1-z)
    cyl(bronze, x, y, z+width*.83, width*.39, width*.43)
    oval('!fff3ce', (x, y, z), (width, width, width), n=24)
    area((x, y, z-width*1.05), (x, y, 0), 18, .45, 'ffe1ab')


def bookseller():
    room('ac7951', '694733', 'b99d76', 'c8a885', 'ffdda9', 162)
    for x in [-2.399, -1.2, 0, 1.2, 2.399]:
        block(oak, x, 3.96, 1.37, .065, .38, 2.73)
    for z in [.19, .595, 1, 1.405, 1.81, 2.215, 2.62]:
        block(oak, 0, 3.98, z, 4.83, .417, .04)
        if z > 1.35:
            block('!ffce8e', 0, 3.784, z-.026, 4.72, .026, .012)
        if z < 2.6:
            for x in [-2.35, -1.15, .05, 1.25]:
                books(x, 3.928, z+.022, 1.09, .359)
    for x in [-1.48, .0, 1.48]:
        globe(x, 1.91, 2.382, .176)
    # Reading table and face-out covers on small stands.
    for x in (-1.4, 1.4):
        for y in (.67, 1.44):
            block(walnut, x, y, .399, .08, .08, .798)
    block(oak, 0, 1.06, .817, 3.036, .953, .07)
    block(oak, 0, 1.06, .237, 2.99, .879, .053)
    books(-1.29, .769, .264, 2.59, .422)
    for i in range(8):
        x = (i-3.5)*.35
        color = pick(spines)
        h = .301 + .04*(i%3)
        block(walnut, x, 1.224, .948, .17, .108, .19)
        block(color, x, 1.148, .85+h/2, .262, .056, h)
        block(pick([ash, ink]), x, 1.117, .85+h*.75, .183, .008, .028)
        block(pick(spines), x, 1.117, .85+h*.33, .125, .008, .1)
        for j in range(rng.randint(2, 5)):
            turn = between(-.15, .15)
            block(color, x, .81, .874+j*.039, .239, .318, .036, turn)
            block(china, x, .808, .874+j*.039, .227, .322, .025, turn)
    plant(-2, 1.73, 0, 1.81, forest)
    plant(2.03, 1.27, 0, 1.32, walnut)
    chair(.09, 2.4, forest)
    for s in [-1, 1]:
        for i in range(3):
            block(ash, 2.42*s, .831+i*1.08, 1.987, .041, .766, 1.07)
            block(pick(spines), 2.39*s, .831+i*1.08, 1.987, .028, .671, .978)


def salon():
    room('c5b8a4', 'ad9782', 'bcb4ae', white, 'fff8ec', 198)
    for x in [-1.56, 0, 1.56]:
        # Mirror frame and back lighting. A muted surface stands in for the glass.
        block(walnut, x, 4.062, 1.64, 1.246, .166, 1.942)
        block('!ffedce', x, 3.97, 1.64, 1.18, .05, 1.86)
        block('829597', x, 3.936, 1.64, 1.063, .038, 1.735)
        block(bronze, x, 3.927, 1.64, .068, .029, 1.735)
        block(oak, x, 3.784, .875, 1.23, .49, .126)
        block(ash, x, 3.764, .961, 1.28, .51, .045)
        for j in range(3):
            bottle(x-.522+j*.095, 3.69, .985, between(.152, .26), pick([cream, walnut, forest]))
        for y in [1.33, 2.56]:
            recess(x, y)
        # Upholstered hydraulic chairs with metal footrests.
        y = 2.31
        cyl(iron, x, y, 0, .337, .042, .279, 28)
        cyl(ink, x, y, .038, .096, .208)
        cyl(iron, x, y, .24, .055, .23)
        block(ink, x, y, .497, .62, .616, .131)
        oval('393336', (x, y, .567), (.31, .32, .081), n=20)
        for s in [-1, 1]:
            block(ink, x+.316*s, y, .625, .088, .574, .275)
            block(iron, x+.316*s, y, .787, .084, .584, .053)
            rod(iron, (x+s*.165, y+.167, .46), (x+s*.165, y+.455, .16), .019)
            rod(iron, (x+.316*s, y-.212, .76), (x+.316*s, y+.026, .759), .026)
        block(iron, x, y+.46, .16, .485, .125, .037)
        block('463833', x, y-.311, .813, .681, .133, .597)
        block('5f4942', x, y-.384, .846, .602, .027, .422)
        for offset in [-.125, .125]:
            cyl(iron, x+offset, y-.309, 1.09, .013, .171)
        block('322c2a', x, y-.317, 1.27, .362, .143, .172)
        globe(x+.527, 3.19, 2.236, .107)
    # Small wheeled trolley, towels and styling bottles.
    for z in [.138, .412, .689, .92]:
        block(ink, -1.51, .586, z, .597, .417, .072)
        if z < .9:
            for i in range(3):
                block(china, -1.51, .567, z+.068+i*.061, .46, .3, .057)
    for dx in [-.262, .262]:
        for dy in [-.172, .172]:
            cyl(iron, -1.51+dx, .586+dy, .033, .012, .944)
    for j in range(4):
        bottle(-1.71+j*.131, .571, .96, between(.189, .316), pick([teal, cream, walnut]), .045)
    plant(1.964, .973, 0, 1.822, 'b2aa97')


def bouquet(x, y, z, height, hue):
    s = height
    cyl(pick([iron, '69685c', forest, cream]), x, y, z, .15*s, .495*s, .218*s)
    for j in range(14):
        a, length = 2.4*j, .298*math.sqrt(j/14)
        h = (1 - length*.701 + between(-.097, .055))*height
        u, v = math.cos(a), math.sin(a)
        dx, dy = u*length*s, v*length*s
        rod('4a602c', (x, y, z+.15*s), (x+dx, y+dy, z+h), .006*s, n=5)
        oval(pick(greens), (x+dx*.722+u*s*.075, y+dy*.722+v*s*.075, z+h*.73),
             (.166*s, .049*s, .011*s), (0, -.94, a))
        for i in range(4):
            b = i*pi/2
            oval(hue, (x+dx+.038*s*cos(b), y+dy+.038*s*sin(b), z+h),
                 (.056*s, .048*s, .063*s), (0, .37, b), n=6)
        oval('ffc774', (x+dx, y+dy, z+h+.036*s), (.033*s, .033*s, .023*s))


def florist():
    room('879082', '4e5c4c', 'a5947f', 'ddd4c7', 'fff6ea', 163)
    petals = ['d45657', 'f5ba9d', 'c4a5cf', 'b74d76', white, 'ffb62f', 'ffa3af']
    for z in [.12, 1, 1.86]:
        block(oak, 0, 3.86, z, 4.74, .603, .05)
        block('!ffe3c6', 0, 3.569, z-.036, 4.62, .016, .014)
        for j in range(9):
            x = (j-4)*.52
            if (j+round(z))%3:
                bouquet(x, 3.786, z+.027, between(.56, .757), pick(petals))
            else:
                plant(x, 3.792, z+.027, .757, pick([china, wine, oak]))
    for x in [-1.43, 0, 1.43]:
        pendant(x, 1.87, 2.46, forest, .23)
    for x in [-2.24, -1.76, 1.84, 2.25]:
        plant(x, 1.93, 0, between(1.44, 2.31), pick([china, oak, 'c4845b']))
    block(walnut, -.21, 1.73, .365, 2.72, .53, .73)
    block(oak, -.21, 1.73, .76, 2.842, .67, .063)
    for j in range(5):
        bouquet(-1.32+j*.543, 1.684, .796, between(.71, .987), petals[j])
    for x, y, width in [(-1.45, .633, 1.167), (1.214, .91, 1.6)]:
        block('93704b', x, y, .188, width, .552, .376)
        for i in range(3):
            block(ash, x, y-.291, .078+i*.115, width, .026, .08)
        for j in range(3):
            bouquet(x+(j-1)*width/3, y, .378, between(.572, .796), pick(petals))
    plant(.27, .82, 0, .84, 'b37c5d')


def jacket(x, y, z, h, cloth, angle):
    # Swept shoulders, a hem with gentle folds, two sleeves and a turned collar.
    def at(i, j, k):
        return (x+cos(angle)*i-sin(angle)*j, y+sin(angle)*i+cos(angle)*j, z+k)
    rod(iron, at(0, 0, 0), at(0, 0, -.106), .007)
    rings = [(.067, .055, -.09), (.213, .087, -.159), (.19, .096, -.254),
             (.171, .086, -.57*h), (.219, .113, -h)]
    p, f = [], []
    for j, (rx, ry, level) in enumerate(rings):
        for i in range(24):
            a = i*pi/12
            d = 1+.088*cos(7*a)
            p.append(at(rx*d*sin(a), ry*d*cos(a), level+.008*sin(5*a)))
            if j:
                s, t = (j-1)*24+i, (j-1)*24+(i+1)%24
                f.append((s, t, t+24, s+24))
    solid(cloth, p, f)
    for s in [-1, 1]:
        rod(oak, at(0, 0, -.094), at(.194*s, 0, -.166), .014)
        rod(cloth, at(.175*s, 0, -.148), at(.256*s, -.024, -.702), .066, .044)
        rod(cloth, at(.256*s, -.024, -.694), at(.26*s, -.026, -.741), .051)
        rod(cloth, at(.077*s, 0, -.092), at(.011*s, -.091, -.245), .036, .026)
    for i in range(3):
        oval(ink, at(0, -.093, -.25-.12*i), (.011, .011, .011))


def boutique():
    room('cec4ba', 'c6bdb1', '969189', '675d55', 'ffe3ce', 178)
    for y in [.93, 2.85]:
        block(ink, 0, y, 3.064, 4.87, .06, .07)
        for x in [-1.596, 0, 1.596]:
            cyl(ink, x, y, 2.773, .081, .227)
            cyl('!ffe4b8', x, y, 2.768, .068, .009)
    for z in [.218, .73, 1.242, 1.754, 2.266]:
        block(ash, 0, 3.92, z, 4.54, .512, .057)
        block('!ffdab5', 0, 3.69, z-.044, 4.44, .036, .014)
        for j in range(9):
            x = (j-4)*.487
            if z > 2.2:
                if j%2 == 0:
                    cyl(pick([walnut, navy, white]), x, 3.86, z+.038, .156, .176, .107)
                continue
            c = pick([cream, navy, white, 'b98f69', sage, '48424a'])
            for n in range(2+(j+round(z*10))%4):
                block(c, x+between(-.023, .023), 3.879, z+.064+n*.074, .392, .39, .068)
    for x, y, w in [(-1.251, 1.47, 1.883), (1.324, 1.96, 1.528)]:
        rod(ink, (x-w/2, y, 1.95), (x+w/2, y, 1.95), .026)
        for s in [-1, 1]:
            cyl(ink, x+s*w/2, y, .047, .022, 1.94)
            block(ink, x+s*w/2, y, .045, .064, .798, .083)
        colors = [cream, 'c39a79', 'bcaf9f', 'f8ede5', '626965', navy, '423d38', '824f45']
        for i in range(8):
            jacket(x-w/2+.247+i*(w-.487)/7, y, 1.95, between(.873, 1.189),
                   colors[i if x < 0 else 7-i], -1.155+between(-.12, .16))
    plant(.119, 2.662, 0, 1.539, 'b69a7c')
    for x in [-1.88, -1.056]:
        for y in [.407, .797]:
            cyl(ink, x, y, 0, .023, .533)
    block(oak, -1.47, .602, .546, .984, .527, .063)
    for i in [-1, 1]:
        for j in range(4):
            block([navy, 'a68c83'][int(i>0)], -1.47+i*.224, .593, .603+j*.069,
                  .367, .342, .067, between(-.077, .077))


def reception():
    room('e3e2db', 'bfbdb0', 'b7b5aa', 'f3ede3', 'faffff', 178)
    for x in [-1.563, 0, 1.563]:
        for y in [.88, 2.149, 3.41]:
            recess(x, y)
    for i in range(34):
        block(ash, -2.377+.078*i, 4.103, 1.549, .069, .147, 3.09)
    block('!fff4df', -1.037, 3.967, 2.506, 2.725, .033, .023)
    # Rounded clock face, cupboards and binders.
    rod(bronze, (-1.057, 3.982, 2.012), (-1.057, 3.904, 2.012), .231, n=40)
    rod(white, (-1.057, 3.901, 2.012), (-1.057, 3.887, 2.012), .208, n=40)
    for p in [(-.871, 3.875, 2.051), (-1.126, 3.875, 2.121)]:
        rod(ink, (-1.057, 3.875, 2.012), p, .011)
    for i in range(4):
        x = .692+.49*i
        for z in [.5, 2.36]:
            block(china, x, 3.952, z, .486, .464, 1.0)
            block(iron, x-.17, 3.709, z+.192*(1-2*int(z>1)), .015, .042, .111)
    block(oak, 1.419, 3.91, 1.031, 1.98, .574, .055)
    books(.69, 3.874, 1.06, .881)
    plant(1.986, 3.766, 1.07, .618, cream)
    counter(-.639, 2.274, 3.362, ash, white)
    block(sage, -.64, 1.881, .553, 3.296, .026, .665)
    for x in [-1.237, .11]:
        block(iron, x, 2.32, 1.078, .224, .127, .084)
        block('464c52', x, 2.316, 1.306, .668, .123, .401)
        block('63686a', x, 2.241, 1.306, .469, .025, .189)
        chair(x, 2.988, sage)
    plant(-1.966, 2.206, 1.04, .514, white)
    plant(1.905, 2.544, 0, 1.91, 'a49b81')
    for x in [-1.882, -1.29, 1.255, 1.847]:
        chair(x, .879, teal)


def table(x, y, width, depth, h, top=oak, base=ink):
    for s in (-1, 1):
        for v in (-1, 1):
            block(base, x+s*(width/2-.11), y+v*(depth/2-.09), (h-.04)/2, .054, .054, h-.04)
    block(top, x, y, h-.022, width, depth, .044)


def canteen():
    room('d1b794', 'e7d7ba', 'aa8f72', 'e8e1d1', 'ffedcb', 162)
    # Dividers, an open serving hatch and racks of bowls.
    block('6d5b4d', 0, 4.025, 1.52, 4.49, .211, 1.13)
    block(ash, 0, 3.668, .472, 4.684, .873, .944)
    for z in [.991, 1.482, 2.12]:
        block(walnut, 0, 3.834, z, 4.628, .644, .075)
        block('!ffd491', 0, 3.559, z-.046, 4.594, .025, .012)
        if z < 2:
            for i in range(14):
                x = (i-6.5)*.296
                if 4 <= i <= 8:
                    if z < 1.2:
                        cyl(iron, x, 3.69, z+.041, .12, .198)
                        cyl(iron, x, 3.69, z+.241, .133, .039, .08)
                else:
                    col = pick([china, 'dfceab', iron, 'dcdeda'])
                    for j in range(rng.randint(2, 6)):
                        cyl(col, x, 3.705, z+.041+j*.043, .07, .094, .119)
    for x in [-2.176, -1.054, .929, 2.171]:
        block(oak, x, 3.535, 1.533, .057, .086, 1.229)
    for i in range(6):
        block('aa5c41', -.868+.309*i, 3.51, 1.89, .296, .012, .383)
    for x in (-1.496, 1.32):
        for y in (.91, 2.425):
            block(ink, x, y, .365, .471, .394, .729)
            block(ash, x, y, .756, 1.337, .734, .063)
            for dx in [-.319, .319]:
                cyl(china, x+dx, y, .789, .056, .084, .099)
                chair(x+dx, y-.55, '455759', -1)
                chair(x+dx, y+.54, '455759')
            bottle(x+.56, y+.174, .791, .221, wine)
            cyl(iron, x+.527, y-.136, .794, .069, .191)
            for j in range(10):
                dx = between(.481, .579)
                rod('866944', (x+dx, y-.135, .91), (x+dx*1.029, y-.124, between(1.051, 1.134)), .006)
            globe(x, y, 2.15, .152)
    plant(-.019, 2.918, 0, 1.676, '646c6a')


def retail():
    room('e1e2de', 'f4f3e9', 'b6b2a6', 'dedddb', 'f3ffff', 203)
    for x in [-1.525, .0, 1.525]:
        for y in [.9, 2.86]:
            block('!ffffff', x, y, 2.953, .673, .669, .022)
        for i in [-1, 1]:
            block('728e83', x+.711*i, 3.956, 1.457, .058, .404, 2.43)
        block('b4c8bc', x, 4.059, 1.399, 1.376, .192, 2.38)
        block('f4f4f2', x, 3.938, 2.535, 1.359, .281, .231)
        for j in range(6):
            z = .291 + j*.363
            block('e7e9e5', x, 3.835, z, 1.389, .318, .048)
            block('!e5fff8', x, 3.694, z-.033, 1.318, .021, .012)
            for q in range(4):
                col = pick([china, white, 'b9ceda', '9ab7bc', 'edc2af', 'e5dfcd'])
                accent = pick([teal, '494445', 'b57656', '8a596d', '327292'])
                h = between(.164, .282)
                for k in range(3):
                    x0 = x - .608 + .335*q + k*.104
                    if j == 1 or j == 4:
                        bottle(x0, 3.841, z+.026, h, col, .043)
                    else:
                        block(col, x0, 3.84, z+.026+h/2, .102, .136, h)
                        block(accent, x0, 3.769, z+.022+h*.651, .096, .008, .031)
    counter(-.502, 2.49, 3.122, '739082', 'f5f5ee')
    checkout(.443, 2.426)
    for j in range(9):
        x = -1.69+j*.178
        bottle(x, 2.27, 1.04, between(.15, .287), pick([china, white, bronze]), .055)
    for x in (-1.621, 1.755):
        block('a6977b', x, 1.04, .745, .806, .271, 1.49)
        for j in range(4):
            z = .27 + .34*j
            block(china, x, .883, z, .89, .436, .054)
            col = pick([teal, 'a67864', '8e8a82', 'e4bd98'])
            for k in range(5):
                block(white, x-.321+.161*k, .809, z+.154, .138, .129, .247)
                block(col, x-.321+.161*k, .738, z+.103, .137, .012, .092)


def workroom():
    room('c6bfb3', '819695', '9e9686', 'f3f3ec', 'fbfafe', 221)
    for x in (-1.197, 1.197):
        for y in (1.161, 2.303, 3.373):
            block('!fffef7', x, y, 2.973, 1.783, .338, .058)
    block(iron, -.518, 4.067, 1.725, 3.017, .093, 1.471)
    block('dae2df', -.518, 4.004, 1.725, 2.93, .041, 1.391)
    block('a3988f', -.518, 3.931, 1.012, 2.93, .137, .033)
    for x in [-1.614, -1.397, -.748]:
        rod(pick([ink, wine, navy]), (x, 3.917, 1.049), (x+.145, 3.917, 1.049), .015)
    block('ab8f6d', 1.661, 3.978, 1.131, 1.093, .403, 2.262)
    for j in range(5):
        z = j*.43+.079
        block(ash, 1.655, 3.774, z, 1.156, .368, .049)
        books(1.134, 3.726, z+.026, 1.059)
    for x in [-1.294, 1.294]:
        for y in [1.132, 2.415]:
            table(x, y, 1.723, .631, .763, 'e5cfac', '6b7277')
            for k in [-1, 1]:
                chair(x+.387*k, y-.448, navy, -1)
                block(white, x+.418*k, y, .778, .376, .278, .025, between(-.221, .107))
            cyl('e8e6d4', x, y+.169, .763, .043, .096)
            for j in range(6):
                rod(pick([teal, ink, bronze]), (x, y+.169, .809),
                    (x+between(-.065, .065), y+.192, .921), .006)
    plant(-2.103, 3.389, 0, 1.652, '9b8575')


def bakery():
    room('c49570', 'd7b58e', 'af8c68', 'e2c7a4', 'ffda9e', 142)
    buns = ['bb723d', 'ae5829', 'd99a49', 'e4ac6d', 'd38945']
    for x in [-1.598, .036, 1.617]:
        pendant(x, 2.113, 2.126, white, .273)
    block('765338', 0, 4.1, 1.32, 4.671, .131, 2.583)
    for z in [.239, .68, 1.12, 1.56, 2.0, 2.44]:
        block(oak, 0, 3.815, z, 4.592, .559, .06)
        block('!ffce85', 0, 3.562, z-.037, 4.51, .041, .021)
        if z < 2.4:
            for j in range(12):
                x = (j-5.5)*.359
                oval(pick(buns), (x, 3.782, z+.151), (.137, .192, .122), n=12)
                block(china, x, 3.507, z+.034, .14, .009, .064)
    for x in [-1.485, .466]:
        table(x, 1.24, 1.636, .881, .83, ash, walnut)
        for i in [-1, 1]:
            for j in [-1, 1]:
                u, v = x+.383*i, 1.24+j*.198
                block(walnut, u, v, .862, .687, .384, .057)
                for q in [-1, 0, 1]:
                    oval(pick(buns), (u+.203*q, v, .975), (.089, .151, .094), n=12)
                block(cream, u, v-.201, .902, .144, .018, .067)
    counter(1.819, 2.242, 1.171, walnut, ash)
    checkout(1.809, 2.21)
    for x in [-2.087, 1.817]:
        y = 2.424 if x < 0 else .832
        cyl('b5884e', x, y, 0, .224, .793, .287)
        for j in range(13):
            dx, dy = between(-.164, .164), between(-.139, .139)
            oval(pick(buns), (x+dx, y+dy, 1.008), (.061, .06, between(.339, .501)), (dy, dx, 0))


def bar():
    room('453332', '241d21', '4b3b35', '3d3333', 'ffbf7c', 51)
    for z in [.966, 1.449, 1.944, 2.437]:
        block('745039', 0, 3.976, z, 4.75, .416, .048)
        block('!ffbe6a', 0, 3.778, z-.034, 4.72, .029, .018)
        if z < 2.4:
            for j in range(28):
                x = (j-13.5)*.161
                bottle(x, 3.921, z+.029, between(.27, .427),
                       pick(['622d18', forest, '3f3235', bronze, '345757']), .056)
    counter(.081, 2.145, 4.566, '3f2d2c', '7c5341')
    for x in [-1.592, -.532, .528, 1.588]:
        pendant(x, 2.364, 2.091, '392628', .237)
        for dx in [-.094, .094]:
            cyl(iron, x+dx, 2.048, 1.037, .057, .031, .056)
            cyl(iron, x+dx, 2.048, 1.065, .009, .084)
            cyl('b37548', x+dx, 2.048, 1.15, .037, .089, .063)
        cyl(ink, x, 1.294, 0, .267, .046, .228)
        cyl(iron, x, 1.294, .046, .056, .596)
        cyl(wine, x, 1.294, .641, .251, .114)
        block(wine, x, 1.053, .842, .442, .067, .33)
        for dx in [-.18, .18]:
            cyl(bronze, x+dx, 1.092, .679, .017, .315)
    area((0, 3.735, 1.926), (0, 4.15, 1.74), 18, 4, 'ffe3af', .66)


def sofa(x, y, w, cloth):
    block('503d36', x, y, .187, w-.164, .601, .332)
    block(cloth, x, y, .399, w, .74, .243)
    block(cloth, x, y+.326, .713, w, .217, .62)
    for s in [-1, 1]:
        block(cloth, x+(w/2-.075)*s, y, .561, .15, .775, .483)
        block(cloth, x+w*.211*s, y+.169, .762, w*.399, .199, .499)
        oval('c4aa87', (x+(w/2-.359)*s, y-.052, .642), (.226, .106, .196), (-.1, .146*s, 0))


def lounge():
    room('d9cbb6', '99978b', 'bcb3a6', 'ebe4d6', 'fff4db', 116)
    block('f3e3c9', .47, 4.113, 1.726, 3.766, .087, 2.062)
    for i in range(20):
        block('b3a693', -1.318+i*.188, 4.04, 1.75, .017, .054, 1.976)
    for x in [-1.746, .676]:
        sofa(x if x > 0 else -1.342, 3.451, 2.041, '847468' if x > 0 else '666e64')
        globe(x, 2.83, 2.443, .171)
        table(x+.237, 2.367, 1.27, .576, .445, '65554a')
        plant(x+.131, 2.321, .445, .498, cream)
    block(oak, -1.48, .829, .09, 1.529, .633, .179)
    block(ash, -1.48, .829, .529, 1.49, .594, .715)
    for x in [-1.854, -1.153]:
        block('c8ae8c', x, .521, .521, .702, .032, .628)
        block(ink, x, .495, .702, .126, .028, .021)
    plant(-1.84, .813, .891, .737, '9a6b54')
    plant(1.922, 1.637, 0, 1.881, 'ad9f90')
    for x in [.192, .837]:
        chair(x, .947, '9e896e')


def foyer():
    room('9e9991', '605a55', '918980', 'd1c6b4', 'ffead3', 99)
    # Glazed inner doors with panels on either side.
    for s in [-1, 1]:
        x = .067+s*.539
        block(ink, x, 4.08, 1.235, 1.061, .164, 2.47)
        block('596569', x, 3.982, 1.24, .974, .073, 2.298)
        block('b4ad9e', x, 3.928, 1.071, .965, .007, .176)
        block('999483', x, 3.928, 1.213, .965, .007, .036)
        cyl(iron, .067+.128*s, 3.916, .656, .025, .976)
        for i in range(12):
            block('927457', s*(1.203+i*.103), 4.042, 1.55, .074, .193, 3.086)
        for y in [1.51, 2.72, 3.594]:
            recess(1.023*s, y)
    for y in [1.723, 3.339]:
        block('!fff3e0', 0, y, 2.771, 3.127, .128, .047)
        for x in [-1.412, 1.412]:
            cyl(ink, x, y, 2.775, .006, .325)
    plant(-1.674, 2.21, 0, 1.821, '92867b')
    plant(-1.168, 1.868, 0, .863, 'aeaba5')
    sofa(1.429, 1.827, 1.828, '797263')
    table(1.476, .814, .935, .581, .421, 'ccb392')
    for i in range(4):
        block(pick([cream, ink]), 1.444, .824, .439+.036*i, .279, .378, .031, i*.152)


def bake(index, design, output, samples):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    rng.seed(337 + index)
    boards.clear()
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = False
    scene.cycles.max_bounces = 3
    scene.cycles.sample_clamp_indirect = 3
    scene.cycles.seed = index
    scene.view_settings.view_transform = 'AgX'
    scene.view_settings.look = 'AgX - Medium High Contrast'
    scene.view_settings.exposure = .25
    scene.render.resolution_x, scene.render.resolution_y = 768, 384
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.image_settings.color_mode = 'RGB'
    world = bpy.data.worlds.new('Daylight')
    world.color = (.14, .16, .18)
    scene.world = world
    view = bpy.data.cameras.new('Window')
    cam = bpy.data.objects.new('Window', view)
    bpy.context.collection.objects.link(cam)
    scene.camera = cam
    cam.location = (0, -4.7, 1.51)
    cam.rotation_euler.x = pi / 2
    view.lens = 4.7 * 36 / 5.06
    design()
    for m, (v, f) in boards.items():
        geom = bpy.data.meshes.new(m)
        geom.from_pydata(v, [], f)
        obj = bpy.data.objects.new(m, geom)
        bpy.context.collection.objects.link(obj)
        material = bpy.data.materials.new(m)
        material.use_nodes = True
        shader = material.node_tree.nodes.get('Principled BSDF')
        color = linear(m.lstrip('!')) + [1]
        shader.inputs['Base Color'].default_value = color
        metal = m in (bronze, iron)
        shader.inputs['Roughness'].default_value = .32 if metal else .62
        shader.inputs['Metallic'].default_value = .78 if metal else 0
        if m.startswith('!'):
            shader.inputs['Emission Color'].default_value = color
            shader.inputs['Emission Strength'].default_value = 4.3
        geom.materials.append(material)
        if len(v) < 5000:
            bevel = obj.modifiers.new('Edge highlights', 'BEVEL')
            bevel.width = .006
            bevel.segments = 2
    scene.render.filepath = str(output / ('room-%d.png' % index))
    bpy.ops.render.render(write_still=True)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--') + 1:]
    folder = Path(args[0]).resolve()
    folder.mkdir(parents=True, exist_ok=True)
    designs = (cafe, dining, market, bookseller, salon, florist, boutique, reception,
               canteen, retail, workroom, bakery, bar, lounge, foyer)
    for idx in (list(map(int, args[1:])) or range(1, len(designs) + 1)):
        bake(idx, designs[idx-1], folder, 96)
