// Paper-cut silhouettes on the rear screen. All coordinates use the
// production's 800 by 450 frame so cues need no venue-specific offsets.
function shape(ctx, color, path) {
  ctx.fillStyle = color;
  ctx.fill(new Path2D(path));
}
function stroke(ctx, color, width, path) {
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.stroke(new Path2D(path));
}
function boat(ctx, x, y, size, dark, light) {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(size, size);
  shape(ctx, dark, 'M-85 0 L77 -4 L111 -19 L88 12 L-67 15 Z M-45 2 V-38 H14 V2 Z');
  ctx.fillStyle = light;
  for (let i = 0; i < 3; i++) ctx.fillRect(-38 + i * 16, -31, 11, 13);
  stroke(ctx, dark, 4, 'M29 1 V-96 M-22 -42 H57 M-46 -37 L29 -86 L87 -6');
  shape(ctx, dark, 'M29 -94 L59 -91 L47 -84 L60 -78 H29 Z');
  ctx.restore();
}

export function wharf(ctx, colors) {
  const [paper, halo, sky, hills, wood, ink] = colors;
  ctx.save();
  ctx.fillStyle = hills;
  ctx.fillRect(0, 301, 800, 149);
  for (let i = 0; i < 56; i++) {
    const x = (i * 127) % 806;
    ctx.fillStyle = i % 3 ? sky : halo;
    ctx.fillRect(x, 310 + (i * 29) % 110, 8 + (i * 31) % 47, i % 3 + 1);
  }
  ctx.fillStyle = wood;
  for (let i = 0; i < 11; i++) {
    const x = 200 + 33 * i;
    ctx.fillRect(x, 280 - (i * 23) % 32, 30, 54);
  }
  boat(ctx, 573, 322, .72, wood, paper);
  boat(ctx, 347, 309, .38, hills, halo);
  shape(ctx, wood, 'M24 178 L102 128 L193 175 V340 H24 Z');
  shape(ctx, ink, 'M16 174 L104 119 L206 176 L193 179 L103 139 L19 189 Z');
  ctx.fillStyle = halo;
  for (let i = 0; i < 5; i++) ctx.fillRect(44 + i * 27, 195, 20, 31);
  stroke(ctx, ink, 8, 'M690 305 V95 L744 304 M629 97 H797');
  stroke(ctx, wood, 3, 'M629 96 L690 50 L753 95 M690 50 V95 M647 96 V179 M659 96 V179');
  shape(ctx, wood, 'M624 179 H681 V218 H624 Z');
  ctx.fillStyle = ink;
  ctx.fillRect(0, 348, 233, 18);
  for (let i = 0; i < 4; i++) {
    ctx.fillRect(33 + i * 58, 321, 13, 102);
    if (i) {
      const x = 39 + i * 58;
      stroke(ctx, ink, 3, 'M' + (x - 58) + ' 328 q29 28 58 0');
    }
  }
  stroke(ctx, wood, 2, 'M272 102 q11 -9 21 2 q8 -14 21 -9 M312 81 q8 -8 15 1 q7 -10 15 -6');
  ctx.restore();
}

export function loom(ctx, colors) {
  const [paper, halo, sky, hills, wood, ink] = colors;
  ctx.save();
  shape(ctx, hills, 'M0 250 L166 207 L345 235 L469 199 L800 278 V450 H0 Z');
  shape(ctx, wood, 'M0 267 L119 238 L338 313 L508 257 L800 214 V450 H0 Z');
  ctx.fillStyle = ink;
  ctx.fillRect(0, 357, 800, 93);
  ctx.fillRect(50, 32, 22, 343);
  ctx.fillRect(729, 30, 20, 351);
  ctx.fillRect(21, 54, 761, 16);
  for (const [i, x] of [91, 156, 222, 513, 587, 655].entries()) {
    const length = 70 + i * 27 % 79;
    const edge = 68 + length;
    const color = [sky, hills, halo][i % 3];
    shape(ctx, color, 'M' + x + ' 68 h55 v' + length + ' q-24 15 -55 -1 Z');
    ctx.fillStyle = wood;
    for (let j = 0; j < 4; j++) ctx.fillRect(x, edge - 17 - j * 5, 55, 1.5);
    ctx.fillStyle = paper;
    for (let j = 0; j < 9; j++) ctx.fillRect(x + 2 + j * 6, edge + 5, 2, 9 + j % 4);
  }
  for (const x of [102, 623]) {
    ctx.fillStyle = wood;
    ctx.fillRect(x, 212, 138, 142);
    ctx.fillStyle = halo;
    for (let i = 0; i < 19; i++) ctx.fillRect(x + 8 + i * 6.6, 216, 1.3, 137);
    ctx.fillStyle = ink;
    ctx.fillRect(x - 10, 209, 158, 9);
    ctx.fillRect(x - 10, 348, 158, 9);
    shape(ctx, paper, 'M' + x + ' 275 l48 -10 h47 l39 10 -39 6 h-47 Z');
  }
  ctx.restore();
}
