// Hahoe in Andong: the mask play on its regular days, and the fire play over the river on its dates. Pure.
//   Hahoe Byeolsingut Talnori, regular performance 14:00 to 15:00, free: March to December Tuesday to Sunday, January and February Saturday and
//   Sunday (ktriptips.com/kor/culture/3032920, 16 June 2026; the preservation society plays at its own hall, Hahoe Jongga-gil 3-15). Six of the ten
//   scenes are played: the bride on a man's shoulders, the two beasts, the butcher, the old woman, the monk, the nobleman and the scholar
//   (imaeil.com 2009032106212967331). What happens in them, the masks and the instruments: Encyclopedia of Korean Culture E0060751.
//   Seonyu Julbul: straw ropes of some 230 m from the top of the cliff Buyongdae (70 m) over the river to the pine grove, five of them, with
//   hundreds of paper bags of mulberry charcoal; burning pine bundles fall from the cliff when all call "nakhwaya", oil lamps in egg shells float
//   on the water, scholars sit in a boat (wikitree 1133777; Yonhap 24 June 2023; dh.aks.ac.kr; imaeil.com 2015032405125648670).
//   Dates of 2026 and hours: trvlogue.com/ko/andong-hahoe-fireplay-guide; 10,000 won with the entrance to the village. Later years are not known yet:
//   until then the Saturdays of October are taken (estimate).
//   Estimates: the hall is taken to be the building with a yard at the beginning of that road on the map; the length of the scenes (an hour is told
//   in three and a half minutes), the steps, where exactly the ropes are tied.
export const PLAY = { id: 'play', from: 14, to: 15, on: d => (d.m < 3 ? d.dow === 0 || d.dow === 6 : d.dow !== 1) };
const FIRE_2026 = ['0502', '0523', '0829', '0912', '0926', '1003', '1010', '1017', '1024', '1031'];
const fireDay = d => (d.y === 2026 ? FIRE_2026.includes(d.md) : d.m === 10 && d.dow === 6);
export const FIRES = [{ id: 'fire', from: 18, to: 20, on: d => fireDay(d) && d.m === 10 }, { id: 'fire', from: 19, to: 21, on: d => fireDay(d) && d.m !== 10 }];
export const FIRE_FEE = 10000, ALMS = 1000;

// ---- the play
export const BAR = 1.62, SCENES = [
  ['mudong', 26, '무동마당: 각시가 어깨 위에 올라 한 바퀴 돕니다'], ['juji', 28, '주지마당: 두 주지가 춤추며 나쁜 기운을 쫓습니다'], ['baekjeong', 30, '백정마당: 백정이 도끼를 메고 춤을 춥니다'],
  ['halmi', 32, '할미마당: 할미가 쪽박을 들고 구경꾼에게 갑니다'], ['jung', 32, '파계승마당: 부네의 춤을 중이 엿봅니다'], ['yangban', 38, '양반 선비마당: 서로 잘났다고 뽐냅니다'], ['together', 26, '뒤풀이: 모두 나와 함께 춤춥니다'],
];
export const PLAY_SECONDS = SCENES.reduce((a, s) => a + s[1], 0);
export function sceneAt(t) { let i = 0; while (i < SCENES.length - 1 && t >= SCENES[i][1]) t -= SCENES[i++][1]; return { i, id: SCENES[i][0], t, of: SCENES[i][1], text: SCENES[i][2] }; }
// Semachi, three beats of three to a bar: which of the nine parts is struck by what
export const BEATS = [['janggu', 'buk', 'kkwaenggwari'], [], ['chae'], ['janggu', 'kkwaenggwari'], ['chae'], ['janggu'], ['janggu', 'kkwaenggwari'], ['chae'], ['chae']];
export const SMALL = BAR / 9;
/** a call from the audience: 'good' when it falls on one of the three beats, else 'off'. How far off it was in seconds */
export function call(t) { const beat = BAR / 3, d = Math.abs(((t + beat / 2) % beat) - beat / 2); return { good: d < .16, d }; }

// ---- the fire
export const FIRE_SECONDS = 150, BAGS = 110, ROPES = 5;
/** share of the bags that burn after t seconds: they are lit from the side of the grove */
export const lit = t => Math.max(0, Math.min(1, (t - 4) / 55)) * (t > FIRE_SECONDS - 14 ? Math.max(0, (FIRE_SECONDS - t) / 14) : 1);
/** a rope from a to b that hangs through: point at share u */
export const rope = (a, b, u, sag) => [a[0] + (b[0] - a[0]) * u, a[1] + (b[1] - a[1]) * u - sag * 4 * u * (1 - u), a[2] + (b[2] - a[2]) * u];

// Places in map metres (building outlines and land cover of this repository)
export const YARD = { x: 136446.6, z: 113788.6, r: 6.2 };
export const RIVER = { rope: [135690, 113818], cliff: [135690, 113598], beach: [135735, 113752], water: [135690, 113668], gap: 9 };
