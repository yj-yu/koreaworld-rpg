"""One-material landmark models: a painted atlas (colour, normal, roughness, night light)
and a mesh builder with explicit corner normals and vertex shade.

Coordinates are metres in the game's axes: x east, y up, z south, origin on the landmark.
Everything drawn here is procedural. No photograph is sampled or traced.
The night light lives in the emissive map of the same material, so a whole landmark
costs one draw in the main pass and one in the shadow pass.
"""
import math
import subprocess
from pathlib import Path
from tempfile import TemporaryDirectory

import bpy
import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[2]


def rgb(code):
    return np.array([int(code[i:i+2], 16) / 255 for i in (1, 3, 5)], np.float32)


def noise(rng, h, w, cell, octaves=4, stretch=(1, 1)):
    """Smooth value noise in 0..1. cell is the largest blob in pixels, stretch is (y, x)."""
    out, amp, total = np.zeros((h, w), np.float32), 1., 0.
    for k in range(octaves):
        a = max(2, int(h / (cell * stretch[0]) * 2**k) + 2)
        b = max(2, int(w / (cell * stretch[1]) * 2**k) + 2)
        a, b = min(a, h), min(b, w)
        grid = Image.fromarray(rng.random((a, b)).astype(np.float32))
        out += amp * np.asarray(grid.resize((w, h), Image.Resampling.BICUBIC))
        total += amp
        amp *= .55
    return np.clip(out / total, 0, 1)


class Region:
    """A rectangle of the atlas. Row 0 is the top. px and py are pixels per metre."""

    def __init__(self, atlas, x, y, w, h, metres):
        self.box, self.size = (x, y, w, h), metres
        self.w, self.h = w, h
        self.px, self.py = w / metres[0], h / metres[1]
        cut = (slice(y, y+h), slice(x, x+w))
        self.color, self.height = atlas.color[cut], atlas.height[cut]
        self.rough, self.metal, self.glow = atlas.rough[cut], atlas.metal[cut], atlas.glow[cut]
        # Metres from the left and from the bottom at every pixel.
        self.X = np.tile((np.arange(w)+.5) / self.px, (h, 1)).astype(np.float32)
        self.Y = np.tile((metres[1] - (np.arange(h)+.5) / self.py)[:, None], (1, w)).astype(np.float32)

    def fill(self, color, rough=.8, metal=0.):
        self.color[:] = rgb(color) if isinstance(color, str) else color
        self.rough[:], self.metal[:] = rough, metal
        return self

    def rect(self, x0, y0, x1, y1):
        """Pixels of a rectangle in metres, measured from the lower left corner."""
        a, b = round(x0*self.px), round(x1*self.px)
        c, d = round((self.size[1]-y1)*self.py), round((self.size[1]-y0)*self.py)
        return (slice(max(c, 0), max(d, c+1, 0)), slice(max(a, 0), max(b, a+1, 0)))

    def paint(self, x0, y0, x1, y1, color=None, height=None, rough=None, metal=None, glow=None):
        cut = self.rect(x0, y0, x1, y1)
        if color is not None:
            self.color[cut] = rgb(color) if isinstance(color, str) else color
        for layer, value in ((self.height, height), (self.rough, rough), (self.metal, metal)):
            if value is not None:
                layer[cut] = value
        if glow is not None:
            self.glow[cut] = rgb(glow) if isinstance(glow, str) else glow

    def shade(self, factor):
        self.color *= np.asarray(factor)[..., None] if np.ndim(factor) == 2 else factor

    def light(self, amount, tint='#ffffff', albedo=1.):
        """Floodlight: the painted surface seen under a lamp of this strength."""
        base = self.color if albedo else 1.
        lit = np.clip(base, 0, 1)**2.2 * rgb(tint)**2.2 * np.asarray(amount)[..., None]
        self.glow[:] = np.clip(self.glow**2.2 + lit, 0, 1)**(1/2.2)


class Atlas:
    def __init__(self, width, height, gutter=6):
        self.W, self.H, self.gutter = width, height, gutter
        self.color = np.zeros((height, width, 3), np.float32)
        self.glow = np.zeros((height, width, 3), np.float32)
        self.height = np.zeros((height, width), np.float32)
        self.rough = np.full((height, width), .8, np.float32)
        self.metal = np.zeros((height, width), np.float32)
        self.regions = {}

    def region(self, name, x, y, w, h, metres):
        g = self.gutter
        assert x+w <= self.W and y+h <= self.H, name
        for other, r in self.regions.items():
            a, b, c, d = r.outer
            assert x >= a+c or a >= x+w or y >= b+d or b >= y+h, (name, other)
        r = Region(self, x+g, y+g, w-2*g, h-2*g, metres)
        r.outer = (x, y, w, h)
        self.regions[name] = r
        return r

    def normals(self):
        """Tangent space normals from the painted relief, in metres."""
        out = np.zeros((self.H, self.W, 3), np.float32)
        out[...] = (.5, .5, 1)
        for r in self.regions.values():
            x, y, w, h = r.box
            dy, dx = np.gradient(r.height)
            n = np.stack([-dx*r.px, dy*r.py, np.ones_like(dx)], -1)
            n /= np.linalg.norm(n, axis=-1, keepdims=True)
            out[y:y+h, x:x+w] = n*.5+.5
        return out

    def bleed(self, layer):
        """Repeat each edge into its gutter so distant mip levels keep the right colour."""
        g = self.gutter
        for r in self.regions.values():
            x, y, w, h = r.box
            layer[y-g:y, x:x+w] = layer[y:y+1, x:x+w]
            layer[y+h:y+h+g, x:x+w] = layer[y+h-1:y+h, x:x+w]
            layer[y-g:y+h+g, x-g:x] = layer[y-g:y+h+g, x:x+1]
            layer[y-g:y+h+g, x+w:x+w+g] = layer[y-g:y+h+g, x+w-1:x+w]
        return layer

    def save(self, folder, detail=2):
        """Colour and normals at full size. Roughness and night light can be smaller."""
        orm = np.stack([np.ones_like(self.rough), self.rough, self.metal], -1)
        small = (self.W//detail, self.H//detail)
        names = {}
        for name, data, size in [('color', self.color, (self.W, self.H)), ('normal', self.normals(), (self.W, self.H)),
                                 ('orm', orm, small), ('glow', self.glow, small)]:
            pixels = (np.clip(self.bleed(data.copy()), 0, 1)*255+.5).astype(np.uint8)
            im = Image.fromarray(pixels)
            if im.size != size:
                im = im.resize(size, Image.Resampling.BOX)
            names[name] = str(Path(folder)/(name+'.png'))
            im.save(names[name])
        return names


class Model:
    """Faces with a texture rectangle, corner normals and a vertex shade."""

    def __init__(self, atlas):
        self.atlas = atlas
        self.points, self.faces, self.uvs, self.normals, self.shades = [], [], [], [], []

    def uv(self, region, u, v):
        x, y, w, h = self.atlas.regions[region].box
        return (x+u*w)/self.atlas.W, 1-(y+(1-v)*h)/self.atlas.H

    def face(self, pts, region, uv=((0, 0), (1, 0), (1, 1), (0, 1)), normals=None, shade=1.):
        """Corners counter-clockwise seen from outside."""
        p = np.array(pts, float)
        n = np.cross(p[1]-p[0], p[2]-p[0])
        if np.linalg.norm(n) < 1e-9:
            n = np.cross(p[2]-p[0], p[3]-p[0]) if len(p) > 3 else n
        size = np.linalg.norm(n)
        if size < 1e-9:
            return
        start = len(self.points)
        self.points += [(x, -z, y) for x, y, z in p]
        self.faces.append(tuple(range(start, start+len(p))))
        self.uvs += [self.uv(region, *q) for q in uv[:len(p)]]
        normals = [n/size]*len(p) if normals is None else normals
        self.normals += [(x, -z, y) for x, y, z in normals]
        s = [shade]*len(p) if np.isscalar(shade) else shade
        self.shades += [(k, k, k, 1.) if np.isscalar(k) else (*k, 1.) for k in s]

    def wall(self, a, b, y0, y1, region, u=(0, 1), v=(0, 1), shade=1.):
        """Upright quad from a to b (x, z). Outside is on the right hand of a to b seen from above."""
        self.face([(a[0], y0, a[1]), (b[0], y0, b[1]), (b[0], y1, b[1]), (a[0], y1, a[1])], region,
                  [(u[0], v[0]), (u[1], v[0]), (u[1], v[1]), (u[0], v[1])], shade=shade)

    def flat(self, pts, y, region, uv=None, up=True, shade=1.):
        """Horizontal polygon. pts run counter-clockwise on a map with north up."""
        p = [(x, y, z) for x, z in pts]
        uv = list(uv or [(0, 0), (1, 0), (1, 1), (0, 1)])
        n = np.cross(np.subtract(p[1], p[0]), np.subtract(p[2], p[0]))
        if (n[1] > 0) != up:
            p, uv = p[::-1], uv[::-1]
            if not np.isscalar(shade):
                shade = shade[::-1]
        self.face(p, region, uv, shade=shade)

    def box(self, c, x, z, w, y0, y1, d, region, *, turn=None, u=(0, 1), v=(0, 1), top=True, bottom=False, sides='nesw', shade=1.):
        """Box centred on (x, z) in the frame c. region may be a dict per side."""
        def at(px, pz):
            return c(px, pz)
        X0, X1, Z0, Z1 = x-w/2, x+w/2, z-d/2, z+d/2
        rim = {'s': ((X0, Z1), (X1, Z1)), 'e': ((X1, Z1), (X1, Z0)), 'n': ((X1, Z0), (X0, Z0)), 'w': ((X0, Z0), (X0, Z1))}
        for s in sides:
            a, b = rim[s]
            self.wall(at(*a), at(*b), y0, y1, region, u, v, shade)
        ring = [at(X0, Z1), at(X1, Z1), at(X1, Z0), at(X0, Z0)]
        if top:
            self.flat(ring, y1, region, shade=shade)
        if bottom:
            self.flat(ring, y0, region, up=False, shade=shade)

    def lathe(self, cx, cz, rings, sides, region, *, u=(0, 1), repeat=1, vs=None, smooth=True, shade=1., start=0., arc=math.tau, flute=None):
        """Surface of revolution through (radius, height) rings, bottom to top."""
        if vs is None:
            ys = np.cumsum([0]+[math.dist(rings[i], rings[i+1]) for i in range(len(rings)-1)])
            vs = ys/ys[-1]
        shades = [shade]*len(rings) if np.isscalar(shade) else shade
        slope = []
        for i in range(len(rings)-1):
            (r0, y0), (r1, y1) = rings[i], rings[i+1]
            k = math.hypot(r1-r0, y1-y0) or 1
            slope.append(((y1-y0)/k, (r0-r1)/k))
        for i in range(sides):
            a, b = start+arc*i/sides, start+arc*(i+1)/sides
            f0, f1 = (i*repeat/sides) % 1, ((i+1)*repeat/sides) % 1 or 1
            if f1 < f0:
                f1 = 1
            u0, u1 = u[0]+(u[1]-u[0])*f0, u[0]+(u[1]-u[0])*f1
            for j in range(len(rings)-1):
                (r0, y0), (r1, y1) = rings[j], rings[j+1]
                nr, ny = slope[j]
                def p(t, r, y):
                    return cx+r*math.sin(t), y, cz+r*math.cos(t)
                def n(t):
                    t = t if smooth else (a+b)/2
                    return nr*math.sin(t), ny, nr*math.cos(t)
                self.face([p(a, r0, y0), p(b, r0, y0), p(b, r1, y1), p(a, r1, y1)], region,
                          [(u0, vs[j]), (u1, vs[j]), (u1, vs[j+1]), (u0, vs[j+1])],
                          [n(a), n(b), n(b), n(a)], [shades[j], shades[j], shades[j+1], shades[j+1]])

    def rod(self, a, b, radius, region, *, sides=4, u=(0, 1), v=(0, 1), end=None, shade=1.):
        """Open prism between two points for bars and masts."""
        a, b = np.array(a, float), np.array(b, float)
        t = (b-a)/np.linalg.norm(b-a)
        s = np.cross(t, (0, 1, 0) if abs(t[1]) < .9 else (1, 0, 0))
        s /= np.linalg.norm(s)
        w = np.cross(t, s)
        end = radius if end is None else end
        ring = [(s*math.cos(k), w*math.sin(k)) for k in (math.pi/4+math.tau*i/sides for i in range(sides))]
        for i in range(sides):
            p, q = sum(ring[i]), sum(ring[(i+1) % sides])
            pts = [a+q*radius, a+p*radius, b+p*end, b+q*end]
            out = p+q
            if np.dot(np.cross(pts[1]-pts[0], pts[2]-pts[0]), out) < 0:
                pts = [pts[1], pts[0], pts[3], pts[2]]
            self.face(pts, region, [(u[0], v[0]), (u[1], v[0]), (u[1], v[1]), (u[0], v[1])],
                      [out/np.linalg.norm(out)]*4 if sides < 5 else None, shade)

    @property
    def triangles(self):
        return sum(len(f)-2 for f in self.faces)


def export(model, out, name, *, detail=2, quality=88, normal_strength=1.):
    """Write one mesh with one material, then quantize with the repository's gltfpack."""
    bpy.ops.wm.read_factory_settings(use_empty=True)
    with TemporaryDirectory() as tmp:
        maps = {k: bpy.data.images.load(p) for k, p in model.atlas.save(tmp, detail).items()}
        for k in ('normal', 'orm'):
            maps[k].colorspace_settings.name = 'Non-Color'
        mesh = bpy.data.meshes.new(name)
        mesh.from_pydata(model.points, [], model.faces)
        mesh.uv_layers.new(name='UVMap').data.foreach_set('uv', np.array(model.uvs, np.float32).ravel())
        shade = mesh.color_attributes.new('Shade', 'BYTE_COLOR', 'CORNER')
        shade.data.foreach_set('color', np.array(model.shades, np.float32).ravel())
        mesh.color_attributes.active_color = shade
        mesh.color_attributes.render_color_index = 0
        mesh.polygons.foreach_set('use_smooth', [True]*len(model.faces))
        mesh.update()
        mesh.normals_split_custom_set([tuple(n) for n in model.normals])

        mat = bpy.data.materials.new(name)
        mat.use_nodes = True
        mat.use_backface_culling = True
        # The landmark manager turns shadows off for lit materials unless told otherwise.
        mat['receiveShadow'] = True
        tree = mat.node_tree
        bsdf = tree.nodes.get('Principled BSDF')

        def node(kind, **values):
            n = tree.nodes.new(kind)
            for k, v in values.items():
                setattr(n, k, v)
            return n
        color, orm, normal, glow = [node('ShaderNodeTexImage', image=maps[k]) for k in ('color', 'orm', 'normal', 'glow')]
        tint = node('ShaderNodeVertexColor', layer_name='Shade')
        mix = node('ShaderNodeMix', data_type='RGBA', blend_type='MULTIPLY')
        mix.inputs[0].default_value = 1.
        tree.links.new(color.outputs[0], mix.inputs[6])
        tree.links.new(tint.outputs[0], mix.inputs[7])
        tree.links.new(mix.outputs[2], bsdf.inputs['Base Color'])
        split = node('ShaderNodeSeparateColor')
        tree.links.new(orm.outputs[0], split.inputs[0])
        tree.links.new(split.outputs[1], bsdf.inputs['Roughness'])
        tree.links.new(split.outputs[2], bsdf.inputs['Metallic'])
        relief = node('ShaderNodeNormalMap')
        relief.inputs[0].default_value = normal_strength
        tree.links.new(normal.outputs[0], relief.inputs[1])
        tree.links.new(relief.outputs[0], bsdf.inputs['Normal'])
        tree.links.new(glow.outputs[0], bsdf.inputs['Emission Color'])
        bsdf.inputs['Emission Strength'].default_value = 1.
        mesh.materials.append(mat)
        bpy.context.scene.collection.objects.link(bpy.data.objects.new(name, mesh))
        raw = Path(tmp)/'raw.glb'
        bpy.ops.export_scene.gltf(filepath=str(raw), export_format='GLB', export_yup=True, export_extras=True,
                                  export_vertex_color='MATERIAL', export_image_format='JPEG', export_image_quality=quality,
                                  export_animations=False, export_cameras=False, export_lights=False)
        out.parent.mkdir(parents=True, exist_ok=True)
        # npm's extensionless launcher is a shell script on Windows too.
        subprocess.run(['node', str(ROOT/'node_modules/gltfpack/cli.js'), '-i', str(raw), '-o', str(out),
                        '-km', '-kn', '-ke', '-vp', '16', '-vt', '14', '-vn', '8'], check=True)
    print(name, model.triangles, 'triangles', round(out.stat().st_size/1024), 'KB')
