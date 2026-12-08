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

// 지상 차량 15종 (gwanak-rpg 카탈로그 계승)
model('avante',       '현대 아반떼',               4.71,  1.825, 1.42,  5,  1.31, 'car',  { maxSpeed: 34, boostSpeed: 46, accel: 10, icon: '🚙', desc: '균형 잡힌 서울 도심 준중형 세단' });
model('grandeur',     '현대 그랜저',               5.035, 1.88,  1.46,  5,  1.71, 'car',  { maxSpeed: 38, boostSpeed: 50, accel: 11, icon: '🚘', desc: '부드러운 승차감의 플래그십 세단' });
model('ioniq5police', '현대 아이오닉 5 순찰차',    4.635, 1.89,  1.605, 5,  2.02, 'car',  { maxSpeed: 42, boostSpeed: 56, accel: 14, icon: '🚓', desc: '대한민국 경찰 리버리 + L키 경광등 점멸' });
model('roadster',     '로드스터 2세대 Rocket',     4.55,  1.99,  1.16,  2,  1.90, 'car',  { maxSpeed: 50, boostSpeed: 78, accel: 20, steer: 0.48, icon: '🏎️', desc: '가변 리어윙 + 냉가스 부스터 팬 탑재 전기 슈퍼카' });
model('shuttle',      '서울 셔틀버스',             10.0,  2.50,  3.10, 21, 10.2,  'bus',  { maxSpeed: 28, boostSpeed: 36, accel: 6.5, steer: 0.42, icon: '🚌', desc: '21인승 대형 전기 순환 셔틀' });
model('pcx',          '혼다 PCX 125',              1.935, 0.74,  1.125, 2,  0.134,'moto', { maxSpeed: 30, boostSpeed: 38, accel: 11, steer: 0.65, icon: '🛵', desc: '기울기 물리 적용 도심 스쿠터' });
model('sonata',       '현대 쏘나타 서울택시',       4.91,  1.86,  1.445, 5,  1.57, 'car',  { maxSpeed: 36, boostSpeed: 47, accel: 10.5, icon: '🚕', desc: '서울 전역 순회용 중형 택시' });
model('tucson',       '현대 디 올 뉴 투싼',        4.64,  1.865, 1.665, 5,  1.64, 'car',  { maxSpeed: 35, boostSpeed: 46, accel: 10, icon: '🚙', desc: '도심·산악겸용 준중형 SUV' });
model('sorento',      '기아 쏘렌토',               4.815, 1.90,  1.695, 6,  1.84, 'car',  { maxSpeed: 36, boostSpeed: 47, accel: 10, icon: '🚙', desc: '6인승 중형 SUV' });
model('ray',          '기아 레이',                 3.595, 1.595, 1.70,  4,  1.05, 'car',  { maxSpeed: 30, boostSpeed: 38, accel: 9.5, steer: 0.62, icon: '🚐', desc: '골목 기동성이 뛰어난 경차' });
model('bongo',        '기아 봉고 III 탑차',        5.13,  1.75,  2.54,  3,  1.77, 'car',  { maxSpeed: 29, boostSpeed: 37, accel: 8, icon: '🚚', desc: '배달·물류 퀘스트용 1톤 탑차' });
model('modely',       '테슬라 모델 Y',             4.79,  1.92,  1.625, 5,  1.95, 'car',  { maxSpeed: 40, boostSpeed: 54, accel: 13.5, icon: '⚡', desc: '고출력 전기 SUV' });
model('cybertruck',   '테슬라 사이버트럭',         5.68,  2.20,  1.79,  5,  3.10, 'car',  { maxSpeed: 40, boostSpeed: 54, accel: 12.5, icon: '🛻', desc: '스테인리스 외골격 픽업' });
model('cybercab',     '테슬라 사이버캡',           4.40,  1.90,  1.40,  2,  1.60, 'car',  { maxSpeed: 38, boostSpeed: 50, accel: 12, icon: '🚖', desc: '버터플라이 도어 자율주행 콘셉트' });
model('sl63',         '메르세데스-AMG SL 63',      4.705, 1.915, 1.36,  2,  1.97, 'car',  { maxSpeed: 46, boostSpeed: 64, accel: 16, icon: '🏎️', desc: '2인승 오픈톱 로드스터' });

// 항공 플릿 2종 (경비행기 · 헬리콥터)
model('cessna',       '서울 세스나 172 경비행기',  8.2,   10.8,  2.6,   4,  1.1,  'plane',{ maxSpeed: 88, boostSpeed: 125, accel: 22, steer: 0.9, icon: '✈️', desc: '양력·선회·이착륙 공력 물리 경비행기 (W 추력, ↑↓ 피치, ←→ 롤·선회)' });
model('heli',         '서울 수리온 헬리콥터',      11.0,  3.0,   3.4,   8,  4.8,  'heli', { maxSpeed: 74, boostSpeed: 98, accel: 24, steer: 1.4, icon: '🚁', desc: '수직 이착륙 · 호버링 헬리콥터 (Space 상승, C 하강, WASD 전진·선회)' });

export const FLEET_ORDER = [
  'avante', 'grandeur', 'ioniq5police', 'roadster', 'shuttle', 'pcx',
  'sonata', 'tucson', 'sorento', 'ray', 'bongo', 'modely', 'cybertruck', 'cybercab', 'sl63',
  'cessna', 'heli',
];

export const FleetSpecs = Object.freeze(specs);
export default FleetSpecs;
