#!/usr/bin/env python3
"""Pictures of the hanok of Eunpyeong and Buam-dong: public/models/heroes/tex/{eunpyeong,buam}-atlas.jpg, 512 x 512 like bukchon-atlas.jpg.

The village was built from 2014 on. Its timber is still light, its plaster clean, and yard walls and wall feet are of pale grey brick, where
Bukchon has dark old timber and red brick. Buam-dong keeps the old timber but has black brick. Every row keeps its place, only the colours change, so nothing is drawn twice and no photograph is used.
The shades are estimates by eye. Run after atlas.py: python3 scripts/bukchon/atlas-looks.py   (needs numpy and Pillow)
"""
import os
import numpy as np
from PIL import Image

TEX = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../public/models/heroes/tex')
img = np.asarray(Image.open(os.path.join(TEX, 'bukchon-atlas.jpg')).convert('RGB'), np.float32).copy()
rng = np.random.default_rng(81)
lum = img @ np.array((.3, .59, .11), np.float32)
warm = img[..., 0] - img[..., 2]

# timber: the same grain, lighter and more yellow
wood = np.clip((warm - 14) / 16, 0, 1) * np.clip((165 - lum) / 25, 0, 1)
wood[176:232] = 0
light = np.stack([lum * 1.5 + 18, lum * 1.05 + 11, lum * .68 + 8], axis=-1)
img = img * (1 - wood[..., None]) + light * wood[..., None]

# plaster without the stains of a hundred years
plaster = np.clip((lum - 176) / 24, 0, 1)
plaster[112:232] = 0
plaster[:112][:, :] *= 1
clean = np.array((238, 235, 226), np.float32) * (1 + .015 * (rng.random(lum.shape)[..., None] - .5))
img = img * (1 - plaster[..., None]) + clean * plaster[..., None]

# granite blocks and brick: pale grey, light joints
img[112:176] = np.clip(img[112:176] * .72 + np.array((66, 64, 58), np.float32), 0, 232)
b = lum[176:232, :, None]
img[176:232] = np.clip(np.array((1, .985, .95), np.float32) * (118 + b * .52), 0, 226)

def save(name, img):
    path = os.path.join(TEX, name)
    Image.fromarray(np.clip(img, 0, 255).astype(np.uint8)).save(path, quality=86, optimize=True)
    print(name, os.path.getsize(path))


save('eunpyeong-atlas.jpg', img)

# Buam-dong: the old picture with black brick (Mugyewon and the houses beside it) and yellowish rough stone
img = np.asarray(Image.open(os.path.join(TEX, 'bukchon-atlas.jpg')).convert('RGB'), np.float32).copy()
img[176:232] = np.array((1, .99, .96), np.float32) * np.clip((b - 88) * 1.35 + 50, 34, 205)
img[112:176] *= np.array((1.04, .97, .82), np.float32)
save('buam-atlas.jpg', img)
