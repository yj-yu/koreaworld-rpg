// The hand-pulled ferry of Abai village in Sokcho: hours, fare, how the raft moves. Pure.
//   A raft without an engine crosses a channel of some 50 m between Jungang-dong and Abai village along two steel wires; the people on
//   board hook the wire and walk backwards (Korea Tourism Organization, ktriptips.com/kor/tourspot/129468, 28 May 2026).
//   Fare one way: adult 500 won, child 300, bicycle 500, residents free (same page). It is paid on the village side: whoever comes from the
//   market pays after landing (mom-mom.net/travel/places/634634f2dade042eabdea256; card desk at the landing: brunch.co.kr/@cometyou/639, 2026).
//   Hours: May to October 4:30 to 23:30, November to April 5:00 to 22:30, a raft about every 5 minutes (mom-mom.net, the same page). Built for 35.
//   Estimates: the weight of the raft in the strokes, their best rhythm, how many others are on board.
export const FARE = 500, SEATS = 35, EVERY = 300;
export const hours = month => (month >= 5 && month <= 10 ? [4.5, 23.5] : [5, 22.5]);
export const running = (month, h) => { const [a, b] = hours(month); return h >= a && h < b; };

// Metres east of the middle of the channel, as in the landmark model sokcho-abai-gaetbae: the ramps end 18.8 m out, the raft is 10.3 m long
export const END = 13.55, WATER = .05, DECK = .52, HALF = { long: 4.6, wide: 1.95 };
export const START = -6.5;          // where the model shows the raft
export const BOOTH = { x: 25.6, z: -3.4 }, SIGN = { x: -25.6, z: -3.4 };

export const PULL = { push: .31, drag: .30, crew: .075, best: [.95, 1.9], soon: .55 };
/** One raft. side: -1 at Jungang-dong, 1 at Abai village, 0 on the water */
export function createRaft(x = -END) {
  const r = {
    x, v: 0, side: Math.sign(x), way: -Math.sign(x), wait: 0, last: -9, t: 0, strokes: 0, good: 0,
    /** the player pulls: 'good', 'slow' (the raft had lost its way), 'soon' (the hook was not set again yet) */
    pull(hands = 1) {
      const gap = r.t - r.last; if (gap < PULL.soon) return 'soon';
      r.last = r.t; r.strokes++; if (r.side) r.side = 0;
      const good = r.strokes === 1 || gap >= PULL.best[0] && gap <= PULL.best[1]; if (good) r.good++;
      r.v += r.way * PULL.push * hands * (good ? 1 : gap < PULL.best[0] ? .5 : .8); return good ? 'good' : gap > PULL.best[1] ? 'slow' : 'quick';
    },
    /** others: how many of the people on board pull along. Returns 'land' when the raft touches the ramp */
    step(dt, others) {
      r.t += dt; if (r.side) { r.wait += dt; return ''; }
      r.v += (r.way * others * PULL.crew - PULL.drag * r.v) * dt; r.x += r.v * dt;
      if (r.x * r.way < END) return '';
      r.x = r.way * END; r.side = r.way; r.way = -r.way; r.v = 0; r.wait = 0; const s = r.strokes; r.done = { strokes: s, good: r.good }; r.strokes = r.good = 0; return 'land';
    },
  };
  return r;
}
