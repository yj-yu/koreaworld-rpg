"""Local grade for the west foyer at Seoul Arts Center. Run before the Blender bake.

The foyer appears level in the official World Music Fountain photograph.
The chosen 73.2 m elevation is an estimate to blend the adjacent pedestrian paths.
Only touch the eight interior nodes in the checked-in 10 m HDEM, in decimetres.
"""
from pathlib import Path
import struct
import sys

# The four inner nodes lie on the plane of the existing eastern neighbour.
# Blend the two north and two south shoulders so no path gets steeper.
LEVELS = (
    (3110, 9680, 708, 713), (3120, 9680, 712, 718),
    (3110, 9690, 722, 732), (3120, 9690, 723, 732),
    (3110, 9700, 742, 732), (3120, 9700, 745, 732),
    (3110, 9710, 754, 749), (3120, 9710, 757, 751),
)


def main():
    path = Path(__file__).resolve().parents[2] / 'public/chunks/height_3_9.bin'
    data = bytearray(path.read_bytes())
    magic, version, tx, tz, cell, n, halo = struct.unpack_from('<4sHhhHHH', data)
    if (magic, version, tx, tz, cell) != (b'HDEM', 1, 3, 9, 10) or len(data) != 16+3*n*n:
        raise ValueError('Unexpected source tile format')
    changed = 0
    for x, z, old, new in LEVELS:
        i, j = (x-tx*1000)//cell+halo, (z-tz*1000)//cell+halo
        offset = 16 + 2*(j*n+i)
        h = struct.unpack_from('<h', data, offset)[0]
        if h not in (old,new):
            raise ValueError(f'Foyer terrain changed at {x}, {z}. Recheck the landing before baking.')
        if h != new:
            struct.pack_into('<h', data, offset, new)
            changed += 1
    if changed:
        if '--check' in sys.argv:
            raise SystemExit('The west foyer needs levelling before export.')
        path.write_bytes(data)
    print(f'Seoul Arts Center foyer, {changed} grid heights adjusted')


if __name__ == '__main__':
    main()
