// The live side of the retreats: what rises, sounds and can be used while one is near. Made by ../theme.js at the first of them and emptied when none is near.
// tick() comes twice a second; frames are only asked for while somebody sits there.
import { visitor } from '../../lib/visitor.js';
import { stateOf } from '../guests.js';
import { makeKit } from '../../visit/kit.js';
import { around } from '../theme.js';
import { bathOpen, feeToday, shut } from '../calendar.js';
import { createPeople } from './people.js';
import { createRising } from './air.js';
import { createSeats } from './seats.js';
import { createVoices } from './voices.js';

const { hypot } = Math;

// The interaction registry is append-only. Keep a single forwarding
// provider per registry, detached from the scene between visits.
// Every module that offers something takes its own: two of them may be near at once.
export function createProviders() {
  const providers = new WeakMap();
  return interact => {
    let provider = providers.get(interact);
    if (!provider) {
      provider = { active: null, near(x, z, out) { provider.active?.(x, z, out); } };
      interact.register(provider);
      providers.set(interact, provider);
    }
    return provider;
  };
}
const providerFor = createProviders();

/** What the board says to somebody who cannot read the sign: [text, slots] */
export function told(place) {
  switch (place.kind) {
    case 'spring': return place.depth ? ['{name}. 온천수 {c}도, 깊이 {m}m, pH {ph}', { name: place.name, c: place.degrees, m: place.depth, ph: place.ph }] : ['{name}. 온천수 {c}도, pH {ph}', { name: place.name, c: place.degrees, ph: place.ph }];
    case 'forest': return place.opened ? ['{name} 자연휴양림. {y}년에 문을 열었어요.', { name: place.name, y: place.opened }] : ['{name} 자연휴양림', { name: place.name }];
    case 'grove': return ['{name}', { name: place.name }];
    default: return place.pitches ? ['{name} 캠핑장. 야영 자리 {n}면', { name: place.name, n: place.pitches }] : ['{name} 캠핑장', { name: place.name }];
  }
}

// Read the same day and price as the sign. An unlisted fee is unknown,
// and a hot spring can have a water survey without a public foot bath.
export function boardReading(place, moment, L) {
  const title = L(...told(place));
  let detail;
  if (place.kind === 'forest') {
    const fee = feeToday(place, moment);
    if (place.national && shut(moment)) detail = L('오늘은 휴양림 휴무일이에요.');
    else if (fee === 0) detail = L('오늘은 입장료가 무료예요.');
    else if (fee != null) detail = L('성인 입장료는 {fee}원이에요.', { fee: fee.toLocaleString('en-US') });
  } else if (place.kind === 'spring' && place.foot) {
    detail = bathOpen(place, moment) ? L('족욕장이 열려 있어요.') : L('족욕장이 닫혀 있어요.');
  }
  if (!detail) return title;
  return title + (title.endsWith('.') ? ' ' : '. ') + detail;
}

// Use the same opening rules as the sign. Reading a local notice never
// claims a seat, starts a fire or awards the benefit of sitting down.
function notice(place, moment, L) {
  if (place.kind === 'camp') {
    return boardReading({ ...place, name: L(place.name) }, moment, L) + '. ' +
      L('저녁에 모닥불이 켜지면 불가에 앉을 수 있어요.');
  }
  const parts = [];
  if (place.hours) parts.push(place.hours.map(h => h + ':00').join(' ~ '));
  const [a, b] = place.months || [1, 12];
  if (a === 12 && b === 2) parts.push(L('동절기 12월 ~ 2월'));
  if (place.closed.includes('mon tue')) parts.push(L(place.closed.includes('holiday')
    ? '월요일, 화요일, 설날, 추석, 신정 휴무' : '월요일과 화요일 휴무'));
  return [L('족욕장이 닫혀 있어요.'), parts.join(' / ')].join(' ').trim();
}

export function createLive(env, scene) {
  let live = null;
  let pieces = [];
  let joined = null;
  let raf = 0;
  let last = 0;

  function open() {
    const K = makeKit({ THREE: env.THREE, scene, place: { id: 'retreats' } });
    live = { K, people: createPeople(K), seats: createSeats(K), voices: createVoices(), air: createRising(env.THREE, scene) };
  }
  function close() {
    if (!live) return;
    if (joined?.active === near) joined.active = null;
    joined = null;
    cancelAnimationFrame(raf);
    raf = 0;
    live.seats.stop();
    live.people.dispose();
    live.air.dispose();
    live.K.clear();
    live = null;
    pieces = [];
  }
  // Interaction candidates can outlive a trip, a new occupant, a change
  // of hours or a return to the same coordinates with a different body.
  function offer(p, x, z, radius, act) {
    const { K } = live;
    const valid = visitor(K);
    const ground = p.spot;
    const key = p.k;
    const day = env.dayMs;
    return () => {
      if (!valid() || live?.K !== K || K.G().scene !== scene || !K.onFoot()) return;
      if (env.dayMs !== day || !pieces.includes(p) || p.spot !== ground || p.k !== key) return;
      const { pos } = K.G().st;
      if (!(hypot(x - pos.x, z - pos.z) < radius)) return;
      const { moment, air } = around(env);
      if (stateOf(p, moment, air) !== p.state) return;
      act(moment);
    };
  }
  function near(x, z, out) {
    if (!live) return;
    const seat = live.seats.near(pieces, x, z, live.people.taken, out, offer);
    if (!live.K.onFoot()) return;
    const trip = live.K.G().st?.activityTrip;
    if (trip?.id === 'retreat' && trip.close()) {
      // The app lands at a bath or a fire, up to 17 m from its physical board.
      const p = pieces.find(q => (q.role === 'bath' || q.role === 'pitch') &&
        q.spot && trip.name?.startsWith(q.place.name) && hypot(x - q.spot.x, z - q.spot.z) < q.r + 1);
      if (p && seat?.place === p.place && seat.role === p.role) out.at(-1).placeId = trip.id;
      else if (p) {
        const { K } = live;
        const open = p.state.startsWith(p.role === 'bath' ? 'open' : 'fire');
        out.push({ kind: 'visit', placeId: trip.id, x, z, d: 0, r: 1, low: -1, icon: '📋',
          label: K.L(open ? '빈자리 안내' : p.role === 'bath' ? '지금은 닫힘, 운영 시간 보기' : '모닥불 이용 안내'),
          run: offer(p, x, z, 1, moment => {
            if (trip.close()) K.say(open ? '빈자리가 있는 쪽으로 조금 더 다가가세요.' : notice(p.place, moment, K.L));
          }) });
      }
    }
    const p = pieces.find(q => q.role === 'board' && q.spot && hypot(q.spot.x - x, q.spot.z - z) < 2.6);
    if (!p) return;
    const { K } = live;
    const { spot } = p;
    out.push({
      kind: 'visit', x: spot.x, z: spot.z, d: hypot(spot.x - x, spot.z - z), r: 2.6, low: -1,
      icon: '📋', label: K.L('안내판 읽기'),
      run: offer(p, spot.x, spot.z, 2.6, moment => K.say(boardReading(p.place, moment, K.L))),
    });
  }
  function frame(now) {
    raf = 0;
    if (!live?.people.moving) return;
    live.people.step(Math.min(.1, (now - last) / 1000));
    last = now;
    raf = requestAnimationFrame(frame);
  }

  return {
    get state() { return live && { rising: live.air.count, people: live.people.here.size, calls: live.voices.heard.calls }; },
    /** places: those near the player, from ../places.js */
    tick(places, x, z, own, snapshot) {
      if (!places.length) { close(); return; }
      if (!live) open();
      // The first arrival can finish streaming before the interaction service starts.
      if (!joined && live.K.G().interact?.register) {
        joined = providerFor(live.K.G().interact);
        joined.active = near;
      }
      const { moment, air } = snapshot ?? around(own);
      pieces = places.flatMap(p => p.pieces).filter(p => p.state !== undefined || p.role === 'vent');
      live.seats.refresh(pieces);
      live.air.show(pieces, x, z, air, own.H, moment.dark ? 1 : 0);
      const fires = pieces.filter(p => p.role === 'pitch' && p.place.fire && p.state.startsWith('fire'));
      live.voices.tick(moment, Math.min(Infinity, ...fires.map(p => hypot(p.x - x, p.z - z))));
      live.people.tick(pieces, x, z, moment, own.low, live.seats.occupied);
      if (live.people.moving && !raf) { last = performance.now(); raf = requestAnimationFrame(frame); }
    },
    close,
  };
}
