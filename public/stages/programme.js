// Regular performances of traditional arts outside Seoul: where, on which days and hours, what is played. Pure.
//   at: middle of the yard in map metres; the audience stands to the south of it. rows: see visit/east/when.js, with the acts of that row (acts/index.js).
//   year: the year of the published dates. In later years the same days of the week are taken over: an ESTIMATE, the board says so.
//   rain: 'off' in the open air (Gyeonggi and Miryang publish that the day may change with the weather), 'hall' where the real stage is inside.
// Sources, read on 29 December 2026:
//   anseong   Saturday and Sunday 14:00, 90 minutes, 4 April to 29 November 2026, adults 12,000 won: Korea Tourism Organization (info.koreacharts.com/tour/293030)
//   yongin    Pungmul Hangarak Monday to Thursday 11:00 and 16:00, else and on holidays 16:00; Samdo Pangut daily 12:00: gusle.kr, 29 June 2026;
//             in winter Monday to Thursday 11:30 and 12:30 instead: reportera.co.kr yongin-korean-folkvillage-winter, December 2026 (which months: ESTIMATED);
//             the same show on 18 February 2026: Yonhap photograph (twig24.com)
//   yangju    2nd Saturday 15:00, April to June, free; pyeongtaek: the dates below, 16:00 (11 April and 31 October 14:00), free: gnews.gg.go.kr, 8 April 2026
//   incheon   10 October 2026 17:00 to 19:00 with its six scenes, guests on Sundays 15:00 to 16:00: incheon.go.kr CU030204/3089359 and /3089356
//   miryang   Saturday 15:00, April to October without July and August, in the yard of Yeongnamnu: imaeil.com 2025051513355425773 (dates of 2025)
//   gangneung Friday and Saturday 19:00 to 20:30, 18 July to 22 August 2026, free: news.mtn.co.kr 2026071609155717248
//   imsil     4 July to 5 September 2026, about 90 minutes: koreatriptips.com 3435639; Saturday 20:00: jjan.kr 20240227580259 (hour of 2024)
//   buyeo     Saturday 14:00, 60 minutes, 7 March to 31 October 2026 (August is left out: mcst.go.kr pSeq=48124, 2025), 2,000 won: popga.co.kr/popup/9695
// ESTIMATED: the exact spot of each yard (free ground of the map beside the named place), how the acts follow each other, how long each takes here
//   (an hour is told in some minutes), who plays on which Saturday in Miryang. Anseong and Buyeo play in a hall; here the show stands before it.
import { yearHolidays } from '../lib/kr-holidays.js';

const holiday = d => yearHolidays(d.y).has(`${d.y}-${d.md.slice(0, 2)}-${d.md.slice(2)}`);
const weekly = (days, from, to, skip = []) => d => days.includes(d.dow) && d.md >= from && d.md <= to && !skip.includes(d.m);
/** the published dates of one year, in other years the given rule */
const dated = (year, dates, rule) => d => (d.y === year ? dates.includes(d.md) : rule(d));
/** hours of winter at the Folk Village, December to February */
export const winter = d => d.m === 12 || d.m < 3;
const weekday = d => d.dow >= 1 && d.dow <= 4 && !holiday(d);
const SAT = 6, SUN = 0, FRI = 5;
const row = (id, from, to, on, acts) => ({ id, from, to, on, acts });
const nth = d => Math.ceil(d.d / 7);

const PYEONGTAEK = ['0418', '0425', '0502', '0509', '0530', '0905', '0912', '0919', '1017', '1024'];
const pyeongtaekLater = d => d.dow === SAT && d.md >= '0411' && d.md <= '1031' && d.m !== 7 && d.m !== 8;

export const STAGES = [
  {
    id: 'anseong', name: '안성 남사당놀이', at: [29392, 59106], year: 2026, fee: 12000, rain: 'hall', band: 'utdari',
    rows: [row('namsadang', 14, 15.5, weekly([SAT, SUN], '0404', '1129'), ['pangut', 'beona', 'salpan', 'eoreum', 'deotboegi', 'together'])],
  },
  {
    id: 'yongin', name: '풍물한가락, 삼도판굿', at: [12752, 34142], year: 0, fee: 0, rain: 'off', band: 'utdari',
    rows: [
      row('hangarak', 11, 11.5, d => weekday(d) && !winter(d), ['pangut', 'janggu', 'sangmo', 'together']),
      row('hangarak-winter', 11.5, 12, d => weekday(d) && winter(d), ['pangut', 'janggu', 'sangmo', 'together']),
      row('samdo', 12, 12.5, d => !weekday(d) || !winter(d), ['janggu', 'pangut', 'sangmo', 'yeoldubal', 'together']),
      row('samdo-winter', 12.5, 13, d => weekday(d) && winter(d), ['janggu', 'pangut', 'sangmo', 'yeoldubal', 'together']),
      row('hangarak-late', 16, 16.5, () => true, ['pangut', 'janggu', 'sangmo', 'together']),
    ],
  },
  {
    id: 'pyeongtaek', name: '평택농악', at: [1725, 69150], year: 2026, fee: 0, rain: 'off', band: 'utdari',
    rows: [
      row('nongak-early', 14, 15, dated(2026, ['0411', '1031'], () => false), ['pangut', 'mudong', 'beona', 'sangmo', 'together']),
      row('nongak', 16, 17, dated(2026, PYEONGTAEK, pyeongtaekLater), ['pangut', 'mudong', 'beona', 'sangmo', 'together']),
    ],
  },
  {
    id: 'yangju', name: '양주별산대놀이', at: [4890, -24290], year: 2026, fee: 0, rain: 'off', band: 'sandae',
    rows: [row('sandae', 15, 17, d => d.dow === SAT && nth(d) === 2 && d.m >= 4 && d.m <= 6, ['sangjwa', 'mokjung', 'nojang', 'yangban', 'halmi', 'together'])],
  },
  {
    id: 'incheon', name: '은율탈춤', at: [-27707, 11851], year: 2026, fee: 0, rain: 'off', band: 'sandae',
    rows: [
      row('guest-mask', 15, 16, dated(2026, ['1004'], () => false), ['yangban', 'halmi', 'together']),
      row('guest-nongak', 15, 16, dated(2026, ['1018'], () => false), ['pangut', 'sangmo', 'together']),
      row('eunyul', 17, 19, dated(2026, ['1010'], d => d.m === 10 && d.dow === SAT && nth(d) === 2), ['lion', 'sangjwa', 'mokjung', 'yangban', 'nojang', 'halmi', 'together']),
    ],
  },
  {
    id: 'miryang', name: '밀양 무형유산 상설공연', at: [156804, 230192], year: 2025, fee: 0, rain: 'off', band: 'baekjung',
    rows: [row('baekjung', 15, 16, weekly([SAT], '0401', '1031', [7, 8]), ['yangbanchum', 'beombu', 'obuk', 'together'])],
  },
  {
    id: 'gangneung', name: '강릉농악, 야간상설공연', at: [167640, -23570], year: 2026, fee: 0, rain: 'off', band: 'utdari',
    rows: [
      row('opening', 19, 20.5, dated(2026, ['0718'], () => false), ['pangut', 'eoreum', 'mudong', 'sangmo', 'together']),
      row('night', 19, 20.5, weekly([FRI, SAT], '0718', '0822'), ['pangut', 'mudong', 'sangmo', 'together']),
    ],
  },
  {
    id: 'imsil', name: '임실필봉농악', at: [15576, 225154], year: 2026, fee: 0, rain: 'off', band: 'pilbong',
    rows: [row('pilbong', 20, 21.5, weekly([SAT], '0704', '0905'), ['pangut', 'janggu', 'sangmo', 'together'])],
  },
  {
    id: 'buyeo', name: '부여군 충남국악단', at: [-6905, 140053], year: 2026, fee: 2000, rain: 'hall', band: 'pilbong',
    rows: [row('gugak', 14, 15, weekly([SAT], '0307', '1031', [8]), ['janggu', 'pangut', 'sangmo', 'together'])],
  },
];
export const stageOf = id => STAGES.find(s => s.id === id);

/** Are the dates taken over from another year? */
export const carried = (stage, year) => stage.year > 0 && year > stage.year;
