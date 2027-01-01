"""Estimate ground profiles from Mapzen Terrarium pixel values.

Ground heights describe the terrain below bridges and above tunnels. They
are not measurements of the walking or cycling surface or a routing model.
"""

from functools import lru_cache
from statistics import median

from PIL import Image

from sampling import footprint
from terrain_cache import key


def tile_reader(directory):
    # Access is spatially clustered within a path. Hold at most 32 decoded
    # tiles, not a full-country mosaic.
    @lru_cache(maxsize=32)
    def read(tile):
        with Image.open(directory / key(tile)) as image:
            return image.convert("RGBA")
    return read


def terrain_height(point, read):
    value = 0.0
    for tile, pixel, weight in footprint(point):
        r, g, b, alpha = read(tile).getpixel(pixel)
        metres = 256 * r + g + b / 256 - 32768
        # Masked pixels, bathymetry or values outside a plausible Korean
        # ground range invalidate a sample, even along a tile edge.
        if alpha != 255 or not -10 <= metres <= 2050:
            return None
        value += metres * weight
    return value


def smooth(values):
    """Preserve endpoints. Dampen isolated pixel noise and small reversals."""
    mid = [
        median((a, b, c)) for a, b, c in zip(values, values[1:], values[2:])
    ]
    cleaned = [values[0], *mid, values[-1]]
    heights = [
        round((a + 2 * b + c) / 4) for a, b, c in zip(cleaned, cleaned[1:], cleaned[2:])
    ]
    return [round(values[0]), *heights, round(values[-1])]


def changes(heights, threshold=5):
    """Count only sustained reversals above the vertical noise floor.

    A shallow but continuous climb still counts. Testing each sample delta
    independently would discard a long approach with a gentle gradient.
    """
    base = extreme = heights[0]
    sign = 0
    gain = loss = 0
    for value in heights[1:]:
        if not sign:
            if abs(value - base) >= threshold:
                sign = 1 if value > base else -1
                extreme = value
        elif sign * (value - extreme) >= 0:
            extreme = value
        elif sign * (extreme - value) >= threshold:
            gain += max(0, extreme - base)
            loss += max(0, base - extreme)
            base, extreme, sign = extreme, value, -sign
    if sign:
        gain += max(0, extreme - base)
        loss += max(0, base - extreme)
    return gain, loss


def profile(points, read):
    if len(points) < 5:
        return None
    values = [terrain_height(point, read) for point in points]
    if None in values:
        return None
    heights = smooth(values)
    gain, loss = changes(heights)
    return dict(heights=heights, gainM=gain, lossM=loss)
