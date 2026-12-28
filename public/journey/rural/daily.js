import { isFair, freightKey } from './fair-sites.js';
import { storage } from './packing.js';
import { MARKET_DATA } from '../market-data.js';
import { goods, season } from './products.js';
import { regions, distance, route, source } from './places.js';

const DAY = 86400000;

// The panel host already presents KST calendar fields through local getters.
// Store an ordinal so DST transitions on overseas devices cannot change age.
export function clock(date) {
  const day = Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / DAY;
  return { day, hour: date.getHours(), minute: date.getMinutes(), month: date.getMonth() + 1 };
}
export const iso = day => new Date(day * DAY).toISOString().slice(0, 10);
const monthOf = day => new Date(day * DAY).getUTCMonth() + 1;

function roll(key, day) {
  let value = 2166136261;
  for (const c of key + '/' + day) value = Math.imul(value ^ c.charCodeAt(0), 16777619);
  value = Math.imul(value ^ (value >>> 16), 0x85ebca6b);
  return ((value ^ (value >>> 13)) >>> 0) / 4294967296;
}

// Weather loss is an explicitly hypothetical regional event. A cell lasts
// three days and hits exposed crops harder than stored or indoor production.
export function weather(region, day) {
  const m = monthOf(day);
  const n = roll(region, Math.floor(day / 3));
  if (m >= 7 && m <= 9 && n < .065) return { name: '태풍', loss: .56 };
  if (m >= 6 && m <= 9 && n < .16) return { name: '집중호우', loss: .29 };
  if ((m <= 3 || m >= 11) && n < .08) return { name: '한파', loss: .23 };
  if (m >= 4 && m <= 6 && n < .06) return { name: '가뭄', loss: .25 };
  return { name: '평년 수준', loss: 0 };
}

function production(region, crop, day) {
  const product = goods[crop];
  const level = season(product, monthOf(day));
  const event = weather(region, day);
  const exposure = !level ? .1 : product.sector === 'cattle' ? .25 : 1;
  const variability = .82 + .36 * roll(region + crop, day);
  const planned = Math.round(product.output * (level || .3) * variability);
  const output = Math.round(planned * (1 - exposure * event.loss));
  return { output, event, loss: planned - output, fresh: level > 0 };
}

// Dawn release, unassigned stock from the two previous days and reservations
// for other traders. No catch-up loop even after years away. The actor can
// claim only today's allocation, not the entire regional stock.
export function daily(region, crop, day) {
  const item = goods[crop];
  const today = production(region, crop, day);
  const { fresh, output } = today;
  const life = fresh ? item.life : 7;
  let carry = 0;
  for (let age = 1; age <= Math.min(life, 2); age++) {
    const prev = production(region, crop, day - age);
    if (prev.fresh === fresh) carry += Math.floor(prev.output * .36 ** age);
  }
  const demand = .85 + roll(regions[region].buyer + crop, day) * .3;
  const pressure = demand / (.6 + .4 * (output + carry) / item.output);
  const price = Math.round(item.base * Math.min(1.65, Math.max(.7, pressure)) / 10) * 10;
  const stock = carry + output;
  const allocation = Math.min(output, Math.ceil(stock * .37), 12);
  return { ...today, price, carry, stock, allocation, life, name: fresh ? item.name : item.reserve };
}

export function marketHours(stop, day, hour) {
  if (!stop.digits) return { open: true };
  const [start, end] = MARKET_DATA.hours;
  const marketDay = d => stop.digits.includes(new Date(d * DAY).getUTCDate() % 10);
  const open = marketDay(day) && hour >= start && hour < end;
  let next = day + Number(hour >= end);
  // February may skip several dates. Never assume the next market is +5.
  while (next < day + 14 && !marketDay(next)) next++;
  return { open, next, start, end };
}

// A producer owns the goods. The player receives only a transport fee plus
// commission in cooperative points. No player-entered amount is ever paid.
export function invoice(lot, day, state) {
  return estimate(lot, day, state, daily(lot.region, lot.crop, lot.day), route(lot.region, lot.channel));
}

// Comparison only. A transaction always calls invoice with a validated lot
// and derives all inputs again, even if the preview is still visible.
export function estimate(lot, day, state, atPickup, stops, atSale) {
  const { region, crop, quantity, channel, centre } = lot;
  let previous = source(region, centre), metres = 0;
  for (const stop of stops) {
    metres += distance(previous, stop);
    previous = stop;
  }
  const { quality, rate: conversion, ready, due } = storage(lot, atPickup.life, day);
  const market = day === lot.day ? atPickup : atSale ?? daily(region, crop, day);
  // Keep the original lot type through a seasonal change.
  const reference = market.fresh === atPickup.fresh ? market.price : atPickup.price;
  const rate = isFair(channel) ? 1.22 : 1;
  const unit = Math.round(reference * rate * conversion * quality / 10) * 10;
  const sale = unit * quantity;
  const harvest = lot.harvest ? 2 * quantity : 0;
  // Splitting a single load across many transactions must not multiply
  // the fixed distance allowance. The day refers to settlement, not pickup.
  const repeated = !!(state?.day === day && state.paidRoutes?.includes(freightKey(region, channel)));
  const commission = Math.floor(sale / 1000);
  const freight = repeated ? 0 : Math.floor(sale / 1000 + metres / 3000) - commission;
  const points = harvest + commission + freight;
  return { sale, points, unit, metres, ready, due, quality, harvest, commission, freight, repeated };
}
