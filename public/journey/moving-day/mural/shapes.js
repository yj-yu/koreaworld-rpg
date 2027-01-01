// A twenty by sixteen wall. Geometry is sampled once at cell centres.
// Each bit identifies one brick. Masks are never written to the save file.
export const width = 20;
export const height = 16;
export const area = width * height;
export const all = (1n << BigInt(area)) - 1n;
export const bit = i => 1n << BigInt(i);

function sample(inside) {
  let mask = 0n;
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      if (inside(x + .5, y + .5)) mask |= bit(y * width + x);
    }
  }
  return mask;
}

export function rect(left, top, w, h) {
  return sample((x, y) => x >= left && x < left + w && y >= top && y < top + h);
}

export function oval(cx, cy, rx, ry = rx) {
  return sample((x, y) => ((x - cx) / rx) ** 2 + ((y - cy) / ry) ** 2 <= 1);
}

export function polygon(...points) {
  return sample((x, y) => {
    let inside = false;
    let [ax, ay] = points[points.length - 1];
    for (const [bx, by] of points) {
      if ((ay > y) !== (by > y) && x < ax + (bx - ax) * (y - ay) / (by - ay)) inside = !inside;
      ax = bx;
      ay = by;
    }
    return inside;
  });
}

export function mirror(mask) {
  let reflected = 0n;
  for (let i = 0; i < area; i++) {
    if ((mask & bit(i)) !== 0n) reflected |= bit(i + width - 1 - 2 * (i % width));
  }
  return reflected;
}

export function count(mask) {
  let n = 0;
  while (mask) {
    mask &= mask - 1n;
    n++;
  }
  return n;
}

export function eachCell(mask, fn) {
  for (let i = 0; i < area; i++) {
    if ((mask & bit(i)) !== 0n) fn(i % width, Math.floor(i / width));
  }
}
