// Keep scenarios independent of the user's real location, wallet and clock.
export const nights = {
  clear: {
    title: ['창문에 비친 달', 'Moon in the window'],
    note: ['문래동 집까지 가세요. 첫차를 기다려도 좋아요.',
      'Get home to Mullae. Waiting for the first train is fine.'],
    start: 10, deadline: 405, cash: 20000, energy: 72, delay: 0,
    showers: [], goal: () => true
  },
  rain: {
    title: ['젖은 운동화', 'Soaked shoes'],
    note: ['비를 피하며 체력 40 이상으로 도착하세요. 버스는 8분 늦어요.',
      'Get home with 40 energy or more. Buses run eight minutes late.'],
    start: 32, deadline: 390, cash: 20000, energy: 48, delay: 8,
    showers: [[40, 135], [245, 320]], goal: s => s.energy >= 40
  },
  frugal: {
    title: ['아침 장보기', 'Breakfast money'],
    note: ['아침 장을 보려면 도착했을 때 18,000원이 남아야 해요.',
      'Keep at least 18,000 won for groceries when you get home.'],
    start: 24, deadline: 390, cash: 20000, energy: 85, delay: 0,
    showers: [[110, 155]], goal: s => s.cash >= 18000
  },
  shift: {
    title: ['새벽 인쇄소', 'Early shift'],
    note: ['교대 전에 집에 들러야 해요. 02시까지 도착하세요.',
      'Get home by 02:00 before your shift.'],
    start: 42, deadline: 120, cash: 20000, energy: 62, delay: 4,
    showers: [], goal: () => true
  },
  crossing: {
    title: ['두 발로 건넌 강', 'Across on foot'],
    note: ['강을 걸어서 건너고 야간 근무자 한 명의 부탁을 마치세요.',
      'Cross the river on foot and finish an errand for a night worker.'],
    start: 15, deadline: 390, cash: 20000, energy: 65, delay: 0,
    showers: [[40, 90], [160, 205]], goal: s => !!s.bridge && s.done.length > 0
  },
  transfer: {
    title: ['환승 도전', 'Make the connection'],
    note: ['다른 노선으로 할인 환승하고 05시 전에 도착하세요.',
      'Earn a transfer discount and arrive before 05:00.'],
    start: 60, deadline: 299, cash: 20000, energy: 55, delay: 3,
    showers: [], goal: s => s.transfers > 0
  },
  wake: {
    title: ['목욕탕 알람', 'Wake-up call'],
    note: ['목욕탕에서 쉬고 첫 전철을 타세요. 6시까지 돌아와야 해요.',
      'Rest at the bathhouse and ride the first train. Be home by 06:00.'],
    start: 186, deadline: 360, cash: 20000, energy: 28, delay: 0,
    showers: [[188, 302]], goal: s => s.bathed && s.train
  },
  relay: {
    title: ['밤을 잇는 사람들', 'The night shift relay'],
    note: ['서로 다른 두 사람의 부탁을 마치고 집으로 돌아가세요.',
      'Complete two different errands before going home.'],
    start: 5, deadline: 405, cash: 20000, energy: 82, delay: 0,
    showers: [[140, 210]], goal: s => s.done.length >= 2
  }
};

export function wetMinutes(night, minute, duration) {
  let wet = 0;
  for (const [start, end] of night.showers) {
    wet += Math.max(0, Math.min(end, minute + duration) - Math.max(start, minute));
  }
  return wet;
}

export function clock(minute) {
  const hh = Math.floor(minute / 60);
  const mm = minute % 60;
  return String(hh).padStart(2, '0') + ':' + String(mm).padStart(2, '0');
}
