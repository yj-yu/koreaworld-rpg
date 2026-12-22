// Keep both JSON parsing and route search away from the renderer.
import { createTransitRouter } from '../journey/transit-router.js';
import { loadBusReal, loadSubwayReal, seoulDayTag } from '../journey/seoul-transit-core.js';
import { createCommutePlanner } from './commute-planner.js';

// Literal URLs let the build use the same timetable keys as the phone.
const ready = Promise.all([
  fetch(new URL('../data/subway-stations.json', import.meta.url)).then(r => r.ok ? r.json() : null).catch(() => null),
  loadBusReal(new URL('../data/seoul-bus-real.json', import.meta.url)),
  loadSubwayReal(new URL('../data/seoul-subway-real.json', import.meta.url)),
]).then(([net, bus, timetable]) => {
  const rail = net && createTransitRouter(net, null, timetable);
  return createCommutePlanner(rail, bus, timetable);
}).catch(() => null);

self.onmessage = async ({ data }) => {
  const plan = await ready;
  const day = seoulDayTag(new Date(data.date), data.minute);
  self.postMessage(plan?.({ ...data, day }) || null);
};
