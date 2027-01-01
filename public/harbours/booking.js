import { published } from './published.js';
import { ferryFare } from './fare.js';
import { dayType } from '../lib/shop-hours.js';
import { addDays } from '../lib/game-day.js';

const minute = time => Number(time.slice(0, 2)) * 60 + Number(time.slice(3));

// Find a sailing by the passenger's calendar. The short, shared berth cycle
// controls the physical ramp, independently of the wait skipped on a crossing.
export function nextBoat(line, end, day, hour) {
  const now = Math.floor(hour * 60);
  for (let offset = 0; offset < 2; offset++) {
    const key = offset ? addDays(day, offset) : day, date = new Date(key);
    const first = published(line.id, end, date);
    if (!first) return null;
    const index = first.times.findIndex(t => offset || minute(t) >= now);
    if (index < 0) continue;
    const row = index ? published(line.id, end, date, index) : first;
    const time = row.times[index];
    return { ...row, day: key, time, offset, index, wait: offset * 1440 + minute(time) - now };
  }
  return null;
}

export function quote(line, end, person, day, sailing) {
  const key = sailing?.day ?? day;
  const rest = sailing?.offset ? dayType(Date.parse(key), null) !== 'wd' : dayType() !== 'wd';
  if (!sailing?.fare) return ferryFare(line, end, person, { rest, day: key });
  const rate = { ...line, fare: sailing.fare, back: sailing.fare };
  const result = ferryFare(rate, end, person, { rest, day: key });
  // The published adult tariff includes the operator's own rounding.
  if (!result.who && rest && sailing.restFare && (person?.age == null || person.age >= 19 && person.age < 65)) {
    result.won = sailing.restFare;
  }
  return result;
}

// A ticket remains valid after leaving the quay. Never rewind the clock or
// charge another fare if the passenger missed the advertised departure.
export function elapsed(line, sailing, day, hour) {
  if (!sailing) return line.min;
  const delta = Math.round((Date.parse(sailing.day) - Date.parse(day)) / 86400000);
  return (sailing.minutes ?? line.min) + Math.max(0, delta * 1440 + minute(sailing.time) - Math.floor(hour * 60));
}
