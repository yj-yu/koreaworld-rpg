"""Finish the game's current shared entrance without rebuilding its floor plan."""
from pathlib import Path
from random import Random
from shutil import copyfile
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from pc_finish import Finish, ROOT


def build(tier):
    model = Finish('villa-stair-entry')
    stone = model.material('Flamed granite', .88)
    clay = model.material('Fired clay', .81)
    steel = model.material('Satin steel', .36, .68)
    glass = model.material('Insulated glass', .11)
    frost = model.material('Reeded stair glass', .29, glow=(.12, .09, .04))
    lamp = model.material('Canopy LED', .24, glow=(1., .78, .45))
    other = model.material('Trim', .68)
    piers = {-1: [], 1: []}
    panes = {}

    def coating(face, rgb):
        # Colour families from scripts/lib/shop-alley/fronts.mjs. The GLB
        # importer rounds the source colours to sRGB bytes, allow for that.
        r, g, b = rgb
        if r < .001:
            return other
        x, y, z = face.center
        if r > .86 and .69 < g < .8 and .38 < b < .48:
            if z < 2.6:
                return lamp
            panes.setdefault((x > 0, z > 4.1), []).extend(face.vertices)
            return frost
        if .04 < r < .06 and .09 < g < .115 and .12 < b < .14:
            return glass
        if z > 2.44 and abs(g/r - .4) < .015 and abs(b/r - .2444) < .012:
            if abs(x) > 1.02 and y < -.43 and face.normal.y < -.99:
                piers[1 if x > 0 else -1].extend(face.vertices)
            return clay
        if abs(g/r - .95) < .025 and abs(b/r - .882) < .025:
            return stone
        if .99 < g/r < 1.055 and 1.01 < b/r < 1.14:
            return steel
        return other

    # The hi model draws the lower stair's painted stripe 2 mm beyond the
    # step. Keep it 1 mm proud of the riser, within the base envelope.
    for vertex in model.mesh.vertices:
        if abs(vertex.co.y + 1.292) < .00001 and abs(vertex.co.z + .08) < .005:
            vertex.co.y = -1.291
    model.surfaces(coating)
    if not all(piers.values()) or len(panes) != 4:
        raise ValueError('Recheck the entrance piers and windows against the current web model')

    def bounds(indices):
        xs, ys, zs = zip(*(model.mesh.vertices[i].co for i in indices))
        return min(xs), max(xs), min(ys), min(zs), max(zs)

    if tier == 'ultra':
        # Resolve the staggered bond of STAIR_BRICK on the exposed piers.
        # Only add relief over an existing face. Keep the reveals unobstructed.
        rng = Random(51008)
        for indices in piers.values():
            left, right, y, low, high = bounds(indices)
            for row in range(37):
                z = 2.62 + (row + .5)*.075
                if z - .032 < low or z + .032 > high:
                    continue
                x = left - (row % 2)*.1025
                while x < right:
                    a, b = max(left, x), min(right, x + .205)
                    if b - a > .02:
                        shade = rng.uniform(.81, 1.19)
                        model.box(clay, ((a+b)/2, y-.003, z), (b-a-.008, .007, .064),
                                  .0015, (.27*shade, .108*shade, .066*shade))
                    x += .205
        for indices in panes.values():
            left, right, y, low, high = bounds(indices)
            for i in range(1, 33):
                model.box(frost, (left+(right-left)*i/33, y-.001, (low+high)/2),
                          (.005, .003, high-low-.01), .001, (.67, .60, .43))
    path = model.export(tier)
    if tier == 'ultra':
        original = ROOT / 'out/pc-staging/masters' / (model.asset + '.glb')
        original.parent.mkdir(parents=True, exist_ok=True)
        copyfile(path, original)


for level in ('detail', 'ultra'):
    build(level)
