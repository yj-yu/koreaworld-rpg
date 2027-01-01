import { network } from '../transfer/networks.js';

// Each cancelled journey and substitute service is fictional. Shuttles
// use a separate detour, not a closed road. A slot is a permitted departure
// window reduced to the dispatcher's published boarding time.
const shuttle = (from, to, duration, ...slots) => ({ from, to, duration, slots });
const depot = (stop, ready, low = false) => ({ stop, ready, low });
const local = (start, goal, offset, deadline, stepFree = false) =>
  ({ start, goal, offset, deadline, stepFree, metres: 0, rides: 2, delay: false });

const scenarios = [
  {
    incident: ['차량 고장으로 시장과 물문 방면 운행이 줄었어요. 한 대로 온실에 가는 두 사람을 도와주세요.',
      'Breakdowns have cut Market and Lock services. Get two people to the greenhouse with one bus.'],
    tip: ['들꽃에서 출발해 성문으로 가 보세요. 일찍 가면 정규 버스에 맞춰 도착해요.',
      'Start at Bloom and reach Gate early enough to connect with regular service.'],
    cancellations: [0, 5, 6, 7], limit: 2, reposition: 135,
    fleet: [depot(2, 105)], extra: [local(5, 6, 350, 470)],
    routes: [
      shuttle(2, 5, 120, 125, 150, 235),
      shuttle(5, 6, 80, 343, 376, 450),
      shuttle(3, 6, 145, 293, 410),
      shuttle(2, 3, 92, 171, 252)
    ]
  },
  {
    incident: ['강풍이 지나간 뒤 열차 신호를 점검해요. 섬에서 화랑까지 빈 차로 이동할 시간도 남겨 두세요.',
      'After high winds, rail signals are being checked. Allow time to move the empty bus from Isle to Art.'],
    tip: ['은행에서 먼저 출발해야 해요. 두 번째 셔틀의 출발지로 차를 보내는 데 시간이 걸려요.',
      'Start at Bank. Getting the bus to the second departure point takes time.'],
    cancellations: [1, 3, 5, 10, 11], limit: 2, reposition: 120,
    fleet: [depot(1, 20)], extra: [local(1, 4, 28, 230)],
    routes: [
      shuttle(5, 7, 122, 325, 354, 453),
      shuttle(1, 4, 129, 60, 98),
      shuttle(3, 6, 137, 225, 419),
      shuttle(6, 7, 155, 394, 468)
    ]
  },
  {
    incident: ['승강기 점검으로 정차하지 않는 노선이 있어요. 저상차 한 대를 꼭 필요한 사람에게 보내세요.',
      'Lift inspections have suspended several services. Send the one low-floor bus where it is needed.'],
    tip: ['유모차는 저상차에만 탈 수 있어요. 일반 차량으로 다른 승객을 먼저 챙겨도 돼요.',
      'A stroller needs a low-floor bus. The other traveller can ride a standard vehicle.'],
    cancellations: [0, 8, 9, 11], limit: 2, reposition: 112,
    fleet: [depot(4, 30), depot(3, 35, true)], extra: [local(4, 6, 145, 322)],
    routes: [
      shuttle(4, 6, 116, 181, 270),
      shuttle(3, 5, 113, 265, 280, 351),
      shuttle(2, 3, 124, 171, 219),
      shuttle(6, 7, 98, 388, 460)
    ]
  },
  {
    incident: ['우체국 주변이 통제됐어요. 한 대가 세 번 달리며 각자 다른 시간에 나오는 승객을 만나요.',
      'Detours surround the post office. Connect three travellers with one bus making three runs.'],
    tip: ['양지에서 우체국, 종각 순서로 차를 보내면 회송을 아낄 수 있어요.',
      'Chain Sun, Post and Bell to avoid an empty transfer.'],
    cancellations: [7, 10, 13, 8], limit: 3, reposition: 185,
    fleet: [depot(3, 95)], extra: [local(5, 8, 582, 720), local(3, 4, 120, 350)],
    routes: [
      shuttle(5, 8, 86, 583, 615, 672),
      shuttle(4, 5, 80, 350, 377, 454),
      shuttle(3, 4, 108, 192, 250),
      shuttle(4, 6, 130, 390, 545),
      shuttle(7, 8, 133, 475, 551)
    ]
  },
  {
    incident: ['정비 열차가 자정 전부터 들어와요. 밤샘 근무를 마친 세 사람이 막차 대신 쓸 노선을 마련하세요.',
      'Maintenance starts before midnight. Arrange a substitute for three people finishing late shifts.'],
    tip: ['등불에서 북항까지 간 차가 샛길로 이어 달릴 수 있어요. 다른 차는 언덕에 남겨 두세요.',
      'The Glow to Port bus can continue to Lane. Leave the other bus at Slope.'],
    cancellations: [0, 4, 6, 11], limit: 3, reposition: 171,
    fleet: [depot(2, 100, true), depot(6, 219)], extra: [local(2, 4, 170, 360), local(4, 5, 380, 527, true)],
    routes: [
      shuttle(6, 7, 150, 430, 470, 530),
      shuttle(4, 5, 92, 389, 420, 459),
      shuttle(2, 4, 125, 200, 279),
      shuttle(3, 5, 143, 324, 379),
      shuttle(1, 4, 165, 248, 305)
    ]
  },
  {
    incident: ['공연 직전 전력 점검으로 운행이 끊겼어요. 회관에서 극장으로 가는 셔틀에 두 자리가 필요해요.',
      'Power checks have interrupted service before the play. Two people need seats from Club to Play.'],
    tip: ['한 편에 남은 자리는 하나예요. 먼저 극장길에서 광장까지 간 차를 회관으로 옮기세요.',
      'Each run has one spare seat. Move the bus from Plaza to Club after serving Stage.'],
    cancellations: [0, 7, 9, 10], limit: 3, reposition: 100,
    fleet: [depot(3, 57), depot(5, 146, true)], extra: [local(3, 6, 106, 255)],
    routes: [
      shuttle(5, 8, 149, 279, 320, 364),
      shuttle(3, 6, 94, 135, 208),
      shuttle(4, 7, 109, 345, 409),
      shuttle(2, 5, 146, 178, 242),
      shuttle(6, 8, 113, 408, 466)
    ]
  },
  {
    incident: ['강을 건너는 정규 셔틀이 모두 취소됐어요. 먼저 도착한 차는 동안에서 저상차 예약 손님을 태워야 해요.',
      'All regular bridge shuttles are cancelled. A low-floor booking awaits the first bus at East.'],
    tip: ['한 대를 일찍 건너보내세요. 승객 A에게 늦은 편을 남겨 두면 B가 이른 편을 탈 수 있어요.',
      'Send one vehicle over early. Leave a later seat for A so B can ride first.'],
    cancellations: [4, 6], limit: 3, reposition: 180,
    fleet: [depot(2, 103), depot(2, 101, true)], extra: [local(5, 6, 315, 444, true)],
    routes: [
      shuttle(2, 5, 128, 183, 251, 359),
      shuttle(5, 6, 82, 320, 345, 401),
      shuttle(3, 7, 135, 310, 382),
      shuttle(4, 6, 164, 300, 397)
    ]
  },
  {
    incident: ['등대 축제 마지막 날 두 갈래 노선이 끊겼어요. 각 차량을 연이어 두 번씩 보내 네 사람을 연결하세요.',
      'Two branches are down at the lighthouse festival. Send each vehicle twice to reconnect four travellers.'],
    tip: ['저상차는 부두와 솔섬을 맡기세요. 매표소에서는 35초 접수를 마친 뒤 승강장으로 가요.',
      'Assign the low-floor bus to Dock and Isle. At Ticket allow 35 seconds at the counter before platform access.'],
    cancellations: [8, 10, 11], limit: 4, reposition: 210,
    fleet: [depot(4, 161), depot(5, 175, true)], extra: [local(7, 8, 525, 646, true), local(6, 9, 592, 765)],
    routes: [
      shuttle(5, 7, 119, 377, 405, 531),
      shuttle(4, 6, 154, 221, 317, 458),
      shuttle(6, 9, 127, 604, 622, 682),
      shuttle(7, 8, 75, 536, 555, 603),
      shuttle(3, 5, 100, 272, 353),
      shuttle(4, 5, 116, 326, 406)
    ]
  }
];

export function incident(level) {
  const base = network(level);
  const day = scenarios[level];
  const riders = [...base.riders, ...day.extra];
  const cancelled = base.links.filter(edge => day.cancellations.includes(edge.index));
  const retained = base.links.filter(edge => !day.cancellations.includes(edge.index));
  const routes = day.routes.map((line, i) => ({
    ...line, code: 'T' + (i + 1), index: i
  }));
  return { ...day, level, base, riders, retained, cancelled, routes };
}
