import { ties, dist } from '../ripple.js';

// A fictional neighbourhood cast. Coordinates describe public meeting
// points, never actual home addresses. No changes to the live census.
const cast = [
  ['서점 주인', 'Bookseller', 37.5584, 126.9253, '123'],
  ['동네 기자', 'Reporter', 37.5601, 126.9242, '45'],
  ['우체부', 'Mail carrier', 37.5594, 126.9298, '56'],
  ['정원사', 'Gardener', 37.5586, 126.9186, '64'],
  ['사진사', 'Photographer', 37.5625, 126.9255, '789'],
  ['제빵사', 'Baker', 37.5615, 126.9311, '897'],
  ['재봉사', 'Tailor', 37.5614, 126.9204, '978'],
  ['합창단장', 'Choir director', 37.5649, 126.9244, ''],
  ['무대 감독', 'Stage manager', 37.5641, 126.9297, ''],
  ['조명 기사', 'Lighting technician', 37.5639, 126.9195, ''],
];

export const people = cast.map(([ko, en, lat, lon, links], index) => ({
  uuid: String(index), displayName: ko, en, anchors: { home: { lat, lon } },
  rel: [...links].map((id, i) => [id, i === 0 ? 'f' : i === 1 ? 'n' : 'c']),
}));

export const contacts = people.map(person => ties(person, {
  who: id => people[id], implied: false,
}).map(edge => ({ id: Number(edge.u), kind: edge.k,
  metres: Math.round(dist(person.anchors.home, edge.at)) })));

export const shows = [
  { ko: '첫 리허설', en: 'First rehearsal', starts: [0, 0], targets: [7, 8], budget: 0, deadline: 46 },
  { ko: '분장실 열쇠', en: 'Dressing room keys', starts: [0, 1, 0], targets: [7, 8, 9], budget: 2, deadline: 32 },
  { ko: '합창단의 부탁', en: 'A favour for the choir', starts: [0, 2, 9], targets: [7, 7, 8], budget: 3, deadline: 37 },
  { ko: '소나기 속 교대', en: 'Rain relief', starts: [0, 2, 4, 9], targets: [8, 9, 8, 7], budget: 4, deadline: 36, closed: [5, 10, 19] },
  { ko: '두 번째 공연', en: 'Second performance', starts: [0, 0, 1, 12, 13], targets: [9, 7, 8, 9, 7], budget: 6, deadline: 42, closed: [1, 12, 22] },
  { ko: '마지막 커튼콜', en: 'Final curtain call', starts: [0, 0, 0, 10, 10, 10], targets: [7, 8, 9, 9, 8, 7], budget: 7, deadline: 40, closed: [4, 19, 27] },
];

export function meet(now, edge, ride, closed) {
  const travel = ride ? 3 + Math.ceil(edge.metres / 280) : Math.ceil(edge.metres / 68);
  const arrival = now + travel;
  const chat = edge.kind === 'f' ? 3 : edge.kind === 'n' ? 5 : 7;
  const start = closed && closed[0] === edge.id && arrival < closed[2] &&
    arrival + chat > closed[1] ? closed[2] : arrival;
  return { id: edge.id, ride, arrival, start, end: start + chat, metres: edge.metres };
}

// One shared bike pass covers the longest leg of one volunteer's trip.
// Keep all six chains, even ones that are slower or more expensive when
// viewed in isolation: their meeting intervals can free up another path.
export function itineraries(start, target, closed) {
  const menu = [];
  function visit(from, path) {
    if (from === target) {
      const longest = path.reduce((best, edge, i) => edge.metres > path[best].metres ? i : best, 0);
      for (const tickets of [0, 1]) {
        let finish = start, metres = 0;
        const visits = path.map((edge, i) => {
          const leg = meet(finish, edge, tickets === 1 && i === longest, closed);
          finish = leg.end;
          if (!leg.ride) metres += leg.metres;
          return leg;
        });
        menu.push({ start, tickets, finish, metres, visits });
      }
      return;
    }
    for (const edge of contacts[from]) visit(edge.id, [...path, edge]);
  }
  visit(0, []);
  return menu;
}

export function crew(show) {
  const jobs = show.targets.map((target, i) => ({
    target, start: show.starts[i], menu: itineraries(show.starts[i], target, show.closed),
  }));
  return { ...show, jobs };
}
