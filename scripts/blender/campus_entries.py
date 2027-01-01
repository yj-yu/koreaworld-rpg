"""Build walk-through campus entrances, in metres with +Z facing the street.

blender -b -t 1 --python-exit-code 1 -P scripts/blender/campus_entries.py -- entries.json

Then run node scripts/compress-heroes.mjs public/models/heroes/campus-entry-*.glb

Locations use OSM contributors (Geofabrik South Korea, 2026-12-14,
https://www.openstreetmap.org/copyright) and the game's existing K-Geo
footprints. 'osm' fields are node, way or relation IDs. 'reference' names
are Wikimedia Commons files used for visual comparison only. No image or
logo is embedded. Markers identify an approach without asserting gate form.
feet = [local x, local z, width, depth, local height of the ground]. Heights
come from the game's triangle-interpolated DEM. Every solid foot gets one
collision box. The open gaps and space below the eaves stay traversable.
"""
import json
import math
import sys
from pathlib import Path

import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from gen_hero_korea_univ_main import BucketBuilder

SITES = json.loads((HERE / 'campus_entries_sites.json').read_text())
PUBLIC = HERE.parents[1] / 'public'
FONT = '/usr/share/fonts/opentype/noto/NotoSansCJK-Bold.ttc'
SLATE, MORTAR, GRANITE = 0x353F47, 0x737677, 0xC6C5BC
TIMBER, JADE, VERMILION, GOLD = 0x663B30, 0x286764, 0x9B4530, 0xE3C385


def lettering(bucket, name, cx, cy, z, width, height, color, vertical=False):
    # Convert text at bake time. No font files, textures or runtime text objects.
    curve = bpy.data.curves.new('Inscription', 'FONT')
    curve.font = bpy.data.fonts.load(FONT, check_existing=True)
    curve.body = '\n'.join(name) if vertical else name
    curve.space_character = 1.24
    curve.space_line = .78 if vertical else 1
    curve.resolution_u = 3
    obj = bpy.data.objects.new('Inscription', curve)
    bpy.context.collection.objects.link(obj)
    bpy.context.view_layer.update()
    mesh = obj.to_mesh()
    mesh.calc_loop_triangles()
    pts = [(v.co.x, v.co.y) for v in mesh.vertices]
    left, right = min(x for x, y in pts), max(x for x, y in pts)
    bottom, top = min(y for x, y in pts), max(y for x, y in pts)
    scale = min(width / (right - left), height / (top - bottom))
    vertices = [(cx + scale * (x - (right + left) / 2),
                 cy + scale * (y - (top + bottom) / 2), z) for x, y in pts]
    for tri in mesh.loop_triangles:
        bucket.tri(*(vertices[i] for i in tri.vertices), color)
    obj.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)


def ring(x, y, z, w, d):
    return [(x + sx*w/2, y, z + sz*d/2) for sx, sz in ((-1, 1), (1, 1), (1, -1), (-1, -1))]


def band(bucket, lower, upper, color):
    for i in range(len(lower)):
        bucket.quad(lower[i-1], lower[i], upper[i], upper[i-1], color)


def cap(bucket, rim, color):
    for i in range(1, len(rim)-1):
        bucket.tri(rim[0], rim[i], rim[i+1], color)


def giwa(body, trim, x, y, z, span, depth, rise, steps):
    """Swept eaves, concave tiled slopes and a raised ridge."""
    def edge(t, s):
        w = span - t*(depth-.2)
        d = depth - t*(depth-.2)
        h = y + rise*(.39*t + .61*t*t + abs(s)**3*(.26-.18*t))
        return w*s/2, h, d/2

    def section(t, drop=0):
        pts = []
        for side in (1, -1):
            for j in range(steps+1):
                u, v, r = edge(t, side*(2*j/steps-1))
                pts.append((x+u, v-drop, z+side*r))
        return pts

    rim = section(0)
    soffit = section(0, rise*.115)
    band(trim, soffit, rim, 0x272F38)
    for j in range(steps):
        body.quad(soffit[j], soffit[-j-1], soffit[-j-2], soffit[j+1],
                  JADE if span > 5 else 0x423832, .78)
    for t in (.26, .52, .76, 1):
        nxt = section(t)
        band(body, rim, nxt, SLATE)
        rim = nxt
    for j in range(steps):
        trim.quad(rim[j], rim[j+1], rim[-j-2], rim[-j-1], 0x47515A)
    # Cap tiles catch the light along the curves; the undersides are closed.
    for side in (1, -1):
        for i in range(steps+1):
            s = i*2/steps-1
            u, v, r = edge(0, s)
            w = min(.12, span/steps*.38)
            trim.slim_box(x+u, v-rise*.10, z+side*(r+.018), w,
                          rise*.12, .09, 0x69747A, cap_bot=True)
            if span > 5:
                body.slim_box(x+u, v-.35, z+side*(r-.35), .145, .2, .82,
                              VERMILION if i % 2 else JADE, cap_bot=True)
                trim.slim_box(x+u, v-.295, z+side*(r+.08), .084, .084,
                              .04, GOLD, cap_bot=True)
            last = None
            for t in (0, .26, .52, .76, 1):
                u, v, r = edge(t, s)
                p = [(x+u+side*k*w, v+h*w, z+side*r)
                     for k, h in ((-.55, -.04), (0, .55), (.55, -.04))]
                if last:
                    for a in (0, 1):
                        trim.quad(last[a], last[a+1], p[a+1], p[a], 0x535F67)
                last = p


def timber(site, body, trim, light):
    for x, z, w, d, ground in site['feet']:
        body.slim_box(x, ground-.65, z, w, .89, d, GRANITE)
        def shaft(y, radius):
            return [(x+radius*math.sin(i*math.pi/6), y, z+radius*math.cos(i*math.pi/6))
                    for i in range(12)]
        band(body, shaft(ground+.24, .42), shaft(4.66, .345), TIMBER)
        for y, width, color in [(4.22, .78, VERMILION), (4.36, .9, JADE),
                                (4.5, 1.14, GOLD), (4.64, 1.36, JADE), (5.3, 1.58, TIMBER)]:
            body.slim_box(x, y, z, width, .15, width, color, cap_bot=True)
        body.slim_box(x, 5.1, 0, .44, .58, 7.15, JADE, cap_bot=True)
        for s in [-1, 1]:
            trim.slim_box(x, 5.17, s*3.59, .36, .43, .08, VERMILION)
            trim.slim_box(x, 5.25, s*3.64, .23, .26, .04, GOLD)
    for side in (-1, 1):
        body.slim_box(0, 4.74, side*2, 21.1, .68, .83, JADE, cap_bot=True)
        for level in (4.81, 5.22):
            trim.slim_box(0, level, side*2.43, 21.1, .052, .08, GOLD)
        body.slim_box(0, 5.43, side*2.1, 22.5, .27, 1.14, VERMILION, cap_bot=True)
        for j in range(-10, 11):
            body.slim_box(j, 5.54, side*2.54, .26, .29, 1.22, JADE, cap_bot=True)
            trim.slim_box(j, 5.61, side*3.17, .19, .13, .05, GOLD)
        for x in (-6.3, 0, 6.3):
            light.slim_box(x, 4.69, side*2, .84, .055, .2, 0xF0E3CF, cap_bot=True)
        # Folded lattice doors hug the columns rather than blocking the bays.
        for x in (-9, -3.6, 3.6, 9):
            body.slim_box(x, .26, side*.89, .21, 4.22, 1.75, 0x472C29)
            for j in range(9):
                trim.slim_box(x, .41+j*.477, side*.9, .29, .065, 1.77, TIMBER)
    trim.slim_box(0, 4.07, 2.64, 6.14, 1.5, .3, GOLD, cap_bot=True)
    body.slim_box(0, 4.13, 2.79, 6.02, 1.38, .115, 0x56271F)
    lettering(light, site['name'], 0, 4.82, 2.86, 5.34, .97, GOLD)
    giwa(body, trim, 0, 5.74, 0, 25.8, 8.1, 2.16, 52)
    return [4.72] * len(site['feet'])


def tile(site, body, trim, light):
    for x, z, width, depth, y in site['feet']:
        body.slim_box(x, y-.72, z, width, 1, depth, SLATE)
        body.slim_box(x, y+.24, z, 1.26, 3.55, 1.26, MORTAR)
        for i in range(14):
            body.slim_box(x, y+.27+i*.25, z, 1.31, .224, 1.31, 0x746E6E, .83+i%3*.07)
            for sx in (-1, 1):
                body.slim_box(x+sx*.58, y+.27+i*.25, z, .155, .224, 1.33, GRANITE)
        body.slim_box(x, y+3.72, z, 1.58, .21, 1.58, TIMBER, cap_bot=True)
        trim.slim_box(x, y+.47, z+.67, .55, 2.97, .09, 0x302E2C)
        lettering(trim, site['name'], x, y+1.97, z+.735, .4, 2.66, GOLD, True)
        light.slim_box(x, y+3.44, z+.72, .57, .18, .2, 0xF8E8C7, cap_bot=True)
        giwa(body, trim, x, y+3.925, z, 2.32, 1.95, .8, 10)
    return [y+3.9 for x, z, w, d, y in site['feet']]


def canopy(site, body, trim, light):
    # Localized supports follow the slope. The fascia stays continuous.
    def line(x):
        return (-8+.009*x*x, 4.37+.048*x-.002*x*x)

    def slab(x):
        z, h = line(x)
        return [(x, h, z-.48), (x, h, z+2.97),
                (x, h+.27, z+2.97), (x, h+.27, z-.48)]

    for j in range(42):
        x = (j-21)*.71
        a, b = slab(x), slab(x+.71)
        for k, tone in enumerate((0x9A9993, 0xE4DED0, 0xBDBDB4, MORTAR)):
            body.quad(a[k], b[k], b[(k+1)%4], a[(k+1)%4], tone)
        if not j:
            body.quad(*a, GRANITE)
        if j == 41:
            body.quad(*reversed(b), GRANITE)
        z, h = line(x)
        trim.slim_box(x, h-.08, z+1.26, .05, .14, 3.43, 0x65625C, cap_bot=True)
    for x, z, w, d, y in site['feet']:
        _, height = line(x)
        prev = ring(x, y-.75, z, w, d)
        for t in (0, .25, .5, .72, 1, 1.15):
            nxt = ring(x, y+t*(height-y), z+1.59*t*t, w*(1-.67*t), d*(1-.56*t))
            band(body, prev, nxt, 0xCAC5BA)
            prev = nxt
        cap(body, prev, GRANITE)
        light.slim_box(x, height-.09, z+2.58, .78, .08, .16, 0xEEE0C2, cap_bot=True)
    # Main pedestrian axis passes between the supports.
    x, z, _, _, y = site['feet'][-1]
    body.slim_box(x, y+.4, z+1.28, .53, 2.58, .66, SLATE, cap_bot=True)
    lettering(trim, site['name'], x, y+1.69, z+1.63, .38, 2.26, 0xECE5D7, True)
    return [line(x)[1] for x, z, w, d, y in site['feet']]


def arc(site, body, trim, light):
    # A low, curved stone frieze bridges a walk-through bay on each side.
    heights = []
    for x, z, w, d, y in site['feet']:
        s = math.copysign(1, x)
        if w < 1:
            body.slim_box(x, y-.75, z, w, 4.73-y, d, GRANITE)
            for h in (.3, 1.25, 2.2, 3.15):
                body.slim_box(x, h, z, w+.02, .035, d+.02, MORTAR)
            light.slim_box(x, 3.03, z+.49, .55, .16, .05, 0xE7DABA)
        else:
            body.slim_box(x, y-.75, z, w, 4.42-y, d*.77, 0xAAAFA9)
            for j in range(11):
                body.slim_box(x+(j-5)*.59, y+.13, z+.89,
                              .578, 3.28-y, .32, GRANITE, .92+(j%3)*.04)
            body.slim_box(x, y-.4, z+1.05, w, 1.09, .3, 0xB0B1A9)
            lettering(trim, site['name'], x, 2.02, z+1.07, 4.93, .62, 0x443E32)
            light.slim_box(x, 2.73, z+1.095, 4.8, .048, .11, 0xDDCDAD, cap_bot=True)
            for j in range(17):
                t = j/16
                body.slim_box(s*(7.23+.568*j), 3.27, -11+1.14*t*t,
                              .596, .72+.35*t*t, .98, GRANITE, .97+j%2*.04, cap_bot=True)
        heights.append(3.84)
    return heights


def stone(site, body, trim, light):
    x, z, w, d, y = site['feet'][0]

    def outline(rise, a, b, shift):
        return [(x+w*a*u+shift, y+rise, z+d*b*v)
                for u, v in ((-.39,.5), (.36,.5), (.49,.29), (.5,-.18),
                             (.38,-.4), (-.16,-.49), (-.43,-.37), (-.5,.21))]
    prev = outline(-.72, .88, .88, -.04)
    for step in [(.3,.92,.91,-.03), (.72,.99,.98,0), (1.56,1,1,0),
                 (2.16,.97,.96,.04), (2.44,.87,.73,.02), (2.67,.49,.39,-.2)]:
        nxt = outline(*step)
        band(body, prev, nxt, 0xA5A2A0)
        prev = nxt
    cap(body, prev, GRANITE)
    lettering(trim, site['name'], x, y+1.55, z+d*.51, 2.52, .4, 0x2A2929)
    lettering(trim, site['en'], x, y+1.11, z+d*.51, 2.42, .145, 0x3B3532)
    return [y+2.58]


def ashlar(site, body, trim, light):
    x, z, w, d, y = site['feet'][0]
    body.slim_box(x, y-.67, z, w-.1, 6.25, d-.1, 0x968C82)
    for i in range(8):
        for j in range(4):
            body.slim_box(x+w*(j-1.5)/4, y+.69*i, z, w/4-.018, .657, d,
                          0xD4CCC1, .96+(i+j)%4*.016)
    for h in (1.34, 3.42, 4.81, 5.52):
        body.slim_box(x, y+h, z, w+.12, .075, d+.08, 0x9E9387)
    body.slim_box(x, y+5.6, z, w+.28, .17, d+.24, GRANITE, cap_bot=True)
    lettering(trim, site['name'], x, y+3.81, z+d/2+.025, 4.1, .53, 0x372F2D)
    lettering(trim, '제1캠퍼스', x, y+3.08, z+d/2+.025, 2.03, .32, 0x403430)
    light.slim_box(x, y+4.79, z+d/2+.065, 3.88, .05, .08, 0xE3D3BB, cap_bot=True)
    return [y+5.77]


def marker(site, body, trim, light):
    """Minimal wayfinding stone where we know the entrance but lack a photo."""
    x, z, w, d, y = site['feet'][0]
    accent = int(site['accent'], 16)
    vertical = w <= 1
    h = 4 if vertical else 1.94
    body.slim_box(x, y-.72, z, w, 1.09, d, 0x77787A)
    body.slim_box(x, y+.37, z, w-.08, h-.37, d-.09, 0xC6C4BD)
    body.slim_box(x, y+h, z, w-.04, .096, d-.025, SLATE)
    trim.slim_box(x, y+.44, z+d/2-.043, w-.18, h-.51, .068, accent)
    lettering(light, site['name'], x, y+.2+h*.5, z+d/2+.009,
              w*.78, h*.73 if vertical else .49, 0xEEE9D8, vertical)
    return [y+h+.096]


BUILD = dict(timber=timber, canopy=canopy, tile=tile, arc=arc,
             stone=stone, ashlar=ashlar, marker=marker)


def manifest(site, glb, heights, objects):
    marker_only = site['shape'] == 'marker'
    label = ' 정문 안내석' if marker_only else ' 정문'
    english = ' Entrance Marker' if marker_only else ' Main Gate'
    coll = []
    for (x, z, w, d, _), h in zip(site['feet'], heights, strict=True):
        lo, hi = z-d/2, z+d/2
        if site['shape'] == 'timber':
            # Folded door panels span the gap between front and rear columns.
            if z < 0:
                continue
            lo = -hi
        elif site['shape'] == 'canopy' and x == site['feet'][-1][0]:
            hi = z+1.63
        coll.append([round(v, 3) for v in (x-w/2, x+w/2, lo, hi, h)])
    verts = [v.co for obj in objects for v in obj.data.vertices]
    h = math.ceil(max(p.z for p in verts)*10)/10
    radius = math.ceil(max(math.hypot(p.x, p.y) for p in verts))
    refs = ', '.join(site.get('reference', []))
    source = 'OSM contributors 2026-12-14 ' + ', '.join(site['osm'])
    source += (' / Commons ' + refs if refs else ' / location only, marker design estimated')
    if 'plan' in site:
        source += ' / ' + site['plan']
    return dict(id=glb.stem, name=site['name'] + label, en=site['en'] + english,
                gu=site['gu'], lat=round(37.5665-site['z']/110950, 8),
                lon=round(126.978+site['x']/88237.38064104556, 8),
                h=h, r=radius, glb=glb.relative_to(PUBLIC).as_posix(),
                ry=site['ry'], coll=coll, demY=site['dem'],
                approxDims=True, approxFacade=True, source=source)


def build(site):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    body = BucketBuilder('Campus_Masonry', .82, .02)
    trim = BucketBuilder('Campus_Trim', .51, .19)
    light = BucketBuilder('Night_Glow_Sign', .36, .08, (1, .8, .55), .81)
    heights = BUILD[site['shape']](site, body, trim, light)
    objects = [bucket.to_object() for bucket in (body, trim, light) if len(bucket.bm.faces)]
    glb = PUBLIC / 'models' / 'heroes' / ('campus-entry-' + site['id'] + '.glb')
    bpy.ops.export_scene.gltf(filepath=str(glb), export_format='GLB', export_yup=True,
                              export_apply=True, export_normals=True, export_attributes=True,
                              export_materials='EXPORT', export_texcoords=False,
                              export_tangents=False, export_lights=False, export_cameras=False,
                              export_animations=False)
    return manifest(site, glb, heights, objects)


if __name__ == '__main__':
    entries = [build(site) for site in SITES]
    if '--' in sys.argv:
        dest = Path(sys.argv[sys.argv.index('--')+1])
        dest.write_text(json.dumps(entries, ensure_ascii=False, indent=2) + '\n')
