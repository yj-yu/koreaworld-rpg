"""Sinchon main gate, local +Z toward the street. Use this after campus_historic.py.

blender -b --python-exit-code 1 -P scripts/blender/gen_yonsei_gate.py -- NotoSerifCJKkr-Bold.otf
f=public/models/heroes/uni-yonsei-gate.glb
npx --no-install gltf-transform quantize "$f" "$f" --quantize-position 16 --quantize-normal 8

Pass the Korean bold OTF from notofonts/noto-cjk (SIL OFL).
Keep the original OSM anchors from campus_historic.SITES. Wall heights,
joint spacing, lettering and illumination are estimated. Visual references:
https://ryugaku.myedu.jp/img/kor/yonsei/31.jpg
https://cdn.edujin.co.kr/news/photo/202303/41779_84292_1042.jpg
https://image.ajunews.com/content/image/2022/10/06/20221006095859699709.jpg
"""
import math
from pathlib import Path
import sys

import bpy

HERE = Path(__file__).resolve().parent
sys.path.insert(0, str(HERE))
from campus_historic import Gate

# The central gate leaves disappear into wall pockets. Clip diagonal
# slats to the pocket rectangle rather than running them across the street.
def lattice(g, x, side):
    m = g.metal
    m.box(x, -.04, .85, .66, 1.84, 1.68, 0x191B1D)
    for z in (.04, 1.66):
        m.box(x, -.04, z, .96, 1.9, .07, 0x383939)
    for y in (.03, 1.71):
        m.box(x, y, .85, .96, .07, 1.66, 0x343638)
    for slope in (-1, 1):
        for i in range(-8, 9):
            d = i * .18
            a, b = max(0, -d), min(1.56, 1.56-d)
            if a >= b:
                continue
            u = x + side * (.431 + .009*slope)
            # Diagonal wrought metal strips with a darker return edge.
            def pt(t, off, depth):
                return u+side*depth, .9+slope*(t+d-.78)+off, .07+t
            quad = [pt(a,-.018,0), pt(b,-.018,0), pt(b,.018,0), pt(a,.018,0)]
            m.face(quad[::-1] if side > 0 else quad, 0x606368)
            m.face([quad[3],quad[2],pt(b,.018,-.02),pt(a,.018,-.02)], 0x343535)


def pier(g, x):
    s, rng = g.stone, g.random
    s.box(x, -.82, .5, 1.20, .78, 6.97, 0x767470)
    # Continuous darker core at both ends with narrow recessed channels.
    s.box(x, 1.8, .5, .8, 2.5, 6.94, 0x353736)
    for z, depth in [(-1.53, 3.04), (2.84, 2.42)]:
        s.box(x, -.04, z, .8, 1.84, depth-.16, 0x393C40)
    for side in (-1, 1):
        for j in range(23):
            z = .5 + side * rng.uniform(3.39, 3.445)
            s.box(x, -.04+j*.189, z, .79, .185, .159,
                  rng.choice([0x62636A,0x494B50,0x565860,0x67696D,0x474850]))
        for y, height in [(-.04,1.40),(1.393,1.47),(2.9,1.50)]:
            for j in range(9):
                z = -3.1 + .8*j
                base = max(1.8, y) if 4 <= j <= 5 else y
                if base >= y + height:
                    continue
                shade = rng.choice([0xDAD8D5,0xDEDCD9,0xDCDAD7,0xDFDDDA])
                if y == 2.9 and 2 <= j <= 6:
                    s.box(x+side*.476, y, z+.4, .219, .28, .795, 0xC8C7C2)
                    base += .28
                s.box(x+side*.515, base, z+.4, .25, y+height-base, .795, shade)
        lattice(g, x, side)


def inscription(g, font, text, x, y, width):
    curve = bpy.data.curves.new('Inscription', 'FONT')
    curve.font = font
    curve.body = text
    curve.space_character = 1.11
    curve.resolution_u = 2
    curve.fill_mode = 'FRONT'
    obj = bpy.data.objects.new('Inscription', curve)
    bpy.context.collection.objects.link(obj)
    temp = obj.evaluated_get(bpy.context.evaluated_depsgraph_get())
    mesh = temp.to_mesh()
    xs, ys = zip(*[(v.co.x, v.co.y) for v in mesh.vertices])
    scale = width / (max(xs)-min(xs))
    pts = [(x+scale*(u-(max(xs)+min(xs))/2), y+scale*(v-(max(ys)+min(ys))/2), 12.8)
           for u,v in zip(xs,ys)]
    edges = set()
    for tri in mesh.loop_triangles:
        ids = list(tri.vertices)
        g.lettering.face([pts[i] for i in ids], 0xD4A74F)
        for a,b in zip(ids, ids[1:]+ids[:1]):
            if (b,a) in edges:
                edges.remove((b,a))
            else:
                edges.add((a,b))
    for i,j in edges:
        a,b = pts[i], pts[j]
        g.metal.face([a, (*a[:2],12.757), (*b[:2],12.757), b], 0x88632F)
    temp.to_mesh_clear()
    bpy.data.objects.remove(obj, do_unlink=True)
    bpy.data.curves.remove(curve)


def monument(g, font):
    s, m = g.stone, g.metal
    x = -12.91
    for j in range(4):
        depth = 1.81-j*.213
        s.box(x,-1.59+j*.187,11.52+depth/2,5.94,.185,depth,0x777775)
        s.box(x,-1.45+j*.187,11.52+depth-.03,5.94,.041,.046,0xA5A6A4)
    s.box(x,-.842,12.08,5.91,.215,1.10,0x918F8B)
    s.box(x,-.627,12.37,5.89,2.077,.78,0xB0AFAC)
    # Tiny granite inclusions on the front, baked into the stone batch.
    rng = g.random
    for _ in range(1150):
        a,b,r = x+rng.uniform(-2.91,2.91),rng.uniform(-.60,1.42),rng.uniform(.004,.017)
        s.face([(a-r,b,12.762),(a+r,b-r,12.762),(a,b+r,12.762)],
               rng.choice([0x7C7A78,0x92908C,0xDFDDD9]))
    inscription(g,font,'연세대학교',x+.68,.665,2.71)
    inscription(g,font,'YONSEI UNIVERSITY',x+.68,.178,2.70)
    # Abstract bronze book medallion. No photo textures or copied crest.
    for i,(r,col) in enumerate([(.605,0x79582A),(.58,0xC49C55),(.54,0x997336),
                                (.43,0xECC573),(.405,0x9E793F)]):
        ring = [(x-1.55+r*math.cos(j*math.pi/24), .435+r*math.sin(j*math.pi/24)) for j in range(48)]
        m.prism(ring,12.759+i*.009,12.769+i*.009,col)
    for side in (-1,1):
        m.box(x-1.55+side*.144,.30,12.815,.263,.262,.03,0xDFBB73)
        for i in range(3):
            m.box(x-1.55+side*.144,.36+i*.063,12.836,.185,.015,.013,0x836533)
    for offset in (-1.8,0,1.8):
        g.lamps.box(x+offset,-.844,12.666,.43,.023,.048,0xF3E2C9)


def avenue():
    # Baegyang-ro, paving seams and two flanking tree lines. Avoid the
    # central path, side paths 204 and 205 and crossings of c_-8_1.
    from campus_historic import Batch
    from functools import lru_cache
    import struct
    import random
    rng = random.Random(5799952872)
    g = Batch('Baegyang_planting', .89)

    @lru_cache(None)
    def tile(tx,tz):
        return (HERE.parents[1]/'public/chunks'/f'height_{tx}_{tz}.bin').read_bytes()

    def ground(x,z):
        c,s=math.cos(.232),math.sin(.232)
        u,v=(-3634.81536+c*x-s*z)/10,(671.058885+c*z+s*x)/10
        data=tile(int(u//100),int(v//100))
        cell,n,halo=struct.unpack_from('<HHH',data,10)
        assert cell==10
        return sum(struct.unpack_from('<h',data,16+2*((int(v%100)+halo+j)*n+
                   int(u%100)+halo+i))[0]*abs(1-i-u%1)*abs(1-j-v%1)
                   for i in (0,1) for j in (0,1))/10-31.85

    def crown(x,y,z,r,h,color):
        bottom=None
        for dy,radius in ((0,.41),(.25,.93),(.54,1),(.87,.58),(1,.09)):
            row=[]
            for k in range(8):
                a=math.pi*k/4
                scale=radius*r*rng.uniform(.82,1.12)
                row.append((x+scale*math.cos(a),y+h*dy,z+scale*math.sin(a)))
            if bottom:
                for k in range(8):
                    g.face([bottom[k],bottom[k-1],row[k-1],row[k]],color,rng.uniform(.66,1.07))
            else:
                g.face(row,color,.7)
            bottom=row
        g.face(row[::-1],color)

    for side in (-1,1):
        for i in range(36):
            z=-57+2*i
            for a,b in ((5.05,5.49),(5.49,8.25),(8.25,11.5),(11.5,13.5)):
                if z<-17 and a>8: continue
                pts=[(x*side,ground(x*side,v)+.093,v) for x,v in
                     ((a,z),(a,z+2),(b,z+2),(b,z))]
                col=0x777875 if a<5.1 or i%6==0 else 0xCDC9C1
                g.face(pts[::side],col,rng.uniform(.94,1.04))
        for i in range(6):
            z=-20-7*i
            x=side*8.45
            y=ground(x,z)
            g.box(x,y-.37,z,.25,4.8,.25,0x5B4736)
            for k in (-1,1):
                g.box(x+k*.56,y-.24,z,.085,2.37,.085,0x98774D)
            g.box(x,y+1.86,z,1.28,.10,.11,0x876340)
            crown(x,y+2.5,z,1.67,rng.uniform(4.9,6.8),rng.choice((0x668241,0x739243,0x587439)))
            for k in (-1,0,1):
                crown(x,y-.25,z+k*1.39,.84,1.02,0x425B32)
    g.emit()


if __name__ == '__main__':
    bpy.ops.wm.read_factory_settings(use_empty=True)
    g = Gate()
    for x in (-6.2,5.74):
        pier(g,x)
    monument(g,bpy.data.fonts.load(sys.argv[sys.argv.index('--')+1]))
    avenue()
    g.export(HERE.parents[1]/'public/models/heroes/uni-yonsei-gate.glb')
