"""Seoul City Hall and Metropolitan Library, in metres, south at glTF +Z.

blender -b -t 1 --factory-startup --python-exit-code 1 -P scripts/blender/gen_seoul_city_hall.py

Plans follow OpenStreetMap (OpenStreetMap contributors, ODbL, through Overture):
a hall 106 m wide behind the U shaped library. Heights, facade rhythm, surface
appearance and night lighting are estimates. See seoul_city_hall.md.
All textures are generated here. No photographs, videos or fonts are embedded.
"""
from math import pi, sin, cos, hypot
from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess

import bpy
import numpy as np
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

ROOT = Path(__file__).resolve().parents[2]
OUT = ROOT / 'public/models/heroes/seoul-city-hall.glb'
UP, FRONT, EAST = (0, 1, 0), (0, 0, 1), (1, 0, 0)
UV = ((0, 0), (1, 0), (1, 1), (0, 1))
TILES = {}


def maps(path):
    """Two matching atlases, drawn at 1024 px.

    Coordinates below count in 64 units per tile. Insets keep borders clear
    under mip filtering.
    """
    fine = 128
    surfaces = np.zeros((8*fine, 8*fine, 4), dtype=np.float32)
    emission = np.zeros_like(surfaces)
    rng = np.random.default_rng(1926)
    y, x = (np.mgrid[0:fine, 0:fine]+.5)*64/fine-.5
    u, v = np.clip((x - 3) / 57, 0, 1), np.clip((y - 3) / 57, 0, 1)

    def cloud(n):
        """Smooth noise with n lumps across a tile."""
        p = np.pad(rng.normal(0, 1, (n, n)), ((0, 2), (0, 2)), mode='wrap')
        gx, gy = np.clip(x/64, 0, 1)*n, np.clip(y/64, 0, 1)*n
        i, j = gx.astype(int), gy.astype(int)
        s, t = gx-i, gy-j
        s, t = s*s*(3-2*s), t*t*(3-2*t)
        return ((p[j,i]*(1-s)+p[j,i+1]*s)*(1-t) + (p[j+1,i]*(1-s)+p[j+1,i+1]*s)*t)

    # Coarse aggregate, weathering clouds and fine chisel marks (all invented).
    noise = 6*rng.normal(0, 1, (fine, fine)) + 5*cloud(40) + 4*cloud(9) + 5*cloud(3)
    edge = np.minimum.reduce((u, 1-u, v, 1-v))
    diag = np.minimum(abs(u-v), abs(u+v-1))
    wash = .28 + .72 * np.exp(-((u-.5)**2 / (.09+.24*v) + (v/.83)**2))

    def rgb(r, g, b, scale=1):
        return np.asarray([r, g, b]) * np.asarray(scale)[..., None]

    def tile(key, albedo, lamp=0):
        i = len(TILES)
        assert i < 64 and key not in TILES, (i, key)
        a, b = fine*(i % 8), fine*(i // 8)
        TILES[key] = (64*(i % 8) + 3.5, 64*(i // 8) + 3.5)
        for dest, color in [(surfaces, albedo), (emission, lamp)]:
            dest[b:b+fine, a:a+fine, :3] = np.clip(np.asarray(color),0,255) / 255
            dest[b:b+fine, a:a+fine, 3] = 1

    # Keep the stone dark in the reveal, bright at the arris. A cornice
    # shelters the top of each panel even when nearby shadows are disabled.
    grain = noise / 255
    shade = 1 - .26*np.exp(-18*(1-v)) - .08*np.exp(-28*v)
    flutes = 1 - .105*np.maximum(np.cos(10*pi*u),0)**6
    ashlar = (v*12+.045) % 1
    for key, tone, rows, bright in [
        ('base', (150, 145, 135), 5, .51), ('pier', (186, 178, 163), 9, .93),
        ('dressed', (190, 184, 170), 4, .92), ('joint', (102, 98, 90), 0, .22),
        ('cap', (198, 192, 178), 0, .93), ('lintel', (161, 156, 144), 0, .52),
        ('tower', (176, 169, 154), 4, .96),
    ]:
        scalar = (1+grain)*shade
        if rows:
            # Narrow recessed joint with a lit arris above it. Blocks differ in tone.
            course = np.floor(v*rows+.03)
            seam = (v*rows+.03) % 1
            scalar *= np.where(seam < .05,.60,np.where(seam < .085,1.07,1))
            column = np.zeros_like(u) if key == 'pier' else np.floor(u*3+.5*course+.03)
            scalar *= 1+.055*np.sin(course*12.9+column*78.2+rows)
            if key != 'pier':
                vert = (u*3+.5*course+.03) % 1
                scalar *= np.where(vert < .026,.62,np.where(vert < .045,1.05,1))
            else:
                scalar *= flutes
        # Avoid one glowing spot per stone course. Falloff is continuous
        # across the paired half columns, with a second bounce at the cap.
        wall = .57 + .38*wash
        if key == 'cap':
            wall = .85 - .36*v
        elif key == 'lintel':
            wall = .7 - .46*v
        tile(key,rgb(*tone,scalar),rgb(196,152,103,wall*bright*scalar))

    arris = (.84 + .16*np.exp(-6*u))*(1-.23*np.exp(-10*(1-u)))
    pillar = (1+grain)*flutes*shade*arris*np.where(ashlar < .055,.62,np.where(ashlar < .09,1.05,1))*(1+.05*np.sin(np.floor(v*12+.045)*12.9))
    beam = np.exp(-(u/(.34+1.56*v))**2)
    pool = .3 + (.34 + .65*np.exp(-3.1*v))*beam + .25*v**7
    tile('pilaster',rgb(190,181,166,pillar),rgb(255,198,126,pool*pillar))


    for key, c, e in [
        ('recess', (38, 44, 47), 0), ('bronze', (99, 58, 33), (59, 38, 15)),
        ('brass', (219, 178, 110), (248, 190, 110)), ('trim', (62, 73, 79), 0),
        ('frame', (103, 124, 131), 0), ('aluminium', (176, 183, 186), 0),
        ('steel', (129, 148, 155), 0), ('tile', (98, 131, 120), 0),
        ('patina', (98, 144, 134), (34, 54, 50)), ('clock', (26, 43, 60), (31, 45, 66)),
        ('ivory', (255, 244, 212), (255, 220, 161)), ('ice', (179, 214, 223), (147, 210, 240)),
        ('amber', (243, 228, 186), (248, 180, 102)), ('coping', (151, 154, 153), 0),
    ]:
        tile(key, c, e)
    tile('vents', rgb(70, 86, 92, .68 + .32 * np.sin(y/2)**4))
    # Dark blue cells in an aluminium grid, and a winter roof garden.
    cell = (u*6 % 1 < .07) | (v*4 % 1 < .06)
    tile('solar', np.where(cell[..., None], (128, 143, 150), rgb(47, 68, 88, .9+.2*v+grain)))
    tile('garden', rgb(118, 104, 74, .92+4*grain+.12*np.sin(9*u+4*np.sin(7*v))))
    tile('roof', rgb(146, 161, 165, np.where((x % 12) < 1, .69, .98 + grain)))

    # Cross sections through rooms in the existing window atlas. All
    # radiance is painted behind the glazing bars. No alpha or point lights.
    def rect(l, b, r, t):
        return (u >= l) & (u <= r) & (v >= b) & (v <= t)

    def spot(cx, cy, w, h):
        return np.exp(-((u-cx)/w)**2 - ((v-cy)/h)**2)

    def frame(s):
        return np.where(edge < .024,.08,s)

    # Reading rooms. Vary shelf heights and blind positions between floors.
    sash = [(40,53,62), (221,166,105), (248,221,174),
            (163,117,73), (54,74,81), (207,192,157)]
    for i, lamp in enumerate(sash):
        roller = (.67,.84,.91,.78,.96,.87)[i]
        drop = (v>roller) | (v<.07)
        bars = (abs(u-.5)<.026) | (abs(v-.66)<.019) | (edge<.047)
        tint = .80 + .55*v + .22*np.exp(-((v-.52-.06*np.cos(5*u+i))/.10)**2)
        panel = .37 + .43*v + .38*spot(.5,.74,.62,.22)
        panel = np.where(drop,.35+.08*np.cos(108*v),panel)
        for k in range(2):
            x0 = .075+.49*k
            rack = .27 + .11*((i+k)%3)
            panel *= np.where(rect(x0,.07,x0+.37,rack),.26+.17*(np.cos(u*83)**2),1)
            panel *= np.where(rect(x0,.13,x0+.37,rack) & (v*9%1<.18),.49,1)
            if (i+k)%2:
                panel += .84*rect(x0+.056,.595,x0+.26,.62)
        pane = rgb(56,70,76,tint) + rgb(42,31,22,panel)
        tile('sash'+str(i),np.where(bars[...,None],(40,43,44),pane*shade[...,None]),
             rgb(*lamp,np.where(bars,.065,panel)))

    # A glimpse into the entrance behind the original bronze doors.
    for key, spacing, hue in [('door',1,(249,191,109)), ('sideDoor',1,(180,147,97)),
                             ('lobby',3,(203,226,236))]:
        fall = .23+.4*v+.26*spot(.5,.58,.45,.32)
        ceiling = np.where(v>.57,.44+.21*np.cos(v*44)**2,.31)
        interior = np.where(v<.28,.22+.25*spot(.49,.11,.24,.18),
                            np.where(v>.61,ceiling,fall))
        interior *= np.where(((u*spacing)%1<.09) & (v<.63),.42,1)
        interior += .86*rect(.06,.61,.94,.64) + .21*spot(.5,.65,.6,.095)
        for k in range(spacing):
            s = (k+.5)/spacing
            interior += .47*spot(s,.84,.21,.037) + .38*spot(s,.17,.13,.23)
        if key == 'door':
            interior += .33*rect(.08,.83,.92,.86)
            interior *= np.where(rect(.66,.23,.92,.47),.52,1)
        if key == 'sideDoor':
            # The two side doors look across the darker wall of the vestibule.
            interior *= .31 + .54*v + .23*spot(.33,.65,.26,.16)
            interior *= np.where(rect(.22,.22,.81,.5),.42,1)
        interior = frame(interior)
        tile(key,rgb(43,67,82,.4+.8*v) + rgb(67,61,47,interior),rgb(*hue,interior))
    tile('overdoor',rgb(93,113,113,.68+.22*v),
         rgb(245,188,108,frame(.38+.62*spot(.5,.26,.46,.3))))

    patina = .88+.07*np.sin(4*v)+.1*np.cos(4*u)
    tile('plaque',rgb(88,55,35,patina),rgb(59,37,19,patina))

    # Separate silhouettes, blinds and ceiling reflections inside offices.
    def room(i):
        desk = .30 + .036*(i%4)
        drop = (.85,.65,.79,.93)[i%4]
        screen = .34 + .28*v + .32*spot(.47,.76,.44,.11)
        screen *= np.where(v>drop,.51+.15*np.sin(v*90),1)
        screen *= np.where(v<desk,.33,1)
        screen *= np.where((u<.13) | (u>.87),.56,1)
        offset = .13*(i%3)
        screen *= np.where(rect(.24+offset,desk,.43+offset,desk+.12),.23,1)
        screen += .73*rect(.17,.71,.83,.735)
        screen += .55*rect(.11,.84,.89,.862)
        return np.where(abs(u-.5)<.024,.13,screen)

    # A thin external diagrid casts its own offset shadow. The interior
    # has a separate floor line. Cool reflections deepen under the curled
    # brow, where the glass sees the plaza rather than open sky.
    for i in range(16):
        tone, office = divmod(i,4)
        diagonal = (u-v) if tone%2 else (u+v-1)
        # Neutral low-iron glass. The sky reflection comes from the environment,
        # so the texture only holds what stands behind the pane: slab edge,
        # ceiling, blinds and the white bracing (its layout is an estimate).
        glazing = (.80+.10*tone)*(.86+.22*v)
        slab = np.exp(-((v-.955)/.030)**2)
        brace = np.exp(-(diagonal/.020)**2)
        shadow = np.exp(-((diagonal-.05)/.022)**2)
        inside = room(tone+office)
        day = rgb(96,114,118,glazing*(1-.30*shadow)) + rgb(58,58,54,inside*.8)
        day += rgb(120,124,122,.60*slab) + rgb(104,110,110,.60*brace)
        day = np.where((edge<.012)[...,None],rgb(120,126,128,np.ones_like(u)),day)
        mantle = .30+.05*tone+.32*v
        night = rgb(34,47,56,mantle)
        lamp = [(14,18,22),(56,66,70),(212,220,216),(240,192,132)][office]
        night += rgb(*lamp,inside*1.12+.55*slab)
        night *= (1-.55*brace)[...,None]*np.where(edge<.014,.15,1)[...,None]
        tile('wave'+str(i),day,night)

    # Reflections from the existing cove span two folded bays over the
    # atrium, gradually revealing the diagonal struts up to the roof.
    for i in range(2):
        edge_light = .36+.65*((i+v)/2)**2
        frame_light = np.where(diag<.011,1.7,np.where(diag<.03,.80,1))
        tile('brow'+str(i),rgb(92,112,118,frame_light*(.70+.25*v)),
             rgb(112,140,152,frame_light*edge_light*.66))

    for i in range(6):
        bars = (edge<.016) | (abs(v-.18)<.014) | (abs(u-.5)<.009)
        room_light = [(18,27,37),(37,54,66),(212,229,235),
                      (55,81,99),(211,164,107),(76,112,130)][i]
        glow = np.where(bars,.14,room(i))
        tile('office'+str(i),rgb(76,94,100,np.where(bars,1.45,.74+.26*v+.03*i)) +
             rgb(39,31,21,glow),rgb(*room_light,glow))
    for i in range(2):
        bar = np.where((edge<.014) | ((u*4)%1<.026),1.22,1)
        tile('rim'+str(i),rgb(126,142,148,bar*(.76+.14*i)),
             rgb(128,152,164,bar*(.46+.12*i)*(.78+.22*v)))

    def save(name, data):
        img = bpy.data.images.new(name, width=data.shape[1], height=data.shape[0], alpha=False)
        img.pixels.foreach_set(data.ravel())
        img.filepath_raw = str(path / (name + '.png'))
        img.file_format = 'PNG'
        img.save()
        return img
    return save('CivicStoneAndGlass', surfaces), save('Evening', emission)


# Both buildings are drawn in the frame of their facades. These put them on the map.
def place_library(x, y, z):
    return x+1.8, y, z+3.6


def place_hall(x, y, z):
    # Full width, the foot of the wave 6 m north of the anchor, its brow over the yard.
    return 45+1.436*x, y, z-7.5 if z > 1.5 else -6+(z-1.5)*1.204


PLACE = place_library


class Batch:
    """One indexed primitive per material. Author all positions in glTF space."""
    def __init__(self, label, rough, metal, lit):
        self.label, self.rough, self.metal, self.lit = label, rough, metal, lit
        self.points, self.polygons, self.uv = {}, [], []

    def face(self, pts, tile, normal, uv=UV):
        pts = [PLACE(*p) for p in pts]
        a, b, c = map(Vector, pts[:3])
        if (b-a).cross(c-a).dot(Vector(normal)) < 0:
            pts, uv = pts[::-1], uv[:len(pts)][::-1]
        self.polygons.append([self.points.setdefault((x, -z, y), len(self.points)) for x, y, z in pts])
        px, py = TILES[tile]
        self.uv.extend(((px + u*57)/512, (py + v*57)/512) for u, v in uv[:len(pts)])

    def block(self, x, y, z, w, h, d, tile):
        # y is the base, consistent with the procedural hero builders.
        v = [(x + i*w/2, y + j*h, z + k*d/2)
             for j in (0, 1) for i, k in [(-1, 1), (1, 1), (1, -1), (-1, -1)]]
        for k, n in enumerate([FRONT, EAST, (0, 0, -1), (-1, 0, 0)]):
            a = (k+1) % 4
            self.face([v[k], v[a], v[a+4], v[k+4]], tile, n)
        self.face(v[4:], tile, UP)
        self.face(v[:4], tile, (0, -1, 0))

    def panel(self, x, y, z, w, h, tile):
        self.face([(x + (u-.5)*w, y + v*h, z) for u, v in UV], tile, FRONT)

    def stroke(self, a, b, breadth, tile):
        x, y, z = a
        u, v, _ = b
        s = breadth / (2*hypot(u-x, v-y))
        dx, dy = (y-v)*s, (u-x)*s
        self.face([(x-dx,y-dy,z), (u-dx,v-dy,z), (u+dx,v+dy,z), (x+dx,y+dy,z)], tile, FRONT)

    def finish(self, textures):
        mesh = bpy.data.meshes.new(self.label)
        mesh.from_pydata(list(self.points), [], self.polygons)
        mesh.update()
        uv = mesh.uv_layers.new(name='Atlas')
        assert len(uv.data) == len(self.uv)
        uv.data.foreach_set('uv', np.asarray(self.uv, dtype=np.float32).ravel())
        mat = bpy.data.materials.new(self.label)
        mat.use_nodes = True
        mat.use_backface_culling = True
        tree = mat.node_tree
        shader = tree.nodes.get('Principled BSDF')
        shader.inputs['Roughness'].default_value = self.rough
        shader.inputs['Metallic'].default_value = self.metal
        for name, img in zip(['Base Color', 'Emission Color'] if self.lit else ['Base Color'], textures):
            node = tree.nodes.new('ShaderNodeTexImage')
            node.image = img
            tree.links.new(node.outputs['Color'], shader.inputs[name])
        if self.lit:
            shader.inputs['Emission Strength'].default_value = 1
        mesh.materials.append(mat)
        obj = bpy.data.objects.new(self.label, mesh)
        bpy.context.collection.objects.link(obj)


shell = Batch('Structure', .72, .08, False)
metal = Batch('Alloy', .37, .61, False)
stone = Batch('DressedGranite', .84, .02, True)
glass = Batch('CurtainWall', .09, .55, True)
lamps = Batch('ClockAndUplights', .46, .28, True)
LIB = -4.8


def text(label, x, y, z, w, h):
    curve = bpy.data.curves.new('Letters', 'FONT')
    curve.font = bpy.data.fonts.load('/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc')
    curve.body, curve.space_character, curve.resolution_u = label, 1.23, 2
    obj = bpy.data.objects.new('letters', curve)
    bpy.context.collection.objects.link(obj)
    temp = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = temp.to_mesh()
    xs, ys = zip(*[(v.co.x, v.co.y) for v in mesh.vertices])
    x0, y0, dx, dy = min(xs), min(ys), max(xs)-min(xs), max(ys)-min(ys)
    for face in mesh.polygons:
        lamps.face([(x + ((xs[i]-x0)/dx-.5)*w, y + ((ys[i]-y0)/dy-.5)*h, z)
                    for i in face.vertices], 'brass', FRONT)
    temp.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)


def clock():
    """Bronze bezel, dark dial, radial Roman numerals and a fixed pair of hands."""
    y, z = 17.75, 32.6
    def p(r, t, d):
        return LIB+r*sin(t), y+r*cos(t), z+d

    for i in range(48):
        a, b = i*pi/24, (i+1)*pi/24
        lamps.face([p(0, 0, .19), p(1.19, a, .19), p(1.19, b, .19)], 'clock', FRONT)
        for r, s, d, e, tile in [(1.16, 1.21, .19, .25, 'brass'), (1.21, 1.26, .25, .24, 'bronze'),
                                 (1.26, 1.28, .24, .08, 'brass'), (1.28, 1.28, .08, -.6, 'trim')]:
            lamps.face([p(r,a,d), p(r,b,d), p(s,b,e), p(s,a,e)], tile,
                       (sin(a), cos(a), 0) if r == s else FRONT)
    for i, roman in enumerate(['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI']):
        a = i*pi/6
        def mark(t, r):
            return LIB+r*sin(a)+t*cos(a), y+r*cos(a)-t*sin(a), z+.224
        for j, letter in enumerate(roman):
            cx = (j + .5 - len(roman)/2)*.125
            if letter == 'I':
                lamps.stroke(mark(cx,.86), mark(cx,1.12), .04, 'ivory')
            else:
                for sign in [-1, 1]:
                    lamps.stroke(mark(cx-(.045*sign if letter == 'X' else 0), .86),
                                 mark(cx+.045*sign, 1.12), .038, 'ivory')
    for t, length, width in [(-1.02, .64, .092), (1.05,.91,.059)]:
        lamps.stroke(p(-.18,t,.265), p(length,t,.265), width, 'ivory')
    lamps.block(LIB, y-.07, z+.282, .14, .14, .045, 'brass')


def library_bay(a, b, seed):
    """Bays follow both straight wings and the rounded corners, including returns."""
    x, z = a
    dx, dz = b[0]-x, b[1]-z
    length = hypot(dx, dz)
    nx, nz = -dz/length, dx/length
    out = (nx, 0, nz)

    def at(t, y, depth):
        return x+dx*t+nx*depth, y, z+dz*t+nz*depth

    def layer(batch, l, r, low, high, depth, key):
        # Both outer edges share the centreline of the same wall washer.
        uv = [(1-u,v) for u,v in UV] if key == 'pilaster' and l > .5 else UV
        batch.face([at(l,low,depth), at(r,low,depth), at(r,high,depth), at(l,high,depth)], key, out, uv)

    layer(shell, 0, 1, -6, 17.45, -.08, 'recess')
    layer(stone, 0, 1, -6, .14, .03, 'joint')
    for l, r in [(0,.32),(.68,1)]:
        layer(stone, l, r, .14, 3.31, .04, 'base')
    for l, r in [(0,.277),(.723,1)]:
        layer(stone, l, r, 3.28, 15.6, .092, 'pilaster')
    for u, v, batch, lo, hi, d in [(.32, .68, stone, .14, 3.31, .04), (.277,.723, stone, 3.28,15.6,.092)]:
        for t, side in [(u, 1), (v,-1)]:
            batch.face([at(t,lo,-.069),at(t,lo,d),at(t,hi,d),at(t,hi,-.069)], 'joint', (dx*side,0,dz*side))
    for k, y in enumerate([.43, 4, 8.11, 12.21]):
        l = .32 if k == 0 else .28
        height = 2.04 if k == 0 else 2.76
        layer(glass, l, 1-l, y, y+height, -.045, 'sash'+str((k*7 + seed*11) % 6))
        layer(metal, .48, .52, y, y+height, -.006, 'trim')
        layer(metal, l, 1-l, y+height*.66, y+height*.66+.056, -.01, 'frame')
        layer(stone,l,1-l,y-.18,y,-.012,'cap')
        layer(stone,l,1-l,y+height, y+height+(.77 if k == 0 else .6 if k == 3 else 1.2), -.02,'lintel')
    for k, (low, high, depth, key) in enumerate([(3.23,3.49,.17,'cap'),(15.48,15.72,.24,'cap'),
                                               (15.73,15.91,.16,'joint'),(15.91,17.54,.11,'tower'),(17.54,17.65,.2,'cap')]):
        layer(stone, 0, 1, low, high, depth, key)
        if k in [0,1,4]:
            stone.face([at(0, low, -.11), at(1, low, -.11), at(1, low, depth), at(0, low, depth)], 'joint', (0,-1,0))
            stone.face([at(0, high, -.11), at(1, high, -.11), at(1, high, depth), at(0, high, depth)], key, UP)


def yard_bay(a, b, seed):
    x, z = a
    dx, dz = b[0]-x, b[1]-z
    length = hypot(dx, dz)
    out = (-dz/length, 0, dx/length)

    def layer(batch, l, r, low, high, depth, key):
        batch.face([(x+dx*t+out[0]*depth, y, z+dz*t+out[2]*depth)
                    for t, y in [(l,low),(r,low),(r,high),(l,high)]], key, out)

    layer(stone, 0, 1, -6, 17.65, 0, 'dressed')
    for k, y in enumerate([.9, 4.3, 8.4, 12.5]):
        layer(glass, .27, .73, y, y+2.3, .04, 'sash'+str((k*7+seed*11) % 6))


def library():
    # 7 window bays on each side of the civic entrance, then chamfered corners.
    z = 30.65
    for i in range(21):
        if i < 7 or i >= 14:
            x = LIB + (i-10.5)*2.39
            library_bay((x, z), (x+2.39,z), i)
    # The rounded west corner and wing, and the wing that runs off to the north east.
    street = [(-43.6,-9.4),(-43.6,18.4),(-42.6,22.4),(-40.1,26),(-36.8,28.7),(-33.4,30.2),(-29.895,z)]
    square = [(20.295,z),(22.7,z),(36,16.6),(24.4,6.6)]
    # Plain walls round the yard behind.
    yard = [(24.4,6.6),(17.5,14.6),(9,14.6),(9,9),(-15.8,9),(-15.8,15.4),(-23.5,14.6),(-28,10.6),(-28,-9.4),(-43.6,-9.4)]
    seed = 22
    for path, detailed in [(street, True), (square, True), (yard, False)]:
        for a, b in zip(path, path[1:]):
            n = max(1, round(hypot(b[0]-a[0], b[1]-a[1])/(2.39 if detailed else 3.4)))
            for k in range(n):
                p, q = [tuple(u+(v-u)*t/n for u,v in zip(a,b)) for t in (k, k+1)]
                (library_bay if detailed else yard_bay)(p, q, seed)
                seed += 1
    outline = street[:-1] + [(-29.895,z)] + square[:-1] + yard[:-1]
    for tri in tessellate_polygon([[Vector((x,-z_,0)) for x,z_ in outline]]):
        shell.face([(outline[i][0],17.55,outline[i][1]) for i in tri], 'coping', UP)
    # Gardens and glazed stair heads on the flat roofs, seen from the towers around.
    for x, z_, w, d in [(-35.8,3.5,11,21),(-23.5,22.4,15.5,11),(12.7,22.4,12.5,11)]:
        shell.block(x,17.55,z_,w,.16,d,'garden')
    shell.face([(23.4,17.6,24.6),(32.2,17.6,16.4),(24.9,17.6,10),(18.7,17.6,17)],'garden',UP)
    for x, z_ in [(-20.5,18.2),(11.5,18.2)]:
        shell.block(x,17.6,z_,6.5,2.7,4.2,'solar')
    shell.block(LIB,-6,30.48,16.94,23.39,2.2,'lintel')
    # The projecting central bay retains its original window rhythm, no seasonal banner.
    for i in range(-3,4):
        x = LIB+i*2.38
        stone.block(x-.85,7.41,31.72,.71,8.58,.84,'pier')
        stone.block(x+.85,7.41,31.72,.71,8.58,.84,'pier')
        for j in range(2):
            y = 7.76+j*4.1
            glass.panel(x,y,31.66,1.04,3.15,'sash'+str((i+3+j)%6))
            stone.block(x,y+3.16,31.73,1.07,.94,.24,'lintel')
        stone.block(x,15.92,31.68,2.385,1.74,1.04,'dressed')
    stone.block(LIB,17.61,31.37,8.82,.98,1.78,'tower')
    stone.block(LIB,18.53,31.37,8.97,.18,1.86,'cap')
    # Copper hip roof and lantern above a square tower with a recessed clerestory.
    shell.block(LIB,17.54,24.1,8.56,5.04,9.1,'tower')
    stone.block(LIB,17.57,28.69,8.53,5.14,.36,'tower')
    for side in [-1,1]:
        stone.block(LIB+side*3.88,17.56,24.23,1.23,4.36,9.67,'tower')
        stone.block(LIB+side*3.88,21.7,24.23,1.32,.26,9.87,'cap')
        for i in range(5):
            glass.block(LIB+side*4.51,18.7,21.28+i*1.33,.09,1.78,.61,'sash3')
    for i in range(-2,3):
        glass.panel(LIB+i*.86,18.63,28.91,.59,1.87,'sash3')
    stone.block(LIB,20.53,28.96,4.73,.14,.19,'lintel')
    for base, height, span, key in [(22.55,.34,9.08,'lintel'),(22.87,.64,9.41,'dressed'),(23.51,.19,9.58,'cap')]:
        stone.block(LIB,base,24.17,span,height,span,key)
    for i in range(4):
        a = i*pi/2
        nx, nz = cos(a), sin(a)
        def roofpoint(u,t, lift=0):
            r = 4.8-4.2*t
            return LIB + r*(nx-u*nz), 23.68+1.64*t+lift, 24.17 + r*(nz+u*nx)
        lamps.face([roofpoint(-1,0),roofpoint(1,0),roofpoint(1,1),roofpoint(-1,1)],'patina',(nx,1,nz))
        for k in range(-6,7):
            metal.face([roofpoint(k/6-.01,.012,.03),roofpoint(k/6+.01,.012,.03),
                        roofpoint(k/6,1,.04)], 'trim', (nx,1,nz))
    metal.block(LIB,25.27,24.17,1.28,.36,1.28,'trim')
    lamps.block(LIB,25.63,24.17,.66,.93,.66,'patina')
    metal.block(LIB,26.56,24.17,.92,.21,.92,'trim')
    metal.block(LIB,26.77,24.17,.23,.75,.23,'trim')
    clock()
    doorway()


def doorway():
    for side in [-1,1]:
        x = LIB+side*6.29
        stone.block(x,-6,31.66,4.14,13.58,1.35,'dressed')
        for offset in [-.68,.68]:
            for y, h in [(.85,1.92),(3.49,2.86)]:
                glass.panel(x+offset,y,32.38,.65,h,'sash4')
                stone.block(x+offset,y-.11,32.4,.91,.16,.28,'cap')
        stone.block(LIB+side*3.7,0,31.79,1.42,5.69,1.36,'dressed')
        for i in range(4):
            stone.block(LIB+side*(3.09+i*.21),.28,32.51-i*.073,.16,4.19+i*.2,.21,'cap')
    stone.block(LIB,5.11,31.76,9.4,2.31,1.26,'dressed')
    for i in range(4):
        stone.block(LIB,4.42+i*.195,32.5-i*.073,6.32+i*.41,.17,.27,'cap')
    stone.block(LIB,7.33,31.76,16.97,.23,1.94,'cap')
    for i in range(22):
        stone.block(LIB+(i-10.5)*.38,7.07,32.51,.23,.27,.32,'cap')
    lamps.panel(LIB,5.59,32.466,6.22,1.14,'plaque')
    text('서울도서관', LIB,6.17,32.49,4.12,.69)
    for i in range(-1,2):
        x = LIB+i*2.00
        lamps.block(x,.48,31.83,1.98,3.96,.49,'bronze')
        for j in [-1,1]:
            glass.panel(x+j*.44,1.03,32.091,.72,2.44,'sideDoor' if i else 'door')
            lamps.block(x+j*.125,1.69,32.16,.071,.64,.087,'brass')
        glass.panel(x,3.67,32.097,1.61,.63,'overdoor')
    for i in range(5):
        stone.block(LIB,.465-i*.13,32.28+i*.359,8.86+i*.14,.155,.431,'dressed')
    for side in [-1,1]:
        stone.block(LIB+side*4.61,0,32.92,.49,.77,1.72,'dressed')
        lamps.block(LIB+side*4.61,.77,33.33,.28,.11,.29,'amber')


# Front description, (height, forward offset, depth of the lateral wave).
# Closely spaced rows describe the curled lip at the top of the facade.
PROFILE = [(0, 1.5, .82), (3.8, 1.5, .84), (7.6, 1.65, .98), (11.4, 1.82, 1.03),
           (15.2, 2.08, 1.26), (19, 2.38, 1.45), (22.8, 2.91, 1.64),
           (26.6, 3.56, 1.88), (30.4, 4.48, 2.28), (34.2, 5.88, 2.46),
           (38, 7.59, 2.58), (41.8, 9.5, 2.78), (45.6, 11.73, 2.84),
           (49.4, 13.79, 2.76), (52.8, 15.61, 2.61), (55.78, 16.75, 2.29),
           (57.2,17.09,2.14), (58.38,17.14,2.05), (59.47,16.87,1.93),
           (60.5,16.23,1.75), (61.36,15.26,1.53), (62.03,13.84,1.41), (62.38,12.31,1.28)]
COLS, DEPTH = 34, 13
REAR = -30.89


def crest(i, j):
    t = i/COLS
    y, z, wave = PROFILE[j]
    inset = .65 + 2.2*max(0, 1-y/43)
    return Vector((-36.2+inset+(73.8-2*inset)*t,
                   y+max(0,y-27)*.031*sin(pi*t*1.07),
                   z + wave*cos(pi*(1.32*t+.29)) + .83*sin(pi*t*2)))


def bay_corners(i, j):
    return crest(i,j), crest(i+1,j), crest(i+1,j+1), crest(i,j+1)


def curtain():
    shell.block(0,-6,-14.94,74.2,6.07,32.32,'base')
    shell.block(0,.04,-15.97,65.71,53.98,29,'recess')
    shell.block(0,53.9,-10.35,65.71,7.87,38.78,'recess')
    # Adjacent workspaces share a row of ceiling lights. Offset the
    # clusters between floors so they never form a checkerboard.
    lights = np.random.default_rng(2012)
    rows = len(PROFILE)-1
    open_floor = lights.uniform(.19,.53,rows)
    def block_lights(cols):
        windows = np.zeros((rows,cols),dtype=int)
        for j in range(15):
            i = 0
            while i < cols:
                width = lights.integers(1,5)
                active = lights.random() < open_floor[j]
                cool = lights.random() < .67
                windows[j,i:i+width] = (2 if cool else 3) if active else lights.integers(0,2)
                i += width
        return windows
    def facade(code, col, row):
        # Two subdued tints per dark / reflected bay, cool or amber for
        # working offices. One code covers the glass on both return walls.
        alternate = (col//3+row)%2
        return 'office'+str((alternate, 3+2*alternate, 2, 4)[code])

    front = block_lights(COLS)
    for j in range(len(PROFILE)-1):
        for i in range(COLS):
            corners = bay_corners(i,j)
            a,b,c,d = corners
            n = (b-a).cross(d-a).normalized()
            if j < 15:
                # A shallow centre fold changes the view reflected by each triangle.
                middle = (a+b+c+d)/4 - n*(.059 + .023*((i+j) % 3))
                # The rolled upper floors face down. The lower bays see the bright plaza.
                tone = round(2.6 - .23*j + .65*sin(i*.37+j*.19) + .3*cos(i*.86))
                code = ('wave'+str(4*max(0,min(3,tone)) + front[j,i])
                        if j < 13 else 'brow'+str(j-13))
                for k in range(4):
                    nxt = (k+1)%4
                    glass.face([corners[k],corners[nxt],middle], code, n, [UV[k],UV[nxt],(.5,.5)])
            else:
                glass.face(corners,'rim'+str(min(1,(j-15)//4)),n)
            # Raised mullions cross the fold continuously. Night cove follows the brow.
            # Vertical fins stand 20 cm proud, the transoms sit just off the glass.
            side = (b-a).normalized()
            fa, fd, w = a+n*.20, d+n*.20, side*.075
            metal.face([fa, fa+w, fd+w, fd], 'aluminium', n)
            metal.face([a, fa, fd, d], 'steel', -side)
            metal.face([a+w, fa+w, fd+w, d+w], 'steel', side)
            metal.face([a+n*.059,b+n*.059,b+(c-b)*.026+n*.059,a+(d-a)*.026+n*.059],'aluminium',n)
            if j in (15,19):
                lamps.face([a+n*.071,b+n*.071,b+(c-b)*.096+n*.071,a+(d-a)*.096+n*.071], 'ice', n)
    for side in [-1,1]:
        lights_side = block_lights(DEPTH)
        col = 0 if side < 0 else COLS
        def edge(j, q):
            x,y,z = crest(col,j)
            return Vector((x + side*.58*sin(pi*q)*max(0,1-y/62),y,z + q*(REAR-z)))
        for j in range(len(PROFILE)-1):
            for i in range(DEPTH):
                u,v = i/DEPTH, (i+1)/DEPTH
                pts = [edge(j,u), edge(j,v), edge(j+1,v), edge(j+1,u)]
                code = facade(lights_side[j,i],i,j) if j<15 else 'rim1'
                glass.face(pts, code, (side,0,0))
                if j < 15:
                    shift = Vector((side*.11, 0, 0))
                    metal.face([pts[0]+shift,pts[0]+(pts[1]-pts[0])*.052+shift,
                                pts[3]+(pts[2]-pts[3])*.052+shift,pts[3]+shift], 'aluminium', (side,0,0))
                if j in (1,5,9,13,15):
                    shift = Vector((side*.07,0,0))
                    metal.face([pts[0]+shift,pts[1]+shift,pts[1]+shift+Vector((0,.18,0)),
                                pts[0]+shift+Vector((0,.18,0))], 'aluminium', (side,0,0))
    back = block_lights(COLS)
    for j in range(len(PROFILE)-1):
        for i in range(COLS):
            pts = [(v.x,v.y,REAR) for v in bay_corners(i,j)]
            code = facade(back[j,i],i,j) if j<15 else 'rim0'
            glass.face(pts,code,(0,0,-1))
    top = len(PROFILE)-1
    for i in range(COLS):
        a,b = crest(i,top),crest(i+1,top)
        metal.face([a,b,(b.x,b.y,REAR),(a.x,a.y,REAR)], 'roof', UP)
    # Blue cells cover the front half. Three long plant decks with raised rims stand
    # behind them, each open in the middle over fans and more cells.
    for i, x in enumerate([-23.6, .7, 25]):
        metal.block(x,62,3.2,22.6,1.66,16.6,'solar')
        for off in (-10.2, 10.2):
            metal.block(x+off,62,-15.6,1.7,3.3,24.5,'aluminium')
        metal.block(x,62,-27.2,20,3.3,1.6,'aluminium')
        metal.block(x,62,-3.9,20,2.4,1.4,'aluminium')
        metal.block(x+4.4,62,-15.4,9.4,1.7,20.6,'solar')
        for k in range(3):
            shell.block(x-5.1,62,-22.6+k*7,7.6,2+.35*(k%2),5.2,'vents')
    metal.block(.7,65.2,-27.2,.18,2.75,.18,'trim')
    # Exposed east lobby, facing the plaza.
    shell.block(30.14,-.13,.38,12.58,5.98,2.39,'recess')
    for i in range(6):
        glass.panel(25.17+i*1.97,.1,1.71,1.85,4.88,'lobby')
        metal.block(24.2+i*1.97,.1,1.81,.079,5.35,.21,'aluminium')
    metal.block(30.14,5.38,2.8,12.86,.29,4.51,'steel')
    lamps.block(30.14,5.26,4.95,12.43,.116,.116,'ice')


def export():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with TemporaryDirectory(dir=OUT.parent) as temp:
        path = Path(temp)
        textures = maps(path)
        global PLACE
        library()
        PLACE = place_hall
        curtain()
        for group in [shell, metal, stone, glass, lamps]:
            group.finish(textures)
        raw = path / 'hall.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True,
                                  export_animations=False, export_cameras=False, export_lights=False,
                                  export_image_format='JPEG', export_image_quality=86)
        packed = path / 'packed.glb'
        subprocess.run([ROOT/'node_modules/.bin/gltfpack', '-i', raw, '-o', packed,
                        '-km', '-vp', '16', '-vt', '14', '-vn', '8'], check=True)
        public_id = OUT.relative_to(ROOT/'public').as_posix()
        subprocess.run(['node','scripts/watermark-assets.mjs','--file',packed,'--id',public_id],
                       cwd=ROOT, check=True)
        packed.replace(OUT)


if __name__ == '__main__':
    export()
