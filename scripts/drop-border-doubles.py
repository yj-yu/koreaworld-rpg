#!/usr/bin/env python3
"""Remove nationwide buildings that the Seoul tiles already draw.

A building on the Seoul border can sit in both sets: its centre falls in a nationwide square (public/korea/m_*.bin) while a Seoul chunk
next door (public/chunks) holds its outline. Both were drawn, one through the other. The Seoul record stays. Safe to run again.
Usage: python3 scripts/drop-border-doubles.py [--check]
"""
import importlib.util, json, os, subprocess, sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def load(name):
    spec = importlib.util.spec_from_file_location(name.replace('-', '_'), os.path.join(ROOT, 'scripts', name + '.py'))
    m = importlib.util.module_from_spec(spec); spec.loader.exec_module(m)
    return m


# Outlines of the Seoul chunks that touch a square outside Seoul
OUTLINES = """import fs from 'node:fs'; import { decodeChunk } from './src/chunk-decode.js';
const m = JSON.parse(fs.readFileSync('public/chunks/manifest.json')).chunks, out = [];
for (const k in m) {
  const [x, z] = k.split(',').map(Number);
  if ([-1, 0, 1].every(a => [-1, 0, 1].every(b => m[(x + a) + ',' + (z + b)]))) continue;
  const u = fs.readFileSync('public/chunks/' + m[k].file);
  for (const b of decodeChunk(u.buffer.slice(u.byteOffset, u.byteOffset + u.length)).buildings) out.push([...b.pts]);
}
console.log(JSON.stringify([Object.keys(m), out]));"""


def inside(x, z, p):
    hit, n = False, len(p) // 2
    for i in range(n):
        j = i - 1
        xi, zi, xj, zj = p[2 * i], p[2 * i + 1], p[2 * j], p[2 * j + 1]
        if (zi > z) != (zj > z) and x < (xj - xi) * (z - zi) / (zj - zi) + xi: hit = not hit
    return hit


def main():
    fill, drop = load('fill-korea-heights'), load('mark-korea-greenhouses').drop
    seoul, outlines = json.loads(subprocess.check_output(['node', '--input-type=module', '-e', OUTLINES], cwd=ROOT)); seoul = set(seoul)
    grid = {}
    for p in outlines:
        for a in range(int(min(p[::2]) // 50), int(max(p[::2]) // 50) + 1):
            for b in range(int(min(p[1::2]) // 50), int(max(p[1::2]) // 50) + 1): grid.setdefault((a, b), []).append(p)
    squares = {(int(k.split(',')[0]) + a >> 5, int(k.split(',')[1]) + b >> 5) for k in seoul for a in (-1, 1) for b in (-1, 1)}
    total = 0
    for gx, gz, path in fill.tiles():
        if (gx, gz) not in squares: continue
        raw, B = fill.decode(path, gx, gz)
        gone = {ob for ob, _, _, x, z, _, _ in B if f'{int(x // 500)},{int(z // 500)}' not in seoul and any(inside(x, z, p) for p in grid.get((int(x // 50), int(z // 50)), []))}
        total += len(gone)
        if gone and '--check' not in sys.argv: open(path, 'wb').write(fill.encode(drop(raw, gone)))
        if gone: print(f'[drop-border-doubles] m_{gx}_{gz}: {len(gone)}')
    print(f'[drop-border-doubles] {total} buildings drawn twice')
    if '--check' in sys.argv and total: sys.exit(1)


if __name__ == '__main__':
    main()
