// Days of the year as numbers, 0 for the first of January
const STARTS = [0, 31, 59, 90, 120, 151, 181, 212, 243, 273, 304, 334];
export const on = (month, date) => STARTS[month - 1] + date - 1;
export const within = (day, from, to) => day >= from && day <= to;
