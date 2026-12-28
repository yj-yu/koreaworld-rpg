// 한 메시 안에서 도장, 유리, 등화, 무광 부품을 구별한다. 기존 환경 맵과 조명을 쓰므로 별도 반사 패스는 없다.
import { BufferAttribute, ShaderChunk } from '../three-ns.js';
import { fleetBrake, fleetNight, fleetTurn, carWet, carSnow, plate } from './finish-values.js';
import { spent } from '../spent.js';
export * from './finish-values.js';

const cars = /^(?:traffic-)?(?:sedan(?:_[cl]|_mid)?|suv(?:_c|_mid|_ev)?|kcar_box|pickup_ev|roadster(?:_open)?|cab_2s|hatch|taxi|ev|schoolvan|enforce|police(?:_ev)?|ambulance)$/;
// 트럭과 버스. 유리는 빨강이 초록의 절반인 어두운 청록 계조이고, 칠은 운전실의 밝은 색뿐이다(적재함 회색은 뺀다). 시내버스 유리는 버스 셰이더가 그린다.
const trucks = /^(?:traffic-(?:truck|garbage|dump|container|mixer|sweeper|tow|crane|excav|\w*coach|firetruck|\w+Bus)|(?:traffic-)?swat)$/;
const fleetMaterials = new WeakMap();
// 램프마다 깊이를 그릴 자리를 준다. x 종류, yz 램프 알 하나 안의 자리(-100..100), w 알의 반너비(mm, 0이면 띠, -1은 금속 장식, -2는 문틈).
// 램프 알을 둘러싼 검은 판은 9(앞), 10(뒤)으로 두어 투명 덮개로 그린다(w 1: 안쪽에 단이 있다, 0: 차폭 전체를 잇는 매끈한 띠).
function lampParts(g, kind, dy, dz, car, steel, low = .3) { // steel: 푸른 기 도는 무광 검정 철판 차(특공대 장갑차), 그 철판은 등 테두리가 아니다. low: 뒤쪽 검은 판을 찾는 가장 낮은 높이
  const P = g.attributes.position, C = g.attributes.color, n = P.count, ix = g.index?.array, m = ix ? ix.length : n;
  // Only the lamp triangles need another look at their coordinates.
  // Match the old Float32 scratch copy even on packed, normalized cars.
  const X = i => Math.fround(P.getX(i)), Y = i => Math.fround(P.getY(i)), Z = i => Math.fround(P.getZ(i));
  const out = new Int8Array(n * 4), mask = new Uint8Array(n);
  g.boundingBox || g.computeBoundingBox();
  const end = g.boundingBox.max.z - .62;
  for (let i = 0; i < n; i++) {
    const k = out[i * 4] = kind[i], y = P.getY(i), z = P.getZ(i);
    if (k === 3 || k === 4) mask[i] = 1;
    else if (car && !k) {
      const r = C.getX(i), v = C.getY(i), b = C.getZ(i);
      if (r < .03 && v < .03 && b >= 0 && b < .035 && !(steel && b > 1.35 * r) && y + dy > (z + dz < 0 ? low : .3)) mask[i] = 2;
      // 문틈의 검은 홈(fleet-bake C.gap). 빛이 들지 않아 다른 검은 부품보다 어둡게 그린다.
      if (r < .0043 && v < .0051 && b >= 0 && b < .006) out[i * 4 + 3] = -2;
      // 그릴 살, 창틀, 엠블럼 없는 장식띠의 은회색. 구르는 바퀴(음수 B)는 셰이더가 따로 안다.
      else if (r > .085 && r < .66 && v > r && v < b && b > r * 1.06 && b < r * 1.4) out[i * 4 + 3] = -1;
    }
    if (Math.abs(z + dz) < end) mask[i] = 0;
  }
  const seat = new Map(), root = new Int32Array(n), area = new Float32Array(n), used = [[], []];
  const find = k => { while (root[k] !== k) k = root[k] = root[root[k]]; return k; };
  const join = (i, k) => {
    if (!seat.has(i)) {
      // 같은 자리(0.5 mm)의 정점은 한 부품이다
      const at = k + ((Math.round(X(i) * 2e3) + 4e3) * 8e3 + Math.round(Y(i) * 2e3)) * 24e3 * 4 + (Math.round(Z(i) * 2e3) + 12e3) * 4;
      const first = seat.get(-at) ?? i;
      seat.set(-at, first); seat.set(i, first); root[i] = first; used[k - 1].push(i);
    }
    return find(i);
  };
  for (let t = 0; t < m; t += 3) {
    const a = ix ? ix[t] : t, k = mask[a];
    if (!k) continue;
    const b = ix ? ix[t + 1] : t + 1, c = ix ? ix[t + 2] : t + 2;
    if (mask[b] !== k || mask[c] !== k) continue;
    const r = join(a, k);
    root[join(b, k)] = r; root[join(c, k)] = r;
    area[a] += Math.abs((X(b) - X(a)) * (Y(c) - Y(a)) - (X(c) - X(a)) * (Y(b) - Y(a))) / 2;
  }
  let bumper = false;
  used.forEach((all, housing) => {
    const parts = new Map();
    for (const i of all) (parts.get(find(i)) || parts.set(find(i), []).get(find(i))).push(i);
    for (const list of parts.values()) {
      let x0 = 9, x1 = -9, y0 = 9, y1 = -9, z = dz, face = 0;
      for (const i of list) {
        const x = X(i), y = Y(i);
        x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
        z += Z(i) / list.length; face += area[i];
      }
      const w = (x1 - x0) / 2, h = (y1 - y0) / 2;
      if (!housing) {
        if (Math.min(w, h) > .012 && Math.max(w, h) < .085 && face > 1.9 * w * h) for (const i of list) {
          out[i * 4 + 1] = Math.round(100 * ((X(i) - x0) / w - 1));
          out[i * 4 + 2] = Math.round(100 * ((Y(i) - y0) / h - 1));
          out[i * 4 + 3] = Math.round(w * 1e3);
        }
      } else if (w > .04 && (h < .1 || z < 0 || x0 * x1 > 0) && Math.abs(z) > end + .3 && used[0].some(i => {
        const x = X(i), y = Y(i);
        return x > x0 - .01 && x < x1 + .01 && y > y0 - .01 && y < y1 + .01 && z * (Z(i) + dz) > 0;
      })) {
        // 트렁크 틈선을 타고 범퍼까지 이어진 차는 램프 높이에서 끊어 다시 찾는다
        if (z < 0 && x0 * x1 < 0 && y0 + dy < .5) bumper = true;
        for (const i of list) { out[i * 4] = z > 0 ? 9 : 10; out[i * 4 + 3] = +(h > .1 || x0 * x1 > 0); }
      }
    }
  });
  spent(root); spent(area); spent(mask);
  if (!bumper || low >= .5) return out;
  spent(out);
  return lampParts(g, kind, dy, dz, car, steel, .5);
}
export function finishCar(m, g, id, part) {
  const truck = trucks.test(id), bus = /Bus$/.test(id), car = truck || cars.test(id);
  if ((!car && part?.n !== 'body') || !g.attributes.color || (part && !/^(body|door-\d|windscreen)$/.test(part.n))) return m;
  const { position: p, color: c } = g.attributes, kind = new Int8Array(p.count);
  const base = [Infinity, Infinity], at = [0, 0]; // 번호판 아랫변 높이, 큰 판의 앞뒤 자리
  const glass = part?.n === 'windscreen', dz = part?.p?.[2] || 0, dy = part?.p?.[1] || 0;
  // 차량 앞은 +Z. 교통 모델의 바퀴 표시(음수 B)와 차별 색을 섞기 전의 원색을 쓴다.
  const dig = id === 'traffic-excav', end = id === 'scooter_125' ? .6 : dig ? .5 : 1.4;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + dy, z = p.getZ(i) + dz, r = c.getX(i), v = c.getY(i), b = c.getZ(i);
    if (b < 0 || y < .19) continue;
    // fleet-bake plate()의 360 x 79 mm 흰색, 영업용 노란색 판. 앞뒤 높이는 서로 다르다.
    // 트럭과 버스는 너비 420 ~ 520 mm 판이고, 영업용인 버스는 흰 판도 노란색으로 그린다. 1톤 트럭 뒤판은 노랑이 더 짙다.
    const half = Math.abs(p.getX(i)), big = truck && [.21, .25, .26].some(w => Math.abs(half - w) < .0015);
    if (plate && Math.abs(z) > end && (Math.abs(half - .18) < .0015 || big && y > .5 && y < 1.1) &&
      (r > .59 && (big || !truck) && Math.abs(b - r) < .012 && (big ? v > .67 && v < .78 : v > r) || r > .7 && v > (truck ? .43 : .49) && b < .17 && b > (truck ? .03 : .11))) {
      kind[i] = b < .2 || big && /Bus$|coach/.test(id) && id !== 'traffic-policecoach' ? -12 : -8;
      base[+(z > 0)] = Math.min(base[+(z > 0)], y);
      if (big) at[+(z > 0)] = z;
      continue;
    }
    // 셔틀은 앞뒤 하단 평판에 직접 램프 하우징을 그린다.
    if (id === 'shuttle' && Math.abs(Math.abs(z) - 5.4975) < .001 && y < 1.13) kind[i] = z > 0 ? 5 : 6;
    else if (truck && !bus && z > end && v < .0045) kind[i] = 9; // 유광 검정 (그릴, 앞유리 테)
    else if (glass || truck && !bus && y > .9 && v < .17 && Math.abs(v - b) < .0006 && r > v * .4 && r < v * .64 || !bus && y > .76 && (r < .014 && v > .013 && b > v * 1.21 && b < .02 ||
      r > .018 && r < .105 && v > 1.55 * r && b > 1.19 * v && b < 1.6 * v)) kind[i] = 2;
    else if (z > end && (y < 1.1 || dig || truck && y < 1.4 && id.endsWith('swat')) && v > .58 && (b > .73 && b > r * (car ? 1.22 : 1.18) || id === 'firetruck' && b > .94 && r < .91 || id === 'roadster' && z > 2.27 && b > r * 1.1)) kind[i] = 3;
    else if (z < -end && y > .52 && y < 1.3 && r > .25 && v < .065 && b > v * .58) kind[i] = 4;
    else if ((car || id === 'scooter_125') && Math.max(r, v, b) > (part ? .09 : truck ? .8 : .68) || truck && r > .5 && v < .02) kind[i] = 1;
  }
  // 이륜차는 색의 파랑 바이트 아래 세 비트에 재질이 적혀 있다(scripts/lib/fleet-bake/thin.js): 0 도장, 4 금속, 5 등, 6 광택 덮개
  const made = id === 'scooter_125' && Array.from(c.array.filter((_, i) => i % 3 === 2), b => Math.round(Math.abs(b) ** (1 / 2.2) * 255) & 7);
  if (made) made.forEach((t, i) => { if (t !== 5) kind[i] = t ? 2 * (t === 6) : 1; });
  // 부호 비트로 번호판을 구별해 기존 속성과 드로 콜을 공유한다. 뒷면은 읽는 방향을 뒤집는다.
  if (truck && !g.boundingBox) g.computeBoundingBox();
  const series = Math.round(base[1] * 1000 + (truck ? g.boundingBox.max.z * 100 : 0)) % 10; // 큰 차는 번호판 높이가 같아 길이도 섞는다
  if (base[1] < Infinity) for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i) + dz, x = p.getX(i), h = p.getY(i) + dy - base[+(z > 0)];
    if (kind[i] <= -8) kind[i] -= 8 * series + +(x * z > 0) + 2 * (h > .039);
    else if (h > .014 && h < .064 && Math.abs(z) > end && Math.abs(x) < .124 &&
      c.getX(i) < .04 && c.getZ(i) > .054 && c.getZ(i) < .078) kind[i] = -7;
    // 큰 판에 얹힌 막대 무늬
    else if (at[+(z > 0)] && Math.abs(z - at[+(z > 0)]) < .04 && Math.abs(x) < .22 && h > .012 && h < .1 && c.getX(i) < .06) kind[i] = -7;
  }
  const coat = lampParts(g, kind, dy, dz, car, id.endsWith('swat'));
  spent(kind);
  if (made) made.forEach((t, i) => { if (t === 4) coat[i * 4 + 3] = -1; });
  g.setAttribute('aCoat', new BufferAttribute(coat, 4, false));
  // 플레이어 모델은 원래 재질을 버스 등과 공유한다. 교통 모델은 차종별 바퀴 유니폼을 가진 복제본이다.
  if (part) {
    // 부품마다 원점이 달라 재질을 나누고(프로그램은 하나) 차 안의 자리를 uCar로 준다.
    const made = fleetMaterials.get(m) || fleetMaterials.set(m, {}).get(m);
    if (made[part.n]) return made[part.n];
    m = made[part.n] = m.clone();
    m.defines.FLEET_LED = 1;
    // 도장 위 투명막(scripts/patches/car-coat.mjs), 저사양은 뺀다
    if (plate?.[3] && !globalThis.__game?.mobile?.lowSpecActive && !/lowspec=1/.test(globalThis.location?.search)) m.defines.CAR_COAT = 1;
  }
  const prev = m.onBeforeCompile;
  m.defines.CAR_FINISH = 1;
  m.onBeforeCompile = shader => {
    prev(shader);
    shader.uniforms.fleetNight = fleetNight;
    shader.uniforms.uWet = carWet; shader.uniforms.uVSnow = carSnow;
    shader.uniforms.uCar = { value: part?.p || [0, 0, 0] };
    shader.uniforms.fleetTurn = fleetTurn;
    shader.uniforms.fleetBrake = part ? fleetBrake : { value: 0 };
    // #include를 기준으로 선언을 넣는다. 빌드에서 독립 문자열 양끝의 줄바꿈은 사라진다.
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aCoat; flat varying float vCoat; varying vec2 vLamp; varying vec3 vMod;\n#ifdef CAR_COAT\nuniform vec3 uCar;varying vec3 vCar;\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoat=aCoat.x;vMod=aCoat.yzw*.01;vLamp=position.xy;\n#ifdef CAR_COAT\nvCar=position+uCar;\n#endif\n' + (plate?.[0] || ''));
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float fleetBrake,fleetNight,fleetTurn; flat varying float vCoat; varying vec2 vLamp; varying vec3 vMod;\n' + (part && plate?.[2] || ''))
      // 그림자 표본을 화소마다 돌리면 매끈한 도장에 빗금이 보인다. 차체에서는 같은 다섯 점을 고정해 부드럽게 섞는다.
      .replace('#include <shadowmap_pars_fragment>', () => ShaderChunk.shadowmap_pars_fragment.replace(/interleavedGradientNoise\(\s*gl_FragCoord\.xy\s*\)/g, '.1'))
      .replace('#include <lights_physical_fragment>', (plate?.[1] || '') + (plate?.[4] || '') + '\n#include <lights_physical_fragment>') // 재질 구분 글은 번들 밖(car-coat.mjs finish)
      .replace('#include <lights_fragment_begin>', part && plate?.[3] || '#include <lights_fragment_begin>');
  };
  return m;
}
