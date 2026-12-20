"""GT Tower East, metres in Seoul's X/east, Z/south basis.

The two chunk volumes, stair portal and frontage signs stay in place. The
upper floors and far shell are one inline asset. The live map has no HLOD
block here. Dimensions and photographic observations are in gt_tower.md.
"""
from hashlib import sha256
import json
from math import cos, sin, pi, sqrt
from pathlib import Path
from struct import unpack_from

ROOT = Path(__file__).resolve().parents[2]
ID = 'gangnam-gt-tower'
X, Z, DEM = 4236.93965, 7597.18438, 22.897
YAW = .35227542131
C, S = cos(YAW), sin(YAW)
U, V = -1.0, 1.95
W, D, TOP, START = 33.8, 40.8, 130, 12.86
RINGS = {
    22: '7b4df23af10993627b1c129fc9ad41936d1fad467590b7b98794d09a67998bcb',
    23: '9a54c8ef8f5fe9034a95db8f0f04cce391633d26c825b89a634a2650ad46724e',
}


def project(u, v):
    return C*u + S*v, -S*u + C*v


def local(x, z):
    return C*x - S*z, S*x + C*z


def ring(n):
    raw = (ROOT/'public/chunks/c_8_15.bin').read_bytes()
    if raw[0:4] != b'SEOU' or unpack_from('<Hhh', raw, 4) != (1, 8, 15):
        raise ValueError('Need Seoul 8,15 to fit GT Tower')
    off = 20
    for _ in range(n):
        off += 6 + 4*unpack_from('<H', raw, off+4)[0]
    count, = unpack_from('<H', raw, off+4)
    if sha256(raw[off:off+6+4*count]).hexdigest() != RINGS[n]:
        raise ValueError('Changed ground footprint. Refit GT Tower before exporting.')
    # Seoul vertices are in decimetres relative to the chunk centre.
    return [local((4250-X) + u*.1, (7750-Z) + v*.1)
            for u, v in (unpack_from('<hh', raw, off+6+4*i) for i in range(count))]


def placement():
    ring(22)
    ring(23)
    # Ground collision has no separate lower Y bound. Confine this higher
    # flight obstacle to the inside of the existing commercial podium.
    # Insets exceed two car radii to leave even the response to a body
    # started partly within a shop or the shared stair corner untouched.
    inset = [list(map(lambda v: round(v, 3), project(u,v)))
             for u,v in ((-1.7,-15), (11.8,-15), (11.8,19.4), (-1.7,19.4))]
    origin = json.loads((ROOT/'public/chunks/manifest.json').read_text(encoding='utf-8'))['origin']
    item = dict(id=ID, name='GT타워', gu='서초구', inline=True,
                lat=origin['lat']-Z/origin['kz'], lon=origin['lon']+X/origin['kx'],
                h=TOP, r=39, coll=[dict(pts=inset, h=TOP)], near=1040, pre=360, ev=710,
                far=True, approxDims=True, approxFacade=True, emissiveNight=1.18,
                glb=f'models/heroes/{ID}.glb')
    # Rectangular 4-segment frusta start at pi/4 in LandmarkAssembler.
    # A modest rolling change of width reads at distance without a second
    # copy of the tower. Keep the lower proxy inside the old podium.
    x,z = project(4.8,1.6)
    far = [['b',round(x,3),-2,round(z,3),19.3,START+2,40,YAW,0x354452]]
    x,z = project(U,V)
    steps = 8
    def radius(i):
        q = sin(i*pi/2)
        return [round((W/2+.25+.92*q)*sqrt(2),3),round((D/2+.25-.76*q)*sqrt(2),3)]
    for i in range(steps):
        h = (TOP-START)/steps
        far.append(['f', round(x,3), round(START+i*h,5), round(z,3),
                    *radius(i), *radius(i+1), round(h,5), 4, YAW, 0x47658a,
                    0, 0, i==steps-1, i==0])
    return dict(item=item, far=far, finishes=[0]+[-1]*steps, dem=DEM)


if __name__ == '__main__':
    print(json.dumps(placement(), ensure_ascii=False))
