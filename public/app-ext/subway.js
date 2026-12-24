// 번들 밖 모듈(public/app-ext): src 의 같은 이름 파일(번들 안, 작음)이 자료(JSON) 받기 J 와 의존성을 넘겨 make 를 부르고 같은 이름으로 내보냄(게임은 URL, node 는 파일 경로로 불러옴)
// Setting a font on a canvas that is part of the page makes the browser work out the styles of the whole page first.
// Whatever the small map writes is therefore drawn once on a small canvas of its own and copied from there.
const badges = new Map();
globalThis.document?.fonts?.addEventListener?.('loadingdone', () => badges.clear());
function plate(id, w, h, draw) {
  let cv = badges.get(id);
  if (cv) return cv;
  if (badges.size > 80) badges.clear();
  cv = globalThis.OffscreenCanvas ? new OffscreenCanvas(w, h) : Object.assign(document.createElement('canvas'), { width: w, height: h });
  const c = cv.getContext('2d');
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  draw(c, w / 2, h / 2);
  badges.set(id, cv);
  return cv;
}
const badge = (number, size, compact) => plate(size + '|' + number, size*2+4, size*2+4, (c, x, y) => {
  c.beginPath(); c.arc(x,y,size,0,Math.PI*2);
  c.fillStyle = '#ffda55'; c.fill();
  c.strokeStyle = '#253248'; c.lineWidth = 2.5; c.stroke();
  c.font = '800 ' + (compact ? 33 : 24) + 'px system-ui';
  c.fillStyle = '#162033'; c.fillText(number,x,y+1,2*size-5);
});

// Walking mode includes the entire capital commuter network.
// Show the number at the same point as its entrance canopy. Extra exits
// can belong to a station outside the visible circle. Never move a badge
// to avoid another marker, keep the nearer one readable.
export function drawExitNumbers(g, pt, radius, boxes, compact, stations, exits) {
  const size = compact ? 23 : 17, points = [], far = radius - size - 8;
  // pt is one turn, scale and shift for the whole drawing: read it once instead of asking it for every exit in the country.
  const [u0,v0] = pt(0,0), [u1,v1] = pt(1,0), [u2,v2] = pt(0,1), ax = u1-u0, ay = v1-v0, bx = u2-u0, by = v2-v0;
  function add(x, z, e) {
    if (!e?.[3]) return;
    const dx = u0+ax*x+bx*z-radius, dy = v0+ay*x+by*z-radius;
    if (dx*dx+dy*dy > (far+1)*(far+1)) return;
    const [u,v] = pt(x,z), d = Math.hypot(u-radius,v-radius);
    if (d < far) points.push({u,v,d,number:e[3]});
  }
  for (const s of stations) add(s.exitX,s.exitZ,s.exits?.[0]);
  for (const x of exits) add(x.x,x.z,x.e);
  points.sort((a,b) => a.d-b.d);
  let left = compact ? 3 : 5;
  for (const {u,v,number} of points) {
    if (boxes.some(([x,y,w,h]) => Math.abs(u-x)<size+3+w && Math.abs(v-y)<size+3+h)) continue;
    boxes.push([u,v,size+3,size+3]);
    const b = badge(number, size, compact);
    g.drawImage(b, Math.round(u-b.width/2), Math.round(v-b.height/2)); // whole pixels keep the number sharp
    if (!--left) break;
  }
}

export default function make(__lib) {
const { capitalNetwork, entrances, createMetroWalk, THREE, mergeGeometries, SEOUL_ORIGIN, pip, quadsOf, fmt, segProj, getSh, colGeo, mkCv, mkEl, n3, matchKorean, J } = __lib;
// an older page hands over none of these
const { wearProp = m => m, freshSheet = (first, make, show) => { const t = make(); show(t); return { changed() { t.needsUpdate = true; }, dispose() { first.dispose(); t.dispose(); } }; } } = __lib;

let META, metaP, LINE_ROUTES = {}, LINE_LINKS = {};
let SEOUL_METRO_LINES = {};
const loadSubwayMeta = () => (metaP ||= J['data/subway-meta.json']().then(r => { if (!r.ok) throw Error(r.status); return r.json(); }).then(d => (META = d)));

const { entranceShell, exitProfile, roofVertex, beltPhase = { value: 0 } } = entrances;
const { min: Mn, max: Mx, abs: Ma, hypot: Mh, floor: Mf, sin: Ms, cos: Mc, atan2: Mat, sqrt: Msq, PI } = Math, D = document;
// 전국 주요 도시철도 노선 공식 색 (부산, 대구, 대전, 광주, 인천)
const REGIONAL_METRO_LINES = {
  부산1: { id: '부산1', name: '부산 1호선', color: '#f06a00' },
  부산2: { id: '부산2', name: '부산 2호선', color: '#81bf48' },
  부산3: { id: '부산3', name: '부산 3호선', color: '#bb8c00' },
  부산4: { id: '부산4', name: '부산 4호선', color: '#217dcb' },
  동해: { id: '동해', name: '동해선', color: '#0054a6' },
  부산김해: { id: '부산김해', name: '부산김해경전철', color: '#8652a1' },
  대구1: { id: '대구1', name: '대구 1호선', color: '#d93f5c' },
  대구2: { id: '대구2', name: '대구 2호선', color: '#00aa80' },
  대구3: { id: '대구3', name: '대구 3호선', color: '#ffb100' },
  대전1: { id: '대전1', name: '대전 1호선', color: '#007448' },
  광주1: { id: '광주1', name: '광주 1호선', color: '#009088' },
  인천1: { id: '인천1', name: '인천 1호선', color: '#7ca8d5' },
  인천2: { id: '인천2', name: '인천 2호선', color: '#ed8b00' },
};
// 한국 도시철도 운행 시간, 배차 간격 추정 (첫차 05:30, 막차 평일 서울 00:30 / 주말,지방 23:50; 출퇴근 vs 평시 배차)
function metroSchedule(hour, weekend = false, region = 'seoul') {
  const h = ((Number(hour) || 0) % 24 + 24) % 24;
  const seoul = region === 'seoul';
  const open = seoul && !weekend ? (h >= 5.5 || h < 0.5) : (h >= 5.5 && h < 23.833);
  if (!open) return { running: false, headwayMin: null, period: 'closed' };
  if (!weekend && ((h >= 7.5 && h < 9) || (h >= 18 && h < 20))) return { running: true, headwayMin: seoul ? 3 : 5, period: 'peak' };
  if (h < 7 || h >= 22.5 || h < 0.5) return { running: true, headwayMin: seoul ? (weekend ? 9 : 8) : 11, period: 'late' };
  return { running: true, headwayMin: seoul ? (weekend ? 7 : 5.5) : (weekend ? 10 : 8), period: weekend ? 'weekend' : 'offpeak' };
}
const _m4 = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color(), _yA = new THREE.Vector3(0, 1, 0);
const mBoxes = (specs, ex = []) => {
  const ps = specs.map(([w, h, d, x, y, z, hex, rx, ry, rz]) => { const g = colGeo(new THREE.BoxGeometry(w, h, d), hex); if (rx) g.rotateX(rx); if (ry) g.rotateY(ry); if (rz) g.rotateZ(rz); return g.translate(x, y, z); }).concat(ex);
  const m = mergeGeometries(ps, false); ps.forEach(p => p.dispose()); m.computeBoundingSphere(); return m;
};
const pSh = (s, ps) => { for (const [k, v] of ps) s = s.replace(`#include <${k}>`, k === 'color_vertex' || k === 'map_fragment' ? v : `#include <${k}>\n${v}`); return s; };
const ptSeg = (px, pz, ax, az, bx, bz) => { const [, cx, cz, d2, L] = segProj(px, pz, ax, az, bx, bz), l = Msq(L) || 1; return { d: Msq(d2), cx, cz, dx: (bx - ax) / l, dz: (bz - az) / l }; };

const cTex = (cv, s) => Object.assign(new THREE.CanvasTexture(cv), s ? { colorSpace: THREE.SRGBColorSpace, anisotropy: 4 } : { anisotropy: 4 });
function makeBadgeTex() {
  const [cv, c] = mkCv(256, 256), B = getSh().ui.subB;
  c.fillStyle = '#f00'; c.fillRect(0, 0, 256, 256); c.strokeStyle = '#fff'; c.lineWidth = 10; c.beginPath(); c.arc(128, 128, 114, 0, PI * 2); c.stroke();
  for (const [x, y, w, h, r, f] of B.r) { c.fillStyle = f; c.beginPath(); c.roundRect(x, y, w, h, r); c.fill(); }
  c.beginPath(); for (const [x, y, r] of B.a) c.arc(x, y, r, 0, PI * 2); c.fill();
  c.lineWidth = 6; c.lineCap = 'round'; c.beginPath(); for (const [x0, y0, x1, y1] of B.l) c.moveTo(x0, y0), c.lineTo(x1, y1); c.stroke();
  c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
  for (const [f, tx, y] of B.t) c.font = f + META.banner.f, c.fillText(tx, 128, y);
  return cTex(cv);
}

function createSubwaySystem({ scene, walk, isDriving, origin = SEOUL_ORIGIN, heightAt, sampleTerrainPair, mapRoads = null, mapW = null, streamer = null, onJourney, onToast, stationsRaw = [] }) {
  const railLines = {};
  const lineLbl = l => (/^[1-9]$/.test(l) ? l + '호선' : railLines[l]?.name || REGIONAL_METRO_LINES[l]?.name || SEOUL_METRO_LINES[l]?.name || l);
  let O = origin || SEOUL_ORIGIN;
  const SUB = getSh().ui.sub, SI = SUB.id, M = META, { geo: MG, sh: SH, banner: MB } = M, hAt = (x, z, fb = 0) => (heightAt ? heightAt(x, z) : fb);
  // An entrance stands on the pavement, which lies up to a kerb and its bed (about 25 cm) above the bare terrain. Far ones have no pavement yet.
  const onWalk = (x, z, h) => { const g = streamer?.collider?.surfaceAt?.(x, z, h); return Ma(g - h) < .5 ? g : h; }, wAt = (x, z, fb) => onWalk(x, z, hAt(x, z, fb));
  const root = Object.assign(new THREE.Group(), { name: SI[13] }); scene.add(root);
  if (walk && stationsRaw.services) stationsRaw=capitalNetwork(stationsRaw);
  const services=stationsRaw.services;
  const network = stationsRaw;
  if (!Array.isArray(stationsRaw)) { SEOUL_METRO_LINES = stationsRaw.lines || {}; LINE_ROUTES = stationsRaw.routes || {}; LINE_LINKS = stationsRaw.links || {}; stationsRaw = stationsRaw.stations || []; }
  // Templates add 역. Keep the official name and ID for route lookup.
  const stations = stationsRaw.map((s, i) => ({ ...s,
    labelName: s.id === 'seoul-stn' && s.name === '서울역' ? '서울' : s.name,
    _i: i, x: 0, y: 0, z: 0, exitX: 0, exitZ: 0, exitYaw: 0, totemX: 0, totemY: 0, totemZ: 0, spawnX: 0, spawnZ: 0, _cs: 0, _ns: [], primaryColor: SEOUL_METRO_LINES[s.lines[0]]?.color || REGIONAL_METRO_LINES[s.lines[0]]?.color || SI[16] }));

  const uN = { value: 0 }, lCol = (l, fb = SI[17]) => railLines[l]?.color || SEOUL_METRO_LINES[l]?.color || REGIONAL_METRO_LINES[l]?.color || fb;
  const wM = (m, v, f, k, ex) => { m.onBeforeCompile = s => { s.uniforms.uNight = uN; ex && Object.assign(s.uniforms, ex); s.vertexShader = pSh(s.vertexShader, v); s.fragmentShader = pSh(s.fragmentShader, f); }; m.customProgramCacheKey = () => k; return m; };
  // 실제 출구 자리(data exits, scripts/build-station-exits.mjs): 첫째는 주 출구, 나머지는 캐노피만 추가 인스턴스로
  const XE = stations.flatMap(s => (s.exits || []).slice(1).map(e => ({ s, e, x: 0, y: 0, z: 0 }))), NS = stations.length, NI = NS + XE.length;
  for (const x of XE) (x.s._xe ||= []).push(x);
  const aIx = n => Object.assign(new THREE.BufferAttribute(new Float32Array(n).fill(63), 1), { isInstancedBufferAttribute: true, meshPerAttribute: 1 });
  const mkI = (g, m, rs, n = NS) => Object.assign(new THREE.InstancedMesh(g, m, n), { frustumCulled: false, receiveShadow: !!rs });
  const sm = o => new THREE.MeshStandardMaterial(o), bm = o => new THREE.MeshBasicMaterial({ depthTest: false, depthWrite: false, ...o });
  // 역명판 아틀라스: 384x60 칸 8x8 (3072x480). 가까운 역(syncS 2 km)만 칸을 빌려 그리고(오래 안 쓴 칸부터 돌려씀), 마지막 칸 63은 이름 없는 판.
  // 전 역 300여 곳을 한 장에 그리면 3072x2340이라 칸 캐시로 바꿨다. 하늘에서는 글자가 안 보이므로 칸 없는 역은 빈 판
  const FC = 8, FS = .75, FR = 8, BL = 63, [fCv, fc] = mkCv(3072, FR * 80 * FS), ff = 'px ' + MB.f, cell = new Map(), lru = [];
  const fTx = (s,x,y,sz,cl,a='center',w) => {
    fc.fillStyle=cl; fc.textAlign=a; fc.font='700 '+sz+ff;
    const width=w && fc.measureText(s)?.width;
    if(width>w) fc.font='700 '+Math.floor(sz*w/width)+ff;
    fc.fillText(s,x,y);
  };
  fc.textBaseline = 'middle'; fc.lineWidth = 2.4;
  const plate = (s, i, c) => {
    fc.setTransform(FS, 0, 0, FS, (c % FC) * 512 * FS, Math.floor(c / FC) * 80 * FS);
    if (!s) { fc.fillStyle = '#20272d'; fc.fillRect(0, 0, 512, 80); return; }
    const x = 0, y = 0, ls = s.lines, n = ls.length, r = n > 1 ? 17 : 20, sp = n > 2 ? 36 : 39;
    fc.fillStyle = '#20272d'; fc.fillRect(x, y, 512, 80);
    ls.forEach((l, k) => {
      fc.fillStyle = lCol(l); fc.fillRect(x + k * 512 / n, y, 512 / n + 1, 11);
      const bx = x + 32 + k * sp;
      fc.beginPath(); fc.arc(bx, y + 46, r, 0, PI * 2); fc.fill(); fc.strokeStyle = '#fff'; fc.stroke();
      fTx(l, bx, y + 47, l.length > 1 ? 10 : 20, '#fff');
    });
    const t0 = x + 46 + (n - 1) * sp + r, mw = x + 404 - t0, nm = s.name.endsWith('역') ? s.name : s.name + '역';
    fTx(nm, t0, y + 36, nm.length > 6 ? 25 : 33, '#fff', 'left', mw);
    if (s.signEn) fTx(s.signEn, t0, y + 62, 16, '#cde', 'left', mw);
    fc.fillStyle = '#013'; fc.beginPath(); fc.roundRect(x + 412, y + 17, 88, 56, 7); fc.fill(); fc.strokeStyle = '#fd0'; fc.stroke();
    fTx('출구', x + 483, y + 36, 15, '#fff'); fTx('EXIT', x + 483, y + 56, 10, '#fd0');
    fc.setTransform(1, 0, 0, 1, 0, 0);
  };
  plate(null, 0, BL);
  // 출구 번호 아틀라스(OSM ref, 8x8 칸 64 px): 캐노피 판의 번호 칸만 이 칸으로 바꿔 그린다. 63은 번호 없음(판 그대로)
  const RF = [...new Set(stations.flatMap(s => (s.exits || []).map(e => e[3]).filter(Boolean)))].slice(0, 63), [nCv, nc] = mkCv(512, 512);
  RF.forEach((r, k) => { const x = (k % 8) * 64, y = Mf(k / 8) * 64; nc.fillStyle = '#ffca32'; nc.fillRect(x, y, 64, 64); nc.fillStyle = '#181e21'; nc.font = '900 ' + (r.length > 2 ? 30 : 46) + ff; nc.textAlign = 'center'; nc.textBaseline = 'middle'; nc.fillText(r, x + 32, y + 34, 60); });
  const noT = cTex(nCv, 1), noOf = e => { const k = RF.indexOf(e?.[3]); return k < 0 ? BL : k; };
  // 역 s의 칸 번호 (없으면 빌려 그림). keep: 지금 필요한 역들(돌려쓰기에서 뺌)
  const cellFor = (s, keep) => {
    let c = cell.get(s); if (c != null) return c;
    if (cell.size < BL) c = cell.size; else { const k = lru.findIndex(o => !keep.has(o)); if (k < 0) return BL; const o = lru.splice(k, 1)[0]; c = cell.get(o); cell.delete(o); }
    cell.set(s, c); lru.push(s); plate(s, s._i, c); names.changed(); return c;
  };
  // Until the names are on the card (lib/fresh-sheet.js) every board shows the empty plate.
  const [eCv, ec] = mkCv(4, 4), named = []; ec.fillStyle = '#20272d'; ec.fillRect(0, 0, 4, 4);
  let nameT = cTex(eCv, 1);
  const names = freshSheet(nameT, () => cTex(fCv, 1), t => { nameT = t; for (const m of named) m.map = t; });
  const L = 0xff00ff, E = 0x00ff00;
  const sV = [['common', 'attribute float aIdx,aNo;varying float vIdx,vNo;'], ['begin_vertex', 'vIdx=aIdx;vNo=aNo;'], ...SH.subV];
  // A constant instance index can interpolate just below an integer.
  // At the start of a row (8, 16, ...) that samples the *previous* row.
  // Round before both the remainder and division, including the side plates.
  const face = `
    float film=0.,qB=step(.8,vColor.g*vColor.b-vColor.r);
    float exitCell=floor(vNo+.5);
    if(qB>.5) {
      float nameCell=floor(vIdx+.5);
      vec2 l=vMapUv;
      vec2 tile=vec2(mod(nameCell,${FC}.),${FR-1}.-floor(nameCell/${FC}.));
      diffuseColor.rgb=texture2D(map,(tile+clamp(l,.01,.99))/vec2(${FC}.,${FR}.)).rgb;
      if(exitCell<62.5 && l.x>.805 && l.x<.91 && l.y>.09 && l.y<.79) {
        vec2 digit=vec2((l.x-.805)/.105,(l.y-.09)/.7);
        diffuseColor.rgb=texture2D(uNo,(vec2(mod(exitCell,8.),7.-floor(exitCell/8.))+clamp(digit,.012,.988))/8.).rgb;
      }
    }
  `;
  const sideNumber=`
    if(vColor.r>.98 && vColor.g>.98 && vColor.b<.01) {
      if(exitCell>62.5) discard;
      film=1.;
      vec2 uv=(vec2(mod(exitCell,8.),7.-floor(exitCell/8.))+clamp(vMapUv,.012,.988))/8.;
      if(texture2D(uNo,uv).r>.27) discard;
      diffuseColor.rgb=vec3(.94);
    }
  `;
  const sF = [
    ['common', 'varying float vIdx,vNo;uniform sampler2D uNo;'], ['map_fragment', ''],
    ['color_fragment', face+sideNumber],
    ['roughnessmap_fragment', 'roughnessFactor=mix(roughnessFactor,.6,film);'], ['metalnessmap_fragment', 'metalnessFactor*=(1.-qB)*(1.-film);'],
    // The two lamp strips under the roof light the faces turned to the stairs: the inside of the posts and glazing bars, the beams, the
    // portal and the warning strip at the lip. They stood black beside the burning lamps. Strength by eye (estimate).
    ['emissivemap_fragment', 'float cLit=uWell*uNight*(1.-qB)*(1.-sbLn)*(1.-sbLd)*(1.-sbIn)*step(abs(vSubP.x),1.72)*smoothstep(-2.99,-2.7,vSubP.z)*step(vSubP.z,2.6)*(.3+.3*smoothstep(0.,2.5,vSubP.y));totalEmissiveRadiance+=diffuseColor.rgb*(qB*(.08+uNight)+vec3(.6,.45,.25)*sbIn*uNight+vec3(1.,.95,.86)*cLit);'],
    ...SH.subF,
  ];
  const lit = o => (named.push(o), o);
  const mkM = (r, m, u) => wM(lit(sm({ vertexColors: true, map: nameT, roughness: r, metalness: m })), u ? [...sV,...roofVertex] : sV, sF, SUB.k[0] + 'lit' + u + FC + FR, { uWell: { value: u }, uNo: { value: noT }, beltPhase });
  const bnPl = (w, h, y, z, d) => [0, 1].map(k => colGeo(new THREE.PlaneGeometry(w, h), 0x00ffff).rotateY(k * PI).translate(0, y, z + (k ? -d : d)));
  const {solid:canG,glass:glG} = entranceShell(THREE,mBoxes,MG,
    bnPl(3.94,.564,2.86,-2.88,.111),[-1,1].map(s=>colGeo(new THREE.PlaneGeometry(.915,.915),0xffff00)
      .rotateY(s*PI/2).translate(s*1.757,1.995,-1.667)));
  // weather on the frame and the steps, not on the lit name band, the lamps and the exit numbers
  const worn = m => wearProp(m, { where: '(1.-qB)*(1.-sbLn)*(1.-sbLd)*(1.-step(.98,vColor.r)*step(.98,vColor.g)*step(vColor.b,.01))', amount: .8, rust: false });
  const canM = worn(mkM(.45,.3,1)), canI = mkI(canG,canM,1,NI);
  const aRoof=aIx(NI);
  for(const geo of [canG,glG]) geo.setAttribute('aRoof',aRoof);
  // Clear, slightly green float glass (was a flat teal tint) with hand smudges, a dust film low on the panes and on the roof, and the
  // frosted dot band Korean glazing carries at eye height so people see the pane (SH.glF in subway-meta.json; band height estimated)
  const glM = wM(sm({ color:0x7d8f8f,roughness:.12,metalness:.3,transparent:true,opacity:.3,depthWrite:false,side:THREE.DoubleSide }),
    [...SH.glV,...roofVertex], SH.glF, SUB.k[1]+'roof2', { beltPhase }), glI = mkI(glG,glM,0,NI);
  // Round pole sign: a steel tube on a bolted flange, a slim drum with a bright rim and the lit face set inside it (sizes estimated).
  // Light greys: the shader gives metal only to those.
  // The tube stops under the drum: the old square post stood in front of the face, and the coloured disc behind showed as a slab.
  const cyl = (r0, r1, h, n, hex, y, turn) => { const g = colGeo(new THREE.CylinderGeometry(r0, r1, h, n), hex); if (turn) g.rotateX(PI * .5); return g.translate(0, y, 0); };
  const totG = mBoxes([MG.totem[0], ...MG.totem.slice(4), ...[0, 1, 2, 3].map(k => [.026, .03, .026, .1 * Mc(PI * (k * .5 + .25)), .195, .1 * Ms(PI * (k * .5 + .25)), 0xc6cdd0])], [
    cyl(.14, .14, .09, 16, 0xc6cdd0, .135), cyl(.047, .047, 3.13, 14, 0xc6cdd0, 1.745), cyl(.052, .052, .07, 14, L, 2.75),
    cyl(.365, .365, .1, 44, 0xc6cdd0, 3.66, 1),
    ...bnPl(.8, .14, 3.12, 0, .055),
  ]), totM = worn(mkM(.34, .45, 0)), totI = mkI(totG, totM);
  const bdgG = mBoxes([], [0, 1].map(k => new THREE.CircleGeometry(.345, 44).rotateY(k * PI).translate(0, 3.66, k ? -.053 : .053)));
  const bdgT = makeBadgeTex(), bdgM = wM(sm({ map: bdgT, roughness: .3, metalness: .08 }), SH.bdV, SH.bdF, SUB.k[2]), bdgI = mkI(bdgG, bdgM);
  const aI = aIx(NI), aT = aIx(NS), aN = aIx(NI); canG.setAttribute('aIdx', aI); totG.setAttribute('aIdx', aT); canG.setAttribute('aNo', aN); totG.setAttribute('aNo', aIx(NS));
  // 원거리(고도 60 m 위) 캐노피: 가장 큰 상자 8개만(약 100 삼각형, 원본 976). 비행 화면에서 전 역 320개가 31만 삼각형이었다. 토템,배지는 숨김
  const canFar = mBoxes(MG.canopy.slice(0,6).concat([[3.88,.12,5.68,0,2.8,0,0x72838a]]));
  const farTag=new THREE.BufferAttribute(new Float32Array(canFar.attributes.position.count),1);
  farTag.array.fill(1,6*36);
  canFar.setAttribute('aPart',farTag); canFar.setAttribute('aRoof',aRoof); canFar.setAttribute('aIdx', aI); canFar.setAttribute('aNo', aN);
  let farS = false;
  const setFar = (f, pos) => { if (f === farS) return; farS = f; canI.geometry = f ? canFar : canG; totI.visible = bdgI.visible = !f; syncS(pos); };
  const insts = [canI, glI, totI, bdgI]; root.add(...insts);

  let sxV = 1;
  const setEx = (st, bx, bz, by) => { sxV++; const dx = Ms(by), dz = Mc(by); st.exitX = bx; st.exitZ = bz; st.exitYaw = by; st.totemX = bx - dx * 3.8; st.totemZ = bz - dz * 3.8; st.spawnX = bx - dx * 3.2; st.spawnZ = bz - dz * 3.2; };
  const exXZ = e => [(e[1] - O.lon) * O.kx, -(e[0] - O.lat) * O.kz, e[2] * PI / 180];
  // 캐노피 입구(모델 -z, 역명판 쪽)가 역 중심 반대쪽을 보게 (scripts/build-station-exits.mjs 와 같은 규칙)
  const fcC = (st, x, z, y) => [x, z, Ms(y) * (x - st.x) + Mc(y) * (z - st.z) > 0 ? y + PI : y];
  // Keep the original geographic pins for line assignment and signs.
  function sitePin(s,e) {
    const [x,z,yaw]=exXZ(e);
    const [dx,dz,turn]=s.site.pins[s.exits.indexOf(e)];
    return [x+dx,z+dz,yaw+turn];
  }
  function snapSt(st, useC) {
    if(st.site?.pins?.[0]) return setEx(st,...sitePin(st,st.exits[0]));
    sxV++;
    const mapped = st._exit, x = st._rx, z = st._rz;
    const segs = st._ns.slice();
    if (useC && streamer?.roadSegsAround) segs.push(...streamer.roadSegsAround(x, z, 85, 5));
    if (mapped && !segs.length) return setEx(st, ...mapped);
    if (!segs.length) { st.exitX = st.x + 5; st.exitZ = st.z + 3; st.exitYaw = 0; st.totemX = st.x + 2.4; st.totemZ = st.z - .4; st.spawnX = st.exitX; st.spawnZ = st.exitZ - 3.2; return; }
    // A moved main exit stays within 24 m. Cull distant roads once instead
    // of projecting every candidate against the whole block.
    const roads = mapped ? segs.filter(s => segProj(x,z,s.ax,s.az,s.bx,s.bz)[3] <= (30 + s.w * .5) ** 2) : segs;
    const probes = yaw => M.rPts.map(([a,b,p]) => [Ms(yaw)*a+Mc(yaw)*b,Mc(yaw)*a-Ms(yaw)*b,p]);
    const scale = st.exits?.[0]?.[4] || 1;
    const fixed = mapped && probes(mapped[2]);
    if (fixed && scale !== 1) {
      for (const row of fixed) for (let i = 0; i < 3; i++) row[i] *= scale;
      for (const [a,p] of [[0,1.8],[-3.8,1.5],[-3.2,.5]]) fixed.push([Ms(mapped[2])*a, Mc(mapped[2])*a, p]);
    }
    const bld = [];
    const clr = ([cx, cz, yaw], useLaneWidth = false) => {
      const dx = Ms(yaw), dz = Mc(yaw), rx = dz, rz = -dx, tx = cx - dx * 3.8, tz = cz - dz * 3.8;
      const rP = fixed || probes(yaw);
      for (const s of roads) for (const [px,pz,pad] of rP)
        if (segProj(cx+px,cz+pz,s.ax,s.az,s.bx,s.bz)[3] < ((useLaneWidth ? s.laneW || s.w : s.w) * .5 + pad) ** 2) return false;
      if (!bld.length) return true;
      const bP = M.bPts.map(([a, b]) => [cx + dx * a + rx * b, cz + dz * a + rz * b]);
      for (const b of bld) {
        if (cx < b.x0 - 4 || cx > b.x1 + 4 || cz < b.z0 - 4 || cz > b.z1 + 4) continue;
        for (const [px, pz] of bP) if (pip(px, pz, b.pts)) return false;
        for (let k = 0; k < b.pts.length; k += 2) if (Mh(cx - b.pts[k], cz - b.pts[k + 1]) < 1.9 || Mh(tx - b.pts[k], tz - b.pts[k + 1]) < 1.2) return false;
      }
      return true;
    };
    // A mapped canopy can be part of its own building footprint. Preserve its exact location
    // if the road is clear. Only displaced candidates need a new building clearance check.
    if (mapped && clr(mapped)) return setEx(st, ...mapped);
    if (useC && streamer?.collider?.byChunk) {
      const sx = Mf(x / 500), sz = Mf(z / 500);
      n3((dx, dz) => {
        for (const b of streamer.collider.byChunk.get(`${sx + dx},${sz + dz}`) || [])
          if (b.x1 >= x - 80 && b.x0 <= x + 80 && b.z1 >= z - 80 && b.z0 <= z + 80) bld.push(...quadsOf(b));
      });
    }
    if (mapped) {
      // Keep the exit number and bearing. Try the shortest offsets first, moving the sign
      // and arrival point with the canopy, without rewriting the source coordinates.
      for (let r = .5; r <= 24; r += .5) {
        // A narrow pavement can fall between rays at larger radii.
        const n = r <= 6 ? 16 : 72;
        for (let i = 0; i < n; i++) {
          const angle = i * 2 * PI / n;
          const p = [x + r * Mc(angle), z + r * Ms(angle), mapped[2]];
          if (clr(p)) return setEx(st, ...p);
        }
        // Prefer the conservative map width near the entrance. Before moving across a
        // street, recheck the original point with traffic's one-way widths. Near
        // worker segments keep their own widths and buildings still veto this retry.
        if (r === 6 && mapW && clr(mapped, true)) return setEx(st, ...mapped);
      }
      // A failed refinement must not put the exit back in a mapped road.
      if (!useC) setEx(st, ...mapped);
      return;
    }
    const near = []; for (const sg of segs) { const q = ptSeg(st.x, st.z, sg.ax, sg.az, sg.bx, sg.bz); if (q.d < 75) near.push({ ...q, w: sg.w, c: sg.c }); }
    near.sort((a, b) => a.d - b.d);
    const cands = [];
    for (let i = 0; i < Mn(8, near.length); i++) {
      const sg = near[i], nx = -sg.dz, nz = sg.dx, y = Mat(sg.dx, sg.dz);
      for (const sd of [1, -1]) for (const ex of M.extra) for (const al of M.along)
        cands.push(fcC(st, sg.cx + nx * sd * (sg.w * .5 + ex) + sg.dx * al, sg.cz + nz * sd * (sg.w * .5 + ex) + sg.dz * al, y));
    }
    const bY = near[0] ? Mat(near[0].dx, near[0].dz) : 0;
    for (let r = 8; r <= 48; r += 4) for (let a = 0; a < 16; a++) cands.push(fcC(st, st.x + Mc(a * PI / 8) * r, st.z + Ms(a * PI / 8) * r, bY));
    cands.sort((a, b) => Mh(a[0] - st.x, a[1] - st.z) - Mh(b[0] - st.x, b[1] - st.z));
    setEx(st, ...(cands.find(p => clr(p)) || cands[0] || [st.x + 5, st.z + 3, 0]));
  }
  // 추가 출구는 플레이어 900 m 안의 것만 인스턴스 앞쪽 칸에 모아 그린다(전 역 약 1천 개, 멀리 있는 것은 그리지 않음)
  const links = XE.filter(x => x.e[4] === 0);
  let xN = [], mapExits = links, xP = null, SL = stations, XB = NS;
  // Optional plan scale for a bounded vestibule on a narrow pavement.
  const plan = new THREE.Vector3(), sizeOf = (s,e,index) => {
    const f=e?.[4] || 1, profile=exitProfile(s,e);
    aRoof.array[index]=entrances.roofCode(s,e,profile.type);
    return plan.set(f*profile.width,1,f);
  };
  const upX = (x, k) => { x.k = k; _q.setFromAxisAngle(_yA, x.yw); _m4.compose(_p.set(x.x, x.y, x.z), _q, sizeOf(x.s,x.e,XB+k)); canI.setMatrixAt(XB + k, _m4); glI.setMatrixAt(XB + k, _m4); _c.setStyle(x.s.primaryColor, THREE.SRGBColorSpace); canI.setColorAt(XB + k, _c); aI.array[XB + k] = x.s._c ?? BL; aN.array[XB + k] = noOf(x.e); };
  const syncX = pos => {
    if (pos) xP = { x: pos.x, z: pos.z }; if (!xP) return false;
    const nn = []; for (const x of XE) if (x.e[4] !== 0 && Ma(x.x - xP.x) < 900 && Mh(x.x - xP.x, x.z - xP.z) < 900) nn.push(x);
    if (!nn.length) mapExits = links;
    if (nn.length === xN.length && nn.every((x, k) => x === xN[k])) return false;
    mapExits = nn.concat(links);
    xN = nn; nn.forEach((x, k) => { x.y = wAt(x.x, x.z); upX(x, k); }); canI.count = glI.count = XB + nn.length; aI.needsUpdate = aRoof.needsUpdate = aN.needsUpdate = canI.instanceColor.needsUpdate = true; return true;
  };

  const upInst = st => {
    const j = st._slot ?? st._i; if (j < 0) return;
    _q.setFromAxisAngle(_yA, st.exitYaw); _m4.compose(_p.set(st.exitX, st.y, st.exitZ), _q, sizeOf(st,st.exits?.[0],j));
    canI.setMatrixAt(j, _m4); glI.setMatrixAt(j, _m4);
    _c.setStyle(st.primaryColor, THREE.SRGBColorSpace); canI.setColorAt(j, _c);
    // Keep the whole width of the walk-in staircase clear.
    _m4.compose(_p.set(st.totemX + Mc(st.exitYaw)*1.92, st.totemY, st.totemZ - Ms(st.exitYaw)*1.92), _q, _s);
    totI.setMatrixAt(j, _m4); bdgI.setMatrixAt(j, _m4); totI.setColorAt(j, _c); bdgI.setColorAt(j, _c);
    aI.array[j] = aT.array[j] = st._c ?? BL; aN.array[j] = noOf(st.exits?.[0]);
  };
  // 지상에서는 2 km 안 역의 출입구만 인스턴스 앞 칸에 모아 그린다(전 역 300여 곳 캐노피가 약 40만 삼각형). 하늘(원거리 형상)에서는 전부
  const syncS = pos => {
    const R2 = farS || !pos ? Infinity : 4e6, L = R2 === Infinity ? stations : stations.filter(s => (s.exitX - pos.x) ** 2 + (s.exitZ - pos.z) ** 2 < R2);
    if (L.length === SL.length && L.every((s, k) => s === SL[k])) return false;
    SL = L; XB = L.length; for (const s of stations) s._slot = -1;
    const keep = new Set(R2 === Infinity ? [] : L.slice().sort((a, b) => (a.exitX - pos.x) ** 2 + (a.exitZ - pos.z) ** 2 - (b.exitX - pos.x) ** 2 - (b.exitZ - pos.z) ** 2).slice(0, BL)); for (const s of stations) s._c = keep.has(s) ? cellFor(s, keep) : cell.get(s) ?? BL;
    L.forEach((s, j) => { s._slot = j; upInst(s); });
    totI.count = bdgI.count = XB; xN = []; canI.count = glI.count = XB; syncX(pos);
    aI.needsUpdate = aT.needsUpdate = aRoof.needsUpdate = aN.needsUpdate = true; for (const m of insts) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
    return true;
  };

  function projectAll(no = O) {
    O = no || SEOUL_ORIGIN; sxV++;
    for (const s of stations) {
      s.x = (s.lon - O.lon) * O.kx; s.z = -(s.lat - O.lat) * O.kz; s._cs = 0; s._ns.length = 0;
      // Some main exits are more than a block from the station centre.
      s._exit = s.exits?.length ? exXZ(s.exits[0]) : null;
      s._rx = s._exit?.[0] ?? s.x; s._rz = s._exit?.[1] ?? s.z;
    }
    // Index the projected main exits. Keep station slots
    // and each exit's road order stable, including ties when snapping.
    const byX = stations.filter(s => Number.isFinite(s._rx) && Number.isFinite(s._rz)).sort((a,b) => a._rx - b._rx);
    function firstAt(x) {
      let lo = 0, hi = byX.length;
      while (lo < hi) {
        const mid = (lo + hi) >>> 1;
        if (byX[mid]._rx < x) lo = mid + 1;
        else hi = mid;
      }
      return lo;
    }
    for (let j = 0; j < (mapRoads?.length || 0); j++) {
      const r = mapRoads[j], c = r[0], w = r[1]; if (c > 4 || c === 8 || r.length < 6) continue;
      let x0 = 1e9, z0 = 1e9, x1 = -1e9, z1 = -1e9;
      for (let i = 2; i + 1 < r.length; i += 2) { x0 = Mn(x0, r[i]); x1 = Mx(x1, r[i]); z0 = Mn(z0, r[i + 1]); z1 = Mx(z1, r[i + 1]); }
      for (let k = firstAt(x0 - 105); k < byX.length && byX[k]._rx <= x1 + 105; k++) {
        const s = byX[k];
        if (s._rz < z0 - 105 || s._rz > z1 + 105) continue;
        for (let i = 2; i + 3 < r.length; i += 2) {
          const ax = r[i], az = r[i + 1], bx = r[i + 2], bz = r[i + 3];
          if (Mn(ax, bx) <= s._rx + 95 && Mx(ax, bx) >= s._rx - 95 && Mn(az, bz) <= s._rz + 95 && Mx(az, bz) >= s._rz - 95) s._ns.push({ c, w, ax, az, bx, bz, laneW: mapW?.[j] });
        }
      }
    }
    for (const s of stations) { snapSt(s, 0); s.y = hAt(s.exitX, s.exitZ); s.totemY = hAt(s.totemX, s.totemZ, s.y); upInst(s); }
    for (const x of XE) {
      [x.x, x.z, x.yw] = x.s.site?.pins?.[x.s.exits.indexOf(x.e)] ? sitePin(x.s,x.e) : exXZ(x.e);
      // Exit 6 on the southwest sidewalk points out of the station in
      // the source. The rising flight must face the concourse instead.
      if (x.s.id==='konkuk' && x.e[3]==='6') x.yw-=PI;
    }
    xN = []; canI.count = glI.count = XB; syncX();
    for (const m of insts) { m.instanceMatrix.needsUpdate = true; if (m.instanceColor) m.instanceColor.needsUpdate = true; }
  }

  const sH = new Float64Array(4);
  let turn = 0;
  function refreshHeights(pos) {
    // Teleports and moving trains call this directly, before the next
    // street-prop tick. The rail index coalesces nearby requests.
    if(pos) scene.userData.railNear?.prepare?.(pos.x,pos.z);
    let ch = syncS(pos) | syncX(pos);
    // Stations beyond 2 km are not drawn: an eighth of them each time. syncS has already put the ones that came near in a slot.
    turn = turn + 1 & 7;
    for (const s of stations) {
      if (s._slot < 0 && (s._i & 7) !== turn) continue;
      let rs = false;
      if (!s._cs && streamer?.isChunkLoaded?.(Mf(s._rx / 500), Mf(s._rz / 500))) { snapSt(s, 1); s._cs = rs = true; }
      if (sampleTerrainPair) { sH[0] = s.exitX; sH[1] = s.exitZ; sH[2] = s.totemX; sH[3] = s.totemZ; sampleTerrainPair(sH); }
      else { sH[0] = hAt(s.exitX, s.exitZ, s.y); sH[1] = hAt(s.totemX, s.totemZ, s.totemY); }
      if (xP && Mh(s.exitX - xP.x, s.exitZ - xP.z) < 900) { sH[0] = onWalk(s.exitX, s.exitZ, sH[0]); sH[1] = onWalk(s.totemX, s.totemZ, sH[1]); }
      if (rs || Ma(sH[0] - s.y) > .04 || Ma(sH[1] - s.totemY) > .04) { s.y = sH[0]; s.totemY = sH[1]; upInst(s); ch = true; }
    }
    for (const x of xN) { const y = wAt(x.x, x.z, x.y); if (Ma(y - x.y) > .04) { x.y = y; upX(x, x.k); ch = true; } }
    if (ch) insts.forEach(m => { m.instanceMatrix.needsUpdate = true; });
    underground?.refreshExterior(pos,SL,xN);
    return ch;
  }
  projectAll(O);

  // 지상 2km 안 출구 중 화면에 닿는 것만 GPU로 넘긴다. 캐노피와 유리, 기둥과
  // 배지는 한 쌍이다. 제자리 회전만 하므로 네 모서리와 부속을 모두 포함한 구로 검사한다.
  const frustum = new THREE.Frustum(), view = new THREE.Matrix4(), bound = new THREE.Sphere();
  function groupView(a, b, fields) {
    const slots = new Uint32Array(a.instanceMatrix.count);
    const attrs = [a.instanceMatrix, b.instanceMatrix, a.instanceColor, b.instanceColor, ...fields].filter(Boolean).map(attr => ({
      attr, src: attr.array, dst: new Float32Array(attr.array.length), version: -1,
    }));
    const radius = Mx(...[a.geometry, b.geometry].map(g => g.boundingSphere.radius + g.boundingSphere.center.length())) + .1;
    let size = -1, total = -1;
    return {
      draw(cull) {
        if (!a.visible && !b.visible) return;
        const mat = a.instanceMatrix.array;
        total = a.count;
        let n = 0, changed = false;
        bound.radius = radius;
        for (let i = 0; i < total; i++) {
          if (cull) {
            bound.center.fromArray(mat, i * 16 + 12);
            if (!frustum.intersectsSphere(bound)) continue;
          }
          if (slots[n] !== i) changed = true;
          slots[n++] = i;
        }
        changed ||= size !== n;
        a.count = b.count = size = n;
        if (!n) return;
        for (let k = 0; k < attrs.length; k++) {
          const data = attrs[k], { attr, src, dst } = data;
          attr.array = dst;
          if (!changed && data.version === attr.version) continue;
          const step = attr.itemSize;
          for (let i = 0, t = 0; i < n; i++) {
            const from = slots[i] * step;
            for (let j = 0; j < step; j++) dst[t++] = src[from + j];
          }
          attr.clearUpdateRanges();
          attr.addUpdateRange(0, n * step);
          attr.needsUpdate = true;
          data.version = attr.version;
        }
      },
      restore() {
        if (total < 0) return;
        for (let i = 0; i < attrs.length; i++) attrs[i].attr.array = attrs[i].src;
        a.count = b.count = total;
        total = -1;
      },
    };
  }
  const covers = groupView(canI, glI, [aI, aN, aRoof]), markers = groupView(totI, bdgI, [aT]);
  // 물체 콜백에서는 정점 업로드가 이미 끝난다. 장면 그리기 동안만 배열을
  // 교체하고 차량 충돌, 지면 높이와 출구 번호 갱신에는 역 전체를 남긴다.
  const before = scene.onBeforeRender, after = scene.onAfterRender;
  let disposed = false;
  function prepare(renderer, s, camera) {
    before.apply(this, arguments);
    if (disposed || !root.visible) return;
    const cull = camera.isCamera && !camera.isArrayCamera;
    if (cull) frustum.setFromProjectionMatrix(view.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse).multiply(root.matrixWorld));
    covers.draw(cull); markers.draw(cull);
  }
  function restore() {
    covers.restore(); markers.restore();
    after.apply(this, arguments);
  }
  scene.onBeforeRender = prepare; scene.onAfterRender = restore;
  function detach() {
    disposed = true;
    covers.restore(); markers.restore();
    if (scene.onBeforeRender === prepare) scene.onBeforeRender = before;
    if (scene.onAfterRender === restore) scene.onAfterRender = after;
  }


  const pGrp = Object.assign(new THREE.Group(), { name: SI[14], visible: false }), mkMsh = (g, m, r) => Object.assign(new THREE.Mesh(g, m), { renderOrder: r });
  const pG = mBoxes(MG.platform), pM = bm({ vertexColors: true, transparent: true, opacity: .92 });
  const tG = mBoxes(MG.train), tM = bm({ vertexColors: true, color: new THREE.Color(0xffffff) }), tMesh = mkMsh(tG, tM, 7); tMesh.position.set(-5.05, .15, -24);
  const [bCv, bCtx] = mkCv(512, 128), bTex = cTex(bCv, 1), bG = new THREE.PlaneGeometry(11.5, 2.85), bM = bm({ map: bTex, transparent: true, side: THREE.DoubleSide });
  bM.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace(getSh().misc.gl[15], M.bannerFrag); }; bM.customProgramCacheKey = () => SUB.k[3];
  const bMesh = mkMsh(bG, bM, 8); bMesh.position.set(0, 5.2, 0);
  pGrp.add(mkMsh(pG, pM, 6), tMesh, bMesh); root.add(pGrp);

  let cutOn = false, actSt = stations.find(s => s.name === SI[15]) || stations[0], nearSt = null, nearD = Infinity, trT = 0, hT = 0, mOpen = false, selL = 'ALL', sQ = '', pSt = null, pShw = false;
  const paintB = st => {
    const c = bCtx, col = st.primaryColor;
    c.clearRect(0, 0, 512, 128); c.fillStyle = MB.bg; c.beginPath(); c.roundRect(4, 4, 504, 120, 22); c.fill();
    c.lineWidth = 6; c.strokeStyle = col; c.stroke(); c.fillStyle = col; c.beginPath(); c.arc(58, 64, 34, 0, PI * 2); c.fill(); c.textBaseline = 'middle';
    const tx = [lineLbl(st.lines[0]), st.name.replace(/역$/, '') + '역', st.gu + fmt(M.bannerSub, { d: st.depth }), M.bannerLive];
    MB.rows.forEach(([cl, f, a, x, y], i) => { c.fillStyle = cl; c.font = f + ' ' + MB.f; c.textAlign = a; c.fillText(tx[i], x, y); });
    bTex.needsUpdate = true;
  };
  function toggleCutawayPlatform(f = null) {
    if (f?.name) { actSt = f; cutOn = true; }
    else { cutOn = typeof f === 'boolean' ? f : !cutOn; if (cutOn && nearSt && nearD < 120) actSt = nearSt; }
    pGrp.visible = cutOn;
    if (cutOn && actSt) {
      actSt.y = hAt(actSt.x, actSt.z, actSt.y); pGrp.position.set(actSt.x, actSt.y - 9.2, actSt.z);
      tM.color.setStyle(actSt.primaryColor).lerp(_c.setHex(0xffffff), .62); trT = 0; tMesh.position.z = -32; paintB(actSt);
      onToast?.(fmt(M.toastOn, { n: actSt.labelName ?? actSt.name, d: actSt.depth }));
    } else if (!cutOn) onToast?.(M.toastOff);
    return cutOn;
  }
  // 매 프레임 불리므로 제곱 거리로 비교하고 sqrt는 마지막에 한 번(Math.hypot 대신)
  // 역 좌표는 Float64Array에 모아 둔다: 역 객체마다 모양이 달라 필드를 읽을 때마다 숫자 상자가 새로 생겼다
  let nsD = Infinity, sxK = 0, SX = new Float64Array(0);
  const nearestSt = (x, z, md) => {
    const n = stations.length;
    if (sxK !== sxV || SX.length !== n * 4) { sxK = sxV; if (SX.length !== n * 4) SX = new Float64Array(n * 4); for (let i = 0; i < n; i++) { const s = stations[i]; SX[i * 4] = s.x; SX[i * 4 + 1] = s.z; SX[i * 4 + 2] = s.exitX ?? NaN; SX[i * 4 + 3] = s.exitZ ?? NaN; } }
    let b = -1, bd = md * md;
    for (let i = 0, o = 0; i < n; i++, o += 4) { const ax = SX[o] - x, az = SX[o + 1] - z, ex = SX[o + 2] - x, ez = SX[o + 3] - z, d = Mn(ax * ax + az * az, ex * ex + ez * ez); if (d < bd) { bd = d; b = i; } }
    // The nearby instanced exits also lead to their station, even when the
    // primary entrance is across the railway or several blocks away.
    for (const e of mapExits) {
      const d = (e.x - x) ** 2 + (e.z - z) ** 2;
      if (d < bd) { bd = d; b = e.s._i; }
    }
    nsD = Msq(bd); return b < 0 ? null : stations[b];
  };
  const getNearestStation = (x, z, md = Infinity) => { const b = nearestSt(x, z, md); return b ? { station: b, dist: nsD } : null; };

  const local = s => globalThis.__i18n?.tr?.(s) ?? s;
  const stationName = st => fmt(local('{n}역'), { n: st.labelName });
  const lineNames = st => st.lines.map(lineLbl).join(', ');
  const platformLabel = () => local(cutOn ? '승강장 닫기' : '승강장 보기');
  const togglePlatform = () => toggleCutawayPlatform(cutOn ? false : nearSt);
  const prEl = mkEl('div', { id: SI[0] }, D.body);
  prEl.style.display = 'none';
  const mEl = mkEl('div', { id: SI[1], innerHTML: M.modalHtml }, D.body);
  const $ = s => mEl.querySelector(s), lBar = $(SI[2]), svgE = $(SI[3]), lstE = $(SI[4]);
  const closeBtn = $(SI[5]), platformBtn = $(SI[6]);
  closeBtn.onclick = () => toggleModal(false);
  platformBtn.onclick = () => {
    toggleModal(false);
    toggleCutawayPlatform(cutOn ? false : nearD < 45 ? nearSt : actSt);
  };
  function showPrompt(st, compact, touch) {
    if (walk) {
      prEl.textContent='🚇 ' + stationName(st) + '   ↓ ' + local('승강장');
      prEl.style.pointerEvents='none';
      return;
    }
    if (!compact) {
      prEl.onclick = togglePlatform;
      prEl.textContent = fmt(META[touch ? 'promptT' : 'prompt'], { n: st.labelName, ls: st.lines.map(lineLbl).join(',') });
      return;
    }
    prEl.onclick = null;
    prEl.textContent = '';
    const name = stationName(st);
    const platform = mkEl('button', { type: 'button', textContent: name, onclick: togglePlatform }, prEl);
    platform.title = name + ' (' + lineNames(st) + ') ' + platformLabel();
    platform.setAttribute('aria-label', platform.title);
    const map = mkEl('button', { type: 'button', onclick: () => toggleModal(true) }, prEl);
    mkEl('kbd', { textContent: 'U' }, map);
    mkEl('span', { textContent: local('노선도') }, map);
  }
  const planButton = $('#sm-plan'), card = $('.sm-card');
  let panel, request = 0;
  async function openPlanner(target) {
    if (!J.planner || !planButton) return;
    if (!mOpen && !toggleModal(true)) return;
    const key = ++request;
    planButton.disabled = true;
    planButton.textContent = local('불러오는 중');
    const back = () => {
      card.style.display = '';
      panel?.hide();
      (planButton.hidden ? closeBtn : planButton).focus?.();
    };
    try {
      const mod = await J.planner();
      if (key !== request) return;
      if (!panel || panel.english !== !!globalThis.__i18n?.on) {
        const view = await mod.createPanel(mEl, network, back, () => toggleModal(false));
        if (key !== request) { view.remove(); return; }
        panel?.remove();
        panel = view;
      }
      const current = underground?.active?.station;
      const live = current?.regional ? stations.concat(underground.catalog) : stations;
      const origin = current?.intercity ? current.connection || current : current;
      if (!panel.show(target, O, live, origin)) {
        planButton.disabled = false;
        back();
        onToast?.(local('검색 결과가 없습니다'));
        return;
      }
      card.style.display = 'none';
    } catch (err) {
      console.warn('Transit planner', err);
      onToast?.(local('경로를 불러오지 못했습니다. 다시 시도하세요.'));
    } finally {
      if (key === request) { planButton.disabled = false; planButton.textContent = local('대중교통 길찾기'); }
    }
  }
  if (planButton) planButton.onclick = () => openPlanner();
  mEl.onclick = e => { if (e.target === mEl) toggleModal(false); };
  const sInp = mkEl('input', { className: SI[7], placeholder: M.searchPh, oninput: () => { sQ = sInp.value; renderM(); } });
  const stationIndex=new Map(stations.map(s=>[s.id,s]));
  const stByN = n => stationIndex.get(n) || stations.find(s => s.name === n);
  // The map is informational. Only crossing a train door can start a ride.
  function rideTo(tg) {
    const st = typeof tg === 'string' ? stByN(tg) : tg;
    if (!st || !stations.includes(st) && !underground?.catalog.includes(st)) return null;
    if (underground) { highlight(st,true); return st; }
    onToast?.(stationName(st) + ' (' + st.gu + ')');
    return st;
  }
  const pills = () => {
    lBar.innerHTML = '';
    const current=underground?.active?.station;
    const lines=current?.intercity ? railLines : current?.regional ? REGIONAL_METRO_LINES : SEOUL_METRO_LINES;
    for (const ln of [{ id: 'ALL', name: M.allLines, color: SI[18] }, ...Object.values(lines).filter(l=>!current?.regional || current.lines.includes(l.id))])
      mkEl('button', { className: SI[8] + (selL === ln.id ? ' on' : ''), textContent: ln.name, onclick: () => { selL = ln.id; pills(); renderM(); } }, lBar).style.background = ln.color;
    lBar.appendChild(sInp);
  };
  const mapWrap = svgE.parentElement;
  const focusStation = mkEl('div', {className:'sm-focus'}, mapWrap);
  const mapTools = mkEl('div', {className:'sm-controls'}, mapWrap);
  // Keep the local scale around the selected station. Full view includes
  // both extremes of each through route, even beyond the capital boundary.
  const mp = M.map, sx = lo => mp[0] + (lo - mp[1]) / mp[2] * mp[3], sy = la => mp[4] - (la - mp[5]) / mp[6] * mp[7];
  const xs=stations.map(s=>sx(s.lon)),ys=stations.map(s=>sy(s.lat));
  const left=Math.min(0,...xs)-20,right=Math.max(560,...xs)+20;
  const top=Math.min(0,...ys)-20,bottom=Math.max(440,...ys)+20;
  const fit=Math.min(560/(right-left),440/(bottom-top));
  const centre=(v,min,max,size)=>size>=max-min ? (max+min-size)/2 : Math.max(min,Math.min(max-size,v-size/2));
  let zoom = 1, chosen = null;
  function frameStation() {
    const dot = svgE.querySelector('[data-stn].chosen');
    const w = 560 / zoom, h = 440 / zoom;
    const x = dot ? +dot.getAttribute('cx') : 280, y = dot ? +dot.getAttribute('cy') : 220;
    const rail=underground?.active?.station.intercity;
    const view=rail ? [centre(x,0,560,w),centre(y,0,440,h)] : [centre(x,left,right,w),centre(y,top,bottom,h)];
    svgE.setAttribute('viewBox', [...view,w,h].join(' '));
  }
  for (const [label, scale] of [['확대',2],['축소',.5],['전체',0]]) {
    mkEl('button',{type:'button',textContent:label,onclick:()=>{
      const minZoom=underground?.active?.station.intercity ? 1 : fit;
      zoom = scale ? Math.min(8, Math.max(minZoom,zoom*scale)) : minZoom;
      frameStation();
    }},mapTools);
  }
  function highlight(s, scroll) {
    chosen = s;
    for (const node of mEl.querySelectorAll('.chosen')) node.classList.remove('chosen');
    focusStation.textContent = s ? stationName(s) + '　' + lineNames(s) : local('검색 결과가 없습니다');
    if (s) {
      const row = [...lstE.children].find(el=>el.dataset.station===s.id);
      row?.classList.add('chosen');
      if (row && scroll) lstE.scrollTop += row.getBoundingClientRect().top - lstE.getBoundingClientRect().top;
      for (const dot of svgE.querySelectorAll(SI[10])) {
        if (dot.getAttribute(SI[20])===s.id) dot.classList.add('chosen');
      }
    }
    frameStation();
  }
  function renderM() {
    const current=underground?.active?.station,region=current?.regional,rail=current?.intercity;
    const directory=underground?.catalog || stations;
    const xOf=s=>rail ? 35+(s.lon-126.3)*170 : sx(s.lon);
    const yOf=s=>rail ? 16+(37.8-s.lat)*133 : sy(s.lat);
    let svg = rail ? '' : fmt(M.svgRiver, { y0: sy(mp[8]), y1: sy(mp[9]), y2: sy(mp[10]), y3: sy(mp[11]) });
    // 인접역 연결(links, Wikidata)이 있는 노선은 역 사이 선분, 없는 노선만 큐레이션 routes 폴리라인
    const segs = rail ? underground.rail.services.map(s=>[s.line,s.stops]) : Object.entries(LINE_LINKS).flatMap(([l, a]) => a.map(p => [l, p]));
    const routes=rail ? segs : [...Object.entries(LINE_ROUTES).filter(([l]) => !LINE_LINKS[l]?.length), ...segs];
    const resolve=rail ? id=>directory.find(s=>s.id===id) : stByN;
    for (const [lid, ns] of routes) if (selL === 'ALL' || selL === lid) {
      const pts = ns.map(resolve).filter(Boolean).map(s => `${xOf(s).toFixed(1)},${yOf(s).toFixed(1)}`);
      if (pts.length >= 2) svg += fmt(M.svgLine, { pts: pts.join(' '), c: lCol(lid, '#fff'), w: selL === lid ? 4.2 : 2.6 });
    }

    const available=rail && selL!=='ALL' ? railLines[selL].indices.map(i=>directory[i]) : directory;
    mapWrap.hidden=!!region;
    const q = sQ.trim().toLowerCase(), rank = new Map();
    const flt = available.filter(s => {
      if (region && !s.lines.some(l => current.lines.includes(l))) return false;
      if (selL !== 'ALL' && !s.lines.includes(selL)) return false;
      if (!q) return true;
      const en = globalThis.__i18n?.on ? globalThis.__i18n.name?.(s.name)?.toLowerCase() : '';
      const exact = q === s.labelName || q === s.labelName + '역' || q === en;
      const station = exact || matchKorean(s.labelName + '역', q) || en?.includes(q);
      rank.set(s, exact ? 0 : station ? 1 : 2);
      return station || matchKorean(`${s.labelName}역 ${s.gu} ${s.lines.join(' ')}`, q);
    });
    // Rank urban stations before districts but keep intercity stops in service order.
    if (q && !rail) flt.sort((a, b) => rank.get(a) - rank.get(b));
    const fSet = new Set(flt.map(s => s.id));
    for (const s of rail ? directory : stations) {
      const a = fSet.has(s.id), cx = xOf(s).toFixed(1), cy = yOf(s).toFixed(1);
      if ((rail ? current : nearSt)?.id === s.id) svg += fmt(M.svgRing, { cx, cy });
      svg += fmt(M.svgNode, { id: s.id, cx, cy, r: s.lines.length > 1 ? 5.2 : 3.8, fill: a ? SI[19] : SI[18], st: s.primaryColor, op: a ? 1 : .25, n: s.labelName, gu: s.gu });
    }
    if(rail) {
      // Space labels around the dense Seoul approaches. All other stops
      // stay selectable as dots and by name in service order on the right.
      const marked=[];
      for(const s of [current,...flt]) {
        const x=xOf(s),y=yOf(s);
        if(marked.some(p=>Math.abs(x-p.x)<90 && Math.abs(y-p.y)<21)) continue;
        marked.push({x,y});
        const end=x>435;
        svg+='<text x="'+(x+(end?-9:9))+'" y="'+(y+4)+'" text-anchor="'+(end?'end':'start')+
          '" style="font:bold 12px system-ui;pointer-events:none;paint-order:stroke;stroke:#101c2a;stroke-width:3px;fill:#fff">'+s.name+'</text>';
      }
    }
    svgE.innerHTML = svg;
    svgE.querySelectorAll(SI[10]).forEach(e => {
      e.onclick = () => {
        const stop = resolve(e.getAttribute(SI[20]));
        if (stop && fSet.has(stop.id)) highlight(stop, true);
      };
    });
    lstE.innerHTML = '';
    for (const s of flt) {
      const r = mkEl('div', { className: SI[9], innerHTML: fmt(M.rowTpl, { n: s.name.replace(/역$/, ''), gu: s.gu, b: s.lines.map(l => fmt(M.badgeTpl, { c: lCol(l), l: lineLbl(l) })).join(''), dl: M.depthLabel, d: s.depthEst ? "≈"+s.depth : s.depth, id: s.id, cb: M.cutBtn, rb: M.rideBtn }) }, lstE);
      if(rail) r.querySelector('.sm-dp').remove();
      r.dataset.station = s.id;
      const name = r.querySelector('.sm-nm');
      name.tabIndex = 0;
      name.setAttribute('role','button');
      name.onkeydown = e => { if (e.key==='Enter' || e.key===' ') { e.preventDefault(); highlight(s,false); } };
      r.onclick = e => { if (!e.target.closest('button')) highlight(s,false); };
      const cut = r.querySelector(SI[11]), select = r.querySelector(SI[12]);
      cut.hidden=!!current;
      cut.onclick = () => { toggleModal(false); toggleCutawayPlatform(s); };
      if (walk) select.remove();
      select.onclick = () => rideTo(s);
      if (planButton && !rail) mkEl('button', { className: 'sm-btn sub', textContent: local('길찾기'), onclick: () => openPlanner({ to: s.id }) }, r.querySelector('.sm-acts'));
    }
    highlight(flt.includes(chosen) ? chosen : flt[0], true);
  }
  let lastMapInside = false;
  const toggleModal = (f = null) => {
    if ((underground?.active?.ride || underground?.active?.cross) && f!==false) return false;
    mOpen = typeof f === 'boolean' ? f : !mOpen;
    mEl.style.display = mOpen ? 'flex' : 'none';
    if (mOpen) {
      D.exitPointerLock?.();
      const inside = !!underground?.active;
      platformBtn.hidden=inside;
      if (planButton) planButton.hidden = !!underground?.active?.station.intercity;
      // Preserve a surface search across reopenings. Station filters belong to their own network.
      if (inside || lastMapInside) { selL='ALL'; sInp.value=sQ=''; }
      lastMapInside=inside;
      if (walk || D.body.classList.contains('explore')) {
        const title = $('.sm-title');
        const station = underground?.active?.station || (nearD < 45 ? nearSt : null);
        title.textContent = station ? stationName(station) : local('지하철 노선도');
        title.nextElementSibling.textContent = station ? lineNames(station) : '';
        closeBtn.textContent = local('닫기');
        platformBtn.textContent = platformLabel();
      }
      chosen = underground?.active?.station || nearSt; zoom = 1;
      pills();
      renderM();
    } else {
      request++;
      panel?.hide();
      if (card) card.style.display = '';
      if (planButton) { planButton.disabled = false; planButton.textContent = local('대중교통 길찾기'); }
    }
    return mOpen;
  };
  const underground=walk && createMetroWalk({ ...walk, T:THREE, boxes:mBoxes, scene, stations, origin:O, streamer,
    otherExits:s=>(s._xe||[]).filter(a=>a.e[4]!==0).map(a=>({s,x:a.x,z:a.z,yaw:a.yw,scale:a.e[4]||1,number:a.e[3],pin:a.e,width:exitProfile(s,a.e).width})),
    links:LINE_LINKS, services, lineInfo:id=>SEOUL_METRO_LINES[id] || REGIONAL_METRO_LINES[id],
    toast:onToast, onJourney, ground:streamer?.railGround || hAt, holes:streamer?.holes, pavement:streamer?.metroOpening, modal:()=>mOpen, showMap:toggleModal });
  if (underground) Object.assign(railLines, underground.rail.lines);
  let promptTouch, promptCompact, promptCut;

  let heightX=Infinity, heightZ=Infinity;
  function update(dt, pos, todId) {
    dt = Mn(.1, Mx(0, Number(dt) || 0));
    if (pos) setFar(pos.y - hAt(pos.x, pos.z, pos.y) > 60, pos);
    const moved = pos && (Ma(pos.x-heightX)>80 || Ma(pos.z-heightZ)>80);
    if (((hT += dt) >= .45 || moved) && !streamer?.isFastFlight?.()) {
      if (pos) {
        heightX=pos.x; heightZ=pos.z;
      }
      hT = 0; refreshHeights(pos);
    }
    if (todId) uN.value = Math.max(SUB.tod[todId] || 0, globalThis.__game?.env?.dark || 0);
    if (pos) {
      nearSt = nearestSt(pos.x, pos.z, Infinity); nearD = nearSt ? nsD : Infinity;
      if (underground) {
        underground.approach(pos,SL,xN,farS || isDriving?.());
        if (underground.active) {
          if (cutOn) { cutOn=false; pGrp.visible=false; }
          pShw=false; pSt=null; prEl.style.display='none';
          return;
        }
      }
      // Keep tracking the nearest station for the map while driving.
      if (nearSt && nearD < 45 && !mOpen && !isDriving?.()) {
        const touch = D.body.classList.contains('mb-touch'), compact = D.body.classList.contains('explore');
        if (pSt !== nearSt || promptTouch !== touch || promptCompact !== compact || promptCut !== cutOn) {
          pSt = nearSt; promptTouch = touch; promptCompact = compact; promptCut = cutOn;
          showPrompt(nearSt, compact, touch);
        }
        if (!pShw) { pShw = true; prEl.style.display = 'block'; }
      } else if (pShw) { pShw = false; pSt = null; prEl.style.display = 'none'; prEl.textContent = ''; } // 숨길 때 글도 비운다 (11차 비평: 숨은 안내가 먼 역 이름을 들고 있음)
    }
    if (cutOn && actSt) {
      trT = (trT + dt) % 11;
      tMesh.position.z = trT < 3.8 ? -32 + (1 - (1 - trT / 3.8) ** 2) * 32 : trT < 6.8 ? 0 : ((trT - 6.8) / 4.2) ** 2 * 34;
    }
  }

  // 서울 지하철 출입구 계단 입구(캐노피 모델 -z 쪽 2.6 m, props-ext/metro-entrances.js와 같은 꼴): 시민이 오르내리는 흐름(npc/regional-crowd.js
  //   createMetroFlow)이 쓴다. 주 출구와 나머지 출구 모두, 출구 자리가 바뀔 때(sxV)만 다시 만든다
  let mxC = null, mxCV = -1;
  scene.userData.mxSeoul = () => {
    if (mxC && mxCV === sxV) return mxC;
    mxCV = sxV; const o = [], add = (x, z, yaw, y, scale = 1, s) => { if (Number.isFinite(x) && Number.isFinite(z) && Number.isFinite(yaw)) o.push(Number.isFinite(y) ? { x, z, yaw, mx: x - Ms(yaw) * 2.6 * scale, mz: z - Mc(yaw) * 2.6 * scale, y, s } : { x, z, yaw, s, mx: x - Ms(yaw) * 2.6 * scale, mz: z - Mc(yaw) * 2.6 * scale, get y() { return wAt(x, z); } }); }; /* 나머지 출구 높이는 쓸 때 지형에서 */
    for (const st of stations) add(st.exitX, st.exitZ, st.exitYaw, st.y, st.exits?.[0]?.[4], st.name);
    for (const x of XE) if (x.e[4] !== 0) add(x.x, x.z, x.yw, null, x.e[4], x.s.name);
    return (mxC = o);
  };

  return {
    drawExits(g,pt,r,boxes,touch) {
      const stop=underground?.railEntrance;
      if(stop) {
        const [x,y]=pt(stop.exitX,stop.exitZ);
        if(Mh(x-r,y-r)<r-42) {
          const brand=railLines[stop.lines[0]].brand, label=brand==='mugunghwa'?'무궁화호':brand.toUpperCase();
          const sign=plate(stop.primaryColor+'|'+label,160,28,(c,cx,cy)=>{
            c.fillStyle=stop.primaryColor;
            c.fillRect(cx-36,0,72,28);
            c.fillStyle='#fff';
            c.font='bold 17px system-ui';
            c.fillText(label,cx,cy);
          });
          g.drawImage(sign,Math.round(x-80),Math.round(y-14)); // a long name may run past its plate
          boxes.push([x,y,36,14]);
        }
      }
      drawExitNumbers(g,pt,r,boxes,touch,SL,mapExits);
    },
    root, rail:underground?.rail, walkable: !!underground, lines: SEOUL_METRO_LINES, links:LINE_LINKS, routes:LINE_ROUTES, regionalLines: REGIONAL_METRO_LINES, stations, lineLabel: lineLbl, metroSchedule,
    get modalOpen() { return mOpen; }, get cutawayOpen() { return cutOn; }, get activeStation() { return actSt; }, get nearestStation() { return nearSt; }, get nearestDist() { return nearD; },
    setOrigin: projectAll, refreshHeights, getNearestStation,
    interactAtEntrance: pos => { const n = getNearestStation(pos.x, pos.z, 45); return n ? (toggleCutawayPlatform(cutOn ? false : n.station), true) : false; },
    toggleCutawayPlatform, toggleModal, rideTo, departures:underground?.departures, update, openPlanner,
    dispose: () => { request++; panel?.remove(); underground?.dispose(); detach(); scene.remove(root); [...insts, canG, canFar, canM, glG, glM, totG, totM, bdgG, bdgT, bdgM, names, noT, pG, pM, tG, tM, bG, bTex, bM].forEach(o => o.dispose()); prEl.remove(); mEl.remove(); },
  };
}
return { SEOUL_METRO_LINES, loadSubwayMeta, createSubwaySystem };
}
