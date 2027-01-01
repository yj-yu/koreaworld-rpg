"""Small parts shared by the Heyri, Icheon, Yeoju, Pangyo and Gwanggyo models.

Metres, Blender axes, walls listed counterclockwise seen from above.
"""
from math import cos, pi, sin
from pathlib import Path
from random import Random
import sys

import bpy

sys.path.insert(0, str(Path(__file__).resolve().parent))
from gen_hero_gangneung_skybay import Bay, Finish, rect, solid

MODELS = Path(__file__).resolve().parents[2] / 'public/models/heroes'


def begin(light=(.8, .6, .35)):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.context.scene.unit_settings.system = 'METRIC'
    return (Finish('Walls and frames', .78, .03), Finish('Glazing', .26, .25),
            Finish('Room and lamp glow', .4, .05, light))


def finish(name, *mats):
    for mat in mats:
        mat.build()
    bpy.ops.export_scene.gltf(filepath=str(MODELS / f'{name}.glb'), export_format='GLB', export_yup=True,
                              export_vertex_color='ACTIVE', export_texcoords=False,
                              export_extras=True, export_animations=False)


def shade(color, k):
    return '%02x%02x%02x' % tuple(max(0, min(255, round(v*k))) for v in bytes.fromhex(color))


def edges(plan):
    return [Bay(a, b) for a, b in zip(plan, plan[1:]+plan[:1])]


def quad(mat, color, bay, x, w, lo, hi, depth=0):
    mat.face(color, [bay.at(a, h, depth) for a, h in [(x, lo), (x+w, lo), (x+w, hi), (x, hi)]])


def fin(mat, color, bay, x, w, lo, hi, depth, back=0):
    """Upright rib with darker cheeks."""
    side = shade(color, .8)
    quad(mat, color, bay, x, w, lo, hi, depth)
    mat.face(side, [bay.at(x, lo, back), bay.at(x, lo, depth), bay.at(x, hi, depth), bay.at(x, hi, back)])
    mat.face(side, [bay.at(x+w, lo, depth), bay.at(x+w, lo, back), bay.at(x+w, hi, back), bay.at(x+w, hi, depth)])


def shelf(mat, color, bay, x, w, lo, hi, depth, back=0):
    """Level band with top, face and dark soffit."""
    quad(mat, color, bay, x, w, lo, hi, depth)
    mat.face(shade(color, 1.04), [bay.at(x, hi, depth), bay.at(x+w, hi, depth), bay.at(x+w, hi, back), bay.at(x, hi, back)])
    mat.face(shade(color, .55), [bay.at(x, lo, back), bay.at(x+w, lo, back), bay.at(x+w, lo, depth), bay.at(x, lo, depth)])


def glazing(mats, bay, x0, x1, lo, hi, module, tints, rng, lit=.15, frame='aab0b2', low=None, d=.05, bar=.07, mid=None):
    """One storey of curtain wall. low is the colour at the sill, mid the height of a transom."""
    walls, glass, glow = mats
    n = max(1, round((x1-x0)/module))
    w = (x1-x0)/n
    for i in range(n):
        c = rng.choice(tints)
        on = rng.random() < lit
        base = 'a8926c' if on else (low or shade(c, .72))
        quad(glow if on else glass, [base]*2+[c]*2, bay, x0+i*w, w, lo, hi, d)
        quad(walls, frame, bay, x0+i*w-bar/2, bar, lo, hi, d+.05)
    quad(walls, frame, bay, x1-bar/2, bar, lo, hi, d+.05)
    if mid:
        quad(walls, frame, bay, x0, x1-x0, lo+mid, lo+mid+.07, d+.05)


def cap(walls, plan, z, color, height=0, curb='d0d0cc', t=.3):
    """Flat roof, with an upstand set inside the plan when height is given."""
    walls.face(color, [(*p, z) for p in plan])
    if height:
        for bay in edges(plan):
            quad(walls, curb, bay, 0, bay.width, z, z+height)
            walls.face(shade(curb, .85), [bay.at(bay.width-t, z, -t), bay.at(t, z, -t), bay.at(t, z+height, -t), bay.at(bay.width-t, z+height, -t)])
            walls.face(curb, [bay.at(0, z+height), bay.at(bay.width, z+height), bay.at(bay.width-t, z+height, -t), bay.at(t, z+height, -t)])


def rail(walls, bay, x0, x1, z, depth, color='8a9092', step=1.6, h=1.1, bars=3):
    n = max(1, round((x1-x0)/step))
    for i in range(n+1):
        p = bay.at(x0+(x1-x0)*i/n, z, depth)
        walls.box(color, p[0], p[1], .05, .05, z, z+h)
    for k in range(bars):
        y = z+h*(k+1)/bars
        a, b = bay.at(x0, y, depth), bay.at(x1, y, depth)
        for s in (.02, -.02):
            i, j = (a, b) if s > 0 else (b, a)
            o = bay.out*s
            walls.face(color, [(i[0]+o.x, i[1]+o.y, y-.04), (j[0]+o.x, j[1]+o.y, y-.04), (j[0]+o.x, j[1]+o.y, y), (i[0]+o.x, i[1]+o.y, y)])


def tree(walls, x, y, h, r, color, n=6, base=0):
    """Low clipped tree: thin trunk and a two-ring crown."""
    walls.box('6b5847', x, y, .18, .18, base-.3, base+h-r)
    rings = [(h-1.9*r, .35), (h-1.2*r, 1), (h-.5*r, .85), (h, .02)]
    for (z0, a), (z1, b) in zip(rings, rings[1:]):
        for i in range(n):
            t, u = 2*pi*i/n, 2*pi*(i+1)/n
            walls.face([shade(color, .8)]*2+[color]*2,
                       [(x+r*a*cos(t), y+r*a*sin(t), base+z0), (x+r*a*cos(u), y+r*a*sin(u), base+z0),
                        (x+r*b*cos(u), y+r*b*sin(u), base+z1), (x+r*b*cos(t), y+r*b*sin(t), base+z1)])
