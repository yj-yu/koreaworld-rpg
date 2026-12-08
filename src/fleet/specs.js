// 차량·항공 플릿 제원 (원본: yj-yu/gwanak-rpg fleet-specs.js @ f1ef1c12, 서울 오픈월드 RPG ES 모듈 적응)
const specs = {};

function model(id, name, length, width, height, seats, mass, kind = 'car', perf = {}) {
  specs[id] = Object.freeze({
    id, name, length, width, height, seats, mass, kind,
    maxSpeed: perf.maxSpeed ?? 36,
    boostSpeed: perf.boostSpeed ?? 48,
    accel: perf.accel ?? 10,
    brake: perf.brake ?? 16,
    steer: perf.steer ?? 0.52,
    icon: perf.icon ?? '🚗',
    desc: perf.desc ?? `${seats}인승`,
  });
}


// [JS-DIET-4] 지상 15종·항공 2종 제원 표(model() 인자)·순서는 public/data/world-static.json `fleet`으로 이전 —
// main.js 부팅 시 setFleetData()로 1회 주입 후 동결(플릿·트래픽 청크는 부팅 이후 로드)
export let FLEET_ORDER = [];
export let FLEET_PROFILES = {}; // models.js 세단·SUV 실루엣 프로파일
export let FLEET_BODIES = {};   // details.js 신형 차체 단면
export function setFleetData(d) {
  for (const a of d.specs) model(...a);
  Object.freeze(specs);
  FLEET_ORDER = d.order;
  FLEET_PROFILES = d.profiles;
  FLEET_BODIES = d.bodies;
}

export const FleetSpecs = specs;
export default FleetSpecs;
