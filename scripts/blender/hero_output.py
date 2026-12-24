"""Run a single architectural generator from the repository root.

With -- <path.glb> export a raw Blender file and any geometry sidecars for
inspection. With no arguments preserve the original public destination, but
only replace it after compression succeeds. Watermark separately as usual.
"""
from pathlib import Path
from shutil import copyfile
from subprocess import run
import sys
from tempfile import TemporaryDirectory


def export_hero(build, landmark, pack='scripts/compress-heroes.mjs'):
    if '--' in sys.argv:
        out = Path(sys.argv[sys.argv.index('--') + 1]).resolve()
        out.parent.mkdir(parents=True, exist_ok=True)
        build(out)
        return
    with TemporaryDirectory() as tmp:
        out = Path(tmp) / (landmark + '.glb')
        build(out)
        run(['node', pack, out], check=True)
        copyfile(out, Path('public/models/heroes') / out.name)
