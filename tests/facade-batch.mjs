// These generators run inside Blender. Check the shared mesh operations in
// ordinary Python too, so CI can catch an incompatible editor-side change.
import { execFileSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';
import { python } from '../scripts/lib/python.mjs';

const sources = [
  'scripts/blender/block_meritz.py',
  'scripts/blender/ddp_street.py',
  'scripts/blender/gen_a62_jongno_tower.py',
  'scripts/blender/sky_dogok.py',
  'scripts/blender/station_jamsil.py',
  'scripts/blender/station_jamsil_mall.py',
  'scripts/blender/station_jamsil_west.py',
];

execFileSync(python, ['-IB', '-c', `
import ast
from pathlib import Path
import sys

helper = Path(sys.argv[1])
sys.path.insert(0, str(helper.parent))
for path in map(Path, sys.argv[2:]):
    imports = [n for n in ast.parse(path.read_bytes(), filename=str(path)).body
               if isinstance(n, ast.ImportFrom) and any(a.name == 'Batch' for a in n.names)]
    assert len(imports) == 1 and imports[0].module == helper.stem, path
    module = __import__(imports[0].module)
    for alias in imports[0].names:
        assert callable(getattr(module, alias.name)), (path, alias.name)

from facade_batch import Batch, rgb, shade

glass = Batch('door', .3, .4)
glass.panel([(1,0,2), (3,0,2), (3,5,2), (1,5,2)], .1, .9, .2, .8)
assert glass.vertices == [(1,-2,0), (3,-2,0), (3,-2,5), (1,-2,5)]
assert glass.uvs == [(.1,.2), (.9,.2), (.9,.8), (.1,.8)]
assert glass.faces == [(0,1,2,3)]
assert rgb((50, 150, 200), 2) == (100, 255, 255)

# The last face shares its vertices with the first, with different U values.
rows = [(y / 5, [((x, y, z), shade(.6)) for x,z in [(0,0), (0,3), (4,3), (4,0)]])
        for y in (0, 5)]
for closed in (True, False):
    shell = Batch('walls', .7, 0)
    shell.grid(rows, u_repeat=3, closed=closed)
    assert len(shell.vertices) == 8 and shell.colors == [(.6, .6, .6, 1)] * 8
    assert len(shell.faces) == (4 if closed else 3)
    assert shell.faces[-1] == ((3,0,4,7) if closed else (2,3,7,6))
    assert len(shell.uvs) == 4 * len(shell.faces)
    assert shell.uvs[0] == (0, 0) and shell.uvs[-2] == (3, 1)
`, 'scripts/blender/facade_batch.py', ...sources], {
  cwd: fileURLToPath(new URL('..', import.meta.url)),
  stdio: 'inherit',
});
console.log('Blender facade imports, coordinates, color and UV seams passed');
