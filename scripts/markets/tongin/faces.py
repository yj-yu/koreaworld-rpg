"""One sign face put together from the parts of an @fontsource package (woff2 files with a few hundred letters each)."""
import glob, os
from fontTools.ttLib import TTFont
from PIL import ImageFont
FONTS = os.environ.get('FONTS', '/tmp/fonts/x')
class Face:
    def __init__(self, name, weight):
        self.part, self.made = {}, {}
        for f in sorted(glob.glob(f'{FONTS}/{name}/package/files/*-{weight}-normal.woff2'), key=lambda f: (0 if '-korean-' in f else 1 if '-latin-' in f else 2, f)):
            o = f[:-6] + '.ttf'
            if not os.path.exists(o): t = TTFont(f); t.flavor = None; t.save(o)
            for c in TTFont(o, lazy=True).getBestCmap(): self.part.setdefault(c, o)
        if not self.part: raise SystemExit(f'no files of @fontsource/{name} below {FONTS}')
    def at(self, ch, size):
        k = self.part[ord(ch)], size
        if k not in self.made: self.made[k] = ImageFont.truetype(*k)
        return self.made[k]
