// What a dry field looks like on a day: its plants near the player, and the ground as the terrain shader paints it.
// ESTIMATED: how fast leaves close, the colours of the soils (red clay on the low hills of Muan, Haenam and Gochang, dark stony earth on the highlands), how long
// stalks and trimmings lie about after a harvest.
import { CROPS, FLOWERS, LEAFY, MOUND, STRAW } from './crops.js';
import { northness, stateOf } from './calendar.js';

const clamp = v => Math.max(0, Math.min(1, v));
const step = (a, b, v) => { const t = clamp((v - a) / (b - a)); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t);

export const SOILS = { red: [.235, .112, .056], brown: [.17, .122, .077], dark: [.118, .09, .062] };
const FILM = [.034, .035, .037];
const READY = 12; // days before setting out in which the ridges are drawn and covered
const WAKE = [45, 64]; // day on which garlic and onions start again in the south and in the north
const SPRING = 68; // days until the leaves have closed, unless crops.js says otherwise
const STANDS = 24; // days for which stalks of maize and other trimmings lie on the field

/** Share of its leaves a crop has, 0 to 1 */
export function grown(c, age, set, day, lat) {
  if (!c.winter) return step(...c.grow, age);
  const k = northness(lat);
  const autumn = (c.winter[0] + (c.winter[1] - c.winter[0]) * k) * step(6, 48, age);
  const wake = WAKE[0] + (WAKE[1] - WAKE[0]) * k;
  return set + age < 365 ? autumn : autumn + (1 - autumn) * step(wake, wake + (c.spring || SPRING), day);
}

function tea(c, day, ground) {
  const flush = step(104, 120, day) * (1 - step(142, 172, day));
  const cold = step(330, 362, day) + (1 - step(62, 96, day));
  const plant = mix(mix(c.leaf, c.flush, .8 * flush), c.cold, .6 * clamp(cold));
  return { plant, mean: plant, cover: c.cover, height: c.tall, shape: c.shape, wide: c.wide * c.pitch, pitch: c.pitch, gap: c.gap, ground, ridge: 0, film: 0 };
}

function standing(c, { age, left, set }, day, lat, ground) {
  const g = grown(c, age, set, day, lat);
  let plant = mix(c.young, c.leaf, step(.25, .85, g));
  if (c.ripe) plant = mix(plant, c.ripe, c.fade * step(c.turn, 4, left));
  const bloom = c.flower ? step(c.flower[0], c.flower[0] + 8, day) * (1 - step(c.flower[1] - 8, c.flower[1], day)) * step(.5, .9, g) : 0;
  const open = bloom > .3 && c.bloom > .5; // the little white of potatoes only shows in the colour of the field
  return {
    plant: open ? c.petal : plant, mean: mix(plant, c.petal || plant, bloom * (c.bloom || 0)), cover: c.cover * g, height: c.low + (c.tall - c.low) * g,
    shape: open ? FLOWERS : c.shape, wide: (c.wide || 0) * c.pitch * (.3 + .7 * g), pitch: c.pitch, gap: c.gap, ground, ridge: 1 - .75 * g, film: c.film || 0,
  };
}

/** Ridges of the last crop, weathering through the winter, until new ones are drawn */
function fallow({ bare, last, wait, next }, ground) {
  const ready = 1 - step(READY - 3, READY + 3, wait);
  const c = CROPS[ready > .5 ? next : last];
  const litter = .5 * (1 - step(STANDS * .4, STANDS, bare)) * (1 - ready);
  const pale = mix(ground, ground.map(v => v * 1.22), step(10, 40, bare) * (1 - ready)); // dry crumbs are lighter than fresh earth
  return {
    plant: STRAW, mean: STRAW, cover: litter, height: 0, shape: LEAFY, wide: 0, pitch: c.pitch, gap: c.gap, ground: pale,
    ridge: Math.max(ready, .95 - .4 * step(0, 120, bare)), film: ready * (c.film || 0),
  };
}

/** Plants and ground of a field. t: draw of the field, 0 (first of the neighbourhood) to 1 (last); soil: key of SOILS */
export function dryStand(programme, lat, t, day, soil) {
  const ground = SOILS[soil];
  const now = stateOf(programme, lat, t, day);
  if (!now.crop) return fallow(now, ground);
  const c = CROPS[now.crop];
  return c.set ? standing(c, now, day, lat, ground) : tea(c, day, ground);
}

const UNDER = .57; // share of a ridge and its furrow that the film covers, as the shader draws it

/** The field as the ground shader paints it: mean colour, height of the plants, contrast of the ridges, film in sight, distance of the rows */
export function dryGround(s) {
  const film = s.film * (1 - s.cover);
  return {
    colour: mix(mix(s.ground, FILM, film * UNDER), s.mean, s.cover), tall: Math.min(1, s.height),
    ridge: s.shape === MOUND ? Math.max(s.ridge, .8) : s.ridge, film, pitch: s.pitch,
  };
}
