// Keep both JSON parsing and route search away from the renderer.
import { createTransitRouter } from '../journey/transit-router.js';
import { loadBusReal, loadSubwayReal, seoulDayTag } from '../journey/seoul-transit-core.js';
import { createCommutePlanner } from './commute-planner.js';

const url = name => new URL('../data/' + name + '.json', import.meta.url).href;
const ready = Promise.all([
  fetch(url('subway-stations')).then(r => r.ok ? r.json() : null).catch(() => null),
  loadBusReal(url('seoul-bus-real')), loadSubwayReal(url('seoul-subway-real')),
]).then(([net, bus, timetable]) => {
  const rail = net && createTransitRouter(net, null, timetable);
  return createCommutePlanner(rail, bus, timetable);
}).catch(() => null);

self.onmessage = async ({ data }) => {
  const plan = await ready;
  const day = seoulDayTag(new Date(data.date - (data.minute < 180 ? 86400000 : 0)));
  self.postMessage(plan?.({ ...data, day }) || null);
};
