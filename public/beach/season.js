// When a beach is open. No imports, so local files and tests can read it alone.
//   globalThis.__koopBeach.season: 'summer' or 'winter' shows every beach in that season whatever the date says, null follows the calendar.
export const mode = globalThis.__koopBeach ||= { season: null };
const seoul = now => new Date(+now + 9 * 36e5);
/** Is the day inside the bathing season of a site? open: ['MM-DD', 'MM-DD'] with both days included, none: the beach is never opened for bathing */
export function isOpen(site, now = Date.now()) {
  if (!site?.open) return false;
  if (mode.season) return mode.season === 'summer';
  const day = seoul(now).toISOString().slice(5, 10);
  return day >= site.open[0] && day <= site.open[1];
}
/** Opening and closing hour of a day. late: [first day, last day, closing hour] of the weeks that stay open into the evening */
export function hoursOf(site, now = Date.now()) {
  const [a, b] = site.hours || [9, 18], day = mode.season ? '08-01' : seoul(now).toISOString().slice(5, 10);
  return [a, site.late && day >= site.late[0] && day <= site.late[1] ? site.late[2] : b];
}
/** Are the lifeguards on duty and the parasols up? hour: the clock of the game, 0 to 24 */
export function onDuty(site, hour, now) { const [a, b] = hoursOf(site, now); return isOpen(site, now) && hour >= a && hour < b; }
/** Month 1 to 12 that a beach shows: July or January under the switch */
export const monthNow = (now = Date.now()) => mode.season ? (mode.season === 'summer' ? 7 : 1) : seoul(now).getUTCMonth() + 1;
