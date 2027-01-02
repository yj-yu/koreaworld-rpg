import { batch } from './gocheok-mesh.js';
import { sheet } from './shapes.js';

// Shadow footprints and soft, stretched reflections in the polished stone.
// One set of decals per visible space. They use the same dimensions as the
// objects above them and leave the render target and world shadows alone.
export function lightSheet(T) {
  return sheet(T, 1024, 512, (g) => {
    function fade(at, colors) {
      const ramp = g.createLinearGradient(0, at, 0, at + 248);
      colors.forEach((v, i) => ramp.addColorStop(i / (colors.length - 1), 'rgba(255,255,255,' + v + ')'));
      return ramp;
    }
    function glow(x, y) {
      const light = g.createRadialGradient(x, y, 0, x, y, 122);
      [1, 0.8, 0.36, 0.12, 0.025, 0].forEach((v, i) => light.addColorStop(i / 5, 'rgba(255,255,255,' + v + ')'));
      g.fillStyle = light;
      g.fillRect(x - 125, y - 125, 250, 250);
    }
    glow(128, 128);
    for (let i = 0; i < 64; i++) {
      g.fillStyle = 'rgba(255,255,255,.031)';
      g.fillRect(259 + i, 3 + i, 250 - 2 * i, 250 - 2 * i);
    }
    g.fillStyle = fade(0, [0.95, 0.7, 0.3, 0.08, 0]);
    g.fillRect(514, 0, 250, 252);
    g.fillStyle = fade(0, [0, 0.13, 0.62, 0.87, 0.91, 0.87, 0.62, 0.13, 0]);
    for (let j = 0; j < 36; j++) {
      g.globalAlpha = 0.035;
      g.fillRect(768 + j, 0, 255 - 2 * j, 252);
    }
    g.globalAlpha = 1;
    // Broken glints of light along the joints of the curtain wall.
    for (let i = 0; i < 24; i++) {
      g.fillStyle = fade(256, [0, 0.03, 0.18, 0.23, 0.04, 0]);
      g.fillRect(i * 42, 256, 38, 250);
    }
  });
}

export function illumination(T, atlas, root) {
  const b = batch(T);
  function patch(x, z, w, d, y, color, kind) {
    const l = x - w / 2,
      r = x + w / 2,
      f = z - d / 2,
      t = z + d / 2;
    b.quad(
      [l, y, t],
      [r, y, t],
      [r, y, f],
      [l, y, f],
      color,
      kind === 4 ? [0.001, 0.02, 0.999, 0.49] : [kind / 4 + 0.002, 0.505, (kind + 1) / 4 - 0.002, 0.997],
    );
  }
  return {
    shade(x, z, w, d, y = 0, round = false) {
      patch(x, z, w + 1.4, d + 1.4, y + 0.022, '#131722', round ? 0 : 1);
    },
    edge(x, z, w, d, y = 0) {
      patch(x, z, w, d, y + 0.017, '#192337', 2);
    },
    sheen(x, z, w, d, y = 0, color = '#fff9ee') {
      patch(x, z, w, d, y + 0.018, color, 3);
    },
    glazing(x, z, w, d, y = 0) {
      patch(x, z, w, d, y + 0.016, '#e4f5ff', 4);
    },
    finish() {
      const mesh = b.mesh('floor-light', atlas.spill);
      Object.assign(mesh.material, { transparent: true, depthWrite: false, opacity: 0.57 });
      mesh.renderOrder = 1;
      root.add(mesh);
    },
  };
}
