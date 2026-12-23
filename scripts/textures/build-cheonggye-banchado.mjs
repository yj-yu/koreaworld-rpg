// The royal procession on the Cheonggyecheon tile wall (정조대왕 능행반차도, 1795): small figures in line and flat colour, drawn here from
//   shapes after the way uigwe record painters set them out. No photograph or scan of the painting or the wall goes in.
//   public/textures/cheonggye_banchado.webp  640 x 320, white ground, 8 x 4 cells, everybody walks to the left:
//     row 0  eight people on foot            row 1  six riders, two led horses
//     row 2  four banners, drum, horn, parasol, spear    row 3  the horse-borne palanquin (four cells wide), four people on foot
// The wall shader in public/props-ext/cheonggye-stream.js sets them into ranks. Usage: node scripts/textures/build-cheonggye-banchado.mjs
import sharp from 'sharp';
const S = 100, INK = '#2b2623', RED = '#b5402f', BLUE = '#38608f', GREEN = '#4f7d55', GOLD = '#d3a23c', PALE = '#efe6cf', PINK = '#d98f86', SKY = '#8fb0c4', SKIN = '#edd2b0', BROWN = '#7d4e31', BLACK = '#3a3431', WHITE = '#fbf8ef';
const p = (d, f, w = 1.15) => `<path d="${d}" fill="${f}" stroke="${INK}" stroke-width="${w}" stroke-linejoin="round" stroke-linecap="round"/>`;
const line = (d, w = 2, c = INK) => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`;
const at = (x, y, k, s) => `<g transform="translate(${x} ${y}) scale(${k})">${s}</g>`;
// origin at the feet; about 62 high with the hat
const hat = (x, y, kind) => kind === 0 ? p(`M${x - 11} ${y}q11 -5 22 0q-11 4 -22 0z`, BLACK, 1) + p(`M${x - 5} ${y - 1}q0 -9 5 -9q5 0 5 9z`, BLACK, 1) + line(`M${x + 2} ${y - 9}q6 -6 9 -1`, 2.2, RED)
  : kind === 1 ? p(`M${x - 12} ${y}q12 -4 24 0q-12 3 -24 0z`, BLACK, 1) + p(`M${x - 4.5} ${y - 1}l1 -11h7l1 11z`, BLACK, 1) : p(`M${x - 6} ${y + 1}q-1 -11 6 -12q8 1 7 12z`, kind === 2 ? GOLD : BLUE, 1);
const man = (robe, sash, h, step = 7) => line(`M-2 -14l${-step} 13M3 -14l${step - 1} 12`, 5, PALE) + line(`M${-step - 5} -1h6M${step - 1} -1h5`, 3.4)
  + p('M-6 -44q6 -4 12 0q5 14 7 31q-13 5 -26 0q2 -17 7 -31z', robe) + line('M-9 -28q9 4 19 0', 3, sash) + p('M-5 -42q-9 6 -12 15l5 2q4 -5 9 -8z', robe, 1.4) + p('M-5 -52q5 -4 10 0q1 8 -5 9q-6 -1 -5 -9z', SKIN, 1.2) + hat(0, -52, h);
const horse = (c, mane, led) => p('M-24 -20l-5 19h4l6 -16zM-14 -18l3 17h4l0 -17zM16 -18l-2 17h4l5 -16zM22 -22l6 20h4l-3 -22z', c, 1.3)
  + p('M-24 -36q24 -7 48 0q8 6 3 15q-26 7 -50 0q-6 -5 -1 -15z', c) + p('M-22 -34q-8 -9 -13 -19l-13 9q-2 5 3 5l9 -2q3 11 9 16z', c) + line('M-20 -36q-7 -10 -13 -19', 3.4, mane) + line('M27 -34q9 5 7 19', 4, mane)
  + p('M-9 -38q9 -3 18 0l2 13q-11 3 -22 0z', led ? GOLD : BLUE, 1.2) + line('M-43 -41l16 9l18 -3', 1.4, RED);
const rider = (c, mane, robe, sash, h) => horse(c, mane) + line('M-1 -36l-4 18', 5, robe) + at(0, -22, .92, p('M-6 -44q6 -4 12 0q4 13 6 27q-12 4 -23 0q1 -14 5 -27z', robe) + line('M-7 -27q7 3 16 0', 3, sash) + p('M-4 -42q-9 5 -14 12l4 3q5 -4 11 -6z', robe, 1.4) + p('M-5 -52q5 -4 10 0q1 8 -5 9q-6 -1 -5 -9z', SKIN, 1.2) + hat(0, -52, h));
const cells = [], put = (c, r, s, k = 1.2) => cells.push(at((c + .5) * S, (r + .93) * S, k, s));
[[RED, INK, 0], [BLUE, RED, 0], [PALE, BLUE, 1], [GOLD, RED, 2], [GREEN, RED, 0], [SKY, INK, 1], [RED, GOLD, 3], [PINK, BLUE, 0]].forEach(([a, b, h], i) => put(i, 0, line(i % 3 === 1 ? 'M-15 -62L-10 0' : i % 3 === 2 ? '' : 'M-14 -34l22 -22', 2.4, i % 3 ? INK : BROWN) + man(a, b, h, 6 + i % 3)));
[[BROWN, BLACK, BLUE, RED, 0], [WHITE, '#a59c8c', RED, INK, 0], [BLACK, INK, GREEN, RED, 1], ['#a9764a', BLACK, SKY, RED, 1], ['#b9b2a4', BLACK, GOLD, BLUE, 0], ['#94552f', INK, PINK, INK, 0]].forEach((a, i) => put(i, 1, rider(...a), .98));
put(6, 1, horse(WHITE, '#a59c8c', 1), 1.05); put(7, 1, horse('#94552f', INK, 1), 1.05);
[[RED, GOLD], [BLUE, WHITE], [GOLD, RED], [WHITE, BLUE]].forEach(([a, b], i) => put(i, 2, line('M-12 -80L-9 -2', 2.4) + p(`M-12 -78q18 -5 38 ${i % 2 ? 3 : -2}q-4 9 2 ${i % 2 ? 17 : 24}q-20 5 -39 -1z`, a) + line('M-8 -73q15 -4 29 0', 2, b) + `<circle cx="6" cy="-65" r="5" fill="${b}" stroke="${INK}"/>` + at(0, 0, .82, man([SKY, RED, BLUE, GREEN][i], INK, 0)), 1.1));
put(4, 2, man(GOLD, RED, 2) + p('M-26 -40q8 -5 14 0v16q-7 4 -14 0z', RED) + line('M-26 -36h14M-26 -28h14', 1.4, GOLD));
put(5, 2, man(GOLD, BLUE, 2) + p('M-6 -47L-34 -56q-3 5 0 8l28 4z', GOLD));
put(6, 2, line('M-12 -76L-9 -2', 2.4) + p('M-32 -62q3 -16 21 -17q18 1 21 17q-21 6 -42 0z', RED) + p('M-32 -62q21 6 42 0v7q-21 6 -42 0z', GOLD, 1.2) + at(2, 0, .78, man(BLUE, RED, 0)), 1.1);
put(7, 2, line('M-13 -78L-9 0', 2.4) + p('M-14 -78l-4 8h7z', '#aeb4b6', 1) + line('M-14 -68l9 3l-9 4', 3, RED) + at(2, 0, .86, man(GREEN, GOLD, 0)), 1.1);
// the palanquin hangs between two horses, attendants at the poles
cells.push(at(2 * S, 3.95 * S, 1, at(-122, 0, 1, horse(BROWN, BLACK, 1)) + at(128, 0, 1, horse(BROWN, BLACK, 1)) + line('M-150 -34H158', 4, RED)
  + p('M-52 -66h104v46h-104z', '#7f9c63') + [-34, -12, 12, 34].map(x => line(`M${x} -66v46`, 2.4, RED)).join('') + p('M-52 -24h104v7h-104z', RED) + p('M-66 -64q24 -4 40 -20h52q16 16 40 20q-66 7 -132 0z', INK) + line('M-62 -61q62 7 124 0', 3, GOLD) + p('M-6 -84q0 -8 6 -9q6 1 6 9z', GOLD, 1.2)
  + at(-76, 0, .82, man(RED, INK, 0)) + at(78, 0, .82, man(BLUE, RED, 0))));
[[GREEN, GOLD, 1], [PALE, RED, 0], [BLUE, GOLD, 3], [RED, BLUE, 1]].forEach(([a, b, h], i) => put(4 + i, 3, man(a, b, h, 8 - i) + (i & 1 ? p('M-24 -36h12v10h-12z', BROWN, 1.2) : '')));
// ink is brushed, not ruled: a slight waver
const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1536" height="768" viewBox="0 0 800 400"><defs><filter id="w" x="0" y="0" width="1" height="1"><feTurbulence type="fractalNoise" baseFrequency=".05" numOctaves="2" seed="4"/><feDisplacementMap in="SourceGraphic" scale="2.6" xChannelSelector="R" yChannelSelector="G"/></filter></defs><rect width="800" height="400" fill="#fff"/><g filter="url(#w)">${cells.join('')}</g></svg>`;
const out = 'public/textures/cheonggye_banchado.webp';
await sharp(Buffer.from(svg)).flatten({ background: '#fff' }).resize(640, 320, { kernel: 'lanczos3' }).webp({ quality: 84 }).toFile(out);
