"""Yeongdeungpo Times Square, local metres relative to the original building.

A single Seoul footprint, c_-14_10.bin #137, holds one height for the entire
complex. Keep its ring for the podium and its maximum height on office A.
A six-sided map volume #153 occupies the hotel's entrance projection.
Retain that 7 m volume and the stair portal on its outer wall.
The site's own plan supplies the relative locations, not surveyed dimensions.
https://www.timessquare.co.kr/web/www/parking-info
https://www.timessquare.co.kr/documents/20119/54648/parkingInfo_01.png
https://www.timessquare.co.kr/web/www/introduce

The Blender model, upper collision volumes and far silhouette share this plan.
No supplementary ground-floor building or landmark exclusion is needed.
"""

from hashlib import sha256
import json
from math import cos, pi, sin
from pathlib import Path
from struct import unpack_from
from typing import NamedTuple


ROOT = Path(__file__).resolve().parents[2]
ID = 'yeongdeungpo-times-square'
CHUNK = 'c_-14_10.bin'
INDEX = 137
X, Z, BASE = -6544, 5437, 15.10
PODIUM = 27.6
# Kind, flags and quantized polygon, excluding the single height word.
RING_SHA256 = '1f17ac10ea5cc07eb38bd934bc80a650140a7c6e9ed511f0947b1c5e4c32ea3d'


def footprint(index, identity, expected_h=None):
    buf = (ROOT / 'public/chunks' / CHUNK).read_bytes()
    if buf[:4] != b'SEOU' or unpack_from('<Hhh', buf, 4) != (1, -14, 10):
        raise ValueError('Expected source Seoul chunk -14,10')
    pos = 20
    for _ in range(index):
        pos += 6 + 4 * unpack_from('<H', buf, pos + 4)[0]
    n = unpack_from('<H', buf, pos + 4)[0]
    if expected_h is not None and unpack_from('<H', buf, pos)[0] != expected_h*10:
        raise ValueError('Entrance height changed. Refit the illuminated hotel canopy.')
    if sha256(buf[pos + 2:pos + 6 + 4*n]).hexdigest() != identity:
        raise ValueError('Times Square footprint changed. Check the mall entrances first.')
    # Integer tenths relative to the centre of the 500 m tile.
    return [((x + 10*(-6750-X))/10, (z + 10*(5250-Z))/10)
            for x,z in (unpack_from('<hh', buf, pos+6+4*i) for i in range(n))]


RING = footprint(INDEX, RING_SHA256)
ENTRANCE = footprint(153, 'cc29e992d0da71df937b021f341c73f56c8316c5a6b89a5fbc26576638bf4d63', 7)


class Block(NamedTuple):
    x: float
    z: float
    width: float
    depth: float
    yaw: float
    top: float
    tint: int

    def corners(self):
        c, s = cos(self.yaw), sin(self.yaw)
        return [[round(self.x + c*u + s*v, 3), round(self.z - s*u + c*v, 3)]
                for i, j in [(-1,-1), (1,-1), (1,1), (-1,1)]
                for u, v in [(i*self.width/2, j*self.depth/2)]]


# The front of A stands back from the sloped penthouse. B is on the rail side.
A = Block(-86.9, 4.8, 39.8, 35.8, -.109, 94.8, 0x718995)
B = Block(-40.7, 92.1, 39.2, 25.0, -.107, 86.1, 0x698694)
HOTEL = Block(19.6, -3.5, 76.8, 20.4, .383, 67.2, 0x7e9ca0)
CINEMA = Block(-99.8, 66.6, 53.0, 51.8, -.111, 43.6, 0xaeaaa2)
RETAIL = Block(28.6, 32.2, 91.2, 41.6, .383, 36.5, 0xb8ad9e)
BLOCKS = (A, B, HOTEL, CINEMA, RETAIL)

# The department store follows the chamfered corner. The atrium has a cutout
# on the hotel side. Keep both upper footprints a little inside the base.
EAST = [(79,-30.5), (89.5,-33.5), (87,-46.1), *RING[69:],
        RING[0], RING[1], RING[2], RING[3], RING[4], (80,19.6)]
EAST_H = 46.3
ATRIUM = [*RING[39:53], (-32.45,-.75), (-30.6,.8), (-29.7,2.8), (-29,5.3),
          (-22.7,11), (-23.2,15.5), (-25,20.4),
          (-28,24.6), (-32.2,27.5), (-37,29.7), (-42.1,30.5),
          (-47.5,30), (-52.3,28.1), (-56.9,24.5), (-60.8,19.8),
          (-62.4,14.6), (-62.8,9.7), (-61.9,4.6), (-60,0)]
AX, AZ, EAVE, DOME_H = -42.5, 9.9, 33.1, 39.6


def inset(points, x, z, factor):
    return [[round(x + factor*(u-x), 3), round(z + factor*(v-z), 3)] for u,v in points]


def placement():
    coll = [dict(pts=q.corners(), h=q.top) for q in BLOCKS]
    coll.extend([dict(pts=inset(EAST, 110, -19, .978), h=EAST_H),
                 dict(pts=inset(ATRIUM[:13] + [(-31.5,-5.5)] + ATRIUM[14:], AX, AZ, .965), h=DOME_H)])
    plaza = dict(id=ID, name='영등포 타임스퀘어', gu='영등포구',
                 lat=37.5665-Z/110950, lon=126.978+X/(111320*cos(37.5665*pi/180)),
                 h=A.top, r=173, coll=coll, inline=True, near=960, pre=260,
                 ev=650, far=True, approxDims=True, approxFacade=True,
                 emissiveNight=1.55, glb=f'models/heroes/{ID}.glb')
    # Continue the outlying towers down to grade so they cannot float past the
    # bounds or distance of the 120 m HLOD block. All sit within the map ring.
    far = [['b', q.x, -1, q.z, q.width, round(q.top+1, 2), q.depth, q.yaw, q.tint]
           for q in BLOCKS]
    far.extend([['b', 112.4, -1, -16.1, 49, EAST_H+1, 39, .383, 0xc6bbb1],
                ['f', -44.7, -1, 11.8, 17.6, 17.6, 17.6, 17.6, EAVE+1, 12, 0, 0x95b2ba],
                ['f', -44.7, EAVE, 11.8, 17.6, 17.6, 4, 4, 6.5, 12, 0, 0xabc5ca]])
    return dict(chunk=CHUNK, index=INDEX, height=PODIUM, ringHash=RING_SHA256,
                base=BASE, site=plaza, farShapes=far)


if __name__ == '__main__':
    print(json.dumps(placement(), ensure_ascii=False))
