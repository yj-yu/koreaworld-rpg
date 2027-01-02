"""Finish the web path light, retaining its housing, footing and louvres."""
from pathlib import Path
import sys

sys.dont_write_bytecode = True
sys.path.insert(0, str(Path(__file__).resolve().parent))
from pc_finish import Finish

model = Finish('seoul-stream-path-light-illustrative-aperture-hood')
paint = model.material('Powder coat', .42, .38)
glass = model.material('Warm diffuser', .24, glow=(1., .65, .29))
steel = model.material('Brushed steel', .28, .83)
stone = model.material('Footing', .93)
lens = []


def coating(face, rgb):
    # The luminous rectangle sits behind the three original tilted blades.
    if face.normal.y < -.99 and .65 < face.center.z < .78 and abs(face.center.y + .03) < .0001:
        lens.extend(face.vertices)
        return glass
    if face.center.z < .011 and rgb[0] > .18:
        return stone
    if rgb[0] > .10:
        return steel
    return paint


model.surfaces(coating)
if len(lens) != 6:
    raise ValueError('Recheck the diffuser against the current web model')
xs, ys, zs = zip(*(model.mesh.vertices[i].co for i in lens))
for i in range(1, 25):
    x = min(xs) + (max(xs)-min(xs))*i/25
    model.box(glass, (x, min(ys)-.001, (min(zs)+max(zs))/2),
              (.0019, .0022, max(zs)-min(zs)-.002), .0006, (.65, .54, .37))
# Seal at the base and a milled rain lip above the recessed light.
model.box(paint, (0, 0, .023), (.136, .152, .003), .001, (.018, .02, .018))
model.box(steel, (0, -.074, .774), (.112, .008, .003), .001, (.24, .25, .23))
model.export('detail')
