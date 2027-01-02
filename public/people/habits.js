// What a citizen of npc.js does with hands and head, and what they carry, on the realistic people. npc.js and npc-places.js
// decide (umbrella open, on the phone, holding a child's hand, a shopping bag); this turns their fields into gestures.js.
import { STYLES } from '../npc/walk-style.js';
import './contact-moves.js';
import { GESTURES, umbrellaGrip } from './gestures.js';
import { createGrip } from '../lib/handrails.js';

export const DRAWN = { umbrella: 1, stroller: 2, trolley: 4, bag: 8, dog: 16 };          // things we draw ourselves, so npc-places.js leaves them out
const HANDS = { cold_step: 2, phone: 2, sleeve: 2, rub: 2, warm: 2, hips: 2, stretch: 2, bounce: 2, shrug: 2, breathe: 0, look: 0 };          // hands a small habit takes, one when not listed
const STROLLERS = ['#1e3a5f', '#52525b', '#d6c7a1', '#27272a', '#6b7a5a', '#9f1239'], TROLLEYS = ['#1f2a44', '#5b2333', '#2f4f3a', '#4b4b52', '#1c1c1e', '#7a4b6b'], SACKS = ['#2f4f3a', '#8a7b5c', '#1f2a44', '#7a2e2e', '#5b6770'];
const STRAIGHT = [0, 1, 0], onRight = side => side === 'R', leftFull = c => (c.sbg | 0) > 0 || !!c.smk;
const hex = n => '#' + (n >>> 0).toString(16).padStart(6, '0'), clamp = (x, a, b) => Math.min(b, Math.max(a, x));

// What somebody carries by profession and age: the bags of citizen-avatar.js
export function carried(c) {
  const b = c.carry; if (!b) return null; if (!b.w) return { name: 'cane', gesture: 'cane', colour: hex(b.body) };
  return b.rigid ? { name: 'briefcase', gesture: 'bag', colour: hex(b.body) } : b.w === .088 ? { name: 'tote', gesture: 'tote', colour: hex(b.body) } : { name: 'handbag', gesture: 'bag', colour: hex(b.body) };
}
export const carriesCane = c => !!c?.carry && !c.carry.w;

// acts: createActor(). step() once a frame; afterwards `parked` lists what stands beside a seated person, [name, colour, x, z, yaw,
// height] in metres from their feet, and `drawn` the DRAWN bits.
export function createHabits(acts, { seed = 0, skirt = false } = {}) {
  const kept = new Map(), now = new Set(), free = { L: true, R: true }; let cue = 'none', asked = null, waving = false, wave = null, laughed = false, nodded = false, sip = 9 + seed % 17, rail = null;
  const pick = (want = 'R') => (free[want] ? want : free[want === 'R' ? 'L' : 'R'] ? (want === 'R' ? 'L' : 'R') : null);
  // Keep easing the arm down after a release, but stop drawing
  // its prop before another hand or the ground takes over.
  const release = a => { a.released = a.ending = true; };
  const habits = {
    masked: false, parked: [], drawn: 0, free, get(key) { const a = kept.get(key); return a && !a.ending ? a : null; },
    step(c, dt, clip = null, line = '') {
      now.clear(); const sy = Math.sin(c.yaw), cy = Math.cos(c.yaw), sitting = !!c.sit, moving = c.gaitMode > 0; free.L = free.R = true; habits.parked.length = 0; habits.drawn = 0;
      // keeps a gesture up for as long as it is asked for, in the hand it began with
      const keep = (key, name, side, options = {}) => {
        let a = kept.get(key); if (a && (a.g.name !== name || a.ending)) { release(a); a = null; }
        if (!a) { const s = side === 'both' || !side ? 'R' : pick(side); if (!s) return null; a = acts.start(name, { key, side: s, ...options }); kept.set(key, a); } else Object.assign(a, options);
        now.add(key); if (side === 'both') free.L = free.R = false; else if (side) free[a.side] = false; return a;
      };
      const once = (name, hands = 1, options = {}) => { const side = hands ? pick() : 'R'; if (side && (hands < 2 || free.L && free.R) && !acts.playing(name)) return acts.start(name, { side, ...options }); };
      const near = p => { const x = p.x - c.x, z = p.z - c.z, k = 1 / (c._size || 1); return [(x * cy - z * sy) * k, (p.y - (c._gy ?? c.y)) * k, (x * sy + z * cy) * k]; };

      // met by the player (public/interact/contact.js): pushed aside, off the feet, or taking the hand that helps up
      const met = c.shv; if (met && !met.fall) { const a = keep('met', 'bumped', null, { arg: met }); if (a && a.hit !== met) { a.hit = met; a.t = 0; } }
      if (c.kdT > 0 && met?.fall) keep('down', 'tumble', 'both', { arg: met });
      else if (c.kdT > 0) { if (c.kdT > 1) keep('down', c.fell?.bed ? 'on_stretcher' : 'knocked_down', 'both'); }
      else {
        // At a table the spoon and the cup lie on it already: whoever eats lifts exactly those. street.js moves them with the hand.
        const s = c.spoon, cup = c.cup, k = 1 / (c._size || 1);
        if (s?.place) { if (s.weight > 0) { const side = s.side > 0 ? 'L' : 'R'; keep('spoon', 'spoon', 'both', { side, arg: { tip: near(s), table: Number.isFinite(s.tableY) ? (s.tableY - (c._gy ?? c.y)) * k : undefined, dir: s.rest, lift: s.lift, weight: s.weight, home: s.home } }); } }
        else if (cup) keep('drink', 'drink', cup.side, { arg: { p: near(cup), lift: cup.lift, near: cup.near } });
        // work in a shop
        if (c.task === 'tray') keep('work', 'carry_tray', 'both'); else if (c.task === 'serve') keep('work', 'give', 'both', { side: 'R' });
        else if (c.task === 'prep') keep('work', 'prep', 'both', { arg: { height: c.taskY && c.taskY * k } }); else if (c.task === 'till') keep('work', 'type', 'both', { arg: { height: c.taskY && c.taskY * k } });
        else if (c.task === 'wipe') keep('work', 'wipe', 'both', { side: 'R', arg: { height: c.taskY && c.taskY * k } }); else if (c.task === 'shelve') keep('work', 'shelve', 'both'); else if (c.task === 'text') keep('work', 'text', 'R', { arg: { one: true } });
        // one hand at a spot of the room: a thing on the counter, a shelf. At the till the other one holds the scanner on it.
        else if ((c.task === 'hand' || c.task === 'scan') && c.handAt) {
          const p = near(c.handAt), a = keep('work', 'hold_at', p[0] > .02 ? 'L' : 'R', {}); if (a) a.arg = { p, how: 'reach', lean: c.task === 'scan' ? .10 : .04 };
          if (c.task === 'scan' && c.scanAt) { const b = keep('gun', 'hold_at', a?.side === 'L' ? 'R' : 'L', { need: 'scanner' }), q = near(c.scanAt); if (b) b.arg = { p: [q[0], q[1] + .10, q[2] - .12], how: 'pole' }; }
        }
        // goods on the way to the till, or bought
        if (c.goods && !sitting) { const grip = c.goods.grip; keep('goods', grip === 'hang' ? 'bag' : grip === 'both' ? 'carry_tray' : 'cup', grip === 'both' ? 'both' : 'L', { need: c.goods.id, colour: c.goods.colour }); }
        // under an umbrella: one's own, one held over two people, or one that is just changing hands
        const own = c.soloCanopy || c.liftGrip, handed = c.passGrip || c.sharedCanopy;
        const handle = handed || own;
        if (handle && Number.isFinite(handle.x) && (free.L || free.R)) {
          const p = near(handle), side = pick(p[0] > 0 ? 'L' : 'R'), sign = side === 'L' ? -1 : 1;
          const fold = handed ? 0 : clamp(c.coverPhase || 0, 0, 2.5);
          const mix = handed ? clamp(handed.mix ?? handed.weight ?? 0, 0, 1) : -1;
          const name = handed ? 'umbrella_share' : fold > .02 ? 'umbrella_fold' : 'umbrella';
          // Carry one prop through all three gestures. Starting a new
          // one here leaves the old canopy visible until it fades out.
          const was = kept.get('umbrella');
          if (was) { was.g = GESTURES[name]; was.side = side; }
          const lean = handed?.lean || STRAIGHT;
          const tilt = handed ? clamp(lean[0] * cy - lean[2] * sy, -.4, .4) : own.tilt || 0;
          const pitch = handed ? clamp(lean[0] * sy + lean[2] * cy, -.4, .4) : own.pitch || 0;
          let helper = handed ? mix > 0 && mix < 1 && handed.exchange || 0 : fold > 0 ? 1 : 0;
          if (helper && (!free.L || !free.R || c.carry || c.bagHand || c.sbg || c.trl || c._dog || c.smk || c.activity === 'dog_walk')) helper = 0;
          const axis = umbrellaGrip(p[0] / k, sign, fold, mix, helper, tilt, pitch);
          p[1] -= .77 * k;
          const a = keep('umbrella', name, side);
          if (a) {
            a.to = a.arg = { point:p, axis, unit:k };
            if (a.cloth !== c._umb) { a.cloth = c._umb; a.colour = c._umb == null ? undefined : hex(c._umb); }
            a.wide = handed ? 1 + .2 * mix : 1;
            a.fold = clamp((fold - .15) / 1.1, 0, 1);
            a.weight = handle === c.liftGrip ? handle.weight ?? 1 : 1;
            habits.drawn |= DRAWN.umbrella;
            if (axis.assist) free.L = free.R = false;
            if (fold > .02) { a.seconds = Infinity; a.t = .5 + fold * 1.05; }
          }
        }
        // a dog always stays on its leash; a bag is left at home rather than the leash let go
        if (c.activity === 'dog_walk' && !sitting) keep('dog', 'leash', 'L', { colour: c._dog?.collar, to: c._dog ? near(c._dog) : [.55 / (c._size || 1), .34, .62 / (c._size || 1)] });
        if (c.hH && !sitting) keep('hand', 'touch', c.hih ? 'R' : 'L', { arg: { point: near(c.hH), palm: [-.9, 0, -.3], fingers: [0, -1, .15], hand: 'loose', via: 'grip' } });
        // things on wheels, bags, cups
        const own2 = c.strl ? 'stroller' : c.trl ? 'trolley' : null, q = seed >>> 0;
        if (own2) {
          const colour = own2 === 'stroller' ? STROLLERS[(q >>> 4) % 6] : TROLLEYS[(q >>> 6) % 6];
          if (sitting) { habits.parked.push(own2 === 'stroller' ? [own2, colour, .45, .75, Math.PI / 2, 0] : [own2, colour, .5, .25, 0, 0]); habits.drawn |= DRAWN[own2]; }
          else if (own2 === 'stroller' ? free.L && free.R : true) if (keep('wheels', own2, own2 === 'stroller' ? 'both' : 'L', { colour })) habits.drawn |= DRAWN[own2];
        }
        const mine = carried(c);
        if (mine) {
          // whoever wants the rail has the bag or the cane in the other hand, and leaves it there
          const spare = c.rl && free.L && !leftFull(c) ? 'L' : 'R', had = kept.get('own'); if (spare === 'L' && had?.side === 'R' && !had.ending) release(had);
          if (mine.name === 'cane') { if (!sitting) keep('own', 'cane', spare, { need: 'cane', colour: mine.colour, arg: { led: moving } }); }
          else if (sitting) habits.parked.push([mine.name, mine.colour, .34, .02, 0, c.st?.tableYaw == null ? c.st?.seatHeight || 0 : 0]);
          else keep('own', mine.gesture, spare, { need: mine.name, colour: mine.colour });
        }
        const sbg = c.sbg | 0, buy = c.buy?.code === sbg ? c.buy : null;          // buy: carried out of a shop (npc/purchase.js)
        if (sbg && sbg < 4) {
          const [name, colour] = buy ? [buy.id, buy.colour] : sbg === 1 ? ['grocery-bag', '#1b1b1d'] : sbg === 2 ? ['grocery-bag', '#e9e8e2'] : ['shopping-bag', SACKS[(q >>> 9) % 5]];
          if (sitting) { habits.parked.push([name, colour, .34, .3, 0, 0]); habits.drawn |= DRAWN.bag; } else if (keep('shopping', 'bag', 'L', { need: name, colour })) habits.drawn |= DRAWN.bag;
        } else if (sbg && !(sitting && (c.st?.tableYaw != null || c.stall || s || cup || c.snack)) && keep('cup', 'cup', 'L', { need: buy ? buy.id : sbg === 4 ? 'cup-iced' : 'cup', colour: buy?.colour })) {
          habits.drawn |= DRAWN.bag; sip -= dt;
          // The cup needs 4.2 seconds to get back down. In a standing
          // conversation wait for a long enough break with no other cue.
          if (sip < 0 && !(c.w && !sitting) && (c.circle?.pause == null ||
              c.circle.pause > 4.4 && c.restIn > 4.4 && (!c.gesture || c.gesture === 'none') && !line)) {
            sip = 16 + (q >>> 3) % 21;
            if (!buy || buy.sip) acts.start('sip', { side: kept.get('cup').side, need: buy ? buy.id : sbg === 4 ? 'cup-iced' : 'cup', colour: buy?.colour });
          }
        }
        if (c.smk && !moving && !sitting) { const a = keep('smoke', 'smoke', 'L', { seconds: Infinity }); if (a) { if (c.smP != null) a.t = 3 + 1.6 * c.smP; else if (a.t > 11) a.t = 0; } }          // npc.js breathes out every 11 seconds
        if (c.snack > 0 && !moving) {
          // Keep one prop between bites, including the last few frames
          // of each loop. A mask leaves it down by the waist.
          const a = keep('snack', 'snack', 'R');
          if (a) { a.seconds = Infinity; a.t = habits.masked ? 0 : (c.st?.sharedMeal?.foodTime ?? c.snack) % a.g.seconds; }
        }
        // A gesture somebody else asks for by name (npc/street-scenes.js): a.act = { name, hold, two, side, need, arg }. A new object
        // is a new request; `hold` keeps it up until a.act changes, `two` says that it takes both hands.
        // `at` gives the place in the world that the hands go to.
        const wish = c.act; if (wish?.at) (wish.arg ||= {}).point = near(wish.at());
        if (wish?.hold && wish.name === 'lean_knees') {
          const both = free.L && free.R, side = pick();
          keep('act', wish.name, both ? 'both' : side, { side: side || 'R', arg: { one: !both && !!side, none: !side } });
        } else if (wish?.hold) {
          const options = { need: wish.need, colour: wish.colour, arg: wish.arg };
          if (wish.two && wish.side) options.side = wish.side;
          keep('act', wish.name, wish.two ? 'both' : wish.side || 'R', options);
        }
        else if (wish && wish !== asked) { const side = wish.side || pick() || 'R'; acts.start(wish.name, { key: 'act', side, need: wish.need, arg: wish.arg, t: 0 }); if (wish.two) free.L = free.R = false; else free[side] = false; }
        asked = wish;
        // telephones; put away while somebody plays a part in a scene
        const style = c.st?.scene || c.stall && !moving && !c.stallDone ? '' : STYLES[(c.ws ?? 0) & 15]?.[0], grip = clip?.grip === 'L' || clip?.grip === 'R' ? clip.grip : 'R';
        if (sitting) {
          if (s?.place || cup) { /* busy */ } else if (s) keep('eat', 'eat', 'R'); else if (c.sph && c.st?.tableYaw == null && !c.snack && !(c.talkT > 0)) { const one = !(free.L && free.R); keep('screen', 'text', one ? 'R' : 'both', { arg: { one } }); }
          if (c.xl && !skirt && c.st?.tableYaw == null) keep('legs', 'cross_leg', null, { side: c.xl === 2 ? 'R' : 'L', arg: { free: !(free.L && free.R) } });
        } else if (c.re?.hot || c.re?.pose) { /* street-reacts.js has the hands */ } else if (style === 'call') keep('screen', 'call', grip);
        else if (style === 'screen') keep('screen', 'text', grip, { arg: { one: true } });
        // the hand rail of a stair (npc/bridge-walks.js says who wants it), with a right hand that is free
        const bar = c.rl && free.R && !sitting ? (rail ||= createGrip()).step(dt, c.x, c._gy ?? c.y, c.z, c.yaw, moving ? c.gaitSpeed || 1 : 0, onRight) : rail?.drop();
        if (bar) { const p = near(bar), a = keep('rail', 'hold_rail', 'R', {}); if (a) { p[1] += bar.lift; (a.arg ||= {}).point = p; a.arg.rise = bar.rise; } }
        // sun and rain without an umbrella
        if (moving && !sitting && style !== 'call' && style !== 'screen') { if (c.wet) keep('sky', 'rain_shield', 'R'); else if (c.vis) keep('sky', 'visor', 'R'); }

        // something happened in the street (npc/street-reacts.js): what the hands are holding they go on holding
        const does = c.re?.pose; if (does && !sitting && !moving) {
          const one = !(free.L && free.R), side = one ? pick() : 'R', arg = { one: one && !!side, none: one && !side };
          if (does === 'duck') keep('react', 'cover_head', one ? side : 'both', { side: side || 'R', arg });
          else if (does === 'squat') keep('react', 'by_fallen', one ? side : 'both', { side: side || 'R', arg });
          else if (does === 'puff') keep('react', 'lean_knees', one ? side : 'both', { side: side || 'R', arg });
          else if (does === 'part') keep('react', 'calm_down', one ? side : 'both', { side: side || 'R', arg });
          else if (does === 'film' && side) keep('react', 'photo', one ? side : 'both', { side, arg, seconds: Infinity });
          else if (does === 'call' && side) keep('react', 'call', side);
        }
        const snow=c.st?.packSnow;
        if(snow&&!does&&!moving&&!sitting&&(free.L||free.R)){
          const one=!(free.L&&free.R),side=pick();
          keep('snow','pack_snow',one?side:'both',{side,arg:{
            one,height:snow.height*k,distance:snow.distance*k
          }});
        }
        // short ones, once each time npc.js asks
        // A greeting can last longer than the arm swing. Give it one free
        // hand, or acknowledge it with a nod when both hands are occupied.
        const greetingWave = c.wv > 0 || !!c.circle?.wave;
        if (greetingWave && !waving) {
          if (free.L || free.R) wave = once(c.circle?.wave ? 'wave_small' : 'wave');
          else once('nod', 0);
        }
        waving = greetingWave;
        if (wave && !free[wave.side]) wave.ending = true;
        if (wave?.ending && !wave.k) wave = null;
        if (wave) free[wave.side] = false;
        // Follow the shared greeting clock, including when a close model
        // appears halfway through a reply. A bag or cane keeps its hand.
        const greet = c.grT > 0 && !!c.grW;
        if (greet && c.grBow > 0 && c.grBow < 1) {
          const clear = free.L && free.R;
          const bow = keep('hello', clear ? 'bow' : 'nod', clear ? 'both' : null,
            { seconds: 0, weight: +c.npc?.age < 13 ? .35 : .6 });
          bow.t = c.grBow * (clear ? 1.9 : .6) - dt;
        }
        // nodAt may be in the future. Both guests and residents supply the current weight.
        const nod = c.nodWeight > .05;
        if (c.circle?.nod && c.circle.nod === c.nodWeight) {
          // Use the first peak of the close-up nod (.24 radians) with the
          // crowd's .156 radian envelope. A second nod can run into the reply.
          const head = keep('listen', 'nod', null, { seconds: 0, weight: .65 * c.nodWeight });
          if (head) head.t = .325 - dt;
        } else if (nod && !nodded) once('nod', 0);
        nodded = nod;
        const laugh = c.lauW > .05; if (laugh && !laughed) once('laugh', 1); laughed = laugh;
        const speech = kept.get('say');
        if (line && !moving && !wave && !greet && !laugh && (speech ? free[speech.side] : free.L || free.R)) keep('say', 'talk_hand', 'R');
        const g = c.gesture || 'none'; if (g !== cue && g !== 'none' && !moving && !sitting) once(g, HANDS[g] ?? 1); cue = g;
      }
      for (const [key, a] of kept) if (!now.has(key)) { release(a); kept.delete(key); }
      return habits;
    },
  };
  return habits;
}
