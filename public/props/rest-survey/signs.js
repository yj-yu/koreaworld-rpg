// Name boards of the surveyed rest areas near the player, all in one mesh with one texture: the surveyed name and what the survey says
// is there. Korean, as on the road. The board itself and its place are estimated.
import { SIGN, middleOf } from './frame.js';

const ROWS = 4, W = 512, ROW = 128, REACH = 500;
export const signText = s => [s.name || (s.kind === 2 ? '졸음쉼터' : '휴게소'), [s.gas && '주유소', s.lpg && 'LPG', s.ev && '전기차 충전', s.toilet && '화장실'].filter(Boolean).join('  ') || (s.toward ? s.toward + ' 방향' : '주차')];

export function createRestSigns({ THREE, scene, heightAt }) {
  let mesh = null, cv = null, shown = '';
  function draw(list) {
    if (typeof document === 'undefined') return;
    if (!mesh) {
      cv = document.createElement('canvas'); cv.width = W; cv.height = ROW * ROWS;
      const map = new THREE.CanvasTexture(cv); map.colorSpace = THREE.SRGBColorSpace;
      mesh = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshBasicMaterial({ map, side: THREE.DoubleSide })); mesh.name = 'rest-signs'; scene.add(mesh);
    }
    const c = cv.getContext?.('2d'), pos = [], uv = [], idx = []; if (!c) return;
    list.forEach(([s, b], i) => {
      const [name, what] = signText(s), y0 = i * ROW;
      c.fillStyle = s.kind === 2 ? '#1b5fa8' : '#17693a'; c.fillRect(0, y0, W, ROW); c.strokeStyle = '#fff'; c.lineWidth = 4; c.strokeRect(6, y0 + 6, W - 12, ROW - 12);
      c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.font = 'bold 56px sans-serif'; c.fillText(name, W / 2, y0 + 46, W - 40); c.font = 'bold 30px sans-serif'; c.fillText(what, W / 2, y0 + 97, W - 40);
      // Across the road, facing the traffic that comes along (ux, uz).
      const y = heightAt(b.x, b.z) + 3.3, n = pos.length / 3, x = b.x - s.ux * .12, z = b.z - s.uz * .12;
      for (const [p, q] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) { pos.push(x - s.uz * p * 2.6, y + q * .65, z + s.ux * p * 2.6); uv.push((p + 1) / 2, 1 - (y0 + (1 - q) / 2 * ROW) / (ROW * ROWS)); }
      idx.push(n, n + 1, n + 2, n + 1, n + 3, n + 2);
    });
    const g = mesh.geometry; g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx); g.computeBoundingSphere();
    mesh.material.map.needsUpdate = true;
  }
  return {
    update(sites, p) {
      const list = sites.map(s => [s, s.buildings.find(b => b.kind === SIGN)]).filter(([s, b]) => b && Math.hypot(b.x - p.x, b.z - p.z) < REACH && Number.isFinite(heightAt(b.x, b.z))).sort((a, b) => Math.hypot(a[1].x - p.x, a[1].z - p.z) - Math.hypot(b[1].x - p.x, b[1].z - p.z)).slice(0, ROWS);
      const key = list.map(([s, b]) => middleOf(s).map(Math.round) + ':' + heightAt(b.x, b.z).toFixed(1)).sort().join('|');
      if (key !== shown) { shown = key; if (list.length) draw(list); }
      if (mesh) mesh.visible = list.length > 0;
    },
    dispose() { if (!mesh) return; mesh.removeFromParent(); mesh.geometry.dispose(); mesh.material.map.dispose(); mesh.material.dispose(); mesh = null; },
  };
}
