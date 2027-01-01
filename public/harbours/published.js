// Korean local calendar dates, passed as UTC fields. Adult one-way base fares
// in won, without fuel. See docs/COASTAL-SAILINGS.md for coverage and variants.
const korea = 'https://www.kefship.com/';
const sea = 'https://www.seaferry.co.kr/bbs/content.php?co_id=p';
const sammok = 'https://www.yeongjong.go.kr/tour/content/view.do?sn=803';
const yeosu = 'https://www.yeosu.go.kr/tour/';
const base = {
  pride: ['코리아프라이드', 'Korea Pride', 71700, 78700, 220],
  princess: ['코리아프린세스', 'Korea Princess', 66500, 73000, 240],
  prince: ['코리아프린스', 'Korea Prince', 71700, 78700, 240],
};
const hours = Array.from({ length: 12 }, (_, i) => String(i + 7).padStart(2, '0'));
const jangbong = [
  [...hours.map(h => h + ':10'), '20:10'],
  [...hours.map(h => h + ':00'), '19:00'],
];

function baengnyeong(end, day, index) {
  // On the two changeover days Prince and Princess each sail one way.
  const morningFromIncheon = end ? index === 1 : index === 0;
  const inspection = day >= '2026-12-03' && day <= '2027-01-20';
  const prince = end ? day >= '2026-12-03' && day <= '2027-01-21'
    : day >= '2026-12-02' && day <= '2027-01-20';
  const boat = morningFromIncheon ? (inspection ? base.princess : base.pride)
    : (prince ? base.prince : base.princess);
  const [ship, shipEn, fare, restFare, minutes] = boat;
  return {
    times: end ? ['07:00', '13:30'] : ['08:30', '12:30'], ship, shipEn, fare, restFare, minutes,
    sample: day < '2026-12-01' || day > '2027-01-31',
    source: korea + 'm/sub01/0101.php', fareSource: korea + 'schedule/content7.php',
  };
}

function jeju(end, date, index) {
  const day = date.getUTCDay(), week = Math.ceil(date.getUTCDate() / 7);
  // Jenuvia takes the daytime slot while Jenuvia II is in port.
  const swap = day === 1 && week % 2 === 1;
  const departures = [];
  if (day !== 1 && day !== (end ? 6 : 0)) departures.push([end ? '13:40' : '01:00', 1]);
  departures.push([end ? '16:45' : '08:30', swap ? 1 : 2]);
  if (day !== (end ? 0 : 6) || (week !== 1 && week !== 3)) {
    const mary = [end ? '07:20' : '14:00', 4];
    if (end) departures.unshift(mary);
    else departures.push(mary);
  }
  if (!departures[index]) return null;
  const id = departures[index][1];
  const [ship, shipEn, minutes] = id === 4 ? ['퀸메리', 'Queen Mary', 290]
    : id === 2 ? ['퀸제누비아Ⅱ', 'Queen Jenuvia II', 255] : ['퀸제누비아', 'Queen Jenuvia', 270];
  return {
    times: departures.map(d => d[0]), ship, shipEn, minutes, fare: 35400, restFare: 38800,
    sample: true, source: sea + (300 + id), fareSource: sea + '101_' + (id === 4 ? 17 : id),
  };
}

/** One direction (0 from a, 1 from b). Index selects the vessel and tariff at times[index].
 * A sample repeats a published pattern, never a live departure guarantee.
 * No matching harbour pair, bad date or missing departure returns null. */
export function published(id, end, date = new Date(), index = 0) {
  if ((end !== 0 && end !== 1) || !(date instanceof Date) || !Number.isFinite(date.getTime())
      || !Number.isInteger(index) || index < 0) return null;
  const day = date.toISOString().slice(0, 10);
  switch (id) {
    case 'baengnyeong': return index < 2 ? baengnyeong(end, day, index) : null;
    case 'jawol': return index ? null : {
      times: [end ? '15:10' : '08:30'], ship: '코리아피스', shipEn: 'Korea Peace',
      minutes: 50, fare: end ? 19300 : 20800, restFare: end ? 21200 : 22700,
      sample: day < '2026-12-01' || day > '2027-01-31',
      source: korea + 'm/sub01/0104.php', fareSource: korea + 'm/sub02/0204.php',
    };
    case 'jangbong': {
      if (index >= jangbong[end].length) return null;
      // Fleet assignment is an example. The municipal timetable has no hull numbers.
      const seven = index < 12 && (index + end) % 2 === 0;
      return {
        times: jangbong[end].slice(), ship: seven ? '세종7호' : '세종9호',
        shipEn: seven ? 'Sejong 7' : 'Sejong 9', minutes: null, fare: 3400, restFare: null,
        sample: true, source: sammok, fareSource: sammok,
      };
    }
    case 'jeju': return jeju(end, date, index);
    case 'yeondo': {
      if (index > 1) return null;
      const md = day.slice(5), summer = md >= '04-15' && md <= '09-14';
      return {
        times: end ? ['08:15', summer ? '16:50' : '16:25'] : ['06:20', summer ? '14:30' : '14:00'],
        ship: '금오고속페리', shipEn: 'Geumo Express Ferry', fare: end ? 21200 : 22700, restFare: null,
        minutes: end ? (index && !summer ? 100 : 105) : (index ? 125 : 100),
        sample: true, source: yeosu + 'pdfjs_new/pdf/260907/geumodo_info.pdf#page=9',
        fareSource: yeosu + 'images/tour/download/geumodo_260206.pdf',
      };
    }
    // Do not transplant Dodong or Sadong times to Jeodong.
    default: return null;
  }
}
