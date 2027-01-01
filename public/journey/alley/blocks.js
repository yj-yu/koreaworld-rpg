import { compileStreet } from './stride.js';

// Fictional sets. x points to screen right and z to the near end of the
// alley at the initial camera angle. All landing rectangles are in metres.
function pad(id, kind, x, z, y, w, d, traits = {}) {
  return { id, kind, x, z, y, w, d, ...traits };
}
const wall = (id, ...args) => pad(id, 'wall', ...args);
const yard = (id, x, z, w, d, traits) => pad(id, 'yard', x, z, 0, w, d, traits);
const crate = (id, x, z, y = .46) => pad(id, 'crate', x, z, y, .86, .8);
const unit = (id, x, z, y, traits) => pad(id, 'unit', x, z, y, 1.04, .58, traits);
const warm = (from, until, scent) => ({ heat: [from, until], scent });
const canopy = (id, x, z, y, w, d, base) => pad(id, 'canopy', x, z, y, w, d, { base });
const gate = (id, x, z, y, w, d) => pad(id, 'fence', x, z, y, w, d);

// Landing pads abstract the alley floor into safe places to pause. The
// player may cross a gap in one leap only if the complete body clears it.
const laundry = {
  id: 'laundry', title: '세탁소 뒤 햇살', coat: 'cheese',
  intro: '세탁소 유리문에 해가 걸렸어요. 분홍 대야가 마르기 전에 낮잠 자리를 둘러보세요.',
  start: 'drain', turns: 18, rain: [], guest: { at: 'bowl', start: 6, end: 17 },
  pads: [
    yard('drain', -3.6, 2.6, 1.8, 1.5),
    crate('box', -3.78, .96),
    wall('rail', -3.7, -.93, 1.16, .58, 2.28, warm(0, 8, '햇볕에 마른 수건에서 비누 냄새가 나요.')),
    unit('fan', -2.16, -2.52, 1.64),
    pad('quilt', 'mat', -.28, -2.49, 1.78, 1.74, 1, warm(2, 14, '얇은 이불 사이에 낮의 온기가 남았어요.')),
    wall('gate', 1.27, -1.68, 1.01, .6, 2.24),
    crate('soap', 2.78, -1.89),
    yard('bowl', 3.96, -.15, 1.66, 1.96, { shelter: true }),
    yard('step', 2.53, 1.52, 1.42, 1.2),
    pad('bonnet', 'car', .54, 2.31, .82, 1.68, 1.28, warm(5, 15, '방금 멎은 엔진 너머로 작은 발소리가 들려요.')),
    yard('paving', -1.55, 2.36, 1.72, 1.72),
    crate('cart', .71, .19, .54),
    yard('porch', -1.59, .08, 1.52, 1.44, { shelter: true }),
  ],
  barriers: [
    gate('screen', -2.85, -.44, 1.95, .18, 1.94),
    canopy('awning', 4, -.25, 2.39, 1.93, 2.06, 2.27),
  ],
  visitors: [{ at: 'paving', phase: 2, period: 5 }, { at: 'step', phase: 3, period: 6 }],
  ending: '세탁소 주인이 빈 상자에 마른 수건을 깔아 줍니다. 문 닫는 소리도 오늘은 부드러워요.',
};

const greenhouse = {
  id: 'greenhouse', title: '비 그친 화원 골목', coat: 'mackerel',
  intro: '빗방울이 잎사귀를 두드려요. 젖은 발로는 멀리 뛸 수 없고, 비가 올 때는 지붕 밑에서만 쉴 수 있어요.',
  start: 'step', turns: 20, rain: [[2, 6], [10, 13]], guest: { at: 'porch', start: 8, end: 19 },
  pads: [
    yard('step', 3.72, 2.62, 1.28, 1.32),
    pad('bonnet', 'car', 1.91, 2.52, .83, 1.7, 1.22, warm(0, 5, '와이퍼 옆으로 동그란 빗방울이 굴러갑니다.')),
    crate('box', .15, 2.42),
    wall('rail', -1.72, 2.48, 1.15, 1.89, .58),
    unit('fan', -3.73, 1.67, 1.58, { ...warm(3, 11, '실외기 위에 화분을 치운 자리가 따뜻해요.'), shelter: true }),
    pad('quilt', 'mat', -3.71, -.3, 1.51, 1.42, 1.35, { shelter: true }),
    wall('gate', -2.07, -2.35, 1.03, 2.16, .6),
    crate('cart', -.1, -2.18, .6),
    yard('porch', 2.06, -2.14, 1.85, 1.66, { shelter: true }),
    yard('drain', 3.95, -.63, 1.68, 1.8),
    pad('stool', 'stool', .67, -.41, .57, 1.06, .83, warm(7, 16, '오후 햇살이 나무 의자 끝까지 돌아왔어요.')),
    yard('bowl', -1.39, -.12, 1.44, 1.58, { shelter: true }),
    yard('paving', 2.22, .24, 1.56, 1.44),
  ],
  barriers: [
    canopy('eave', -3.7, .65, 2.56, 1.82, 3.29, 2.44),
    gate('screen', -.42, .75, 1.61, .24, 1.6),
    canopy('roof', 2.06, -2.14, 2.34, 2.1, 1.86, 2.22),
  ],
  visitors: [{ at: 'paving', phase: 1, period: 4 }, { at: 'drain', phase: 2, period: 4 }],
  ending: '화원 할머니가 바가지에 고인 빗물을 털고 새 물을 받습니다. 장화 옆에 나란히 앉아요.',
};

const rooftop = {
  id: 'rooftop', title: '해 질 녘 수선집', coat: 'calico',
  intro: '수선집 문이 닫히기 전에 옥상까지 다녀오세요. 한쪽 길은 내려올 때만 쓸 수 있습니다.',
  start: 'bowl', turns: 21, rain: [[6, 9]], guest: { at: 'drain', start: 11, end: 20 },
  pads: [
    yard('bowl', -3.86, 2.58, 1.39, 1.59, { shelter: true }),
    pad('stool', 'stool', -2.19, 2.54, .58, .89, .92),
    unit('fan', -.64, 2.57, 1.34, warm(1, 7, '다리미에서 피어난 수증기가 코끝을 간질여요.')),
    wall('rail', 1.24, 2.38, 1.94, 2.04, .56),
    crate('cart', 3.44, 2.49, .92),
    unit('ledge', 3.29, .66, 2.68),
    pad('quilt', 'mat', 3.15, -1.5, 3.05, 2.17, 1.84, { ...warm(4, 13, '빨래집게 사이에 발 하나 들어갈 온기가 있어요.'), shelter: true }),
    wall('gate', .73, -2.51, 1.59, 1.93, .62),
    crate('box', -1.19, -2.33),
    yard('drain', -3.41, -2.51, 1.96, 1.43, { shelter: true }),
    yard('porch', -3.83, -.45, 1.39, 1.53),
    pad('bonnet', 'car', -1.68, -.17, .86, 1.73, 1.26, warm(10, 17, '남색 차에 가로등이 하나씩 켜집니다.')),
    yard('paving', .38, .04, 1.64, 1.68),
    crate('soap', 1.95, -.49),
  ],
  barriers: [
    gate('screen', -.26, -1.12, 2.21, .18, 1.05),
    canopy('roof', 3.16, -1.56, 4.35, 2.29, 2.02, 4.22),
    canopy('awning', -3.41, -2.51, 2.44, 2.1, 1.57, 2.3),
  ],
  visitors: [
    { at: 'paving', phase: 2, period: 3 },
    { at: 'porch', phase: 3, period: 4 },
    { at: 'cart', phase: 1, period: 6 },
  ],
  ending: '수선집 아저씨가 남은 천으로 방석을 만듭니다. 오늘 저녁엔 새 방석이 먼저 나를 기다려요.',
};

export const daylight = [laundry, greenhouse, rooftop].map(compileStreet);

function lamp(pad, period, phase, duration) {
  return { ...pad, lamp: { period, phase, duration } };
}

function evening(definition) {
  const { basket, turns } = definition;
  const block = compileStreet({
    rain: [], visitors: [], barriers: [], ...definition,
    guest: { at: basket, start: 0, end: turns - 1 },
  });
  for (const id of [block.start, block.kitten, basket]) {
    if (!block.byId.has(id)) throw Error('Missing evening landmark');
  }
  return block;
}

const bakery = evening({
  id: 'bakery', title: '빵집의 마지막 불빛', coat: 'cheese', accent: 0xca7448,
  intro: '식빵 냄새가 나는 상자 뒤에서 작은 울음이 들려요. 먼저 가까운 곳으로 가서 아기 고양이를 불러 주세요.',
  start: 'rail', kitten: 'box', basket: 'porch', turns: 16,
  pads: [
    crate('box', -4.1, 2.5),
    yard('drain', -3.91, .74, 1.51, 1.39),
    wall('rail', -3.81, -1.32, 1.04, .77, 1.86),
    crate('soap', -2.52, -2.21),
    lamp(yard('paving', -1.94, .7, 1.51, 1.32), 4, 2, 2),
    crate('cart', -1.98, 2.58, .36),
    pad('bonnet', 'car', -.29, 2.39, .82, 1.67, 1.32),
    lamp(pad('stool', 'stool', .14, .63, .41, .84, .82), 3, 1, 2),
    unit('fan', -.12, -1.71, 1.15),
    yard('step', 2, .47, 1.46, 1.47),
    yard('bowl', 2.2, 2.57, 1.77, 1.25),
    yard('porch', 3.91, -.35, 1.61, 1.84, { shelter: true }),
    wall('gate', 3.85, -2.14, .96, 1.63, .68),
  ],
  barriers: [canopy('awning', 3.91, -.35, 2.35, 1.76, 2.08, 2.18)],
  ending: '주인이 마지막 식빵을 꺼내자 바구니 안의 작은 코가 두 번 씰룩여요.',
});

const tide = evening({
  id: 'tide', title: '새벽 시장의 빗소리', coat: 'mackerel', accent: 0x3c8eab,
  intro: '생선 가게의 파란 천막이 펄럭입니다. 비가 오면 짧은 틈만 건널 수 있어요. 짐꾼이 지나가면 불러 주세요.',
  start: 'bonnet', kitten: 'porch', basket: 'bowl', turns: 19,
  rain: [[2, 6], [11, 14]],
  visitors: [{ at: 'paving', period: 4, phase: 1 }, { at: 'step', period: 5, phase: 3 }],
  pads: [
    yard('porch', 4.04, -1.98, 1.44, 1.78, { shelter: true }),
    crate('cart', 3.85, -.11, .53),
    pad('bonnet', 'car', 3.63, 2.11, .82, 1.76, 1.36),
    lamp(yard('step', 2.04, -1.64, 1.55, 1.76), 5, 0, 3),
    wall('rail', 1.85, .54, .96, .69, 1.82),
    crate('soap', 1.78, 2.45, .44),
    yard('drain', -.24, -2.02, 1.74, 1.55),
    lamp(yard('paving', -.25, .12, 1.52, 1.75), 4, 1, 3),
    pad('stool', 'stool', -.34, 2.37, .39, .87, .83),
    crate('box', -2.03, .49, .42),
    unit('fan', -2.11, -1.64, .98),
    yard('bowl', -3.92, 1.54, 1.73, 1.97, { shelter: true }),
    wall('gate', -4.15, -1.33, 1.31, .71, 2.15),
  ],
  barriers: [
    canopy('awning', 4.04, -1.98, 2.63, 1.87, 1.98, 2.41),
    gate('screen', -2.97, -.99, 1.63, .17, 2.12),
  ],
  ending: '젖은 수염 끝에 빗방울이 맺혀요. 가게 안에서 마른 수건 한 장이 쑥 나옵니다.',
});

const lantern = evening({
  id: 'lantern', title: '등불 아래의 지름길', coat: 'cheese', accent: 0x9d526c,
  intro: '강 건너 불꽃이 사라지고 문구점 등이 하나씩 꺼집니다. 높은 담은 돌아가고 불이 켜질 때 뛰어요.',
  start: 'fan', kitten: 'drain', basket: 'step', turns: 31,
  rain: [[2, 4], [12, 14]],
  visitors: [{ at: 'porch', period: 5, phase: 3 }, { at: 'paving', period: 3, phase: 1 }],
  pads: [
    yard('drain', -4.09, 2.49, 1.45, 1.54),
    lamp(crate('box', -4.01, .79, .46), 4, 1, 2),
    yard('porch', -4.14, -1.29, 1.52, 1.92, { shelter: true }),
    crate('cart', -2.18, -1.82, .47),
    wall('rail', -2.49, .93, 1.41, .74, 2.73),
    lamp(unit('fan', -.49, -1.71, 1.02), 5, 2, 3),
    pad('quilt', 'mat', -.22, .07, 1.27, 1.61, 1.21),
    pad('bonnet', 'car', -.22, 2.27, .81, 1.74, 1.41),
    lamp(crate('soap', 1.68, 2.51, .45), 6, 0, 3),
    yard('paving', 3.68, 2.24, 1.91, 1.63),
    wall('gate', 1.91, -.44, 1.51, .86, 2.98),
    lamp(yard('bowl', 3.71, .02, 1.61, 1.65), 4, 1, 2),
    yard('step', 3.84, -2.17, 1.7, 1.46, { shelter: true }),
    unit('ledge', 1.68, -2.38, 1.19),
  ],
  barriers: [canopy('awning', -4.14, -1.4, 2.42, 1.72, 2, 2.28)],
  ending: '문구점 앞 낡은 도시락 가방이 오늘의 집이에요. 안쪽에서 졸린 발 하나가 손짓해요.',
});

export const evenings = [bakery, tide, lantern];
export const blocks = [...daylight, ...evenings];
