// What is written in a room, in Korean as on the spot: one picture holds all of it and one mesh shows it. The English comes with the E key.
export const FONT = 'Pretendard Variable, Pretendard, "Noto Sans KR", sans-serif';

/** size: side of the picture in px */
export function createSheet(size) {
  const canvas = document.createElement('canvas'), g = canvas.getContext('2d'), cells = [], pos = [], uv = [], col = [], idx = [];
  canvas.width = canvas.height = size;
  g.fillStyle = '#fff'; g.fillRect(0, 0, size, size); g.textBaseline = 'alphabetic';
  return {
    g,
    write(t, x, y, px, colour, weight = 400) { g.font = `${weight} ${px}px ${FONT}`; g.fillStyle = colour; g.fillText(t, x, y); },
    /** the lines of a text that is `wide` px at most, in the font that is set */
    wrap(text, wide) {
      const out = [''];
      for (const word of text.split(' ')) { const t = out.at(-1) ? out.at(-1) + ' ' + word : word; if (g.measureText(t).width > wide && out.at(-1)) out.push(word); else out[out.length - 1] = t; }
      return out;
    },
    /** paints a cell of the picture -> its number for put() */
    cell(x, y, w, h, back, f) {
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip(); g.translate(x, y); g.fillStyle = back; g.fillRect(0, 0, w, h); f(w, h); g.restore();
      return cells.push([x / size, 1 - (y + h) / size, (x + w) / size, 1 - y / size]) - 1;
    },
    /** hangs a cell in the room: x, y, z of the middle of its lower edge, w x h metres, tilt: leaning back */
    put(id, x, y, z, w, h, yaw, tilt, bright) {
      const [u0, v0, u1, v1] = cells[id], c = Math.cos(yaw), s = Math.sin(yaw), n = pos.length / 3;
      for (const [a, b, u, v] of [[-1, 0, u0, v0], [1, 0, u1, v0], [1, 1, u1, v1], [-1, 1, u0, v1]]) { const q = a * w / 2, k = -b * h * Math.sin(tilt); pos.push(x + c * q + s * k, y + b * h * Math.cos(tilt), z - s * q + c * k); uv.push(u, v); col.push(bright, bright, bright); }
      idx.push(n, n + 1, n + 2, n, n + 2, n + 3);
    },
    mesh(THREE, name) {
      const geo = new THREE.BufferGeometry(), A = THREE.BufferAttribute, map = new THREE.CanvasTexture(canvas);
      geo.setAttribute('position', new A(new Float32Array(pos), 3)); geo.setAttribute('uv', new A(new Float32Array(uv), 2)); geo.setAttribute('color', new A(new Float32Array(col), 3)); geo.setIndex(idx);
      geo.computeBoundingSphere();
      map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
      const mesh = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map, vertexColors: true, side: THREE.DoubleSide }));
      mesh.name = name;
      return { mesh, dispose() { map.dispose(); mesh.material.dispose(); geo.dispose(); } };
    },
  };
}
