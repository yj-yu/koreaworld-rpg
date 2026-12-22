// 한 메시 안에서 도장, 유리, 등화, 무광 부품을 구별한다. 기존 환경 맵과 조명을 쓰므로 별도 반사 패스는 없다.
import { BufferAttribute, ShaderChunk } from '../three-ns.js';

const cars = /^(?:traffic-)?(?:sedan(?:_[cl]|_mid)?|suv(?:_c|_mid|_ev)?|kcar_box|pickup_ev|roadster(?:_open)?|cab_2s|hatch|taxi|ev|schoolvan|enforce|police(?:_ev)?|ambulance)$/;
// 플레이어 차량의 기존 후미등 표면만 제동 때 밝힌다. 교통 차량은 aSig를 쓴다.
export const fleetBrake = { value: 0 }, fleetNight = { value: 0 }, fleetTurn = { value: 0 }, carWet = { value: 0 }; // carWet: streamer.js uWet
let plate;
export const setPlateFinish = data => { plate = data; };
const fleetMaterials = new WeakMap();
export function finishCar(m, g, id, part) {
  const car = cars.test(id);
  if ((!car && part?.n !== 'body') || !g.attributes.color || (part && !/^(body|door-\d|windscreen)$/.test(part.n))) return m;
  const { position: p, color: c } = g.attributes, kind = new Int8Array(p.count);
  const base = [Infinity, Infinity];
  const glass = part?.n === 'windscreen', dz = part?.p?.[2] || 0, dy = part?.p?.[1] || 0;
  // 차량 앞은 +Z. 교통 모델의 바퀴 표시(음수 B)와 차별 색을 섞기 전의 원색을 쓴다.
  const end = id === 'scooter_125' ? .6 : 1.4;
  for (let i = 0; i < p.count; i++) {
    const y = p.getY(i) + dy, z = p.getZ(i) + dz, r = c.getX(i), v = c.getY(i), b = c.getZ(i);
    if (b < 0 || y < .19) continue;
    // fleet-bake plate()의 360 x 79 mm 흰색, 영업용 노란색 판. 앞뒤 높이는 서로 다르다.
    if (plate && Math.abs(z) > end && Math.abs(Math.abs(p.getX(i)) - .18) < .0015 &&
      (r > .59 && Math.abs(b - r) < .012 && v > r || r > .7 && v > .49 && b < .17 && b > .11)) {
      kind[i] = b < .2 ? -12 : -8;
      base[+(z > 0)] = Math.min(base[+(z > 0)], y);
      continue;
    }
    // 셔틀은 앞뒤 하단 평판에 직접 램프 하우징을 그린다.
    if (id === 'shuttle' && Math.abs(Math.abs(z) - 5.4975) < .001 && y < 1.13) kind[i] = z > 0 ? 5 : 6;
    else if (glass || y > .76 && (r < .014 && v > .013 && b > v * 1.21 && b < .02 ||
      r > .018 && r < .105 && v > 1.55 * r && b > 1.19 * v && b < 1.6 * v)) kind[i] = 2;
    else if (z > end && y < 1.1 && v > .58 && (b > .73 && b > r * (car ? 1.22 : 1.18) || id === 'firetruck' && b > .94 && r < .91 || id === 'roadster' && z > 2.27 && b > r * 1.1)) kind[i] = 3;
    else if (z < -end && y > .52 && y < 1.3 && r > .25 && v < .065 && b > v * .58) kind[i] = 4;
    else if ((car || id === 'scooter_125') && Math.max(r, v, b) > (part ? .09 : .68)) kind[i] = 1;
  }
  // 부호 비트로 번호판을 구별해 기존 속성과 드로 콜을 공유한다. 뒷면은 읽는 방향을 뒤집는다.
  const series = Math.round(base[1] * 1000) % 10;
  if (base[1] < Infinity) for (let i = 0; i < p.count; i++) {
    const z = p.getZ(i) + dz, x = p.getX(i), h = p.getY(i) + dy - base[+(z > 0)];
    if (kind[i] <= -8) kind[i] -= 8 * series + +(x * z > 0) + 2 * (h > .039);
    else if (h > .014 && h < .064 && Math.abs(z) > end && Math.abs(x) < .124 &&
      c.getX(i) < .04 && c.getZ(i) > .054 && c.getZ(i) < .078) kind[i] = -7;
  }
  g.setAttribute('aCoat', new BufferAttribute(kind, 1));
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
    shader.uniforms.uWet = carWet;
    shader.uniforms.uCar = { value: part?.p || [0, 0, 0] };
    shader.uniforms.fleetTurn = fleetTurn;
    shader.uniforms.fleetBrake = part ? fleetBrake : { value: 0 };
    // #include를 기준으로 선언을 넣는다. 빌드에서 독립 문자열 양끝의 줄바꿈은 사라진다.
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float aCoat; flat varying float vCoat; varying vec2 vLamp;\n#ifdef CAR_COAT\nuniform vec3 uCar;varying vec3 vCar;\n#endif')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvCoat=aCoat;vLamp=position.xy;\n#ifdef CAR_COAT\nvCar=position+uCar;\n#endif\n' + (plate?.[0] || ''));
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', '#include <common>\nuniform float fleetBrake,fleetNight,fleetTurn; flat varying float vCoat; varying vec2 vLamp;\n' + (part && plate?.[2] || ''))
      // 그림자 표본을 화소마다 돌리면 매끈한 도장에 빗금이 보인다. 차체에서는 같은 다섯 점을 고정해 부드럽게 섞는다.
      .replace('#include <shadowmap_pars_fragment>', () => ShaderChunk.shadowmap_pars_fragment.replace(/interleavedGradientNoise\(\s*gl_FragCoord\.xy\s*\)/g, '.1'))
      .replace('#include <lights_physical_fragment>', (plate?.[1] || '') + (plate?.[4] || '') + '\n#include <lights_physical_fragment>') // 재질 구분 글은 번들 밖(car-coat.mjs finish)
      .replace('#include <lights_fragment_begin>', part && plate?.[3] || '#include <lights_fragment_begin>');
  };
  return m;
}
