// The things to do at the grounds outside Seoul, each from its prompt to its end on the baked places, with the real kit: it starts on foot only, shows itself, answers keys and
// buttons, can be left at any time by E, Escape, a jump on the map or a car, and leaves nothing behind.
import assert from 'node:assert/strict';
import { createGame, rowsOf } from './lib/uses-game.mjs';
import { decodePitch } from '../public/grounds/pitches/format.js';
import { decode as decodeGolf } from '../public/grounds/golf/format.js';
import { decodePlayground } from '../public/grounds/playgrounds/format.js';
import { decodeThing as decodePoint } from '../public/grounds/points/format.js';
import { decodeThing as decodeStanding } from '../public/grounds/standing/format.js';
import { createLife } from '../public/uses/life.js';
import { world } from '../public/uses/school/course-map.js';
import { hoopsOf } from '../public/uses/ball/hoops.js';
import { needed, placeFrom } from '../public/uses/ball/hoop-rules.js';
import { scopeOf } from '../public/uses/rest/scope.js';
import { slidesOf } from '../public/uses/play/slide.js';
import { store as playgrounds } from '../public/grounds/playgrounds/real.js';
import * as playTheme from '../public/grounds/playgrounds/theme.js';
import { sculpt } from '../public/nature/kit.js';
import { placeAt } from '../public/uses/run/lap-rules.js';

const first = (group, decode, good) => {
  for (const { row, x, z } of rowsOf(group)) {
    const s = decode(row, x, z);
    if (Math.hypot(x, z) > 14000 && good(s)) return s;
  }
  throw new Error('no such place in ' + group);
};

/** Goes to a place and answers the prompt with this icon */
async function arrive(x, z, icon, options) {
  const game = createGame({ high: () => 40, ...options });
  game.walk(x, z);
  const life = createLife(game.scene, game.env);
  const find = () => game.prompts().find(p => p.icon === icon);
  await game.settle(find);
  return { game, life, K: life.K, find };
}

/** Whatever it was: over, on the feet, on the ground, nothing left on the screen or in the scene */
function clean({ game, K }, what, away = false) {
  assert.equal(K.act, null, what + ' is over');
  assert.ok(!game.st.seat, what + ' lets the player go');
  assert.ok(!game.st.airView, what + ' gives the eyes back');
  assert.equal(game.meshes(), 0, what + ' takes its mesh away');
  assert.equal(game.line(), '');
  assert.equal(game.buttons().length, 0);
  // a car and the subway have a place of their own for the player
  assert.ok(away || Math.abs(game.st.pos.y - game.heightAt(game.st.pos.x, game.st.pos.z)) < .2 || what === 'scope' || what === 'range', what + ' ends on the ground');
}

/** The four ways out, and that it does not begin in a car */
async function waysOut(S, what, start) {
  const { game, K } = S;
  for (const out of ['E', 'Escape', 'jump', 'car', 'subway']) {
    if (out !== 'E') await start();
    assert.ok(K.act, `${what} has begun`);
    assert.ok(game.meshes() || ['bench', 'scope', 'slide'].includes(what), what + ' is to be seen');
    game.run(.4);
    if (out === 'E') {
      const [p, ...more] = game.prompts();
      assert.equal(more.length, 0, 'only the way out while something is done');
      p.run();
    }
    if (out === 'Escape') game.key('Escape');
    if (out === 'jump') {
      game.walk(game.st.pos.x + 500, game.st.pos.z);
      game.frame();
      assert.ok(Math.abs(game.st.pos.x - S.home[0]) > 300, 'nobody is pulled back');
    }
    if (out === 'car') {
      game.st.mode = 'drive';
      game.frame();
      assert.equal(game.prompts().length, 0, 'nothing begins in a car');
      game.st.mode = 'walk';
    }
    if (out === 'subway') {
      game.st.metro = {};
      game.frame();
      game.st.metro = null;
    }
    clean(S, what, out === 'car' || out === 'subway');
    game.walk(...S.home);
    await game.settle(S.find);
  }
}

const throwIt = (game, power, fill = 1.15) => {
  game.run(.1);
  game.keys.add('Space');
  game.run(power * fill, null, 1 / 240);
  game.keys.delete('Space');
  game.frame(1 / 240);
};

// ---- basketball: the meter with its line leads to a basket, and three of them to a row
{
  const pitch = first('pitches', decodePitch, p => p.kind === 'basketball' && p.courtLong > 25);
  const hoop = hoopsOf({ pitch })[0];
  const home = [hoop.ring[0] + hoop.out[0] * 4.3, hoop.ring[1] + hoop.out[1] * 4.3];
  const S = Object.assign(await arrive(...home, '🏀'), { home });
  const { game, K } = S;
  const begin = async () => game.press(S.find());
  await begin();
  assert.match(game.line(), /^$|자유투/);
  game.frame();
  assert.match(game.line(), /자유투 라인/, 'the free throw line is known: ' + game.line());
  for (let i = 0; i < 3; i++) {
    throwIt(game, needed(placeFrom(hoop, ...home).far) - .004, 1.5);
    game.run(6, () => !/누르|들어갔/.test(game.line()) || K.kept.hoops !== i + 1);
    assert.equal(K.kept.hoops, i + 1, 'basket ' + (i + 1) + ': ' + game.line());
    game.run(4);
  }
  assert.match(game.line(), /3개 연속/);
  throwIt(game, .1, 1.5);
  game.run(6);
  assert.match(game.line(), /짧았/);
  await waysOut(S, 'hoops', begin);
  assert.ok(game.said.some(s => /3번 넣었습니다/.test(s)) && game.did.some(d => d.icon === '🏀'));
  assert.equal(__god.s.visit.uses.hoops, 3, 'kept with the save of the game');
  // the button on the screen does what the space bar does
  await begin();
  game.run(.1);
  const [hold] = game.buttons();
  hold.fire('pointerdown');
  game.run(.3);
  assert.ok(document.body.children.some(e => e.className === 'uses-meter'));
  hold.fire('pointerup');
  game.frame();
  assert.ok(!document.body.children.some(e => e.className === 'uses-meter'), 'the ball is thrown when the finger lets go');
  S.life.dispose();
  clean(S, 'hoops');
  assert.equal((globalThis.__keyClaims || new Set()).size, 0, 'no key is kept');
}

// ---- penalty
{
  const pitch = first('pitches', decodePitch, p => p.kind === 'soccer' && p.lineLong > 90);
  const home = world(pitch, pitch.lineLong / 2 - 11, 0);
  const S = Object.assign(await arrive(...home, '⚽'), { home });
  const { game, K } = S;
  const begin = async () => game.press(S.find());
  await begin();
  throwIt(game, .4);
  game.run(3, () => !/골!/.test(game.line()));
  assert.match(game.line(), /골! 시속/);
  game.run(3);
  // a board in the goal stops the same ball
  game.key('KeyQ');
  throwIt(game, .4);
  game.run(3, () => !/막혔/.test(game.line()));
  assert.match(game.line(), /막혔/);
  game.run(3);
  game.st.camYaw += .8;
  throwIt(game, .5);
  game.run(3, () => !/벗어났/.test(game.line()));
  assert.match(game.line(), /골대 옆으로 [\d.]+m/);
  await waysOut(S, 'penalty', begin);
  S.life.dispose();
}

// ---- one lap: a runner at 6 m/s along the lane
{
  const pitch = first('pitches', decodePitch, p => p.kind === 'track' && p.lap === 400);
  const home = world(pitch, pitch.straight / 2 - 2, pitch.radius + 1.22 * 2.5);
  const S = Object.assign(await arrive(...home, '🏃'), { home });
  const { game, K } = S;
  assert.match(S.find().label, /^3번 레인에서 한 바퀴 (399|400|401)m/);
  await game.press(S.find());
  game.run(1);
  game.st.pos.x += 2;
  game.frame();
  assert.match(game.line(), /출발 신호 전에/);
  await game.press(game.prompts()[0]);
  clean(S, 'lap');
  game.walk(...home);
  await game.settle(S.find);
  await game.press(S.find());
  game.run(4.6);
  const from = [game.st.pos.x, game.st.pos.z];
  let d = 0;
  const start = 2 * Math.PI * (1.22 * 2 - .1);
  game.run(90, () => {
    d += 6 / 60;
    game.walk(...world(pitch, ...placeAt(pitch, 3, start + d).at));
    return !!K.act;
  });
  assert.ok(Math.hypot(game.st.pos.x - from[0], game.st.pos.z - from[1]) > 3, 'the start lies on in the outer lanes');
  const told = game.said.find(s => /한 바퀴/.test(s));
  assert.ok(told, game.said.join('|'));
  const t = Object.values(K.kept).find(v => v > 60 && v < 70);
  assert.ok(Math.abs(t - pitch.lap / 6) < .4, 'the time of a lap: ' + t);
  clean(S, 'lap');
  S.life.dispose();
}

// ---- putting: played on until it falls
{
  const green = first('golf', decodeGolf, s => s.kind === 'green' && s.r > 11 && Math.hypot(...s.pin) > .5);
  const l = Math.hypot(...green.pin) || 1;
  const home = [green.x + green.pin[0] - green.pin[0] / l * 5, green.z + green.pin[1] - green.pin[1] / l * 5];
  const S = Object.assign(await arrive(...home, '⛳', { high: (x, z) => 40 + .01 * (x - home[0]) }), { home });
  const { game, K } = S;
  const begin = async () => game.press(S.find());
  await begin();
  game.frame();
  assert.match(game.line(), /홀까지 5\.0m/);
  await waysOut(S, 'putt', begin);
  await begin();
  let strokes = 0;
  while (K.act && strokes++ < 12) {
    // looks at the hole, a little up the slope, and hits it a little too hard
    const m = +/홀까지 ([\d.]+)m/.exec(game.line() || '홀까지 5.0m')[1];
    throwIt(game, Math.min(1, Math.sqrt((m + .25) * 1.22) / 6.5), 1.5);
    game.run(16, () => !!K.act && !(game.buttons().length && document.body.children.some(e => e.className === 'uses-meter')));
  }
  assert.ok(game.said.some(s => /넣었습니다/.test(s)), `holed after ${strokes}: ${game.said}`);
  clean(S, 'putt');
  S.life.dispose();
}

// ---- driving range
{
  const bays = first('golf', decodeGolf, s => s.kind === 'bays');
  const home = world(bays, 1, 0);
  const S = Object.assign(await arrive(...home, '🏌️'), { home });
  const { game, K } = S;
  const begin = async () => game.press(S.find());
  await begin();
  assert.equal(game.purse.won, 1e6 - 10000);
  throwIt(game, 1);
  game.run(12, () => !/날아간 거리/.test(game.line()));
  const [, carry] = /날아간 거리 (\d+)m/.exec(game.line());
  assert.ok(carry > 200 && carry < 240, 'a full drive: ' + carry);
  game.run(3);
  game.key('KeyQ');
  game.frame();
  assert.match(game.line(), /7번 아이언, 남은 공 39개/);
  await waysOut(S, 'range', begin);
  assert.equal(game.purse.won, 1e6 - 10000, 'the box of balls is paid once');
  S.life.dispose();
}

// ---- swing: pushed at the turning points it gets high, and its still seat is gone meanwhile
{
  const play = first('playgrounds', decodePlayground, p => p.pieces.some(q => q.name === 'swings'));
  const q = play.pieces.find(p => p.name === 'swings');
  const piece = { yaw: play.yaw + q.q * Math.PI / 2 };
  [piece.x, piece.z] = world(play, q.u, q.v);
  const home = world(piece, -.82, .9);
  const S = Object.assign(await arrive(...home, '🎈'), { home });
  const { game, K } = S;
  const begin = async () => game.press(S.find());
  // the shared mesh leaves the seat out while somebody is on it
  const still = playTheme.sites(null, ...home, 30).find(s => s.kind === 'swings' && Math.hypot(s.x - piece.x, s.z - piece.z) < .1);
  assert.ok(playgrounds.near(...home, 5).length && still);
  const parts = () => {
    const out = { far: sculpt(), near: sculpt(), solid() {} };
    for (const _ of playTheme.build(still, { H: game.heightAt, free: () => true }, out));
    return out.near.done(0, 0).n;
  };
  const both = parts();
  await begin();
  const look = () => (playTheme.sites(null, ...home, 30), still.version);
  assert.ok(look() === 1 && parts() < both - 50);
  let [last, high] = [0, 0];
  game.run(60, () => {
    const d = Math.hypot(game.st.pos.x - world(piece, -.82, 0)[0], game.st.pos.z - world(piece, -.82, 0)[1]);
    game.keys.delete('Space');
    if (d < last && !high) {
      game.keys.add('Space');
      high = 1;
    }
    if (d > last) high = 0;
    last = d;
  });
  await waysOut(S, 'swing', begin);
  assert.ok(look() === 0 && parts() === both, 'and hangs it up again');
  assert.ok(K.kept.swing > 45 && K.kept.swing < 70, 'degrees: ' + K.kept.swing);
  S.life.dispose();
}

// ---- slide
{
  const play = first('playgrounds', decodePlayground, p => p.pieces.some(q => q.name === 'tower'));
  const [slide] = slidesOf(play);
  const home = slide.foot;
  const S = Object.assign(await arrive(...home, '🛝'), { home });
  const { game } = S;
  const begin = async () => game.press(S.find());
  await begin();
  let top = 0;
  game.run(8, () => {
    top = Math.max(top, game.st.pos.y);
    return !!S.K.act;
  });
  assert.ok(top > 40.9, 'from the deck: ' + top);
  assert.ok(Math.hypot(game.st.pos.x - home[0], game.st.pos.z - home[1]) < .1, 'one gets off at its foot');
  clean(S, 'slide');
  await begin();
  await waysOut(S, 'slide', begin);
  S.life.dispose();
}

// ---- bench, sign, telescope
{
  const bench = first('points', decodePoint, s => s.kind === 'bench');
  const home = world(bench, 0, .9);
  const S = Object.assign(await arrive(...home, '🪑'), { home });
  const { game, K } = S;
  const begin = async () => game.press(S.find());
  await begin();
  game.run(50);
  assert.equal(game.did.length, 1, 'rested once');
  assert.ok(Math.abs(game.st.yaw - bench.yaw) < 1e-6, 'looks the way of the bench');
  game.key('KeyQ');
  assert.equal(K.act.body.do, 'cross_leg');
  await waysOut(S, 'bench', begin);
  await begin();
  game.run(1.2);
  game.keys.add('KeyW');
  game.frame();
  game.keys.clear();
  clean(S, 'bench');
  S.life.dispose();
}
{
  const sign = first('points', decodePoint, s => s.kind === 'guide' && s.name && s.arms.length > 1);
  const S = await arrive(sign.x + 1, sign.z, '🪧');
  const { game } = S;
  await game.press(S.find());
  assert.match(game.card().textContent, /번째 팔.*쪽 \d+도/);
  assert.ok(!S.find(), 'read once at a time');
  game.key('Escape');
  assert.ok(!game.card());
  S.life.dispose();
}
{
  const deck = first('standing', decodeStanding, s => s.kind === 'deck' && s.look % 3 > 0);
  const at = scopeOf(deck);
  const S = Object.assign(await arrive(...at.stand, '🔭'), { home: at.stand });
  const { game, K } = S;
  const begin = async () => game.press(S.find());
  await begin();
  game.run(.5);
  assert.equal(game.purse.won, 1e6 - 500);
  assert.equal(game.camera.fov, 11);
  game.key('KeyQ');
  game.frame();
  assert.equal(game.camera.fov, 5);
  game.st.camYaw += 9;
  game.run(1);
  await waysOut(S, 'scope', begin);
  game.purse.won = 499;
  await begin();
  assert.ok(!K.act && /모자랍니다/.test(game.said.at(-1)), 'no coin, no view');
  game.purse.won = 500;
  await begin();
  game.run(121);
  clean(S, 'scope');
  assert.ok(game.said.some(s => /덮개가 닫혔/.test(s)));
  S.life.dispose();
}
console.log('uses-play ok: basketball, penalty, lap, putting, range, swing, slide, bench, sign, telescope');
