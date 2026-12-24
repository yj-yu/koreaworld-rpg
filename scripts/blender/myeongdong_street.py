"""Rebuild the existing Myeongdong street hero in Blender.

+Z is the customer side of each cart. The work side is sheltered all
the way back to the vendor at -1.12 m. The two rows leave the original
pedestrian lanes open. See myeongdong_street.md for sources and checks.
"""
import json
from math import cos, floor, pi, sin
from pathlib import Path
import random
import struct
import subprocess
import sys
import tempfile

import bpy
from mathutils import Vector

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from station_coex import Layer, UP, UV
from street_food import atlas

layout = json.loads((HERE/'myeongdong-layout.json').read_text())
ws = json.loads(Path('public/data/world-static.json').read_text())
anchor = next(h for h in ws['heroLandmarks'] if h['id'] == 'myeongdong-street')
origin = json.loads(Path('public/chunks/manifest.json').read_text())['origin']
X = (anchor['lon']-origin['lon'])*origin['kx']
Z = (origin['lat']-anchor['lat'])*origin['kz']
data = Path('public/chunks/height_0_0.bin').read_bytes()
assert struct.unpack_from('<4sHhhHHH', data) == (b'HDEM', 1, 0, 0, 10, 105, 2)
dem = struct.unpack_from('<11025h', data, 16)


def ground(x, z):
    # Same HDEM triangles as the footway. No live raycasts or terrain fits.
    i, j = floor(x/10), floor(z/10)
    a, b = x/10-i, z/10-j
    ix = i+2+(j+2)*105
    if a+b <= 1:
        h = (1-a-b)*dem[ix]+a*dem[ix+1]+b*dem[ix+105]
    else:
        h = (1-b)*dem[ix+1]+(1-a)*dem[ix+105]+(a+b-1)*dem[ix+106]
    return h*.1


Y = ground(X, Z)


def frame(x, z, angle):
    c, s = cos(angle), sin(angle)
    floor_y = ground(x, z)-Y
    return lambda u, y, v: (x-X+c*u+s*v, y+floor_y, z-Z-s*u+c*v)


def dy(p, u, v):
    x, y, z = p(u, 0, v)
    return ground(x+X, z+Z) - Y - y


SELF = ('bulb', 'white', 'amber', 'light')
HOT = {
    'frame':'soft', 'grille':'bounce', 'case':'light', 'paper':'light',
    'fascia':'bounce', 'gold':'gold', 'bamboo':'golden', 'coral':'coral',
}


class Street(Layer):
    def panel(self, points, outward, key, uv=None, lit=None, uv2=None):
        # Every surface has independent UVs for the dusk/night channel.
        if not lit:
            if key in SELF or key.startswith(('board', 'tray', 'screen', 'price', 'poster', 'trim')):
                lit = key
            else:
                lit = HOT.get(key, 'black')
        super().panel(points, outward, key, uv, lit, uv2)


row = Street('Night market', .49, .13, 1)
pools = Street('Light on paving', 1, 0, 1)


def front(p, u, y, v, w, h, key, sign=1, lit=None):
    a, b = u-sign*w/2, u+sign*w/2
    row.panel([p(a,y,v), p(b,y,v), p(b,y+h,v), p(a,y+h,v)],
              Vector(p(0,0,sign))-Vector(p(0,0,0)), key, lit=lit)


def deck(p, u, y, v, w, d, key, lit=None, sign=1):
    a, b, c, e = u-w/2, u+w/2, v-d/2, v+d/2
    row.panel([p(a,y,e), p(b,y,e), p(b,y,c), p(a,y,c)], (0,sign,0), key, lit=lit)


def end(p, u, y, v, h, d, key, sign=1, lit=None):
    a, b = v+sign*d/2, v-sign*d/2
    row.panel([p(u,y,a), p(u,y,b), p(u,y+h,b), p(u,y+h,a)],
              Vector(p(sign,0,0))-Vector(p(0,0,0)), key, lit=lit)


def sides(p, u, y, v, w, h, d, key, cheeks=None, rear=None):
    front(p, u, y, v+d/2, w, h, key)
    front(p, u, y, v-d/2, w, h, rear or key, -1)
    for sign in (-1, 1):
        end(p, u+sign*w/2, y, v, h, d, cheeks or key, sign)


PAVE = .104  # the paving people see lies this far over the terrain


def rubber(p, u, v):
    # Dark castor, standing on the paving. Its fork is behind the skirt.
    y0 = dy(p, u, v)+PAVE+.093
    points = [(u+.115*sin(i*pi/3), y0+.093*cos(i*pi/3)) for i in range(6)]
    s = 1 if v>0 else -1
    a, b = v+s*.042, v-s*.042
    for i, (x, y) in enumerate(points):
        xx, yy = points[(i+1) % 6]
        if i not in (0, 5):
            row.panel([p(x,y,a), p(xx,yy,a), p(xx,yy,b), p(x,y,b)],
                      Vector(p((x+xx)/2-u,(y+yy)/2-y0,0))-Vector(p(0,0,0)), 'rubber')
    pts = [p(x,y,a) for x,y in points]
    row.panel(pts, Vector(p(0,0,s))-Vector(p(0,0,0)), 'rubber', uv=[(.5,.5)]*6)


def skirt(p):
    # Dark skirt round the body. Its lower edge follows the slope, 6 cm
    # over the paving, so that no cart seems to hover over its wheels.
    corners = [(-1.02,-.51), (1.02,-.51), (1.02,.51), (-1.02,.51)]
    for (a,b), (c,d) in zip(corners, corners[1:]+corners[:1]):
        low = [p(u, dy(p,u,v)+PAVE+.06, v) for u,v in ((a,b),(c,d))]
        row.panel(low+[p(c,.361,d), p(a,.361,b)],
                  Vector(p(a+c,0,b+d))-Vector(p(0,0,0)), 'base')


def cylinder(p, u, v):
    # Grey 10 kg LPG cylinder on the work side: body, shoulder, valve guard.
    y0 = dy(p,u,v)+PAVE-.01
    rings = [(.15,0), (.15,.5), (.075,.6), (.075,.69)]
    for j, ((r,y), (q,h)) in enumerate(zip(rings, rings[1:])):
        for i in range(8):
            a, b = i*pi/4, (i+1)*pi/4
            shade = [(.5, .65-.15*(1-cos(t-.9))) for t in (a,b,b,a)]
            row.panel([p(u+r*sin(a),y0+y,v+r*cos(a)), p(u+r*sin(b),y0+y,v+r*cos(b)),
                       p(u+q*sin(b),y0+h,v+q*cos(b)), p(u+q*sin(a),y0+h,v+q*cos(a))],
                      Vector(p(sin((a+b)/2),0,cos((a+b)/2)))-Vector(p(0,0,0)),
                      'metal' if j == 2 else 'frame', uv=shade, lit='soft', uv2=[(.5,.5)]*4)


def pool(p, w, d, mid):
    # Small, soft contact shadow with a warm counter reflection. It uses
    # the street's existing dusk multiplier. No lights, postprocess or tick.
    n = 3
    def point(i, j):
        u, v = (i/n-.5)*w, mid+(.5-j/n)*d
        return p(u, dy(p,u,v)+.104, v)
    for i in range(n):
        for j in range(n):
            cells = ((i,j), (i+1,j), (i+1,j+1), (i,j+1))
            pools.panel([point(*ij) for ij in cells], UP, 'occlusion',
                        [(a/n,b/n) for a,b in cells], 'radiance')



def eomuk(p, u):
    # A single folded strip winds around the shaft. The layers overlap
    # like the familiar accordion fold, with a different tilt on each stick.
    for j in range(3):
        dx = -.22 + .21*j
        def sk(x,y,z):
            return p(u+dx+x+dx*y*.41, 1.028+y, z-.124-.061*j-y*.12)
        row.box(0,.187,0,.014,.173,.014,'bamboo',sk,ends=False)
        def fold(t,w):
            return sk((.055 if t%2 else -.059)+.018*w+.009*sin(t*3.75+j),
                      .002+t*(.0228+.0022*j)+.014*w*sin(t+j), .045*w+.017*cos(t*1.57))
        for k in range(9):
            mat = 'gold' if k%3 else 'light'
            row.panel([fold(k,-1),fold(k+1,-1),fold(k+1,1),fold(k,1)], UP, mat)
            for s in (-1,1):
                a, b = fold(k,s), fold(k+1,s)
                row.panel([a,b,(b[0],b[1]-.023,b[2]),(a[0],a[1]-.023,a[2])],
                          Vector(sk(0,0,s))-Vector(sk(0,0,0)),'gold')


def downlight(p, u, y):
    # A short dark pendant, a flared reflector and a warm opal globe.
    y -= .277
    for s in (1,-1):
        front(p,u,y,.463,.038,.28,'metal',s)
    def spot(t,r,h):
        return p(u+r*sin(t),y+h,.462+r*cos(t))
    mid = Vector(spot(0,0,0))
    for i in range(6):
        a,b = i*pi/3,(i+1)*pi/3
        normal = Vector(spot(.5*(a+b),1,0))-mid
        row.panel([spot(a,.028,.05),spot(b,.028,.05),spot(b,.115,-.057),spot(a,.115,-.057)],
                  normal, 'metal',lit='golden')
        row.panel([spot(a,.077,-.057),spot(b,.077,-.057),spot(b,.038,-.127),spot(a,.038,-.127)],
                  normal, 'bulb')
    deck(p,u,y-.127,.462,.067,.067,'bulb',sign=-1)
    for a in (0,pi/2):
        def halo(w,h):
            return p(u+cos(a)*w,y-.09+h,.462+sin(a)*w)
        normal = Vector(p(sin(a),0,-cos(a)))-Vector(p(0,0,0))
        for s in (-1,1):
            pools.panel([halo(-.48,-.48),halo(.48,-.48),halo(.48,.48),halo(-.48,.48)],
                        normal*s,'halo',lit='halo')


def cart(i, pos, operating):
    rng = random.Random(38104+i*4057)
    p = frame(*pos)
    # All interactive counters serve both year-round snacks. Alternating
    # corners sell other foods and have no price card or order affordance.
    kind = rng.choice([0,1,2,3]) if operating else rng.choice([4,5,6,7])
    board = f'board{kind}'
    skins = [1, 3, 0, 2, 4, 3, 6, 5]
    steel = f'steel{skins[kind]}'
    hood = rng.choice(['awning', 'awning', 'jade', 'blue', 'satin'])
    roof = 2.37+rng.randrange(4)*.054 if operating else 2.195+rng.randrange(8)*.034
    # Folded steel cabinet, caster rails and dark toe kick.
    for u in (-.86,.86):
        for v in (-.4,.4):
            rubber(p, u, v)
    skirt(p)
    if operating or i%14 == 0:
        cylinder(p, .82 if i%2 else -.82, -.76)
    sides(p, 0,.361,0, 2.119,.49,1.085, steel, 'grille', 'steel0')
    sides(p, 0,.851,0, 2.2,.089,1.16, 'fascia')
    deck(p, 0,.94,0, 2.2,1.16, 'tile', 'soft')
    for u in (-.99,.99):
        for v in (-.47,.47):
            row.box(u,.94,v,.04,roof-.94,.04,'frame',p,ends=False)
    # Two inset griddles and a bilingual menu. No texture from
    # the reference photographs is used.
    a, b = [(0,1), (1,0), (0,1), (1,0), (3,3), (5,5), (4,4), (2,2)][kind]
    for u, item in [(-.445,a),(.445,b)]:
        sides(p, u,.94,.028,.848,.103,.715, 'frame')
        deck(p, u,1.043,.028,.848,.715, f'tray{item}')
        if item == 1:
            eomuk(p, u)
    # Wind screen edge and counter strip. Keep the opening and the
    # customer's view of the food clear.
    sides(p, 0,1.092,.465,1.94,.031,.044,'case')
    for u in (-.96,.96):
        sides(p, u,.94,.465,.026,.152,.032,'frame')
    if operating:
        front(p,0,.38,.559,2.075,.451,f'trim{kind}')
        front(p,0,.421,.57,1.01,.38,f'price{kind}')
        sides(p,.8,.94,-.422,.11,.19,.11,'paper')
        deck(p,.8,1.13,-.422,.11,.11,'tan','soft')
    for s in (-1,1):
        end(p,1.068*s,.391,0,.432,.383,f'poster{a if s>0 else b}',s)
        if not operating:
            # Two small stackable bowls in the space left beside the pans.
            sides(p,s*.873,.94,-.437,.127,.084+.055*(i%2),.11,'paper')
            deck(p,s*.873,1.024+.055*(i%2),-.437,.127,.11,'tile','soft')
    # Counter light and the higher, extended weather flap over the vendor.
    sides(p, 0,roof-.303,.753,2.316,.303,.146,board,'base','frame')
    sides(p, 0,roof,-.344,2.34,.129,2.367,'satin','satin','satin')
    deck(p, 0,roof+.129,-.344,2.34,2.367,hood)
    deck(p, 0,roof,-.344,2.34,2.367,'frame','bounce',-1)
    for s in (-1,1):
        # Slim side return, visible down the row.
        end(p,1.157*s,roof-.22,.045,.22,1.218,board,s)
        end(p,1.149*s,roof-.22,.045,.22,1.218,'frame',-s,'soft')
    if operating:
        for u in (-.735,.735):
            downlight(p,u,roof)
    else:
        # Thin strip at the leading edge, also readable from the side.
        sides(p,0,roof-.341,.759,1.66,.038,.072,'light')
        deck(p,0,roof-.341,.759,1.66,.072,'bulb',sign=-1)
        if i%3:
            front(p,0,.429,.561,1.82,.314,board)
            flap = .38+(i*7 % 11)*.073
            front(p,0,roof-flap,-.486,2,flap,hood,-1,'soft')
            front(p,0,roof-flap,-.478,2,flap,hood,1,'soft')
    pool(p, 4.48,4.79,.49)

def lamp(pos):
    p = frame(*pos)
    # Tapered dark street column with a downward-facing, shallow LED head.
    for y, w, h, d, key in [(-.10,.255,.48,.255,'base'), (.38,.155,5.36,.155,'satin')]:
        sides(p,0,y,0,w,h,d,key)
    deck(p,0,.38,0,.255,.255,'post')
    row.box(0,5.74,.477,.125,.095,1.115,'post',p)
    row.box(0,5.70,1.038,.345,.165,.714,'satin',p)
    deck(p,0,5.69,1.03,.26,.595,'white',sign=-1)


def screen(i, pos):
    p = frame(*pos)
    sides(p,0,-.11,0,.401,.74,.535,'base')
    sides(p,0,.63,0,.302,7.1,.346,'post')
    row.box(0,6.738,-.16,3.8,.194,.132,'post',p)
    for s in (-1,1):
        row.box(1.64*s,6.635,-.16,.51,.103,.14,'white',p)
    sides(p,0,3.42,0,2.156,3.86,.45,'base')
    deck(p,0,3.42,0,2.156,.45,'base',sign=-1)
    deck(p,0,7.28,0,2.156,.45,'satin')
    for s in (-1,1):
        front(p,0,3.516,.231*s,2.035,3.653, f'screen{[0,1,2,3,4,5,0][i]}',s)
        front(p,0,3.294,.247*s,1.32,.082,'white',s)


def sidewalks(axis, inner, outer, level):
    # In the source mesh the c6 paved ribbon ends at the counter. Continue
    # the return up to the shop side, under that ribbon, without covering
    # the main route. Subdivide the apron across triangle boundaries.
    pts = [Vector(pt) for pt in axis]
    unit = [(b-a).normalized() for a,b in zip(pts,pts[1:])]
    offsets = []
    for i in range(len(pts)):
        u, v = unit[max(0,i-1)], unit[min(i,len(unit)-1)]
        v = (u+v).normalized()
        offsets.append(Vector((v[1],-v[0]))/v.dot(u))
    for j in range(len(unit)):
        a, b = pts[j], pts[j+1]
        def point(t, d):
            x,z = a.lerp(b,t)+offsets[j].lerp(offsets[j+1],t)*d
            return x-X, ground(x,z)-Y+level, z-Z
        n = max(1, round((b-a).length/2.94))
        for m in range(n):
            for s in (-1,1):
                for k in (0,1):
                    v1, v2 = inner+(outer-inner)*k/2, inner+(outer-inner)*(k+1)/2
                    corners = [(m,v1), (m,v2), (m+.5,v2), (m+.5,v1)]
                    for delta in (0,.5):
                        row.panel([point((f+delta)/n,v*s) for f,v in corners], UP, 'paving',
                                  [((v-inner)/(outer-inner), f+delta-m) for f,v in corners])


def export(out):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with tempfile.TemporaryDirectory() as tmp:
        png = Path(tmp)/'market.png'
        # Quantise the painted sheet once, retaining the continuous alpha
        # channel for the soft pools. No decoder extension is required.
        levels = [min(255, round(i/6)*6) for i in range(256)]
        atlas(UV).point(levels*3+list(range(256))).save(png, optimize=True)
        image = bpy.data.images.load(str(png))
        for i, pos in enumerate(layout['stalls']):
            cart(i, pos, i in layout['openCounters'])
        for pos in layout['lights']:
            lamp(pos)
        for i, pos in enumerate(layout['signs']):
            screen(i, pos)
        sidewalks(layout['south'], 2.84, 6.25, .035)
        sidewalks(layout['east'], 4.02, 7.11, .022)
        row.build(image)
        pools.build(image)
        # The glTF alpha path is only used by low flat quads, never by
        # counters, canopies or display cases viewed through each other.
        mat = bpy.data.materials[pools.name]
        nodes = mat.node_tree.nodes
        bsdf = nodes['Principled BSDF']
        rgb = bsdf.inputs['Base Color'].links[0].from_node
        mat.node_tree.links.new(rgb.outputs['Alpha'], bsdf.inputs['Alpha'])
        if hasattr(mat, 'surface_render_method'):
            mat.surface_render_method = 'BLENDED'
        else:
            mat.blend_method = 'BLEND'
        raw = Path(tmp)/'myeongdong.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                 export_animations=False, export_cameras=False, export_lights=False)
        subprocess.run(['node_modules/.bin/gltfpack','-i',raw,'-o',out,'-cc',
                        '-km','-vp','16','-vt','12','-vn','8'],check=True)
        print('stalls', len(layout['stalls']), 'trodden strip and lamps',
              len(layout['lights']), 'bytes', Path(out).stat().st_size)


if __name__ == '__main__':
    args = sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
    export(args[0] if args else 'public/models/heroes/myeongdong-street.glb')
