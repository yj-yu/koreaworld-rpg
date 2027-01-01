// Fixed orthographic views of a small cutaway. Draw only on a player action,
// without creating a second WebGL context alongside the world renderer.
// Preserve the nearest object's handle at each pixel for touch picking.
export const FLOOR = 100;

const channels = new Map();
function rgb(color) {
  if (!channels.has(color)) {
    const v = parseInt(color.slice(1), 16);
    channels.set(color, [v >> 16, (v >> 8) & 255, v & 255]);
  }
  return channels.get(color);
}

function surface(color, light, dusk) {
  const [r, g, b] = rgb(color);
  const channel = (n, k) => Math.max(0, Math.min(255, Math.round(n * light * k)));
  return [channel(r, dusk ? .78 : 1), channel(g, dusk ? .73 : 1), channel(b, dusk ? 1.02 : 1)];
}

export function camera(width, height, quarter, overhead = false) {
  const angle = (quarter + .5) * Math.PI / 2;
  const pitch = overhead ? 1.31 : .62;
  const c = Math.cos(angle), s = Math.sin(angle);
  const up = Math.cos(pitch), down = Math.sin(pitch);
  const scale = Math.min(width / 11.4, height / (down * 10.4 + up * 3.1));
  function project(x, y, z) {
    const side = x * c - z * s;
    const near = x * s + z * c;
    return [
      width / 2 + scale * side,
      height / 2 + scale * (near * down - (y - 1.08) * up),
      near * up + y * down,
    ];
  }
  return { project, east: s > 0, south: c > 0 };
}

// Retain hit IDs for the whole view, but paint in horizontal strips.
// Keep signed IDs for empty space, furniture and FLOOR + tile index.
export const MAX_WIDTH = 540;
export const STRIP = 24;

export function raster(width, height) {
  const depth = new Float32Array(width * STRIP);
  const tags = new Int16Array(width * height);
  const pixels = new Uint8ClampedArray(width * STRIP * 4);
  let top = 0;
  const bytes = depth.byteLength + tags.byteLength + pixels.byteLength;

  // The projected depth is affine over a triangle. Evaluate the three
  // edge equations once at the beginning of a row and step across.
  function triangle(a, b, c, shade, tag) {
    const x0 = Math.max(0, Math.ceil(Math.min(a[0], b[0], c[0]) - .5));
    const x1 = Math.min(width - 1, Math.floor(Math.max(a[0], b[0], c[0]) - .5));
    const y0 = Math.max(top, Math.ceil(Math.min(a[1], b[1], c[1]) - .5));
    const y1 = Math.min(top + STRIP - 1, height - 1, Math.floor(Math.max(a[1], b[1], c[1]) - .5));
    const bx = b[0] - a[0], by = b[1] - a[1];
    const cx = c[0] - a[0], cy = c[1] - a[1];
    const det = bx * cy - cx * by;
    if (Math.abs(det) < 1e-8) return;
    const du = cy / det, dv = -by / det;
    for (let y = y0; y <= y1; y++) {
      const dy = y + .5 - a[1];
      const dx = x0 + .5 - a[0];
      let u = (cy * dx - cx * dy) / det;
      let v = (bx * dy - by * dx) / det;
      for (let x = x0; x <= x1; x++, u += du, v += dv) {
        if (u < -1e-7 || v < -1e-7 || u + v > 1.0000001) continue;
        const i = (y - top) * width + x;
        const z = a[2] + u * (b[2] - a[2]) + v * (c[2] - a[2]);
        if (z < depth[i]) continue;
        depth[i] = z;
        tags[y * width + x] = tag;
        const k = 4 * i;
        pixels[k] = shade[0];
        pixels[k + 1] = shade[1];
        pixels[k + 2] = shade[2];
        pixels[k + 3] = 255;
      }
    }
  }
  function draw(polygons, view, dusk, paint) {
    tags.fill(-1);
    const bands = Array.from({ length: Math.ceil(height / STRIP) }, () => []);
    for (const { points, color, light, tag, glow } of polygons) {
      const p = points.map(v => view.project(...v));
      const shade = surface(color, light, dusk && !glow);
      const face = { p, shade, tag };
      const ys = p.map(v => v[1]);
      const first = Math.max(0, Math.floor(Math.min(...ys) / STRIP));
      const last = Math.min(bands.length - 1, Math.floor(Math.max(...ys) / STRIP));
      for (let i = first; i <= last; i++) bands[i].push(face);
    }
    for (const [index, faces] of bands.entries()) {
      top = index * STRIP;
      pixels.fill(0);
      depth.fill(-Infinity);
      for (const { p, shade, tag } of faces) {
        for (let i = 2; i < p.length; i++) triangle(p[0], p[i - 1], p[i], shade, tag);
      }
      paint?.(pixels, top, Math.min(STRIP, height - top));
    }
  }
  function pick(x, y) {
    if (!(x >= 0 && x < width && y >= 0 && y < height)) return -1;
    return tags[Math.floor(y) * width + Math.floor(x)];
  }
  return { width, height, bytes, draw, pick };
}
