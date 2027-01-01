// When the animals of the zoos outside Seoul are out. Hours and closed days come with every zoo (public/data/country/zoos.json); summer hours are those of
// March to October. ESTIMATED: animals come out half an hour before the gates open, and elephants and giraffes stay in their warm house in winter but for the
// mildest hours of the day, as zoos in Korea describe it.
const EARLY = .5;
const SPRING = 59; // first of March and of November as days of the year
const LATE = 304;
const WARM = new Set(['elephant', 'giraffe']);
const MILD = [11, 15];

export const inSummer = day => day >= SPRING && day < LATE;
export const isWinter = day => day < SPRING || day >= 334;

/** [opens, closes] on a day of the year */
export const hoursOf = (zoo, day) => zoo.hours[inSummer(day) ? 0 : 1];

/** Whether a breed is in its pen at an hour */
export function isOut(zoo, breed, day, hour) {
  const [open, close] = hoursOf(zoo, day);
  if (hour < open - EARLY || hour >= close) return false;
  return !(WARM.has(breed) && isWinter(day)) || (hour >= MILD[0] && hour < MILD[1]);
}

/** Closed on this weekday (0: Sunday). dayMs: env.dayMs of the countryside */
export const isClosed = (zoo, dayMs) => zoo.closed !== null && new Date(dayMs).getUTCDay() === zoo.closed;
