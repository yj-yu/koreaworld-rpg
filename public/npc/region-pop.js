// 서울 밖 도시의 합성 인구 (번들 밖, public/npc/npc-sim.js와 scripts/bake-korea-pulses.mjs가 함께 쓴다).
// 플레이어 주변 창(RW x RW 개 500 m 청크)의 생활 수용력을 만든 뒤 서울과 같은 인구 모형(citizen-sim.js createPopulation)을 돌린다.
//   1순위: 실제 건물에서 구운 청크 수용력(public/korea/cp_*.bin, scripts/bake-korea-capacity.mjs). 시군구 인구와 시도 고용에 맞춘 추정치
//   대안: 그 자료를 못 읽으면 시군구 인구를 중심 둘레 가우스 커널로 펼친다(폭은 면적에서, 일자리는 더 좁게)
// 역할 비율은 타일별 유소년, 고령 인구 비중을 서울과 견줘 조정한다. 경계가 불확실한 비중은 기존 시도 추정치를 쓴다.
import { createPopulation, ROLE, ROLE_MIX } from './citizen-sim.js';

export { KCAP_MAGIC, decodeKCap, packedKCap } from './capacity-tile.js';
const provOf = u => (u.short === '전남광주' ? (u.type === '구' ? '광주' : '전남') : u.short);

// The optional age block follows idx.tiles order. Decode once into a small
// signed-coordinate grid. Missing or invalid hints leave the old model usable.
function tileAges(idx) {
  const block = idx?.ages, keys = idx?.tiles;
  if (block?.v !== 1 || !Array.isArray(block.seoul) || block.seoul.length !== 3 ||
      !Array.isArray(keys) || !keys.length || keys.length % 2 || keys.length > 8192 ||
      typeof block.data !== 'string' || block.data.length !== 2 * keys.length) return;
  const [total, kids, older] = block.seoul;
  if (!block.seoul.every(Number.isSafeInteger) || kids <= 0 || older <= 0 || kids + older > total) return;
  let raw;
  try { raw = atob(block.data); } catch { return; }
  if (raw.length !== keys.length / 2 * 3) return;
  let x0 = Infinity, z0 = Infinity, x1 = -Infinity, z1 = -Infinity;
  for (let i = 0; i < keys.length; i += 2) {
    const x = keys[i], z = keys[i + 1];
    if (!Number.isSafeInteger(x) || !Number.isSafeInteger(z)) return;
    x0 = Math.min(x0, x); z0 = Math.min(z0, z);
    x1 = Math.max(x1, x); z1 = Math.max(z1, z);
  }
  const width = x1 - x0 + 1, height = z1 - z0 + 1;
  if (width * height > 4096) return;
  const cells = new Uint32Array(width * height);
  for (let i = 0, j = 0; i < keys.length; i += 2, j += 3) {
    const young = raw.charCodeAt(j), senior = raw.charCodeAt(j + 1), coverage = raw.charCodeAt(j + 2);
    if (coverage && young + senior <= 255) {
      cells[(keys[i + 1] - z0) * width + keys[i] - x0] = young | senior << 8 | coverage << 16;
    }
  }
  return { cells, x0, x1, z0, z1, width, young: kids / total, senior: older / total };
}

// g = korea-gov.json, n = economy/national.json, d = korea-demography.json, idx = npc/korea-capacity.json(선택)
export function buildKR(g, n, d, idx = null) {
  const pv = d.provinces, s0 = pv.indexOf('서울');
  // Only the first projection year is used. Do not keep every scenario
  // series reachable from the role-mix closure for the reader's lifetime.
  const pr = (d.scenarios?.baseline?.prov || []).map(a => a && ({
    young: a.share0to14?.[0], senior: a.share65?.[0],
  }));
  const jr = n.gus.map((_, k) => { let e = 0; for (let s = 0; s < n.sectors.length; s++) e += n.E0[k * n.sectors.length + s]; return e / Math.max(1, n.gu[k].residents); });
  const units = g.units.map(u => {
    const prov = provOf(u), pi = pv.indexOf(prov), ni = n.gus.indexOf(prov);
    // These records also cross the worker boundary in region.near.
    // Facility inventories and budgets belong to the government layer.
    const { short, name, lat, lon, pop } = u;
    return { short, name, lat, lon, pop, prov, pi, jr: jr[ni] || 0.5,
      sig: Math.min(12, Math.max(1.2, Math.sqrt(u.area / Math.PI) * 0.5)) };
  });
  const ages = tileAges(idx);
  const mixOf = (pi, total, covered, young, senior) => {
    const a = pr[pi], b = pr[s0];
    const relative = (local, base) => Number.isFinite(local) && base > 0 ? local / base : 1;
    let kid = relative(a?.young, b?.young);
    let old = relative(a?.senior, b?.senior);
    if (ages && covered > 0) {
      // Each confirmed share and the coverage weight are stored in 255ths.
      const share = covered / (255 * total);
      kid += share * (young / (255 * covered * ages.young) - kid);
      old += share * (senior / (255 * covered * ages.senior) - old);
    } else if (!a || !b) return ROLE_MIX;
    const m = ROLE_MIX.slice();
    m[ROLE.CHILD] *= kid; m[ROLE.STUDENT] *= kid; m[ROLE.RETIREE] *= old; const t = m.reduce((x, y) => x + y, 0); return m.map(v => v / t);
  };
  const tiles = idx ? new Set(Array.from({ length: idx.tiles.length >> 1 }, (_, i) => idx.tiles[2 * i] + '_' + idx.tiles[2 * i + 1])) : null;
  return { units, mixOf, nat: n, tiles, islands: idx?.islands, ages };
}

// 창에 필요한 cp 타일 키 목록 (KR.tiles에 있는 것만)
export function tilesFor(KR, cx, cz, RW) {
  if (!KR.tiles) return [];
  const out = [];
  for (let gz = (cz - RW / 2) >> 5; gz <= (cz + RW / 2 - 1) >> 5; gz++) for (let gx = (cx - RW / 2) >> 5; gx <= (cx + RW / 2 - 1) >> 5; gx++) { const k = gx + '_' + gz; if (KR.tiles.has(k)) out.push(k); }
  return out;
}

/**
 * 창 중심 청크(cx, cz) 둘레의 지역 인구. o: { RW, toLL(x, z) -> [lat, lon], skip(tx, tz) 서울 청크, tile(key) -> Map 또는 undefined, count, seed }
 * KR.tiles가 있으면 실제 건물 수용력(없는 청크는 0), 없으면 커널. 반환: 인구 P (P.region에 장소 목록과 이름) 또는 null
 */
export function regionPopulation(KR, cx, cz, o) {
  const RW = o.RW || 28, [la, lo] = o.toLL(cx * 500, cz * 500), cs = Math.cos(la * Math.PI / 180);
  const near = KR.units.filter(u => u.short !== '서울' && Math.abs(u.lat - la) < 0.25 + RW * 0.0045 && Math.abs(u.lon - lo) < 0.3 + RW * 0.0056);
  // 군청에서 멀리 떨어진 섬은 경계가 확인된 타일에서만 인구를 읽는다.
  let owners;
  if (!near.length) {
    if (!KR.tiles || !KR.islands?.length) return null;
    const keys = tilesFor(KR, cx, cz, RW);
    owners = new Map();
    for (const [gx, gz, short, name] of KR.islands) {
      const key = gx + '_' + gz;
      if (!keys.includes(key)) continue;
      const u = KR.units.find(v => v.short === short && v.name === name);
      if (!u || u.short === '서울') continue;
      if (!near.includes(u)) near.push(u);
      owners.set(key, near.indexOf(u));
    }
    if (!near.length) return null;
  }
  const n = RW * RW, c = { n, estimated: true, tx: new Int16Array(n), tz: new Int16Array(n), res: new Float32Array(n), jobs: new Float32Array(n), stu: new Float32Array(n), retail: new Float32Array(n), leisure: new Float32Array(n) };
  const real = !!KR.tiles, unitOf = new Int16Array(n).fill(-1), pw = new Map();
  const scratch = [0, 0, 0, 0, 0];
  const ages = KR.ages;
  let age = 0, covered = 0, young = 0, senior = 0;
  let lastX, lastZ, tile, owner;
  const weights = owners && new Float64Array(near.length);
  for (let j = 0; j < n; j++) {
    const x = cx - RW / 2 + (j % RW), z = cz - RW / 2 + Math.floor(j / RW); c.tx[j] = x; c.tz[j] = z;
    if (o.skip?.(x, z)) continue; // 서울 청크는 서울 인구가 맡는다
    if (real && (lastX !== (x >> 5) || lastZ !== (z >> 5))) {
      lastX = x >> 5;
      lastZ = z >> 5;
      const key = lastX + '_' + lastZ;
      owner = owners?.get(key);
      tile = owners && owner === undefined ? null : o.tile(key);
      if (ages && tile) {
        age = lastX >= ages.x0 && lastX <= ages.x1 && lastZ >= ages.z0 && lastZ <= ages.z1
          ? ages.cells[(lastZ - ages.z0) * ages.width + lastX - ages.x0] : 0;
      }
    }
    // No district lookup for water and empty ground. unitOf stays -1.
    const r = real && tile?.get(((z & 31) << 5) | (x & 31), scratch);
    if (real && !r) continue;
    let a, b, bu = owner ?? -1;
    if (!owners) {
      [a, b] = o.toLL((x + 0.5) * 500, (z + 0.5) * 500);
      let bd = Infinity;
      for (let q = 0; q < near.length; q++) {
        const u = near[q], d = (a - u.lat) ** 2 + ((b - u.lon) * cs) ** 2;
        if (d < bd) { bd = d; bu = q; }
      }
    }
    unitOf[j] = bu;
    if (real) {
      if (weights) weights[bu] += r[0];
      if (age && r[0]) {
        const mass = r[0] * (age >>> 16);
        covered += mass;
        young += mass * (age & 255);
        senior += mass * ((age >>> 8) & 255);
      }
      c.res[j] = r[0]; c.jobs[j] = r[1]; c.stu[j] = r[2]; c.retail[j] = r[3]; c.leisure[j] = r[4];
    } else {
      let r = 0, w = 0, st = 0;
      for (const u of near) {
        const dy = (a - u.lat) * 111, dx = (b - u.lon) * 111 * cs, d2 = dx * dx + dy * dy, s2 = u.sig * u.sig, sj = s2 * 0.36;
        r += u.pop / (2 * Math.PI * s2) * Math.exp(-d2 / (2 * s2)) * 0.25; st += u.pop / (2 * Math.PI * s2 * 0.64) * Math.exp(-d2 / (2 * s2 * 0.64)) * 0.25 * 0.15;
        w += u.pop * u.jr / (2 * Math.PI * sj) * Math.exp(-d2 / (2 * sj)) * 0.25;
      }
      c.res[j] = r; c.jobs[j] = w; c.stu[j] = st; c.retail[j] = w * 0.02 + r * 0.004; c.leisure[j] = r * 0.003 + 0.5;
    }
    if (c.res[j] > 0 && bu >= 0) pw.set(near[bu].pi, (pw.get(near[bu].pi) || 0) + c.res[j]);
  }
  const tot = c.res.reduce((x, y) => x + y, 0); if (!(tot > 50)) return null;
  const pi = [...pw].sort((x, y) => y[1] - x[1])[0]?.[0] ?? -1;
  const RP = createPopulation(c, { count: o.count || Math.max(3000, Math.min(12000, Math.round(tot / 150))), seed: o.seed ?? ((2026 + cx * 7919 + cz * 104729) >>> 0), roleMix: KR.mixOf(pi, tot, covered, young, senior) });
  const places = near.map(u => ({ lat: u.lat, lon: u.lon, gu: u.prov, name: u.name, prov: u.prov }));
  const top = weights ? near[weights.indexOf(Math.max(...weights))] :
    near.slice().sort((x, y) => ((x.lat - la) ** 2 + ((x.lon - lo) * cs) ** 2) - ((y.lat - la) ** 2 + ((y.lon - lo) * cs) ** 2))[0];
  RP.region = { k: cx + ',' + cz, places, label: `${top.prov} ${top.name}`, prov: top.prov, real, unitOf, near };
  if (owners) RP.region.isolated = true;
  RP.tag = 'r' + cx + ',' + cz;
  return RP;
}
