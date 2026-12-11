#!/usr/bin/env python3
"""Convert Poly Haven CC0 PBR maps into the 512 px WebP files used by the wall shader.

Usage: python3 -I scripts/textures/build-facade-pbr.py <src_dir> <out_dir>

<src_dir> holds the 2k PNG maps from the public Poly Haven API (https://api.polyhaven.com/files/<id>):
  red_brick_03_{diff,nor_gl,disp}.png, painted_concrete_diff.png, painted_plaster_wall_diff.png,
  long_white_tiles_diff.png (all CC0-1.0, https://polyhaven.com/license).
Writes (512x512, tileable):
  villa_brick_albedo.webp  sRGB albedo, large scale light gradient flattened, mortar joints desaturated
                           (from the displacement map) so the shader can find them by saturation
  villa_brick_normal.webp  OpenGL tangent normal, area-averaged and renormalised
  roof_coat_albedo.webp    sRGB albedo of green painted concrete (Korean urethane roof coating stand-in)
  plaster_detail.webp      linear luminance ratio r stored as 0.5 + (r - 1) * gain / 2, gain 2 (r 0.5..1.5)
  tile_detail.webp         same encoding with gain 1 (r 0..2), rotated 90 degrees (horizontal long tiles)
Prints the linear means that the shader constants in scripts/patches/facade-pbr.mjs use.
Needs Pillow and numpy. No network access.
"""
import sys, os
import numpy as np
from PIL import Image

S = 512

def load(p):
    a = np.asarray(Image.open(p)).astype(np.float64)
    a = a / (65535.0 if a.max() > 255 else 255.0)
    return a[..., :3] if a.ndim == 3 else a

def to_lin(c): return np.where(c <= 0.04045, c / 12.92, ((c + 0.055) / 1.055) ** 2.4)
def to_srgb(c): c = np.clip(c, 0, 1); return np.where(c <= 0.0031308, c * 12.92, 1.055 * c ** (1 / 2.4) - 0.055)

def resize(a, n=S):
    """Area resize per channel in float (the sources are square powers of two)."""
    f = a.shape[0] // n
    if a.ndim == 2: return a.reshape(n, f, n, f).mean(axis=(1, 3))
    return a.reshape(n, f, n, f, a.shape[2]).mean(axis=(1, 3))

def wrap_blur(a, sigma):
    """Gaussian blur with wrap-around, so the result still tiles."""
    n = a.shape[0]; k = np.fft.fftfreq(n)
    g = np.exp(-2 * (np.pi * sigma) ** 2 * (k[:, None] ** 2 + k[None, :] ** 2))
    if a.ndim == 2: return np.real(np.fft.ifft2(np.fft.fft2(a) * g))
    return np.stack([np.real(np.fft.ifft2(np.fft.fft2(a[..., i]) * g)) for i in range(a.shape[2])], -1)

def flatten(lin, sigma=96, keep=0.25):
    """Divide out baked low-frequency lighting (keep a little of it so the photo does not look flat)."""
    lum = lin @ [0.2126, 0.7152, 0.0722]
    low = wrap_blur(lum, sigma); low = low / low.mean()
    return lin / (low ** (1 - keep))[..., None]

def ratio_map(lin, rot=False, gain=2.0):
    lum = lin @ [0.2126, 0.7152, 0.0722]
    lum = lum / wrap_blur(lum, 96)  # flatten lighting, mean ~1
    v = np.clip(0.5 + (lum / lum.mean() - 1) * gain * 0.5, 0, 1)
    return np.rot90(v) if rot else v

def save_rgb(a, path, q):
    Image.fromarray(np.round(np.clip(a, 0, 1) * 255).astype(np.uint8), 'RGB').save(path, 'WEBP', quality=q, method=6)

def main(src, out):
    os.makedirs(out, exist_ok=True)
    P = lambda n: os.path.join(src, n)
    # brick albedo
    b = flatten(resize(to_lin(load(P('red_brick_03_diff.png')))))
    # Mortar joints (low displacement) made neutral grey, so the shader can tell mortar from brick by saturation
    d = load(P('red_brick_03_disp.png')); d = resize(d[..., 0] if d.ndim == 3 else d); d = d / d.max()
    m = 1 - np.clip((d - 0.33) / 0.09, 0, 1); m = (m * m * (3 - 2 * m))[..., None]
    b = b * (1 - m) + (b @ [0.2126, 0.7152, 0.0722])[..., None] * [1.0, 0.99, 0.97] * m
    save_rgb(to_srgb(b), os.path.join(out, 'villa_brick_albedo.webp'), 84)
    # one grey 1024 px atlas (one sampler for four maps), image quadrants:
    #   top left: roof coating luminance, sRGB encoded    top right: plaster ratio, gain 2
    #   bottom left: tile ratio, gain 1, rotated 90 deg   bottom right: brick height (mortar low)
    roof = to_srgb(flatten(resize(to_lin(load(P('painted_concrete_diff.png')))), keep=0.4) @ [0.2126, 0.7152, 0.0722])
    plas = ratio_map(resize(to_lin(load(P('painted_plaster_wall_diff.png')))), False, 2.0)
    tile = ratio_map(resize(to_lin(load(P('long_white_tiles_diff.png')))), True, 1.0)
    at = np.zeros((2 * S, 2 * S))
    at[:S, :S], at[:S, S:], at[S:, :S], at[S:, S:] = roof, plas, tile, d[..., 0]
    save_rgb(np.repeat(at[..., None], 3, 2), os.path.join(out, 'facade_detail_atlas.webp'), 82)
    # report decoded means (what the GPU sees)
    d = to_lin(np.asarray(Image.open(os.path.join(out, 'villa_brick_albedo.webp')).convert('RGB')) / 255.0)
    print('villa_brick_albedo linear mean rgb', np.round(d.reshape(-1, 3).mean(0), 4).tolist(), 'lum', round(float((d @ [0.2126, 0.7152, 0.0722]).mean()), 4))
    a = np.asarray(Image.open(os.path.join(out, 'facade_detail_atlas.webp')).convert('RGB'))[..., 0] / 255.0
    for n, q in (('roof (linear lum)', to_lin(a[:S, :S])), ('plaster', a[:S, S:]), ('tile', a[S:, :S]), ('brick height', a[S:, S:])):
        print(n, 'mean', round(float(q.mean()), 4), 'p5/p95', np.round(np.percentile(q, [5, 95]), 3).tolist())

if __name__ == '__main__':
    main(sys.argv[1], sys.argv[2])
