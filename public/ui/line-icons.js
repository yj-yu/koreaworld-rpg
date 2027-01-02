// 놀이 카드의 그림: 게임의 다른 단추와 같은 24칸 흰 선 (ui/exploration.js의 draw와 같은 방식). 접힌 단추(ui/messages.js)와 카드 안의 글이 함께 쓴다.
// Pictures of the play cards: the game's own 24-unit white line drawings, for the folded button and for the words inside a card.
//
//   lineIcons(box)   글 앞뒤의 그림 글자를 선 그림으로 바꾼다. box.innerHTML을 채운 바로 뒤에 부른다.
// The source text keeps its emoji because it is part of the en.json key. i18n.js reads it back from data-e, so a card can change language as it stands.
export const DRAW = {
  info: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 11v5M12 8h.01',
  skip: 'M20 6a3.5 2 0 1 1-7 0 3.5 2 0 1 1 7 0M13 8Q10 8 9 13 7 9 4 15M2 19q2.5-2 5 0t5 0 5 0 5 0',
  cat: 'M4 14V4l4 3.5q4-1.5 8 0L20 4v10q0 7-8 7t-8-7ZM9 13h.01M15 13h.01M10.5 16.5l1.5 1 1.5-1',
  errand: 'M12 2 3 7v10l9 5 9-5V7ZM3 7l9 5 9-5M12 12v10',
  jegi: 'M9 18h6v3H9ZM12 18V11M9.5 18 5 5q5 1 7 6 2-5 7-6l-4.5 13',
  yut: 'M4 3h3v18H4ZM10.5 3h3v18h-3ZM17 3h3v18h-3ZM4 8l3 2M10.5 13l3 2M17 8l3 2',
  kite: 'M12 2 5 10l7 8 7-8ZM12 2v16M5 10h14M12 18q3 2 0 4',
  fish: 'M3 12q6-8 13-1l5-4v10l-5-4Q9 20 3 12ZM7.5 11h.01',
  busk: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M20 16a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
  picnic: 'M3 10h18l-2 11H5ZM6 10a6 6 0 0 1 12 0M9 14v4M15 14v4',
  snow: 'M15.5 7a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M17.5 16a5.5 5.5 0 1 1-11 0 5.5 5.5 0 1 1 11 0M12 14h.01M12 18h.01M7 13 3 10M17 13l4-3',
  fire: 'M12 9V3M12 21v-6M9 12H3M21 12h-6M9.9 9.9 5.6 5.6M18.4 18.4l-4.3-4.3M9.9 14.1l-4.3 4.3M18.4 5.6l-4.3 4.3',
  stone: 'M15 5.5a3 2 0 1 1-6 0 3 2 0 1 1 6 0M17 11a5 2.6 0 1 1-10 0 5 2.6 0 1 1 10 0M20 18a8 3.3 0 1 1-16 0 8 3.3 0 1 1 16 0',
  puddle: 'M12 2Q8 7 8 10a4 4 0 0 0 8 0q0-3-4-8ZM20 18.5a8 2.8 0 1 1-16 0 8 2.8 0 1 1 16 0',
  bubble: 'M15 10a6 6 0 1 1-12 0 6 6 0 1 1 12 0M21 18a3 3 0 1 1-6 0 3 3 0 1 1 6 0M19 5h.01M6.5 9q.5-2 2.5-2.5',
  plane: 'M21 3 3 10l6 3 2 7 3-5 4 3ZM21 3 9 13l5 2',
  top: 'M12 2v4M5 6h14q1 8-7 15Q4 14 5 6ZM5.5 11h13',
  pinwheel: 'M12 10V3l5 3.5ZM12 10h7l-3.5 5ZM12 10v7l-5-3.5ZM12 10H5l3.5-5ZM12 17v5',
  tuho: 'M8 10h8l-1 3q3 3 1 8H8q-2-5 1-8ZM12 10V2M9.5 10 7 3M14.5 10 17 3',
  meteor: 'M8 11l1.4 3 3.2.4-2.4 2.2.7 3.3L8 18.3 5.1 19.9l.7-3.3-2.4-2.2 3.2-.4ZM12.5 10.5 21 3M15.5 14 21 9.5M10 7l4.5-4',
  bell: 'M6 17v-7a6 6 0 0 1 12 0v7l2 2H4ZM10 22h4M12 4V2',
  boat: 'M2 14h20l-4 6H6ZM6 14l6-10 6 10M12 4v10',
  echo: 'M2 19 9 6l4 7 2-3 7 9Z',
  rod: 'M3 21 19 3M19 3q3 6 1 13M20 16a2 2 0 1 1-4 0M6 17.5l2.5 2.5',
  bite: 'M4 9q6-7 12-1l4-3v8l-4-3q-6 6-12-1ZM8 8.5h.01M3 19q2.5-2 5 0t5 0 5 0',
  hook: 'M15 3v11a5 5 0 0 1-10 0v-2l3 3M17 3a2 2 0 1 1-4 0 2 2 0 1 1 4 0',
  splash: 'M12 3Q8 8 8 11a4 4 0 0 0 8 0q0-3-4-8ZM4 9v3M20 9v3M3 20q3-3 6 0t6 0 6 0',
  pin: 'M12 21s7-6.2 7-11.5A7 7 0 0 0 5 9.5C5 14.8 12 21 12 21ZM14.5 9.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
  hand: 'M8 12V5.5a1.5 1.5 0 0 1 3 0V11M11 10V4a1.5 1.5 0 0 1 3 0v7M14 11V5.5a1.5 1.5 0 0 1 3 0V15q0 7-6 7-4 0-5.5-4L4 13.5q1.5-1.5 4 1.5',
  go: 'M3 12h17M14 6l6 6-6 6',
  glass: 'M6 3h12M6 21h12M7 3q0 6 5 9 5-3 5-9M7 21q0-6 5-9 5 3 5 9',
  cheer: 'M12 2Q13 11 22 12 13 13 12 22 11 13 2 12 11 11 12 2Z',
  wind: 'M2 9h11a3 3 0 1 0-3-3M2 13h16a3 3 0 1 1-3 3M2 17h7a2.5 2.5 0 1 1-2.5 2.5',
  rope: 'M3 21q5-1 4-6t4-6 4-3 6-3M15 13l6-6M21 12V7h-5',
  rain: 'M7 14a4 4 0 0 1 0-8 5.5 5.5 0 0 1 10.5 1.5A3.5 3.5 0 0 1 17 14ZM8 17l-1 4M12.5 17l-1 4M17 17l-1 4',
  mute: 'M3 9v6h4l5 4V5L7 9ZM16 9l6 6M22 9l-6 6',
  clap: 'M7 21q-4-3-3-8l2-6q2-1 2 1l-.5 4L14 6q2-1 2 1l-3 4 4-2q2 0 1 2l-5 7q-3 4-6 3ZM17 2v2.5M21 4l-2 1.5M22 9h-2.5',
  flame: 'M12 2q0 4 3.5 7.5T18 16q-1 5-6 5t-6-5q-.5-3 2-6 .5 2 2 3Q9 7 12 2Z',
  flake: 'M12 2v20M3.5 7l17 10M20.5 7l-17 10M9 3.5l3 2.5 3-2.5M9 20.5l3-2.5 3 2.5',
  note: 'M6 3h12v18H6ZM9 8h6M9 12h6M9 16h3',
  arrow: 'M4 20 20 4M14 4h6v6M4 20v-4M4 20h4M7 17v-4M7 17h4',
  aim: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M16.5 12a4.5 4.5 0 1 1-9 0 4.5 4.5 0 1 1 9 0M12 12h.01',
  stars: 'M9 5q.5 5 5 5.5-4.5.5-5 5.5-.5-5-5-5.5Q8.5 10 9 5ZM18 3v4M16 5h4M18 16v4M16 18h4M6 20h.01M20 11h.01',
  wave: 'M2 12q2.5-5 5 0t5 0 5 0 5 0',
  leaf: 'M5 20Q3 6 20 4q1 15-12 15M5 20q3-7 9-10',
  apple: 'M12 7q-8-4-8 5 0 5 4 9 2 1 4-.5 2 1.5 4 .5 4-4 4-9 0-9-8-5ZM12 7q0-4 3-5',
  basket: 'M2 10h20l-2.5 11h-15ZM7 10l4-7M17 10l-4-7M9 14v3M15 14v3',
  jar: 'M7 3h10v4H7ZM7 7q-3 2-3 6v5q0 3 3 3h10q3 0 3-3v-5q0-4-3-6M4 14h16',
  pepper: 'M17 6q3 6-3 11-5 4-11 4 7-3 8-10 .5-6 6-5ZM16 6q0-3 3-4',
  trophy: 'M7 3h10v6a5 5 0 0 1-10 0ZM7 5H3q0 5 4.5 5.5M17 5h4q0 5-4.5 5.5M12 14v4M8 21h8M9.5 18h5V21',
  medal: 'M17 15a5 5 0 1 1-10 0 5 5 0 1 1 10 0M9 10.5 6 3h4l2 5 2-5h4l-3 7.5M12 13v4',
  check: 'M4 4h16v16H4ZM8 12l3 3 5-6',
  empty: 'M4 4h16v16H4Z',
  cross: 'M5 5l14 14M19 5 5 19',
  ban: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M5.7 5.7l12.6 12.6',
  bus: 'M4 4h16v13H4ZM4 11h16M8 17v3M16 17v3M7.5 14h.01M16.5 14h.01',
  train: 'M6 3h12v14H6ZM6 11h12M9 14h.01M15 14h.01M8 17l-3 4M16 17l3 4M7 19.5h10',
  car: 'M3 17v-5l3-1 2-5h8l2 5 3 1v5ZM6 11h12M9 17a2 2 0 1 1-4 0M19 17a2 2 0 1 1-4 0',
  bike: 'M9 16a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M22 16a3.5 3.5 0 1 1-7 0 3.5 3.5 0 1 1 7 0M5.5 16 9 9h6l3.5 7M9 9l3.5 7L15 9l-1-3h3M7 7h3',
  ship: 'M3 14h18l-3 6H6ZM6 14V9h12v5M10 9V4h4v5',
  anchor: 'M14 5a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 7v14M8 10h8M4 13q0 8 8 8t8-8',
  compass: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M15.5 8.5l-2 5-5 2 2-5Z',
  map: 'M3 6l6-2 6 2 6-2v14l-6 2-6-2-6 2ZM9 4v14M15 6v14',
  bowl: 'M3 11h18q0 6-5 9H8q-5-3-5-9ZM8 8q-1.5-2 0-4M12 8q-1.5-2 0-4M16 8q-1.5-2 0-4',
  skewer: 'M12 22V2M8.5 5h7v4h-7ZM8.5 10.5h7v4h-7Z',
  meat: 'M19 9q0 6-6 7-3 .5-5-1.5t-1.5-5q1-6 7-6 5.5 0 5.5 5.5ZM8 15l-4 4M4 19a1.5 1.5 0 1 1-1.5-1.5M4 19a1.5 1.5 0 1 0 1.5 1.5',
  bun: 'M3 16q0-9 9-9t9 9q0 3-3 3H6q-3 0-3-3ZM8 12l1.5 3M12 11v4M16 12l-1.5 3',
  fruit: 'M20 14a8 7 0 1 1-16 0 8 7 0 1 1 16 0M12 7V3M12 6q1-3 5-3-1 3-5 3',
  sea: 'M7 11a5 6 0 1 1 10 0v3H7ZM7 14q-1 5-4 5M10 14q0 4-1.5 7M14 14q0 4 1.5 7M17 14q1 5 4 5M10 10h.01M14 10h.01',
  camera: 'M3 7h5l1.5-3h5L16 7h5v13H3ZM16 13a4 4 0 1 1-8 0 4 4 0 1 1 8 0',
  frame: 'M3 4h18v16H3ZM3 17l6-6 4 4 3-3 5 5M16 8h.01',
  ticket: 'M3 6h18v4a2 2 0 0 0 0 4v4H3v-4a2 2 0 0 0 0-4ZM14 6v2M14 11v2M14 16v2',
  gift: 'M4 11h16v10H4ZM3 7h18v4H3ZM12 7v14M12 7Q7 7 7 4.5T12 7Q17 7 17 4.5T12 7',
  mail: 'M3 5h18v14H3ZM3 6l9 7 9-7',
  lamp: 'M9 5h6v2H9ZM9 7q-4 2-4 5t4 5h6q4-2 4-5t-4-5M9 17h6v2H9ZM12 5V2M12 19v3M12 7v10',
  sunrise: 'M3 18h18M7 18a5 5 0 0 1 10 0M12 4v4M4 10l2.5 2.5M20 10l-2.5 2.5M7 21.5h10',
  sun: 'M16 12a4 4 0 1 1-8 0 4 4 0 1 1 8 0M12 2v3M12 19v3M2 12h3M19 12h3M5 5l2 2M17 17l2 2M19 5l-2 2M7 17l-2 2',
  cloud: 'M7 18a4.5 4.5 0 0 1 0-9 6 6 0 0 1 11.5 1.5A3.8 3.8 0 0 1 18 18Z',
  moon: 'M20 14.5A8.5 8.5 0 1 1 9.5 4 7 7 0 0 0 20 14.5Z',
  star: 'M12 3l2.7 5.8 6.3.8-4.6 4.3 1.2 6.3-5.6-3.1-5.6 3.1 1.2-6.3L3 9.6l6.3-.8Z',
  face: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M8.5 9.5h.01M15.5 9.5h.01M8 14q4 4 8 0',
  person: 'M16 7.5a4 4 0 1 1-8 0 4 4 0 1 1 8 0M4 21q0-7 8-7t8 7',
  shake: 'M2 8l4-2 5 2 2-1 5-1 4 2v7l-3 1-5 4-3-1-6-5-3-1ZM11 8l-3 4q2 2 4-1l5 5',
  ask: 'M8 8.5a4 4 0 1 1 6 3.5q-2 1-2 3M12 19h.01',
  bulb: 'M9 18h6M10 21h4M9 18q0-2-2-4a6.5 6.5 0 1 1 10 0q-2 2-2 4',
  talk: 'M3 4h18v12H11l-5 5v-5H3ZM8 10h.01M12 10h.01M16 10h.01',
  book: 'M12 6q-4-3-9-2v14q5-1 9 2 4-3 9-2V4q-5-1-9 2ZM12 6v14',
  calendar: 'M4 5h16v16H4ZM4 10h16M8 2v5M16 2v5M8 14h.01M12 14h.01M16 14h.01',
  send: 'M4 15v5h16v-5M12 15V3M7 8l5-5 5 5',
  take: 'M4 15v5h16v-5M12 3v12M7 10l5 5 5-5',
  save: 'M4 4h13l3 3v13H4ZM8 4v5h7V4M8 20v-6h8v6',
  quiet: 'M6 17v-7a6 6 0 0 1 9.5-5M18 10v7H8M4 17h2M10 22h4M3 3l18 18',
  radio: 'M3 9h18v11H3ZM6 9l11-6M11 14.5a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M15 13h3M15 16h3',
  flower: 'M14 10a2 2 0 1 1-4 0 2 2 0 1 1 4 0M12 8q-3-5 0-6 3 1 0 6M14 10q5-3 6 0-1 3-6 0M10 10q-5-3-6 0 1 3 6 0M12 12v10M12 19q-4 0-5-4M12 20q4 0 5-4',
  tree: 'M12 22v-8M12 2 5 12h3l-4 5h16l-4-5h3Z',
  bird: 'M3 14q5 1 7-4 1-5 5-5l4 1-2 2q1 9-7 10-5 0-7-4ZM11 18v3M14.5 8h.01',
  mask: 'M4 4q8 3 16 0v8q-2 8-8 9-6-1-8-9ZM8 10q1.5-1.5 3 0M13 10q1.5-1.5 3 0M9 15q3 2 6 0',
  film: 'M3 9h18v11H3ZM3 9l1-5 17 1-.5 4M8 4.5 7 9M13 4.8 12 9M18 5 17 9',
  palette: 'M12 3a9 9 0 1 0 0 18q2 0 1.5-2.5T16 16h2q3 0 3-4 0-9-9-9ZM8 9h.01M13 7h.01M7 13.5h.01M17 10h.01',
  roof: 'M2 9q6 0 10-5 4 5 10 5M5 9v11M19 9v11M3 20h18M9 20v-6h6v6',
  tent: 'M12 3v18M12 5 3 20h18ZM12 13l-3 7M12 13l3 7',
  crane: 'M6 21V3M3 6h18M6 3l12 3M17 6v7M15 13h4v4h-4ZM3 21h7',
  cup: 'M4 8h13v7q0 4-4 4H8q-4 0-4-4ZM17 10h2q2 0 2 2t-4 3M8 5V3M12 5V3',
  bag: 'M4 8h16v12H4ZM9 8V4h6v4M9 8v12M15 8v12',
  cape: 'M15 5.5a3 3 0 1 1-6 0 3 3 0 1 1 6 0M8 11h8l4 10q-8-3-16 0ZM12 11v6',
  dress: 'M9 3l3 4 3-4 5 6-3 2-1-1 3 11H5L8 10l-1 1-3-2ZM12 7l-2 4',
  ladder: 'M7 2v20M17 2v20M7 6h10M7 11h10M7 16h10',
  lock: 'M5 11h14v10H5ZM8 11V7a4 4 0 0 1 8 0v4M12 15v2',
  stop: 'M8 3h8l5 5v8l-5 5H8l-5-5V8ZM8 12h8',
  warn: 'M12 3 2 20h20ZM12 9v5M12 17h.01',
  turn: 'M20 11a8 8 0 0 0-14-4L3 10M3 5v5h5M4 13a8 8 0 0 0 14 4l3-3M21 19v-5h-5',
  rocket: 'M12 2q5 4 5 12H7q0-8 5-12ZM7 11l-3 5 3 1M17 11l3 5-3 1M10 17l2 5 2-5M12 8v2',
  look: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0M15 15l6 6',
  clock: 'M21 12a9 9 0 1 1-18 0 9 9 0 1 1 18 0M12 7v5l3 2',
  crown: 'M3 7l4.5 4L12 4l4.5 7L21 7l-2 12H5Z',
  cloth: 'M8 3v11l-5 4q0 4 4 4l8-5V3ZM8 6h7',
  spot: 'M12 5l7 7-7 7-7-7Z',
  shell: 'M12 20Q3 16 3 10q0-6 9-6t9 6q0 6-9 10ZM12 20V4M12 20 6.5 5.5M12 20l5.5-14.5',
};
const url = d => `url("data:image/svg+xml,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 24" fill="none" stroke="#fff" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="${d}"/></svg>`)}")`;
const made = {};
export const tuckIcon = k => (made[k] ||= url(DRAW[k] || DRAW.info));

/** 글에 쓰는 그림 글자 > DRAW의 이름. 변형 문자(U+FE0F)는 뺀 모양 */
export const OF = {
  '🪨': 'stone', '💦': 'splash', '🐈': 'cat', '📦': 'errand', '📍': 'pin', '✋': 'hand', '🖐': 'hand', '➡': 'go', '⌛': 'glass', '🌀': 'top', '🪶': 'jegi',
  '🥢': 'yut', '🎉': 'cheer', '✨': 'cheer', '🪁': 'kite', '💨': 'wind', '🪢': 'rope', '🌧': 'rain', '🐟': 'bite', '🪝': 'hook', '🎣': 'rod', '🎸': 'busk', '🎶': 'busk', '🔇': 'mute', '👏': 'clap',
  '🔥': 'flame', '❄': 'flake', '🎒': 'picnic', '📜': 'note', '⛄': 'snow', '🎆': 'fire', '☔': 'puddle', '🫧': 'bubble', '✈': 'plane', '🌬': 'pinwheel', '🏺': 'tuho', '🏹': 'arrow',
  '🎯': 'aim', '🌠': 'meteor', '🌌': 'stars', '🔔': 'bell', '⛵': 'boat', '〰': 'wave', '🏔': 'echo', '🐚': 'shell', '🥬': 'leaf', '🍎': 'apple', '🧺': 'basket', '🫙': 'jar', '🌶': 'pepper',
  '⛰': 'echo', '🏆': 'trophy', '🏅': 'medal', '🥇': 'medal', '🥈': 'medal', '🥉': 'medal', '👑': 'crown', '✅': 'check', '✔': 'check', '⬜': 'empty', '❌': 'cross', '🚫': 'ban',
  '🚌': 'bus', '🚇': 'train', '🚉': 'train', '🚆': 'train', '🚄': 'train', '🚕': 'car', '🚗': 'car', '🚴': 'bike', '🛵': 'bike', '🚢': 'ship', '⛴': 'ship', '⚓': 'anchor',
  '🧭': 'compass', '🗺': 'map', '🍜': 'bowl', '🍲': 'bowl', '🥣': 'bowl', '🍚': 'bowl', '🍳': 'bowl', '🍢': 'skewer', '🍡': 'skewer', '🍖': 'meat', '🍗': 'meat', '🥩': 'meat',
  '🥟': 'bun', '🥮': 'bun', '🥞': 'bun', '🍞': 'bun', '🍬': 'bun', '🌰': 'fruit', '🍐': 'fruit', '🍊': 'fruit', '🍠': 'fruit', '🧄': 'fruit', '🍄': 'fruit', '🥚': 'fruit', '🍯': 'jar',
  '🦑': 'sea', '🐙': 'sea', '🐋': 'bite', '📸': 'camera', '📷': 'camera', '🖼': 'frame', '🎫': 'ticket', '🔖': 'ticket', '💳': 'ticket', '🎁': 'gift', '🛍': 'gift', '📮': 'mail', '💌': 'mail', '✉': 'mail',
  '🏮': 'lamp', '🌅': 'sunrise', '🌇': 'sunrise', '🌤': 'sun', '☀': 'sun', '🥵': 'sun', '☁': 'cloud', '🌫': 'cloud', '🌙': 'moon', '🌃': 'moon', '⭐': 'star', '🌟': 'star', '💫': 'star', '🎇': 'fire', '🥶': 'flake',
  '😋': 'face', '🧑': 'person', '🙋': 'person', '👵': 'person', '🙏': 'person', '🤝': 'shake', '🧠': 'ask', '❔': 'ask', '💡': 'bulb', '🗨': 'talk', '💬': 'talk', '📝': 'note', '📋': 'note', '📰': 'note', '📖': 'book', '📚': 'book', '📅': 'calendar',
  '📤': 'send', '📥': 'take', '💾': 'save', '🔕': 'quiet', '📻': 'radio', '🌸': 'flower', '🪷': 'flower', '🌳': 'tree', '🪴': 'flower', '🌾': 'leaf', '🌱': 'leaf', '🍃': 'leaf', '🍂': 'leaf', '🎋': 'leaf', '🌽': 'leaf', '🕊': 'bird', '🦋': 'bird',
  '🎭': 'mask', '🎬': 'film', '🎨': 'palette', '🪭': 'palette', '🏯': 'roof', '🏛': 'roof', '🏘': 'roof', '🎪': 'tent', '🏖': 'wave', '🌊': 'wave', '🏞': 'wave', '🏗': 'crane', '🍵': 'cup', '🧳': 'bag', '🦸': 'cape', '👘': 'dress',
  '🪜': 'ladder', '🔒': 'lock', '🛑': 'stop', '⚠': 'warn', '🔄': 'turn', '🚀': 'rocket', '🔎': 'look', '⏱': 'clock', '🧣': 'cloth', '🧦': 'cloth', '🧼': 'bubble', '🗿': 'stone',
};
/** 금, 은, 동은 색이 등급이라 선에 그 색을 입힌다 */
const TINT = { '🥇': '#ffd257', '🥈': '#d5dde6', '🥉': '#e0a070' };
/** 같은 그림 글자가 카드에 따라 다른 것을 뜻할 때 */
const HERE = { 'journey-skip': { '🪨': 'skip' }, 'journey-errand': { '🌀': 'go' } };
/** 윷말의 편: 색이 뜻이라 색 점으로 둔다 */
export const SIDE = { '🔴': '#ff6b5c', '🔵': '#6aa0ff', '⚪': '#e6ebf2' };
// 표에 없는 그림 글자도 이모지로 새지 않게 작은 마름모로 그린다. 글자처럼 쓰는 기호(★ ◀ ▶ ↔ ©)는 둔다
const MARK = /((?![\u00a9\u00ae\u203c-\u21ff\u25aa-\u25fe\u2605\u2606])\p{Extended_Pictographic})(?:[\u{1f3fb}-\u{1f3ff}\ufe0f]|\u200d\p{Extended_Pictographic})*/u;
const CSS = `.line-ic{display:inline-block;flex:none;width:1.25em;height:1.25em;margin-right:.35em;vertical-align:-.25em;background:currentColor;-webkit-mask:var(--ic) center/contain no-repeat;mask:var(--ic) center/contain no-repeat}.line-ic.mid{margin-left:.35em}.line-ic.end{margin-right:0}.line-ic.side{width:.7em;height:.7em;border-radius:50%;vertical-align:-.02em;-webkit-mask:none;mask:none}`;

export function lineIcons(box, D = globalThis.document) {
  if (!D?.createTreeWalker || !box?.isConnected) return;
  if (!D.getElementById('line-ic-css')) D.head.append(Object.assign(D.createElement('style'), { id: 'line-ic-css', textContent: CSS }));
  const walk = D.createTreeWalker(box, 4), nodes = []; while (walk.nextNode()) nodes.push(walk.currentNode);
  for (let n of nodes) if (!n.parentElement.closest('svg,style,textarea')) for (let m; (m = MARK.exec(n.data));) {
    const before = n.data.slice(0, m.index).trimEnd(), after = n.data.slice(m.index + m[0].length).trimStart();
    const ic = D.createElement('span'), name = HERE[box.id]?.[m[1]] || OF[m[1]] || 'spot';
    // a name can sit in its own tag beside the picture: keep the space there too
    const prev = n.previousSibling, left = before || (prev && !/^(BR|DIV|P)$/.test(prev.nodeName) && !prev.dataset?.e && !/\s$/.test(prev.textContent)), right = after || n.nextSibling;
    ic.className = `line-ic${left ? ' mid' : ''}${right ? '' : ' end'}`; ic.dataset.e = m[0]; ic.setAttribute('aria-hidden', 'true');
    if (SIDE[m[1]]) { ic.classList.add('side'); ic.style.background = SIDE[m[1]]; } else ic.style.setProperty('--ic', tuckIcon(name));
    if (TINT[m[1]]) ic.style.background = TINT[m[1]];
    const rest = D.createTextNode(after); n.data = before; n.after(ic, rest); n = rest;
  }
}
