// 15150451 lists origin and destination departures separately. A service
// leaving the far end must not change the first or last departure here.
import { minutes } from './lib.mjs';

const time = /^(?:[01]\d|2\d):[0-5]\d$/;
const classes = new Map([['매일','daily'],['평일','wd'],['토요일','sat'],['일요일','sun'],['공휴일','sun']]);

export function dailyWindow(first,last,count) {
  if (!time.test(first) || !time.test(last) || !/^[1-9]\d{0,2}$/.test(count)) return;
  const n = Number(count);
  if (n>600 || (n===1)!==(first===last)) return;
  const start = minutes(first);
  let end = minutes(last);
  // Overnight clocks may use the following service day or an extended hour.
  if (end<start && end<360 && start>=1080) {
    end+=1440;
    last = String(Math.floor(end/60))+last.slice(-3);
  }
  if (end-start<n-1 || end-start>=1440) return;
  return [first,last,n];
}

// Refuse an invalid or conflicting exception rather than accidentally
// applying the ordinary timetable to that service day.
export function dailyRows(rows) {
  const index = new Map();
  for (const row of rows) {
    const id = row['노선 아이디'], field = classes.get(row['요일']);
    if (!id || !/^\d+$/.test(id)) continue;
    if (!index.has(id)) index.set(id,{});
    const d = index.get(id);
    if (!field) { d.blocked = true; continue; }
    const value = dailyWindow(row['기점첫차출발시각'],row['기점막차출발시각'],row['일일운행횟수']);
    if (!value || (d[field] && String(d[field])!==String(value))) d.blocked = true;
    else d[field] = value;
  }
  const result = new Map();
  for (const [id,d] of index) {
    if (!d.daily || d.blocked) continue;
    // Existing weekday/weekend columns summarize both ends of a route.
    // Do not silently reuse a conflicting range as an origin departure.
    result.set(id,d);
  }
  return result;
}

export function attachDaily(rows,days) {
  const seen = new Set();
  return rows.map(row=>{
    const [id] = row;
    if (row.length<10 || row.length>11 || seen.has(id)) throw Error('Unexpected route '+id);
    seen.add(id);
    const current = row.slice(0,10);
    const d = days.get(id);
    if (!d) return current;
    for (const [i,field] of ['wd','sat','sun'].entries()) {
      if ((d[field]?.join(' ') ?? '')!==current[7+i]) return current;
    }
    return [...current,d.daily.join(' ')];
  });
}

// The game uses Saturday when a Sunday override is absent. Explicitly
// restore the daily Sunday value if only Saturday differs.
export function serviceDays({daily,wd,sat,sun}) {
  if (!daily) return {wd,sat,sun};
  const weekdays = wd ?? daily, saturday = sat ?? daily, holiday = sun ?? daily;
  const out = {wd:weekdays};
  if (String(saturday)!==String(weekdays)) out.sat = saturday;
  if (String(holiday)!==String(saturday)) out.sun = holiday;
  return out;
}
