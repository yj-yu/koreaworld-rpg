// The sound of the countryside outside Seoul: frogs over flooded paddies, cicadas and crickets, cuckoos, owls and pheasants in the hills, skylarks over barley, geese in
// winter, cocks before dawn, dogs at night, cattle, the chime of the village loudspeaker, tillers, combines and grass cutters, temple bells and bamboo in the wind.
//   calendar.js  season, hour and weather     places.js  where in the world     schedule.js  what may be heard now, as data     hearing.js  levels and distance
//   voices.js    the table of the voices      synth/     how each is drawn      bank.js      their buffers                      mixer.js    who sounds
// No files: buffers are drawn on the spot, at most 2 ms in one look (twice a second), 1.1 MB in all, 6 sources at most, 3 on weak devices.
// It goes through public/sfx (port()): the same context, master volume, switch and shocks as every other sound. Before that is on and running nothing is made.
// Played already by public/sfx and therefore not here: sparrows, magpies, small birds of spring, one cicada that buzzes without a pause as the robust cicada does, field crickets, streams, the shore, rain, wind in the open, tractors.
import { monthOf } from '../birds/calendar.js';
import { koreanTime } from '../index.js';
import { sunAt } from '../animals/calendar.js';
import { moment } from '../../nature/tidal-flats.js';
import { createBank } from './bank.js';
import { createMixer } from './mixer.js';
import { createPlaces } from './places.js';
import { schedule } from './schedule.js';

const { max, min } = Math;
const HIGH = 1500; // metres, as in street.js

/** The weather of public/app-ext/weather.js in the numbers of calendar.js */
export function weatherOf(W) {
  const L = W?.liveData || {};
  const raining = W?.mode === 'rain';
  return {
    rain: raining ? min(1, .3 + (Number.isFinite(L.precipMm) ? L.precipMm : 3) / 10) : 0,
    wet: raining ? max(.5, W.wetCover || 0) : W?.wetCover || 0,
    humid: Number.isFinite(L.rhLive) ? L.rhLive / 100 : null,
    tempC: Number.isFinite(L.tempC) ? L.tempC : null,
    wind: Number.isFinite(L.windSpeedMs) ? L.windSpeedMs : 2.5,
  };
}

/** What the rest of the game is playing from the same places */
export function playedElsewhere(game, street) {
  const skip = new Set();
  if (game.farmVehicles?.shown?.[2] > 0) skip.add('tiller'); // a tractor on the move near by
  if (street?.room?.alley > .3) skip.add('dog');
  return skip;
}

export function createCountrySound(env, scene, { doc = globalThis.document, rnd } = {}) {
  const places = createPlaces(env, scene);
  const stats = { heard: 0, sounding: 0, bytes: 0, ms: 0 };
  let ctx = null;
  let bank = null;
  let mixer = null;

  function quiet() {
    mixer?.dispose();
    bank?.clear();
    ctx = bank = mixer = null;
    stats.heard = stats.sounding = stats.bytes = 0;
  }

  /** The way out of public/sfx while its switch is on, the page is seen and the player has unlocked sound, or null */
  function way() {
    const sfx = globalThis.__koopSfx;
    if (!sfx?.on || !globalThis.__koopAC || doc?.hidden) return null;
    const port = sfx.port?.();
    return port?.ctx.state === 'running' ? port : null;
  }

  const onHide = () => { if (doc.hidden) quiet(); };
  doc?.addEventListener?.('visibilitychange', onHide);

  return {
    stats,
    places,
    get mixer() { return mixer; },
    /** Every 500 ms. x, z: the player */
    tick(x, z) {
      const game = globalThis.__game;
      const st = game?.st;
      const port = way();
      if (!port || !st || st.metro || st.space) return void (mixer && quiet());
      if (port.ctx !== ctx) {
        quiet();
        ctx = port.ctx;
        bank = createBank({ ctx, sample: port.sample });
        mixer = createMixer({ ...port, bank, rnd });
      }
      const ms = moment(game);
      const { day, hour } = koreanTime(ms);
      const y = (st.mode === 'drive' ? st.car?.pos?.y : st.pos?.y) ?? env.H(x, z);
      const high = y - env.H(x, z);
      if (high > HIGH) return void quiet();
      const e = game.camera?.matrixWorld?.elements;
      const ear = { x, y: y + 1.6, z, right: e ? [e[0], e[2]] : [1, 0] };
      const { street } = globalThis.__koopSfx;
      const now = { day, hour, month: monthOf(ms), sun: sunAt(x, z, day, ms), ...weatherOf(game.weather) };
      places.look(x, z, day, performance.now() / 1000);
      const list = schedule(places.found, now, ear, playedElsewhere(game, street));
      mixer.play(list, ear, { low: !!env.low, inside: street?.inside ? 1 : 0, soft: st.mode === 'fly' ? .5 : 1 });
      stats.heard = list.length;
      stats.sounding = mixer.sounding;
      stats.bytes = bank.stats.bytes;
      stats.ms = bank.stats.ms;
    },
    dispose() {
      doc?.removeEventListener?.('visibilitychange', onHide);
      quiet();
      places.forget();
    },
  };
}
