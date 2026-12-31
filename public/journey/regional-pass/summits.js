// Each series is an ordered sequence of independently playable walks.
// IDs and the stop order within a published ID are part of the save format.
import { extraRoutes as heritage } from './heritage-extra.js';

const prefix = 'heritage-trails-summit-';
const url = new URL('../../data/regional-pass/summits.json', import.meta.url);

function requirePack(ok) {
  if (!ok) throw new Error('Incomplete summit expedition data');
}

function validPair(pair) {
  return Array.isArray(pair) && pair.length === 2 &&
    pair.every(value => typeof value === 'string' && value.trim());
}

export function readExpeditions(data,id) {
  requirePack(data?.version === 1 && validPair(data.theme) && validPair(data.full) &&
    typeof data.source === 'string' && Array.isArray(data.series) && data.series.length >= 15);
  const routes = [], seen = new Set();
  function register(key) {
    requirePack(typeof key === 'string' && /^[a-z]+$/.test(key) && !seen.has(key));
    seen.add(key);
    return prefix + key;
  }
  for (const [series,area,areaEn,stages] of data.series) {
    requirePack(validPair([area,areaEn]) && Array.isArray(stages) && stages.length);
    const through = stages.length > 1 ? register(series) : null;
    const stops = [], districts = [], awards = new Map();
    const common = {area,areaEn,theme:data.theme[0],themeEn:data.theme[1],source:data.source};
    for (const [key,name,en,points] of stages) {
      const stage = register(key);
      requirePack(validPair([name,en]) && Array.isArray(points) && points.length >= (stops.length ? 2 : 3));
      // Each later stage starts at the previous finish, stored just once.
      const start = Math.max(0,stops.length-1);
      for (const point of points) {
        const [ko,label,lat,lon,district] = point;
        requirePack(validPair([ko,label]) && Number.isFinite(lat) && lat>33 && lat<39 &&
          Number.isFinite(lon) && lon>124 && lon<132 &&
          (district === null || /^(q[0-9]+|jj-jeju|jj-seogwipo)$/.test(district)));
        stops.push([ko,label,lat,lon]);
        districts.push(district);
      }
      awards.set(stops.length-1,stage);
      if (!id || id === stage) routes.push({...common,id:stage,name,en,
        stops:stops.slice(start),summitDistricts:districts.slice(start)});
    }
    if (through && (!id || id === through)) {
      routes.push({...common,id:through,name:area+' '+data.full[0],en:areaEn+' '+data.full[1],
        stops,summitDistricts:districts,awards});
    }
  }
  requirePack(seen.size >= 51);
  return routes;
}

export async function expeditions(signal,id) {
  const response = await fetch(url,{signal});
  if (!response.ok || response.status === 206) throw Error('Summit routes unavailable');
  const data = await response.json();
  signal?.throwIfAborted();
  return readExpeditions(data,id);
}

export async function extraRoutes(category,{signal,id}={}) {
  signal?.throwIfAborted();
  if (id) return id.startsWith(prefix) ? expeditions(signal,id) : heritage(category,{signal,id});
  const [walks, mountains] = await Promise.all([heritage(category,{signal}),expeditions(signal)]);
  return walks.concat(mountains);
}
