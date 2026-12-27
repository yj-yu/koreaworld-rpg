// Where the domestic flight timetable comes from. One pinned upstream commit, so a rebuild reads the same bytes.
//   Upstream: iseohyun/transit, countries/kr/air/schedules.json (code MIT). Its domestic rows come from
//   the Ministry of Land, Infrastructure and Transport TAGO domestic flight service (data.go.kr 15098526),
//   which data.go.kr publishes without restrictions on use and upstream lists as KOGL Type 1.
export const SOURCE = {
  repo: 'iseohyun/transit',
  commit: '7e18f771f700eee5c8331ecd2150be90a9c7b597',
  path: 'countries/kr/air/schedules.json',
  sha256: 'd9ed28ba174a860c6ca7b12f63dd47475cff5ae38d0358dc1df63bf93ce343de',
  dataset: 'tago-domestic-air',
  home: 'https://www.data.go.kr/data/15098526/openapi.do',
  license: 'KOGL Type 1',
};
export const sourceUrl = () => `https://raw.githubusercontent.com/${SOURCE.repo}/${SOURCE.commit}/${SOURCE.path}`;
export const RAW = `raw/transit/kr-air-schedules-${SOURCE.commit.slice(0, 7)}.json`;
export const ROWS = 'data/transit/domestic-flights.json';
export const BAKED = 'public/data/airports/domestic-flights.json';
// International departures of Incheon and Gimpo from the same file (iiac-schedule, kac-schedule: KOGL Type 1).
export const INTL_ROWS = 'data/transit/international-flights.json';
export const INTL_BAKED = 'public/data/airports/international-flights.json';
