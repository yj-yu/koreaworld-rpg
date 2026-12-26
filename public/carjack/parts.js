// 교통 팩에 없는 부품 정보: public/data/traffic-parts.json (scripts/bake-fleet-models.mjs가 굽는다)
// 순찰차 무늬(경찰 마크, POLICE 글씨): 교통 팩은 정점색 메시만 담아 운전용 순찰차의 무늬 판이 빠진다. 판 꼭짓점은 모델 좌표, 부품별.
// 운전석 앞문: 교통 차종마다 문 삼각형 범위와 경첩 자세
// 무늬 그림: public/data/fleet-meta.json markings, 운전용 모델(src/fleet/models.js markings())과 같은 순서로 그린다.
import { restCanvas } from '../lib/canvas-rest.js';
export function createParts(THREE) {
  let mat = null, parts = null, all = null, streets = [], doors = null;
  const geo = (pos, uv) => {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.computeVertexNormals();
    return g;
  };
  function material(M) {
    const cv = Object.assign(document.createElement('canvas'), { width: 1024, height: 512 }), c = cv.getContext('2d');
    const poly = (col, pts) => { c.fillStyle = col; c.beginPath(); c.moveTo(...pts[0]); for (let i = 1; i < pts.length; i++) c.lineTo(...pts[i]); c.closePath(); c.fill(); };
    c.save(); c.translate(128, 124);
    for (const [col, s] of M.shields) { c.save(); c.scale(s, s); c.fillStyle = col; c.beginPath(); c.moveTo(...M.shield[0]); for (let i = 1; i < M.shield.length; i++) c.bezierCurveTo(...M.shield[i]); c.fill(); c.restore(); }
    for (const s of [-1, 1]) { c.save(); c.scale(s, 1); for (const [col, pts] of M.symPolys) poly(col, pts); c.restore(); }
    poly(...M.crown);
    c.textAlign = 'center';
    for (const [col, font, txt, x, y, inSave] of M.texts) { if (!inSave && c.getTransform().e > 1) c.restore(); c.textAlign = 'center'; c.fillStyle = col; c.font = font; c.fillText(txt, x, y); } // restore()가 정렬도 되돌린다
    const map = Object.assign(restCanvas(new THREE.CanvasTexture(cv)), { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 });
    return new THREE.MeshStandardMaterial({ map, roughness: .59, alphaTest: .16, side: THREE.DoubleSide, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -1 });
  }
  const json = r => (r.ok ? r.json() : Promise.reject(Error(r.url)));
  Promise.all([fetch(new URL('data/traffic-parts.json', document.baseURI)).then(json), fetch(new URL('data/fleet-meta.json', document.baseURI)).then(json)]).then(([P, F]) => {
    doors = P?.doors || null; for (const k in doors || {}) doors[k].key = k;
    if (!F?.markings || !P?.prints) return;
    mat = material(F.markings); parts = {};
    const pos = [], uv = [];
    for (const [k, v] of Object.entries(P.prints)) { parts[k] = geo(v.pos, v.uv); pos.push(...v.pos); uv.push(...v.uv); }
    all = geo(pos, uv);
  }).catch(() => {});

  return {
    get ready() { return !!mat; },
    // 같은 모델의 변형(승합, 해치 등)은 삼각형 수로 가린다
    door(model, tris) {
      for (const k in doors || {}) if (k.startsWith(model + ':') && doors[k].tris === tris) return doors[k];
      return null;
    },
    // 그 차의 문 하나(0 운전석, 1 조수석, 2 왼쪽 뒤, 3 오른쪽 뒤): 삼각형 범위, 경첩, 바깥쪽, 미닫이인지. 없으면 null
    leaf(model, tris, key) {
      const d = this.door(model, tris), m = d?.more?.[key];
      if (d && d.name === 'door-' + key) return { t0: d.door[0], n: d.door[1], at: d.at, side: 1, slide: d.mode === 'slide' };
      return m ? { t0: m[0], n: m[1], at: m.slice(2, 5), side: Math.sign(m[2]), slide: !!m[5] } : null;
    },
    // 길거리 순찰차: 교통 배치(rIM)의 인스턴스 행렬을 그대로 같이 쓴다. 그리는 수는 그리기 직전에 맞춘다(한 프레임 어긋난 빈 무늬 방지).
    street(r) {
      const list = mat && r?.parent ? [r, r.std, r.far, ...r.own || []].filter(Boolean) : []; // 디테일, 일반, 먼 차 배치, 찌그러진 차(traffic-ext/street-dents.js)
      for (const m of streets) if (!list.includes(m.src)) { m.removeFromParent(); if (m.geometry !== all) m.geometry.dispose(); }
      streets = list.map(src => {
        let m = streets.find(x => x.src === src);
        if (!m) {
          m = new THREE.InstancedMesh(src.press?.(all) || all, mat, 1);
          m.name = 'traffic-police-prints'; m.src = src; m.instanceMatrix = src.instanceMatrix;
          m.frustumCulled = false; m.castShadow = false; m.receiveShadow = true; m.matrixAutoUpdate = false;
          m.onBeforeRender = () => { m.count = src.count; };
        }
        if (m.parent !== src.parent) src.parent.add(m);
        m.matrix.copy(src.matrix); m.matrixWorldNeedsUpdate = true;
        m.visible = src.visible && src.count > 0;
        return m;
      });
    },
    // 빼앗은 순찰차(교통 무늬 skin)에 붙인다. 부품 이름별 메시(문은 문짝을 따라 옮겨 단다)
    dress(m) {
      if (!mat) return null;
      const out = {};
      for (const [k, g] of Object.entries(parts)) { const o = new THREE.Mesh(g, mat); o.name = 'prints-' + k; out[k] = o; m.add(o); }
      return out;
    },
  };
}
