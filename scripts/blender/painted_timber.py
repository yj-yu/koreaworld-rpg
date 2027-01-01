"""Small baked finishes for painted Korean timber buildings, Blender 4.3+.

Each swatch has a repeated border for mip filtering. All of the ornament is
constructed here, with no source images, fonts, or network access. The same
UVs work on wood, the portions caught by the evening light and the eaves.
"""
import math
import struct
import tempfile
import zlib
from pathlib import Path

import bpy
import numpy as np
from sky_hyperion import Surface

SIZE = 512
PADDING = 4
PLAIN = (480 / SIZE, 1 - 496 / SIZE)
PATCHES = {
    'tile': (0, 0, 256, 128),
    'soffit': (256, 0, 256, 128),
    'peony': (0, 128, 384, 80),
    'lattice': (384, 128, 128, 128),
    'edge': (0, 208, 192, 48),
    'lotus': (192, 208, 192, 48),
    'granite': (0, 256, 256, 128),
    'brick': (256, 256, 256, 128),
    'timber': (0, 384, 112, 128),
    'relief': (112, 384, 112, 128),
    'paving': (224, 384, 112, 128),
    'sand': (336, 384, 112, 128)
}


def pigment(code):
    return np.array([code >> 16, (code >> 8) & 255, code & 255], dtype=float)


def paint(name, width, height):
    # Pixel centres, in coordinates local to one panel. The high-frequency
    # portion of each finish recedes automatically through the GLB mip chain.
    v, u = np.mgrid[:height, :width]
    x, y = (u + .5) / width, (v + .5) / height
    rgb = np.empty((height, width, 3))
    tau = math.tau
    noise = np.random.default_rng(1899).integers(-3, 4, (height, width))

    def base(colour):
        rgb[:] = pigment(colour)

    def fill(mask, colour):
        rgb[mask] = pigment(colour)

    def shade(s):
        rgb[:] *= s[..., None]

    def flower(dx, dy, size, accents):
        r = np.hypot(dx, dy) / size
        petals = np.cos(8 * np.arctan2(dx, dy))
        for radius, lobes, colour in zip((.93, .83, .74, .55, .37, .24, .16),
                                         (.06, .06, .07, .10, .04, .0, .0), accents):
            fill(r < radius + lobes * petals, colour)

    if name == 'tile':
        # Convex rolls standing proud of concave pan tiles. Seams get closer
        # together towards the ridge of the roof.
        wave = np.cos((x * 7 - .5) * tau)
        roll = np.clip((wave + .44) * .72, 0, 1)
        joint = (y * 4 + y ** 2 + .27 * (wave < -.45)) % 1
        base(0x46494f)
        shade(.70 + .40 * roll + .32 * np.sin(x * tau * 7) * roll
              + .19 * (1 - roll) * wave ** 8 + .11 * (joint < .04)
              - .31 * (joint > .90) + noise * .021)
    elif name == 'soffit':
        stripe = (x * 7) % 1
        q = np.abs(stripe - .5)
        base(0x44372b)
        for limit, colour in ((.39, 0x151e1c), (.34, 0x286350), (.28, 0x3d8870),
                              (.245, 0x34695b), (.18, 0x1b534a)):
            fill(q < limit, colour)
        fill((q < .26) & (y < .3), 0x9b4035)
        fill((q < .28) & (np.abs(y - .29) < .024), 0xe9c68c)
        fill((q < .19) & (np.abs(y - .29) < .012), 0x3a6371)
        shade(.63 + .43 * y)
    elif name in ('peony', 'lotus'):
        base(0x27554a)
        q = np.abs(y - .5)
        for band, colour in ((.47, 0x893a2d), (.41, 0xe4ab69), (.385, 0x242e38),
                             (.35, 0x73a782), (.31, 0x285558)):
            fill(q < band, colour)
        count = 3 if name == 'peony' else 4
        dx = ((x * count) % 1 - .5) * width / count / height
        vine = np.sin(tau * x * count) * .18
        for sign in (-1, 1):
            fill((np.abs(y - .5 + sign * vine) < .042) & (q < .3), 0xb2c08f)
            fill((np.abs(y - .5 + sign * vine) < .021) & (q < .3), 0x468474)
        flower(dx, y - .5, .44, (0x29292c, 0xede1bd, 0x568c7c, 0xefba77,
                                   0x8f3930, 0xe5c889, 0x496f96))
        if name == 'peony':
            flower(np.abs(dx) - .67, y - .5, .26,
                   (0x1e2429, 0x6c997d, 0xe9b267, 0xb74b31, 0x622f28, 0xf8d68f, 0x30352f))
    elif name == 'edge':
        # Fired end tiles and small pendants.
        base(0x25282a)
        dx = ((x * 4) % 1 - .5) * width / (height * 4)
        flower(dx, y - .36, .39, (0x6c6662, 0x3b3938, 0x74716a, 0x534f4b,
                                   0x7b7974, 0x464648, 0x807b74))
        flower(np.abs(dx) - .57, y - .68, .45,
               (0x595656, 0x3a3837, 0x756f66, 0x544f47, 0x77726b, 0x545251, 0x837d71))
    elif name == 'relief':
        # Gray-green low relief with overlapping scales and a spiral.
        base(0x969082)
        dx, dy = x-.5, y-.5
        step = (np.arctan2(dy, dx)/tau + np.hypot(dx, dy)*4) % 1
        scales = ((x*6)+.35*np.cos(y*tau*5)) % 1
        shade(.92 + .13*np.sin(tau*step) + .07*np.cos(tau*scales)
              + noise*.02 + .15*(step < .22) - .11*(step > .87))
        for border, colour in ((.058, 0x5c574f), (.04, 0xa6a18f), (.017, 0x737366)):
            fill(np.minimum(x, 1-x) < border, colour)
    elif name == 'lattice':
        base(0x181f20)
        grid = np.minimum(np.abs(((x - y) * 6) % 1 - .5),
                          np.abs(((x + y) * 6) % 1 - .5))
        fill(grid < .149, 0x162c29)
        fill(grid < .103, 0x59856e)
        fill(grid < .045, 0x386350)
        edge = np.minimum(np.minimum(x, 1 - x), np.minimum(y, 1 - y))
        for q, col in ((.09, 0x658e75), (.075, 0x36684d), (.025, 0x824331)):
            fill(edge < q, col)
        shade(1 - .5 * (1 - y) ** 3)
    elif name == 'sand':
        base(0xc7b9a3)
        clouds = np.cos(3*tau*x+np.sin(6*tau*y)) * np.cos(2*tau*y+np.sin(2*tau*x))
        shade(.986 + .048*clouds + .012*noise)
    elif name in ('granite', 'brick', 'paving'):
        masonry = name == 'brick'
        base({'granite': 0xc5b9a8, 'brick': 0x695f59, 'paving': 0xa69d90}[name])
        w, h = {'granite': (3, 2), 'brick': (6, 7), 'paving': (3, 3)}[name]
        row = y * h
        col = x * w + (np.floor(row) % 2) * .5
        blocks = (np.floor(col) * 7 + np.floor(row) * 13) % 9
        distance = np.minimum(np.minimum(col % 1, 1 - col % 1),
                              np.minimum(row % 1, 1 - row % 1) * (h / w))
        shade(.96 + blocks * .013 + noise * .017 - .17 * np.exp(-distance * 25))
        joint = .022 if masonry else .009
        fill(distance < joint, 0x928677 if masonry else 0x766b5a)
        if name == 'granite':
            shade(.84 + .16 * np.sin(y * math.pi) ** .5)
    else:
        base(0x8b3b2d)
        grain = np.sin((x * 16 + np.sin(y * 7 + x * 9) * .35) * tau)
        shade(.94 + .034 * grain + noise * .012 + .10 * np.sin(x * 7)
              - .28 * (1 - y) ** 5)
    return np.clip(np.round(rgb), 0, 255).astype('uint8')


ACCENTS = {0x548673: (464, 400), 0xd19855: (496, 400),
           0x763125: (464, 432), 0xa74e32: (496, 432),
           0xcabeaa: (456, 456), 0xa69988: (472, 456),
           0xddd0ba: (488, 456), 0x887866: (504, 456),
           0x275951: (456, 472), 0xd8cdb9: (472, 472)}


def indexed(rgb):
    """Adaptive palette. Splitting high-variance colours preserves gilded lines."""
    colors, ids, counts = np.unique(rgb.reshape((-1, 3)), axis=0, return_inverse=True,
                                    return_counts=True)

    def box(index):
        weights = counts[index] ** .6
        avg = np.average(colors[index], axis=0, weights=weights)
        error = ((colors[index] - avg)**2 * weights[:, None]).sum(axis=0)
        return (max(error), index, error.argmax(), avg)

    buckets = [box(np.arange(len(colors)))]
    while len(buckets) < 256:
        i = max(range(len(buckets)), key=lambda k: buckets[k][0])
        _, ix, axis, avg = buckets.pop(i)
        split = colors[ix, axis] > avg[axis]
        buckets.extend([box(ix[split]), box(ix[~split])])
    indexes = np.empty(len(colors), dtype='uint8')
    swatches = np.empty((len(buckets), 3), dtype='uint8')
    for n, (_, ix, _, avg) in enumerate(buckets):
        indexes[ix] = n
        swatches[n] = np.round(avg).astype('uint8')
    return indexes[ids].reshape(rgb.shape[:2]), swatches.tobytes()


def pack(name, pixels):
    height, width = pixels.shape[:2]
    def block(name, body):
        return struct.pack('>I', len(body)) + name + body + struct.pack('>I', zlib.crc32(name + body))

    pixels, palette = indexed(pixels)
    header = struct.pack('>2I5B', width, height, 8, 3, 0, 0, 0)
    data = b''.join(b'\0' + line.tobytes() for line in pixels)
    png = (b'\x89PNG\r\n\x1a\n' + block(b'IHDR', header)
           + block(b'PLTE', palette) + block(b'IDAT', zlib.compress(data, 9)) + block(b'IEND', b''))
    with tempfile.TemporaryDirectory() as tmp:
        target = Path(tmp) / (name + '.png')
        target.write_bytes(png)
        image = bpy.data.images.load(str(target))
        image.pack()
    return image


def uplight(name, tile):
    """Broad, cool beams under the eaves, warm grazing light on the masonry."""
    y, x = np.mgrid[:tile.shape[0], :tile.shape[1]]
    x, y = (x + .5) / tile.shape[1], (y + .5) / tile.shape[0]
    if name == 'brick':
        gain = (.54 + .6*(1-y) + .38*np.sin(x*math.pi)) * (1-.55*y**4)
        tint = [1.14, 1.03, .90]
    elif name == 'granite':
        # Two pools of light on each segment, fading at the base.
        gain = (.13 + .45*np.sin(2*math.pi*x)**4) * (1-.49*y)
        tint = [1.07, .98, .89]
    elif name == 'timber':
        gain = .57 + .32*(1-y) - .37*(1-y)**8
        tint = [1, .97, .86]
    else:
        gain = (.83 + .26*np.sin(math.pi*y)) * {
            'lattice': .86, 'edge': 1.3, 'soffit': 1.36, 'lotus': 1.19
        }.get(name, 1.)
        tint = [.97, 1.08, 1.12]
    return np.clip(np.rint(tile * tint * gain[:, :, None]), 0, 255).astype('uint8')


def make_atlas():
    pixels = np.full((SIZE, SIZE, 3), 255, dtype='uint8')
    glow = np.zeros_like(pixels)
    for key, (x, y, w, h) in PATCHES.items():
        pad = PADDING
        tile = paint(key, w - 2 * pad, h - 2 * pad)
        pixels[y:y+h, x:x+w] = np.pad(tile, ((pad, pad), (pad, pad), (0, 0)), mode='edge')

        if key in ('tile', 'paving', 'sand', 'relief'):
            continue
        light = uplight(key, tile)
        glow[y:y+h, x:x+w] = np.pad(light, ((pad, pad), (pad, pad), (0, 0)), mode='edge')
    for pigment_code, (x, y) in ACCENTS.items():
        half = 16 if y < 448 else 8
        region = np.s_[y-half:y+half, x-half:x+half]
        pixels[region] = pigment(pigment_code)
        if y == 456:
            gain = (.92, .81, .72) if x <= 472 else (.43, .40, .37)
        elif y == 472:
            gain = (.87, .96, .97)
        else:
            gain = (.89, .98, 1.01)
        glow[region] = np.rint(pigment(pigment_code) * gain)
    # Low-frequency lighting uses the same UV set. No per-light objects.
    glow = glow.reshape(SIZE//4, 4, SIZE//4, 4, 3).mean(axis=(1, 3)).astype('uint8')
    return pack('PaintedTimber', pixels), pack('Uplight', glow)


class Timber(Surface):
    """One opaque draw with vertex tints. Lit wood can share the packed image."""
    def __init__(self, name, light=0):
        super().__init__(name, .82, .02)
        self.uvs = []
        self.light = light

    def add(self, vertices, color, gain=1, uv=None):
        mapped = isinstance(color, str)
        super().add(vertices, 0xffffff if mapped else color, gain)
        if not mapped:
            # Emission maps are independent of vertex tints. Position accent
            # colours on their matching painted swatch instead of white.
            if self.light:
                x, y = ACCENTS[color]
                uv = x/SIZE, 1-y/SIZE
                self.colors[-len(vertices):] = [(1., 1., 1., 1.)] * len(vertices)
            else:
                uv = PLAIN
            self.uvs.extend([uv] * len(vertices))
            return
        x, y, w, h = PATCHES[color]
        pad = PADDING + .5
        coords = uv or ((0, 0), (1, 0), (1, 1), (0, 1))
        assert len(coords) >= len(vertices)
        for s, t in coords[:len(vertices)]:
            self.uvs.append(((x + pad + (w - 2*pad) * s) / SIZE,
                             1 - (y + pad + (h - 2*pad) * (1 - t)) / SIZE))

    def export(self, atlas):
        # Put repeated motifs next to each other before quantisation.
        def order(face):
            a, b = self.points[face[0]], self.points[face[1]]
            return (self.uvs[face[0]], self.uvs[face[1]], self.colors[face[0]],
                    round(a[2]-b[2], 2), round(a[0]-b[0], 2),
                    round(a[1]-b[1], 2), round(a[2], 1))
        self.faces.sort(key=order)
        count = super().emit()
        mesh = bpy.data.meshes[self.name]
        layer = mesh.uv_layers.new(name='UVMap')
        assert len(layer.data) == len(self.uvs)
        for loop in mesh.loops:
            layer.data[loop.index].uv = self.uvs[loop.vertex_index]
        graph = mesh.materials[0].node_tree
        inputs = graph.nodes.get('Principled BSDF').inputs
        texture = graph.nodes.new('ShaderNodeTexImage')
        texture.image = atlas[0]
        graph.links.new(texture.outputs['Color'], inputs['Base Color'])
        if self.light:
            light = graph.nodes.new('ShaderNodeTexImage')
            light.image = atlas[1]
            graph.links.new(light.outputs['Color'], inputs['Emission Color'])
            inputs['Emission Strength'].default_value = self.light
        return count
