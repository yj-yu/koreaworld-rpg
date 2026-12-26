// Domestic flight rows to the small table the game reads at an airport (public/airports/timetable-core.js). Pure.
//   airports: IATA codes. dep[code]: flat [depart min KST, destination index, number, days, ...] in order of departure.
//   The airline is left out and only the digits of the flight number are kept: the game names every flight KO.
export function pack(rows, commit) {
  const airports = [...new Set(rows.flights.flatMap(f => [f[1], f[2]]))].sort(), dep = {};
  for (const [no, from, to, min, , days] of rows.flights) (dep[from] ||= []).push(min, airports.indexOf(to), +/\d+$/.exec(no.replace(/[A-Z]$/, ''))[0], days);
  return {
    src: `MOLIT TAGO domestic flights (data.go.kr 15098526) via iseohyun/transit@${commit.slice(0, 7)}`,
    license: rows.license, release: rows.release, sampled: rows.sampled,
    est: 'Upstream sampled the two dates in sampled. Days 1 (the weekday) is used Monday to Friday and 2 (the Saturday) at weekends.',
    airports, dep,
  };
}

/** Every reason the table is not what the game expects. An empty list means valid. */
export function problems(j, known) {
  const bad = [], say = (ok, what) => { if (!ok) bad.push(what); };
  for (const k of ['src', 'license', 'release', 'est']) say(typeof j[k] === 'string' && j[k], k);
  say(Array.isArray(j.sampled) && j.sampled.length === 2 && j.sampled.every(d => /^\d{4}-\d\d-\d\d$/.test(d)), 'sampled');
  say(Array.isArray(j.airports) && j.airports.every(c => known.includes(c)) && new Set(j.airports).size === j.airports.length, 'airports are game airports');
  for (const [code, a] of Object.entries(j.dep || {})) {
    say(j.airports.includes(code) && a.length > 0 && a.length % 4 === 0, code + ' list');
    for (let i = 0; i < a.length; i += 4) {
      const [min, to, no, days] = a.slice(i, i + 4);
      say(Number.isInteger(min) && min >= 0 && min < 1440 && (i === 0 || min >= a[i - 4]), `${code} ${i / 4} time`);
      say(Number.isInteger(to) && j.airports[to] && j.airports[to] !== code, `${code} ${i / 4} destination`);
      say(Number.isInteger(no) && no > 0 && no < 10000 && [1, 2, 3].includes(days), `${code} ${i / 4} number or days`);
    }
  }
  return bad;
}
