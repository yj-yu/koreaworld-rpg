"""Share one dist build. Reuse byte-identical files from the same PR checkout."""
import filecmp
import json
import os
from pathlib import Path
import shutil
import sys
import subprocess
from zipfile import ZIP_DEFLATED, ZipFile

archive = Path(os.environ['RUNNER_TEMP']) / 'pr-build.zip'
dist = Path('dist')
public = Path('public')

if sys.argv[1] == 'pack':
    # A build may also generate or rewrite public assets. A clean checkout
    # on the next runner can supply only files unchanged from its commit.
    def paths(*args):
        raw = subprocess.check_output(['git', *args, '-z', '--', 'public'])
        return set(os.fsdecode(raw).split('\0'))

    reusable = paths('ls-files') - paths('diff', '--name-only', 'HEAD')
    unchanged = []
    with ZipFile(archive, 'w', compression=ZIP_DEFLATED, compresslevel=1) as bundle:
        for path in dist.rglob('*'):
            if not path.is_file():
                continue
            name = path.relative_to(dist)
            source = public / name
            if str(source) in reusable and source.is_file() and filecmp.cmp(path, source, shallow=False):
                unchanged.append(str(name))
            else:
                bundle.write(path)
        bundle.writestr('public.json', json.dumps(unchanged))
    print(f'Reused {len(unchanged)} public files, packed {archive.stat().st_size} bytes')
elif sys.argv[1] == 'restore':
    dist.mkdir()
    with ZipFile(archive) as bundle:
        for name in json.loads(bundle.read('public.json')):
            if Path(name).is_absolute() or '..' in Path(name).parts:
                raise ValueError(name)
            target = dist / name
            target.parent.mkdir(exist_ok=True, parents=True)
            shutil.copyfile(public / name, target)
        for name in bundle.namelist():
            if name.startswith('dist/'):
                bundle.extract(name)
else:
    raise SystemExit('Expected pack or restore')
