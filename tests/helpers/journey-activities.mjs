// One non-empty example from each optional activity type in an SWJ1 code.
export function journeyActivities(t) {
  const day = '2026-12-10';
  const score = (metric, best, tries, n) => ({
    cities: { 부산: { [metric]: best, t } }, [tries]: n,
  });
  return {
    movingHomes: { radio: { home: null, current: { load: [[0, 0, false]], delivery: null, meal: null } } },
    capsule: { sealed: t, x: 10, z: 5, gift: '강원 강릉시', note: '바다', people: [] },
    marketPassport: { '강원 강릉시/주문진종합시장': 2 },
    passMail: ['rel-q42056-9933115e35e1'],
    passPlan: { category: 'tourism', ids: ['tourism-buyeo'] },
    passTrip: { category: 'tourism', id: 'tourism-buyeo', index: 1 },
    passFavorites: ['tourism-buyeo'], passStamps: ['trails-jeju'], passOutings: ['outing-1'],
    railKm: { km: 85.7, n: 2 }, busFare: { 대전: 3 },
    hop: {
      day, cities: ['서울', '대전'], legs: [['서울역', '대전역', 55]],
      days: 2, best: 5, badge: t,
    },
    review: t, stars: t, cine: { 대구: t }, taste: { '부산/자갈치시장': t },
    bites: { market: t }, biteRun: { id: 'night', day, k: 2 },
    album: { beach: { p: '해운대', k: '📮', t, l: t + 1, n: 2 } },
    wx: { 인천: { rain: t, done: t + 100, kind: 'rain' }, 서울: { snow: t } },
    hero: { 부산: 2, 대전: 0 }, trivia: { 인천: 1 },
    mail: { week: '2026-W50', city: '대전', spot: '대전/한밭수목원', name: '한밭수목원', msg: '안녕!', at: t },
    hag: { 구포시장: { d: day, n: 3 } },
    hagLog: [{ m: '구포시장', icon: '🧺', name: '대나무 바구니', price: 12000, final: 11000, d: day }],
    finds: { snacks: { bread: t }, nights: { market: day } },
    errands: { cities: { 부산: 2 }, day: { 구포시장: day }, done: 2, best: 30 },
    cats: { coats: { tabby: t }, cities: { 울산: 1 } },
    skips: { best: { 부산: 9 }, throws: 12 },
    jegi: { best: { 대구: 17 }, rounds: 20, goal: t },
    yut: { cities: { 부산: { p: 2, w: 1, t } }, games: 2 },
    pigeons: { cities: { 부산: t } }, visit: { done: { 'photo:haeundae': t }, best: { 'surf:haeundae': 6 } }, kite: { cities: { 부산: t }, flights: 4 },
    fish: { log: { 붕어: { n: 3, best: 25, first: t, city: '대구' } }, casts: 5 },
    clams: { log: { 바지락: { n: 4, best: 41, first: t } }, digs: 3 },
    busk: { cities: { 부산: { t, title: '밤바다' } }, heard: 4, claps: 10 },
    picnic: { days: { ['대전|' + day]: [0, 2] }, prizes: { 필통: 1, 지우개: 1 }, done: {} },
    snow: {
      cities: { 대구: { t, h: 125 } }, made: 1,
      men: [{ city: '대구', x: 123, z: -8, yaw: 1, r1: 0.4, r2: 0.25, t }],
    },
    stones: {
      cities: { 대구: { t, n: 3 } }, made: 1,
      towers: [{ city: '대구', x: 30, z: -7, t, s: [[0, 0, 0.3, 2], [0.1, 0, 0.264, 1], [0, -0.1, 0.232, 0]] }],
    },
    fire: { sites: { 광안리: t }, shows: 1 },
    puddle: { cities: { 대전: { n: 11, best: 4, t } }, total: 11 },
    bubble: score('d', 20.1, 'puffs', 2),
    plane: score('d', 37.5, 'throws', 6),
    boat: score('d', 50.8, 'boats', 4),
    top: score('s', 32.5, 'spins', 8),
    pinwheel: score('r', 204, 'holds', 5),
    tuho: score('s', 7, 'games', 12),
    echo: { cities: { 부산: { d: 100, n: 4, t } }, shouts: 3 },
    meteor: { wishes: 2, seen: 3, showers: { GEM2026: 2 } },
    bell: { rings: 3, temples: { temple: { n: 3, best: 5 } } },
  };
}
