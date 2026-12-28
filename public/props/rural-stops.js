// 지방 마을 버스정류장: 외딴 정류장(public/props-ext/korea-stops.js가 scene.userData.xs에 v = 1로 표시, 400 m 안 정류장이 맞은편 짝뿐)에
//   서울식 유리 쉘터,BIS 대신 작은 마을 쉘터(콘크리트 바닥, 기둥 4, 기운 색 강판 지붕, 반쯤 막힌 뒷벽,옆벽, 나무 의자) + 파란 정류장 표지 기둥.
//   금속 틀, 청록 가림면, 나무 등받이와 버스 그림을 참고한 공용 모형. 개별 정류장의 설치 여부, 치수, 색, 야간 밝기는 추정. 글자나 로고 없음
//   https://commons.wikimedia.org/wiki/File:Okcheon_County_Okcheon-ro_Road_Seojeong_Bus_Stop_20240731_(02).jpg
//   https://commons.wikimedia.org/wiki/File:Yesan2-ri_Bus_Stop.JPG
// 번들 밖 모듈(public/props, totalJS 밖): src/street-props-bundle.js가 처음 쓸 때 URL로 받아 make(L).create(o)
// 자리: 정류장 x,z = 쉘터 가운데(korea-stops 빌드 때 차도 밖, 정류장 쪽으로 정한 자리, 서울식 쉘터와 같은 자리), 로컬 x = 길 방향(tx,tz), 로컬 +z = 정류장 쪽(−tz, tx) = 뒷벽 쪽
//   yaw = atan2(−tz, tx)(src/props/bus-stops.js와 같음). 바닥은 지반 최고 + 0.15, 마을 보도가 높으면 보도 위 0.025 m. 기초는 최저 지반 − 0.1까지
//   표지 기둥: 길 방향 −2.3m, 길 쪽 −0.9m(쉘터 앞 길가), 2.125m 기둥 + 0.6 × 0.45m 파란 판(버스 그림, 길 따라 오는 차를 봄)
//   지붕 색 = 정류장 좌표 해시로 파랑,초록,적갈,주황 중 하나
// 반경 420m(저사양 280m) 안, 110m 움직이거나 xsV, xsKV가 바뀌면 다시 놓음. 대도시 정류장 중 서울식 쉘터가 안 맞은 곳(scene.userData.xsK)도 같은 작은 쉘터(k 2 = 표지 기둥만). 메시 1개(DC +1, Lambert + instanceColor), 충돌체 없음
export function make(L) {
  const { THREE, mergeParts, warm, pip, isBldg } = L;
  const { atan2: Matan2, hypot: Mhypot, max: Mmax, min: Mmin, abs: Mabs, round: Mround } = Math;
  const lin = c => c.map(v => v ** 2.2);
  const CONC = lin([0.71, 0.7, 0.66]), POST = lin([0.66, 0.69, 0.7]), WOOD = lin([0.73, 0.47, 0.26]), BLUE = lin([0.09, 0.34, 0.63]), STEEL = lin([0.42, 0.47, 0.52]);
  const ROOF = [[0.24, 0.41, 0.54], [0.22, 0.45, 0.42], [0.51, 0.3, 0.27], [0.62, 0.42, 0.24]].map(lin);
  const PANEL = lin([0.52, 0.73, 0.73]);
  // 기둥 너비의 양끝까지 기운 지붕 밑면과 맞닿게 한다. d는 지붕 중심에서 뒤로 잰 거리.
  // 원점에서 수백 km 떨어진 타일에서는 Float32 행렬의 반올림으로 틈이 다시 벌어져 8 mm 더 묻는다.
  const postHeight = (d, pitch) => 2.33 - (d - 0.05) * Math.tan(pitch) - 0.03 / Math.cos(pitch) + 0.008;
  // Fixed dimensions, shared like the colours. Only the base depends
  // on local relief, so refitting does not clone every box size.
  const size = {
    post: [0.08, 2.125, 0.08],
    plate: [0.04, 0.45, 0.6],
    foot: [0.13, 0.24, 0.13],
    roof: [3.9, 0.06, 2.25],
    back: [3.2, 1.2, 0.04],
    side: [0.04, 1.2, 0.8],
    bench: [1.96, 0.06, 0.38],
    rest: [1.96, 0.2, 0.05],
    leg: [0.09, 0.43, 0.34],
    frontPost: [0.1, postHeight(-0.75, 0.11), 0.1],
    backPost: [0.1, postHeight(0.75, 0.11), 0.1],
  };
  // 반환 [{ x, y(가운데), z, yaw, p(로컬 x축 기울기), s, col }]. s.k === 2 = 표지 기둥만(src/props/bus-stops.js가 서울식 쉘터도 작은 쉘터도 안 맞는다고 본 대도시 정류장)
  function placeStop(s, H, pavement) {
    const tl = Mhypot(s.tx, s.tz) || 1, ux = s.tx / tl, uz = s.tz / tl, nx = -uz, nz = ux, yaw = Matan2(-uz, ux), out = [];
    function sign(collar) {
      const x = s.x - ux * 2.3 - nx * .9, z = s.z - uz * 2.3 - nz * .9, ground = H(x, z);
      const g = pavement ? Mmax(ground, pavement(x, z, ground)) : ground;
      const pb = (y, sz, col) => out.push({ x, y: g + y, z, yaw, p: 0, s: sz, col });
      pb(2.125 / 2, size.post, STEEL);
      pb(2.35, size.plate, BLUE);
      if (collar) pb(0.12, size.foot, POST);
    }
    if (s.k === 3) {
      // 벽붙이 얕은 쉘터(fitSlim 자리 s.cx, s.cz, 깊이 1 m): 바닥판, 뒤 기둥 2, 앞으로 내민 기운 지붕, 뒷벽, 의자. 표지 기둥은 원래 자리(k 2와 같음)
      const tw = (a, d) => [s.cx + ux * a + nx * d, s.cz + uz * a + nz * d];
      let lo = Infinity, hi = -Infinity;
      for (const [a, d] of SLIM_FP) { const y = H(...tw(a, d)); lo = Mmin(lo, y); hi = Mmax(hi, y); }
      const y0 = hi + 0.12, k = Mabs(Mround(s.x * 0.73 + s.z * 1.37)) % 4;
      const sb = (a, d, y, sz, col, p = 0) => { const [x, z] = tw(a, d); out.push({ x, y: y0 + y, z, yaw, p, s: sz, col }); };
      sb(0, 0, -(y0 - lo + 0.1) / 2, [SLIM_L, y0 - lo + 0.1, SLIM_D], CONC);
      const h = postHeight(0.38 - 0.05, 0.1);
      for (const a of [-1.45, 1.45]) sb(a, 0.38, h / 2, [0.1, h, 0.1], POST);
      sb(0, 0.05, 2.3 + 0.03, [SLIM_L + 0.1, 0.06, 1.2], ROOF[k], 0.1);
      sb(0, 0.42, 0.75, [2.8, 1.2, 0.04], PANEL);
      sb(-0.445, 0.18, 0.45, [1.75, 0.06, 0.34], WOOD);
      for (const a of [-1.14, 0.25]) sb(a, 0.18, 0.22, [0.06, 0.44, 0.3], STEEL);
    }
    if (s.k === 2 || s.k === 3) {
      sign(true);
      return out;
    }
    let lo = Infinity, hi = -Infinity, walk = -Infinity;
    // Keep the foundation below terrain even where the finished pavement
    // is higher. Check the entrance and the open waiting bay as well.
    for (let i = 0; i < (pavement ? PAD.length : 5); i++) {
      const a = PAD[i][0], d = PAD[i][1], x = s.x + ux * a + nx * d, z = s.z + uz * a + nz * d;
      const y = H(x, z);
      if (i < 5) { lo = Mmin(lo, y); hi = Mmax(hi, y); }
      if (pavement) walk = Mmax(walk, pavement(x, z, y));
    }
    const y0 = Mmax(hi + 0.15, walk + 0.025), k = Mabs(Mround(s.x * 0.73 + s.z * 1.37)) % 4;
    const box = (a, d, y, sz, col, p = 0) => out.push({
      x: s.x + ux * a + nx * d, y: y0 + y, z: s.z + uz * a + nz * d, yaw, p, s: sz, col,
    });
    // 바닥판(최저 지반 − 0.1 ~ y0)
    box(0, 0, -(y0 - lo + 0.1) / 2, [3.8, y0 - lo + 0.1, 2], CONC);
    for (const d of [-0.75, 0.75]) {
      const post = d < 0 ? size.frontPost : size.backPost;
      for (const a of [-1.6, 1.6]) box(a, d, post[1] / 2, post, POST);
    }
    box(0, 0, 2.33, size.roof, ROOF[k], 0.11);
    box(0, 0.75, 0.75, size.back, PANEL);
    for (const a of [-1.6, 1.6]) box(a, 0.35, 0.75, size.side, PANEL);
    // 의자 끝에서 기둥까지 1.05 m를 비워 옆에서 함께 기다릴 수 있다. 기존 흰 띠 한 개를 등받이로 전용.
    box(-0.48, 0.5, 0.45, size.bench, WOOD);
    box(-0.48, 0.707, 0.79, size.rest, WOOD);
    for (const a of [-1.26, 0.3]) box(a, 0.5, 0.215, size.leg, STEEL);
    sign(false);
    return out;
  }
  // 얕은 쉘터(k 3): 서울식 쉘터도 작은 쉘터(깊이 2.3 m)도 안 맞아 표지 기둥만이던 대도시 정류장(광주,대전 700 m 안 약 13 %)은
  //   인도가 2 ~ 3.5 m(차도 끝 ~ 건물 벽)라서, 길이 3.4 m, 깊이 1 m 쉘터를 길 쪽 1.4 m ~ 벽 쪽 1.6 m 안으로,
  //   길 따라 0 ~ ±4.5 m 밀어 발자국(SLIM_FP)이 차도(등급 ≤ 5, 반폭 + 0.2 m),건물,물(coverAt 3) 밖이고 표지 기둥과 0.3 m 떨어진 첫 자리에 세움. 못 찾으면 그대로 기둥만
  const PAD = [[0, 0], [-1.9, -1], [1.9, -1], [-1.9, 1], [1.9, 1], [0, -1], [1, -1]];
  const SLIM_L = 3.4, SLIM_D = 1, SLIM_FP = [];
  for (const a of [-1.7, -0.85, 0, 0.85, 1.7]) for (const d of [-0.5, 0, 0.5]) SLIM_FP.push([a, d]);
  const SLIM_TRY = [];
  // 깊이 쪽은 0.2 m 간격(길 쪽 1.4 m ~ 벽 쪽 1.6 m, 가까운 순서): 대구 도심처럼 건물 앞 띠가 1 m 남짓인 곳(0.4 m 간격이면 건너뜀)
  const SLIM_DV = [];
  for (let k = -7; k <= 8; k++) SLIM_DV.push(Math.round(k * 2) / 10);
  SLIM_DV.sort((a, b) => Mabs(a) - Mabs(b) || a - b);
  for (const ds of [0, -1.5, 1.5, -3, 3, -4.5, 4.5]) for (const dv of SLIM_DV) SLIM_TRY.push([ds, dv]);
  // bad(x, z): 차도,건물,물이면 true. 반환 { cx, cz } | null
  function fitSlim(s, bad) {
    const tl = Mhypot(s.tx, s.tz) || 1, ux = s.tx / tl, uz = s.tz / tl, nx = -uz, nz = ux;
    for (const [ds, dv] of SLIM_TRY) {
      const cx = s.x + ux * ds + nx * dv, cz = s.z + uz * ds + nz * dv;
      // 표지 기둥(원래 자리 기준 길 방향 −2.3, 길 쪽 −0.9)이 쉘터 틀 + 0.3 m 안이면 안 됨
      const pu = -2.3 - ds, pv = -0.9 - dv;
      if (Mabs(pu) < SLIM_L / 2 + 0.3 && Mabs(pv) < SLIM_D / 2 + 0.3) continue;
      if (SLIM_FP.every(([a, d]) => !bad(cx + ux * a + nx * d, cz + uz * a + nz * d))) return { cx, cz };
    }
    return null;
  }
  const MAX = 2400;
  // 한 번에 그리는 기존 상자에 면의 종류만 1바이트씩 추가. 투명 정렬, 추가 조명, 텍스처 없음.
  function surfaces(mesh) {
    // street-props-bundle은 THREE의 일부만 넘긴다. instanceMatrix와 같은 인스턴스 속성을 쓴다.
    const InstancedBufferAttribute = mesh.instanceMatrix.constructor;
    const parts = new InstancedBufferAttribute(new Uint8Array(MAX), 1);
    mesh.geometry.setAttribute('stopPart', parts.setUsage(THREE.DynamicDrawUsage));
    const glow = { value: 0 };
    mesh.material.onBeforeCompile = shader => {
      shader.uniforms.stopNight = glow;
      shader.vertexShader = 'attribute float stopPart; varying vec4 vStop;\n' + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
        vec2 face = abs(normal.y) > .5 ? position.xz : abs(normal.x) > .5 ? position.zy : position.xy;
        float kind = stopPart;
        if ((kind == 1. && abs(normal.z) < .5) || ((kind == 2. || kind == 5.) && abs(normal.x) < .5)
            || ((kind == 3. || kind == 6.) && normal.y == 0.)) kind = 0.;
        vStop = vec4(face, kind, normal.y);
      `);
      shader.fragmentShader = 'uniform float stopNight; varying vec4 vStop;\n' + shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        vec2 q = vStop.xy, a = abs(q), px = max(fwidth(q), vec2(.0002));
        float part = vStop.z, fade = 1. - smoothstep(.025, .09, max(px.x, px.y));
        if (part > .5 && part < 2.5) {
          // 청록 가림면, 알루미늄 테두리와 세로 이음, 안전 띠
          float pane = part < 1.5 ? abs(fract((q.x + .5) * 3.) - .5) : a.x;
          float edge = max(pane, a.y);
          float reflection = (1. - smoothstep(.05,.16,abs(q.x + .17 - q.y * .19))) * .17;
          diffuseColor.rgb *= .71 + .62 * q.y + reflection * fade;
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.55,.63,.64), fade * (1. - smoothstep(.01,.01 + px.y, abs(q.y - .26))));
          diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.11,.15,.17), fade * smoothstep(.462,.48,edge));
        } else if (part > 2.5 && part < 3.5) {
          // 강판 접합선과 처마 밑 가는 등
          float rib = abs(fract(q.x * 6.) - .5);
          diffuseColor.rgb *= 1. - .48 * fade * smoothstep(.43,.47,rib);
          if (vStop.w < 0.) {
            float strip = (1. - smoothstep(.14,.15 + px.x,a.x)) * (1. - smoothstep(.018,.018 + px.y,a.y)) * fade;
            diffuseColor.rgb = mix(diffuseColor.rgb, vec3(.74), strip);
            totalEmissiveRadiance += vec3(.86,.78,.61) * strip * stopNight;
          }
        } else if (part > 3.5 && part < 4.5) {
          float gap = abs(fract(q.y * 3. + .5) - .5);
          diffuseColor.rgb *= 1. - fade * (.67 * smoothstep(.41,.49,gap) + .14 * a.x);
        } else if (part > 4.5 && part < 5.5) {
          // 두 방향에서 보이는 버스 그림. 야간에는 가로등에 맞춰 밝은 부분만 남는다.
          vec2 b = a * vec2(1.333, 1.);
          float body = length(max(abs(vec2(b.x,q.y-.04)) - vec2(.165,.215),vec2(0.))) - .074;
          float glass = max(b.x - .187, abs(q.y - .086) - .101);
          float lamp = length(vec2(b.x-.146,q.y+.139)) - .038;
          float wheel = max(abs(b.x-.154) - .046, abs(q.y+.273) - .061);
          float d = min(max(body, -min(glass,lamp)),wheel);
          float w = max(px.x,px.y);
          float ink = mix(.21, 1. - smoothstep(-w,w,min(d,abs(max(a.x,a.y)-.44)-.014)),fade);
          diffuseColor.rgb = mix(diffuseColor.rgb,vec3(.9),ink);
          totalEmissiveRadiance += vec3(.22,.26,.3) * ink * stopNight;
        } else if (part > 5.5) {
          float seam = max(abs(fract(q.x * 6.)-.5),abs(fract(q.y * 3.)-.5));
          diffuseColor.rgb *= .96 - .19 * q.y - .31 * fade * smoothstep(.478,.5,seam);
          vec2 seat = (q - vec2(-.13,.23)) * vec2(3.5,4.);
          diffuseColor.rgb *= 1. - .38 * (1. - smoothstep(.62,1.25,max(abs(seat.x),abs(seat.y))));
        }
        if (part > .5 && (part < 2.5 || part > 5.5 || (part > 3.5 && part < 4.5))) {
          // 처마등의 반사광은 가림면, 목재, 바닥 안쪽만. 외부의 밤 조명 수는 그대로.
          float spill = part > 5.5 ? .36 - dot(q,q) : part < 2.5 ? .17 + .26 * q.y - .3 * q.x * q.x : .26;
          totalEmissiveRadiance += diffuseColor.rgb * vec3(.75,.65,.5) * max(0.,spill) * stopNight;
        }
      `);
    };
    return { parts, glow };
  }
  const create = o => {
    const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), QP = new THREE.Quaternion(), UP = new THREE.Vector3(0, 1, 0), RX = new THREE.Vector3(1, 0, 0), V = new THREE.Vector3(), S = new THREE.Vector3(), C = new THREE.Color();
    const mesh = new THREE.InstancedMesh(mergeParts([[new THREE.BoxGeometry(1, 1, 1), [1, 1, 1]]]), new THREE.MeshLambertMaterial({ vertexColors: true }), MAX);
    const finish = surfaces(mesh);
    mesh.name = 'rural-stops';
    mesh.count = 0; mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.setColorAt(0, C.set(1, 1, 1)); o.scene.add(mesh); warm(mesh);
    let pools;
    let items = [], bx = Infinity, bz = 0, rad = 0, stops = [];
    let villageVersion, compactVersion, estimatedVersion, disposed = false;
    // A stop tile can precede the terrain. Keep the provisional shelter
    // visible, then refit when the exact pad or pole gains ground data.
    // Only check missing terrain under this batch, including seams.
    let unresolved, roadWait, wait = 0;
    const terrain = o.streamer;
    const height = (x, z) => {
      if (!terrain.hasTerrainAt(x, z)) (unresolved ||= []).push(x, z);
      return o.heightAt(x, z);
    };
    // A road query on a cold chunk builds the entire collision grid in one
    // frame. Wait for the streamer's normal warm-up, including across seams.
    const roadReady = (x, z) =>
      (!terrain?.roadsOfChunk || terrain.roadsOfChunk(Math.floor(x / 500), Math.floor(z / 500), true) != null) &&
      o.coll.roadReady?.(x, z) !== false;
    const pavement = (x, z, ground) => {
      if (!roadReady(x, z)) {
        (roadWait ||= []).push(x, z);
        return -Infinity;
      }
      const y = o.coll.sidewalkAt(x, z, 2);
      // Ignore an unrelated elevated crossing or an unavailable surface.
      return y > ground && y - ground < .6 ? y : -Infinity;
    };
    function groundArrived(dt) {
      wait -= dt;
      if (wait > 0) return false;
      wait = .25;
      for (let i = 0; unresolved && i < unresolved.length; i += 2) {
        if (terrain.hasTerrainAt(unresolved[i], unresolved[i + 1])) return true;
      }
      for (let i = 0; roadWait && i < roadWait.length; i += 2) {
        if (roadReady(roadWait[i], roadWait[i + 1])) return true;
      }
      return false;
    }
    // Only the live prefix is drawn. A second placement before a render
    // replaces the first prefix, including after shrinking or growing.
    function upload(attr, n) {
      const count = n * attr.itemSize;
      if (attr.updateRanges.length) attr.updateRanges[0].count = count;
      else attr.addUpdateRange(0, count);
      attr.needsUpdate = true;
    }
    // k 2 정류장 → 얕은 쉘터 자리(정류장 객체마다 한 번, 지형,청크가 아직이면 다음에 다시)
    const slim = new WeakMap();
    const slimOf = s => {
      if (slim.has(s)) return slim.get(s);
      const st = o.streamer, coll = o.coll;
      if (!st?.roadSegsAround || !coll?.byChunk || !st.hasTerrainAt?.(s.x, s.z) || !coll.byChunk.get(Math.floor(s.x / 500) + ',' + Math.floor(s.z / 500))) return null;
      const segs = st.roadSegsAround(s.x, s.z, 30, 5), blds = [];
      const keys = new Set();
      for (const dx of [-8, 8]) for (const dz of [-8, 8]) keys.add(Math.floor((s.x + dx) / 500) + ',' + Math.floor((s.z + dz) / 500));
      for (const k of keys) for (const b of coll.byChunk.get(k) || []) if (!b.bx && !b.tank && !b.ledge && b.x1 > s.x - 9 && b.x0 < s.x + 9 && b.z1 > s.z - 9 && b.z0 < s.z + 9) blds.push(...(coll.quads ? coll.quads(b) : [b]));
      const sd = (x, z, g) => { const dx = g.bx - g.ax, dz = g.bz - g.az, t = Mmax(0, Mmin(1, ((x - g.ax) * dx + (z - g.az) * dz) / (dx * dx + dz * dz || 1))); return Mhypot(x - g.ax - t * dx, z - g.az - t * dz); };
      // the drawn carriageway too (side street mouths, corner curves, crossings are wider than centreline + half width), as fitFixedStops onDrawn
      const drawn = (x, z) => { if (coll.kindAt?.(x, z) !== 1) return false; const h = o.heightAt(x, z); return coll.roadAt(x, z, h + 1.5) > h - 1.5; };
      const bad = (x, z) => segs.some(g => sd(x, z, g) < g.w / 2 + 0.2) || o.coverAt?.(x, z) === 3 || blds.some(b => isBldg(b) && pip(x, z, b.pts)) || drawn(x, z);
      const r = fitSlim(s, bad);
      slim.set(s, r);
      return r;
    };
    const rebuild = (x, z, r) => {
      unresolved = roadWait = null;
      wait = .25;
      const H = terrain?.hasTerrainAt ? height : o.heightAt;
      items = []; stops = [];
      // 마을 정류장(v) + 대도시에서 서울식 쉘터가 안 맞은 정류장(scene.userData.xsK, src/props/bus-stops.js fitFixedStops: k 1 작은 쉘터, 2 표지 기둥만)
      // [BLDG-B] + estimated main road stops (scene.userData.xsE, traffic-ext/regional.js estArterialStops) as k 2: a slim shelter where it fits, else the sign pole
      const userData = o.scene.userData;
      function append(group, villages) {
        if (!group) return true;
        for (const s0 of group) {
          if (villages && !s0.v) continue;
          if ((s0.x - x) ** 2 + (s0.z - z) ** 2 >= r * r) continue;
          const f = s0.k === 2 ? slimOf(s0) : null;
          const s = f ? { ...s0, k: 3, ...f } : s0;
          const it = placeStop(s, H, villages && o.coll?.sidewalkAt ? pavement : null);
          if (items.length + it.length > MAX) return false;
          items.push(...it);
          stops.push(s);
        }
        return true;
      }
      const room = append(userData.xs, true) && append(userData.xsK);
      // Publish only the real stops that made the instance budget. The
      // estimated arterial poles have no scheduled boarding location.
      userData.waitingStops = stops.map(s => ({
        x: s.k === 3 ? s.cx : s.x, z: s.k === 3 ? s.cz : s.z,
        tx: s.tx, tz: s.tz, k: s.k || 1,
      }));
      if (room) append(userData.xsE || null);
      items.forEach((it, i) => {
        Q.setFromAxisAngle(UP, it.yaw); if (it.p) Q.multiply(QP.setFromAxisAngle(RX, it.p));
        mesh.setMatrixAt(i, M4.compose(V.set(it.x, it.y, it.z), Q, S.set(...it.s)));
        mesh.setColorAt(i, C.setRGB(...it.col));
        const part = it.col === PANEL ? (it.s[0] > 1 ? 1 : 2) : it.p ? 3
          : it.col === WOOD ? 4 : it.col === BLUE ? 5 : it.col === CONC ? 6 : 0;
        finish.parts.setX(i, part);
      });
      mesh.count = items.length;
      if (items.length) {
        upload(finish.parts, mesh.count);
        upload(mesh.instanceMatrix, mesh.count);
        upload(mesh.instanceColor, mesh.count);
        mesh.computeBoundingSphere();
      }
      mesh.visible = items.length > 0;
      if (mesh.visible) pools ||= o.scene.getObjectByName?.('streetlight-pools');
      bx = x; bz = z;
    };
    return {
      mesh, placeStop,
      get items() { return items; }, get stops() { return stops; }, busy: false,
      update(dt, p) {
        if (disposed || !p) return;
        const r = o.isLowSpec?.() ? 280 : 420;
        const { xsV, xsKV } = o.scene.userData, xsEV = o.scene.userData.xsEV;
        if (xsV !== villageVersion || xsKV !== compactVersion || xsEV !== estimatedVersion ||
            r !== rad || !(Mhypot(p.x - bx, p.z - bz) < 110)) {
          villageVersion = xsV; compactVersion = xsKV; estimatedVersion = xsEV;
          rad = r;
          rebuild(p.x, p.z, r);
        } else if ((unresolved || roadWait) && groundArrived(dt)) {
          rebuild(bx, bz, r);
        }
        finish.glow.value = pools?.material?.uniforms?.uGlow?.value || 0;
      },
      dispose() {
        if (disposed) return;
        disposed = true;
        o.scene.userData.waitingStops = [];
        o.scene.remove(mesh);
        mesh.dispose(); mesh.geometry.dispose(); mesh.material.dispose();
        items = []; stops = []; unresolved = roadWait = pools = null;
      },
    };
  };
  return { placeStop, fitSlim, create };
}
