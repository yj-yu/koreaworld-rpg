// Opening hours and prices.
export const STAY = 24, OPEN = 10, CLOSE = 22; // seconds between two runs; hours of the day, as on Magic Island
/** Day ticket in won: list price 2026, season B; from 15:00 the afternoon ticket. Children and people from 65 pay less. */
export const fare = (age, hour) => (hour >= 15 ? 29000 : age < 13 || age >= 65 ? 42000 : 52000);
export const opened = h => h >= OPEN && h < CLOSE;
