// External lazy module (public/app-ext/road-arrows.js):
// Renders real Seoul pavement directional turn arrows from Seoul T-GIS A055_P
// compiled into public/data/seoul-turn-arrows.bin (250m grid-indexed binary).
//
// Verified DRN convention (from Seoul T-GIS A055_P on Teheran-ro & Gangnam-daero):
//   DRN is degrees CCW from East (+X): 0=East(+X), 90=North(-Z), 180=West(-X), 270=South(+Z).
//   Forward unit vector in KO-OP local XZ is (fx = cos(rad), fz = -sin(rad)).
//
// Zero imports allowed in public/app-ext modules (all deps passed via __lib).
export default function makeRoadArrows(__lib) {
  const { THREE, assetUrl } = __lib;

  const CELL_SIZE = 250;
  const SEOUL_MAX_X = 22000;
  const SEOUL_MAX_Z = 18000;
  const MAX_INSTANCES = 600;
  const VIEW_RADIUS = 130;
  const MOVE_THRESH = 20;
  const Y_OFFSET = 0.055;
  const SLOPE_HALF = 1.5;

  const ARROW_KINDS = [
    'straight',      // 0: 007 직진
    'left',          // 1: 005 좌회전
    'right',         // 2: 006 우회전
    'straight_left', // 3: 008 직진과 좌회전
    'straight_right',// 4: 009 직진과 우회전
    'uturn',         // 5: 010 유턴
    'left_uturn',    // 6: 011 좌회전과 유턴
    'left_right',    // 7: 013 좌우회전
    'all_three',     // 8: 014 직좌우회전
    'straight_uturn',// 9: 015 직진 및 유턴
    'yield',         // 10: 021 양보
    'bicycle',       // 11: 022/023 자전거도로
  ];

  function cellKey(gx, gz) {
    return (gx + 32768) * 65536 + (gz + 32768);
  }

  function parseArrowsBinary(buf) {
    if (!buf) throw new Error('Empty road-arrows buffer');
    const dv = ArrayBuffer.isView(buf)
      ? new DataView(buf.buffer, buf.byteOffset, buf.byteLength)
      : new DataView(buf);
    if (dv.byteLength < 16) throw new Error('Truncated SARW header');
    if (dv.getUint8(0) !== 0x53 || dv.getUint8(1) !== 0x41 || dv.getUint8(2) !== 0x52 || dv.getUint8(3) !== 0x57) {
      throw new Error('Invalid SARW magic');
    }
    const version = dv.getUint16(4, true);
    if (version !== 1) throw new Error(`Unsupported SARW version: ${version}`);
    const flags = dv.getUint16(6, true);
    const count = dv.getUint32(8, true);
    const cellCount = dv.getUint32(12, true);
    const recBase = 16 + cellCount * 12;
    const expectedBytes = recBase + count * 12;
    if (dv.byteLength < expectedBytes) {
      throw new Error(`Truncated SARW body: got ${dv.byteLength}, need ${expectedBytes}`);
    }

    const cells = new Map();
    let offset = 0;
    for (let i = 0; i < cellCount; i++) {
      const o = 16 + i * 12;
      const gx = dv.getInt16(o, true);
      const gz = dv.getInt16(o + 2, true);
      const start = dv.getUint32(o + 4, true);
      const cnt = dv.getUint16(o + 8, true);
      const key = cellKey(gx, gz);
      if (cells.has(key) || start !== offset || !cnt || start + cnt > count) throw new Error('Invalid SARW directory');
      offset += cnt;
      cells.set(key, { start, cnt });
    }
    if (offset !== count) throw new Error('Incomplete SARW directory');
    return { version, flags, count, cellCount, recBase, dv, cells };
  }

  function queryCells(data, px, pz, radius = VIEW_RADIUS, maxCount = MAX_INSTANCES) {
    if (!data || !data.cells) return [];
    const r2 = radius * radius;
    const gx0 = Math.floor((px - radius) / CELL_SIZE);
    const gx1 = Math.floor((px + radius) / CELL_SIZE);
    const gz0 = Math.floor((pz - radius) / CELL_SIZE);
    const gz1 = Math.floor((pz + radius) / CELL_SIZE);
    const dv = data.dv;
    const recBase = data.recBase;
    const out = [];

    for (let gx = gx0; gx <= gx1; gx++) {
      for (let gz = gz0; gz <= gz1; gz++) {
        const cell = data.cells.get(cellKey(gx, gz));
        if (!cell) continue;
        const end = cell.start + cell.cnt;
        for (let idx = cell.start; idx < end; idx++) {
          const o = recBase + idx * 12;
          const x = dv.getInt32(o, true) * 0.1;
          const z = dv.getInt32(o + 4, true) * 0.1;
          const dx = x - px;
          const dz = z - pz;
          const d2 = dx * dx + dz * dz;
          if (d2 > r2) continue;
          const deg = dv.getUint16(o + 8, true) * 0.1;
          const kind = dv.getUint8(o + 10);
          const len = dv.getUint8(o + 11) * 0.1;
          out.push({ x, z, deg, kind, len, d2 });
        }
      }
    }

    if (out.length > maxCount) {
      out.sort((a, b) => a.d2 - b.d2);
      out.length = maxCount;
    }
    return out;
  }

  // Draw crisp Korean pavement directional markings into a 512x512 (4x3) atlas.
  // In each cell, arrow tip points UP (small canvas Y -> v=1 -> local -Z forward).
  function createArrowAtlasTexture() {
    if (typeof document === 'undefined') return null;
    const canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    const ctx = canvas.getContext('2d');
    if (!ctx) return null;

    ctx.clearRect(0, 0, 512, 512);
    const cw = 512 / 4; // 128
    const ch = 512 / 3; // 170.667

    const PAINT = '#e8e6de';
    ctx.fillStyle = PAINT;
    ctx.strokeStyle = PAINT;
    ctx.lineCap = 'butt';
    ctx.lineJoin = 'miter';

    const drawHead = (x, y, ang, w = 20, h = 24) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(ang);
      ctx.beginPath();
      ctx.moveTo(0, -h * 0.65);
      ctx.lineTo(w * 0.5, h * 0.35);
      ctx.lineTo(-w * 0.5, h * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    };

    const drawShaft = (x1, y1, x2, y2, lw = 11) => {
      ctx.lineWidth = lw;
      ctx.beginPath();
      ctx.moveTo(x1, y1);
      ctx.lineTo(x2, y2);
      ctx.stroke();
    };

    for (let kind = 0; kind < 12; kind++) {
      const col = kind % 4;
      const row = Math.floor(kind / 4);
      const cx = col * cw + cw * 0.5;
      const cy = row * ch + ch * 0.5;
      const top = row * ch + 16;
      const bot = (row + 1) * ch - 16;

      ctx.save();
      ctx.globalAlpha = 0.9;
      ctx.fillStyle = PAINT;
      ctx.strokeStyle = PAINT;

      if (kind === 0) {
        // 0: straight
        drawShaft(cx, bot, cx, top + 20, 14);
        drawHead(cx, top + 16, 0, 32, 34);
      } else if (kind === 1) {
        // 1: left
        ctx.lineWidth = 13;
        ctx.beginPath();
        ctx.moveTo(cx + 14, bot);
        ctx.lineTo(cx + 14, cy + 4);
        ctx.quadraticCurveTo(cx + 14, cy - 20, cx - 10, cy - 20);
        ctx.lineTo(cx - 26, cy - 20);
        ctx.stroke();
        drawHead(cx - 32, cy - 20, -Math.PI / 2, 28, 30);
      } else if (kind === 2) {
        // 2: right
        ctx.lineWidth = 13;
        ctx.beginPath();
        ctx.moveTo(cx - 14, bot);
        ctx.lineTo(cx - 14, cy + 4);
        ctx.quadraticCurveTo(cx - 14, cy - 20, cx + 10, cy - 20);
        ctx.lineTo(cx + 26, cy - 20);
        ctx.stroke();
        drawHead(cx + 32, cy - 20, Math.PI / 2, 28, 30);
      } else if (kind === 3) {
        // 3: straight + left
        drawShaft(cx + 12, bot, cx + 12, top + 20, 12);
        drawHead(cx + 12, top + 16, 0, 26, 28);
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(cx + 12, cy + 16);
        ctx.quadraticCurveTo(cx + 12, cy - 6, cx - 12, cy - 6);
        ctx.lineTo(cx - 24, cy - 6);
        ctx.stroke();
        drawHead(cx - 30, cy - 6, -Math.PI / 2, 24, 24);
      } else if (kind === 4) {
        // 4: straight + right
        drawShaft(cx - 12, bot, cx - 12, top + 20, 12);
        drawHead(cx - 12, top + 16, 0, 26, 28);
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(cx - 12, cy + 16);
        ctx.quadraticCurveTo(cx - 12, cy - 6, cx + 12, cy - 6);
        ctx.lineTo(cx + 24, cy - 6);
        ctx.stroke();
        drawHead(cx + 30, cy - 6, Math.PI / 2, 24, 24);
      } else if (kind === 5) {
        // 5: u-turn (up right side, 180 deg left, down left side)
        ctx.lineWidth = 12;
        ctx.beginPath();
        ctx.moveTo(cx + 20, bot);
        ctx.lineTo(cx + 20, top + 34);
        ctx.arc(cx, top + 34, 20, 0, Math.PI, true);
        ctx.lineTo(cx - 20, cy + 14);
        ctx.stroke();
        drawHead(cx - 20, cy + 20, Math.PI, 26, 28);
      } else if (kind === 6) {
        // 6: left + u-turn
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(cx + 18, bot);
        ctx.lineTo(cx + 18, top + 32);
        ctx.quadraticCurveTo(cx + 18, top + 14, cx - 4, top + 14);
        ctx.lineTo(cx - 24, top + 14);
        ctx.stroke();
        drawHead(cx - 30, top + 14, -Math.PI / 2, 22, 22);
        ctx.beginPath();
        ctx.moveTo(cx + 18, cy + 6);
        ctx.arc(cx, cy + 6, 18, 0, Math.PI, true);
        ctx.lineTo(cx - 18, bot - 24);
        ctx.stroke();
        drawHead(cx - 18, bot - 18, Math.PI, 22, 22);
      } else if (kind === 7) {
        // 7: left + right
        drawShaft(cx, bot, cx, cy - 6, 12);
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 8);
        ctx.quadraticCurveTo(cx, cy - 16, cx - 22, cy - 16);
        ctx.lineTo(cx - 28, cy - 16);
        ctx.moveTo(cx, cy + 8);
        ctx.quadraticCurveTo(cx, cy - 16, cx + 22, cy - 16);
        ctx.lineTo(cx + 28, cy - 16);
        ctx.stroke();
        drawHead(cx - 34, cy - 16, -Math.PI / 2, 24, 24);
        drawHead(cx + 34, cy - 16, Math.PI / 2, 24, 24);
      } else if (kind === 8) {
        // 8: straight + left + right
        drawShaft(cx, bot, cx, top + 20, 11);
        drawHead(cx, top + 16, 0, 24, 26);
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(cx, cy + 16);
        ctx.quadraticCurveTo(cx, cy - 4, cx - 22, cy - 4);
        ctx.lineTo(cx - 28, cy - 4);
        ctx.moveTo(cx, cy + 16);
        ctx.quadraticCurveTo(cx, cy - 4, cx + 22, cy - 4);
        ctx.lineTo(cx + 28, cy - 4);
        ctx.stroke();
        drawHead(cx - 34, cy - 4, -Math.PI / 2, 22, 22);
        drawHead(cx + 34, cy - 4, Math.PI / 2, 22, 22);
      } else if (kind === 9) {
        // 9: straight + u-turn
        drawShaft(cx + 16, bot, cx + 16, top + 20, 11);
        drawHead(cx + 16, top + 16, 0, 24, 26);
        ctx.lineWidth = 10;
        ctx.beginPath();
        ctx.moveTo(cx + 16, cy + 8);
        ctx.arc(cx - 2, cy + 8, 18, 0, Math.PI, true);
        ctx.lineTo(cx - 20, bot - 24);
        ctx.stroke();
        drawHead(cx - 20, bot - 18, Math.PI, 22, 24);
      } else if (kind === 10) {
        // 10: yield (inverted hollow triangle pointing toward approaching traffic)
        ctx.lineWidth = 11;
        ctx.beginPath();
        ctx.moveTo(cx - 34, top + 22);
        ctx.lineTo(cx + 34, top + 22);
        ctx.lineTo(cx, bot - 20);
        ctx.closePath();
        ctx.stroke();
      } else if (kind === 11) {
        // 11: bicycle road marking
        ctx.lineWidth = 6;
        // Rear & front wheels
        ctx.beginPath();
        ctx.arc(cx, bot - 34, 18, 0, Math.PI * 2);
        ctx.stroke();
        ctx.beginPath();
        ctx.arc(cx, top + 36, 18, 0, Math.PI * 2);
        ctx.stroke();
        // Frame & handlebar (oriented upward along travel direction)
        ctx.beginPath();
        ctx.moveTo(cx, bot - 34);
        ctx.lineTo(cx, top + 36);
        ctx.moveTo(cx - 18, top + 52);
        ctx.lineTo(cx + 18, top + 52);
        ctx.moveTo(cx - 10, cy + 16);
        ctx.lineTo(cx + 10, cy + 16);
        ctx.stroke();
      }
      ctx.restore();
    }

    // Subtle deterministic asphalt wear speckles punched out of paint alpha
    ctx.save();
    ctx.globalCompositeOperation = 'destination-out';
    let seed = 1337;
    const rnd = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
    for (let i = 0; i < 2600; i++) {
      ctx.fillStyle = `rgba(0,0,0,${(0.14 + rnd() * 0.40).toFixed(2)})`;
      ctx.fillRect(rnd() * 512, rnd() * 512, 1 + rnd() * 2.5, 1 + rnd() * 2.5);
    }
    ctx.restore();

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function createRoadArrows({ scene, heightAt, assetUrl: getUrl, streamer, isLowSpec, binaryData } = {}) {
    const resolveUrl = getUrl || assetUrl || (p => p);
    const groundH = heightAt || (() => 0);

    let data = binaryData ? parseArrowsBinary(binaryData) : null;
    let fetching = false;
    let fetchFailed = false;
    let disposed = false;
    let lastX = 1e9;
    let lastZ = 1e9;
    let lastTerr = -1;

    const geo = new THREE.PlaneGeometry(1, 1);
    geo.rotateX(-Math.PI / 2);
    const cellArr = new Float32Array(MAX_INSTANCES);
    const cellAttr = new THREE.InstancedBufferAttribute(cellArr, 1);
    cellAttr.setUsage(THREE.DynamicDrawUsage);
    geo.setAttribute('aCell', cellAttr);

    const tex = createArrowAtlasTexture();
    const mat = new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.82,
      metalness: 0.0,
      transparent: true,
      depthWrite: false,
      alphaTest: 0.05,
      polygonOffset: true,
      polygonOffsetFactor: -2,
      polygonOffsetUnits: -2,
    });
    mat.onBeforeCompile = s => {
      s.vertexShader = s.vertexShader
        .replace('#include <common>', '#include <common>\nattribute float aCell;')
        .replace(
          '#include <uv_vertex>',
          '#include <uv_vertex>\n#ifdef USE_MAP\nfloat raCol=mod(aCell,4.0);float raRow=floor(aCell*0.25+0.001);vec2 raLoc=clamp(vMapUv,0.015,0.985);vMapUv=vec2((raCol+raLoc.x)*0.25,((2.0-raRow)+raLoc.y)/3.0);\n#endif',
        );
      s.fragmentShader = s.fragmentShader.replace('#include <map_fragment>', `
        #include <map_fragment>
        // Faded pigment follows the grit. Use the marking's own coordinates
        // so flecks never swim with the camera or across a world rebase.
        vec2 q=vMapUv*vec2(6144.,4096.);
        float nearPaint=1.-smoothstep(.65,2.5,length(fwidth(q)));
        vec2 cell=floor(q);
        float speck=fract(52.982*fract(dot(cell,vec2(.06711056,.00583715))));
        float chips=nearPaint*smoothstep(.77,.99,speck);
        diffuseColor.rgb*=vec3(.81,.79,.74)*(1.-.43*chips);
        diffuseColor.a*=.91-.42*chips;
      `);
    };
    mat.customProgramCacheKey = () => 'seoul-road-arrows-v2';

    const mesh = new THREE.InstancedMesh(geo, mat, MAX_INSTANCES);
    mesh.name = 'seoul-road-arrows';
    mesh.count = 0;
    mesh.visible = false;
    mesh.frustumCulled = false;
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    mesh.renderOrder = 2;
    if (scene) scene.add(mesh);

    const m4 = new THREE.Matrix4();
    const te = m4.elements;
    const DEG2RAD = Math.PI / 180;

    function ensureLoaded() {
      if (data || fetching || fetchFailed || disposed) return;
      if (typeof fetch !== 'function') return;
      fetching = true;
      fetch(resolveUrl('data/seoul-turn-arrows.bin'))
        .then(r => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`HTTP ${r.status}`))))
        .then(buf => {
          fetching = false;
          if (disposed) return;
          data = parseArrowsBinary(buf);
          lastX = 1e9;
          lastZ = 1e9;
        })
        .catch(() => {
          fetching = false;
          fetchFailed = true;
        });
    }

    function rebuild(px, pz) {
      if (disposed || !data) return;
      const items = queryCells(data, px, pz, VIEW_RADIUS, MAX_INSTANCES);
      let n = 0;
      for (let i = 0; i < items.length; i++) {
        const it = items[i];
        const rad = it.deg * DEG2RAD;
        // Verified DRN: CCW from East (+X), North is -Z
        const fx = Math.cos(rad);
        const fz = -Math.sin(rad);

        const y = groundH(it.x, it.z) + Y_OFFSET;
        const hFwd = groundH(it.x + fx * SLOPE_HALF, it.z + fz * SLOPE_HALF);
        const hBack = groundH(it.x - fx * SLOPE_HALF, it.z - fz * SLOPE_HALF);
        const dy = hFwd - hBack;
        const span = SLOPE_HALF * 2;
        const invF = 1 / Math.hypot(span, dy);
        // Unit forward vector tilted along road slope; back = -fwd
        const bx = -fx * span * invF;
        const by = -dy * invF;
        const bz = -fz * span * invF;

        // Right vector horizontal perpendicular to heading: (-fz, 0, fx)
        // Up = normalize(back x right0)
        const r0x = -fz;
        const r0z = fx;
        let ux = -by * r0z;
        let uy = bz * r0x - bx * r0z;
        let uz = by * r0x;
        const invU = 1 / (Math.hypot(ux, uy, uz) || 1);
        ux *= invU; uy *= invU; uz *= invU;

        // Orthonormal right = up x back
        const rx = uy * bz - uz * by;
        const ry = uz * bx - ux * bz;
        const rz = ux * by - uy * bx;

        const len = it.len;
        const wide = it.kind >= 3 && it.kind <= 9;
        const w = Math.max(wide ? 1.5 : 1.3, Math.min(wide ? 2.6 : 2.4, len * (wide ? 0.48 : 0.42)));

        te[0] = rx * w;   te[4] = ux; te[8] = bx * len;   te[12] = it.x;
        te[1] = ry * w;   te[5] = uy; te[9] = by * len;   te[13] = y;
        te[2] = rz * w;   te[6] = uz; te[10] = bz * len;  te[14] = it.z;
        te[3] = 0;        te[7] = 0;  te[11] = 0;         te[15] = 1;

        mesh.setMatrixAt(n, m4);
        cellArr[n] = it.kind;
        n++;
      }

      mesh.count = n;
      mesh.visible = n > 0;
      if (n > 0) {
        mesh.instanceMatrix.needsUpdate = true;
        cellAttr.needsUpdate = true;
      }
    }

    function update(a, b) {
      if (disposed) return;
      if (isLowSpec?.()) { mesh.visible = false; return; }
      let px, pz;
      if (typeof a === 'number' && typeof b === 'number') {
        px = a; pz = b;
      } else if (b && typeof b.x === 'number') {
        px = b.x; pz = b.z;
      } else if (a && typeof a.x === 'number') {
        px = a.x; pz = a.z;
      } else {
        return;
      }

      if (Math.abs(px) >= SEOUL_MAX_X || Math.abs(pz) >= SEOUL_MAX_Z) {
        if (mesh.visible) { mesh.count = 0; mesh.visible = false; }
        return;
      }

      if (!data) {
        ensureLoaded();
        return;
      }

      const terr = streamer?.terrainLoaded || 0;
      const dx = px - lastX;
      const dz = pz - lastZ;
      if (terr === lastTerr && dx * dx + dz * dz < MOVE_THRESH * MOVE_THRESH) return;
      lastX = px;
      lastZ = pz;
      lastTerr = terr;
      rebuild(px, pz);
    }

    function dispose() {
      if (disposed) return;
      disposed = true;
      if (scene) scene.remove(mesh);
      geo.dispose();
      mat.dispose();
      if (tex) tex.dispose();
      mesh.dispose();
      data = null;
    }

    return {
      mesh,
      update,
      dispose,
      get count() { return mesh.visible ? mesh.count : 0; },
      get loaded() { return !!data; },
      get disposed() { return disposed; },
    };
  }

  return {
    ARROW_KINDS,
    CELL_SIZE,
    parseArrowsBinary,
    queryCells,
    createRoadArrows,
  };
}
