import { planReturn } from './island-return.js';

/**
 * Build a deterministic multi-leg return itinerary.
 * Each leg is a normal island-return route; the output is immutable save-safe
 * data and explicitly records the first unavailable leg instead of silently
 * falling back to a different route.
 */
export function planMultiLegReturn({
  routes = [], ports = {}, buses = {}, routeIds = [], now = 0, day = 0,
  finalStop = null, transferMinutes = 20,
} = {}) {
  const legs = [];
  let cursor = Number(now);
  let cursorDay = Number(day);
  let from = null;
  for (let index = 0; index < routeIds.length; index += 1) {
    const routeId = String(routeIds[index]);
    const route = routes.find(item => String(item.id) === routeId);
    if (!route) return {
      status: 'unavailable', reason: 'missing-route', failedLeg: index,
      failedRouteId: routeId, legs,
    };
    if (from && route.from !== from) return {
      status: 'unavailable', reason: 'disconnected-route', failedLeg: index,
      failedRouteId: routeId, expectedFrom: from, actualFrom: route.from, legs,
    };
    const plan = planReturn({
      routes, ports, buses, routeId, now: cursor, day: cursorDay,
      finalStop: index === routeIds.length - 1 ? finalStop : route.to,
    });
    if (!plan?.candidates?.length || (plan.reason === 'next-day-ferry' && !plan.bus)) {
      return {
        status: 'unavailable', reason: plan?.reason || 'no-ferry',
        failedLeg: index, failedRouteId: routeId, legs,
      };
    }
    const leg = {
      index, routeId, from: plan.from, to: plan.to,
      departure: plan.departure, departureDay: plan.departureDay,
      arrival: plan.arrival, arrivalDay: plan.arrivalDay,
      delayMinutes: plan.delayMinutes || 0,
      bus: plan.bus ? { ...plan.bus } : null, reason: plan.reason,
    };
    legs.push(leg);
    from = route.to;
    const busEnd = plan.bus ? plan.bus.at + plan.bus.rideMinutes : plan.arrival;
    cursor = busEnd + Math.max(0, Number(transferMinutes) || 0);
    cursorDay = plan.bus?.day ?? plan.arrivalDay ?? cursorDay;
  }
  if (!legs.length) return { status: 'unavailable', reason: 'empty-itinerary', legs: [] };
  return {
    status: 'ready', routeIds: routeIds.map(String), legs,
    totalLegs: legs.length, firstDeparture: legs[0].departure,
    finalArrival: legs.at(-1).bus ? legs.at(-1).bus.at + legs.at(-1).bus.rideMinutes : legs.at(-1).arrival,
    finalDay: legs.at(-1).bus?.day ?? legs.at(-1).arrivalDay,
  };
}
