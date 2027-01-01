// Original articulated cut-paper designs, drawn along local joint axes.
// Each path has its pivot at (0,0). Perforations show the lit paper behind.
export const players = [
  {
    id: 'heron', name: ['물빛 왜가리', 'River heron'],
    throat: -61, reach: 58, nose: 49, arm: 54, hand: 60, train: 34, leg: 67,
    body: 'M-47 1 Q-23 -32 32 -15 Q61 -11 42 11 Q14 35 -19 17 Z',
    head: 'M-17 3 Q-16 -17 3 -15 L-21 -27 Q4 -23 12 -12 L20 -7 L49 -1 L18 4 Q5 18 -12 12Z',
    armPath: 'M-7 5 Q-5 -21 37 -22 Q64 -23 58 2 L27 15 L6 15Z',
    handPath: 'M-5 -12 Q22 -23 61 -4 L36 0 L56 8 L27 9 L46 19 L16 15 L24 26 Q0 16 -7 4Z',
    tailPath: 'M-4 -13 L37 -8 L27 -2 L34 4 L4 10Z',
    openings: 'M-30 0 Q-16 -9 14 -5 Q-9 2 -30 0 M-14 8 L8 3 L20 7 L6 12Z',
    eye: [6, -6], beak: true,
  },
  {
    id: 'hare', name: ['방앗간 산토끼', 'Mill hare'],
    throat: -44, reach: 33, nose: 30, arm: 34, hand: 38, train: 23, leg: 33,
    body: 'M-50 4 Q-53 -38 -16 -36 Q21 -35 39 -15 Q59 8 24 22 Q-20 33 -50 13Z',
    head: 'M-19 2 Q-28 -16 -10 -23 Q-60 -63 -36 -68 Q-22 -68 -4 -30 Q-26 -85 -6 -79 Q8 -76 5 -23 Q19 -20 22 -7 L31 -3 Q31 13 13 12 L6 19 L-14 13Z',
    armPath: 'M-6 -7 Q13 -19 38 -10 L39 8 Q11 18 -5 8Z',
    handPath: 'M-6 -8 Q13 -11 22 -15 Q44 -13 35 -5 L41 -2 Q39 15 17 9 L-5 7Z',
    tailPath: 'M-4 -5 Q15 -29 24 -7 Q29 16 6 15Z',
    openings: 'M-39 4 Q-33 -21 -14 -18 Q-30 -10 -28 7Z M2 6 L10 -3 L18 6 L10 14Z',
    eye: [12, -10],
  },
  {
    id: 'fox', name: ['고개 여우', 'Pass fox'],
    throat: -37, reach: 41, nose: 43, arm: 36, hand: 29, train: 76, leg: 48,
    body: 'M-50 -6 Q-20 -23 19 -14 L39 -23 Q58 8 36 18 L34 30 L20 16 Q-2 11 -34 21 L-47 16Z',
    head: 'M-18 10 L-26 -7 L-14 -6 L-22 -42 L0 -24 L15 -39 L17 -9 L43 1 L22 11 L12 22 L-1 16 L-14 24Z',
    armPath: 'M-7 -8 L27 -12 L43 -4 L33 9 L16 5 L9 13 L-9 6Z',
    handPath: 'M-6 -7 L18 -7 Q36 -6 31 4 L23 3 L25 8 L-4 9Z',
    tailPath: 'M-6 -6 Q18 -22 42 -13 Q73 2 76 33 L57 21 L60 34 Q36 8 22 17 L4 11Z',
    openings: 'M-29 -2 Q-6 -12 15 -6 Q-12 -4 -16 6Z M24 1 L35 -7 L32 9Z',
    eye: [10, -6],
  },
  {
    id: 'magpie', name: ['처마 까치', 'Eaves magpie'],
    throat: -57, reach: 37, nose: 35, arm: 48, hand: 55, train: 82, leg: 37,
    body: 'M-47 -1 Q-14 -32 37 -19 Q58 -13 42 14 Q18 37 -15 17Z',
    head: 'M-20 6 Q-27 -24 2 -23 Q17 -23 19 -10 L37 -1 L20 4 Q7 21 -14 13Z',
    armPath: 'M-5 9 Q-6 -23 22 -26 Q51 -33 53 -4 L48 10 L10 14Z',
    handPath: 'M-9 -12 Q18 -21 57 -7 L33 -2 L47 7 L21 7 L36 18 L0 12Z',
    tailPath: 'M-6 -10 L82 -17 L72 -8 L80 0 L38 3 L49 9 L-3 8Z',
    openings: 'M-26 3 Q6 19 24 -10 Q40 1 22 15 Q1 24 -26 3Z',
    eye: [9, -9], beak: true,
  },
];

export function actor(id) {
  return players.find(model => model.id === id);
}

const paths = new Map();
function shape(text) {
  if (!paths.has(text)) paths.set(text, new Path2D(text));
  return paths.get(text);
}

function at(ctx, point, draw) {
  ctx.save();
  ctx.translate(point.x, point.y);
  ctx.rotate(point.angle * Math.PI / 180);
  draw();
  ctx.restore();
}

function shaft(ctx, start, end, width) {
  ctx.beginPath();
  ctx.lineCap = 'round';
  ctx.lineWidth = width;
  ctx.moveTo(start.x, start.y);
  ctx.lineTo(end.x, end.y);
  ctx.stroke();
}

function stud(ctx, point, radius, color) {
  ctx.beginPath();
  ctx.fillStyle = color;
  ctx.arc(point.x, point.y, radius, 0, Math.PI * 2);
  ctx.fill();
}

export function cutout(ctx, model, joints, ink, light) {
  const { body, throat, head, shoulder, elbow, hip, legs } = joints;
  ctx.save();
  ctx.fillStyle = ctx.strokeStyle = ink;
  for (const { joint, heel, toe } of legs) {
    shaft(ctx, joint, heel, model.beak ? 4 : 12);
    shaft(ctx, heel, toe, model.beak ? 4 : 9);
    if (model.beak) shaft(ctx, heel, { x: heel.x - 7, y: heel.y + 3 }, 3);
  }
  shaft(ctx, throat, head, model.beak ? 12 : 25);
  at(ctx, hip, () => ctx.fill(shape(model.tailPath)));
  at(ctx, body, () => {
    ctx.fill(shape(model.body));
    ctx.fillStyle = light;
    ctx.fill(shape(model.openings));
  });
  at(ctx, head, () => {
    ctx.fill(shape(model.head));
    const eye = { x: model.eye[0], y: model.eye[1] };
    stud(ctx, eye, 3.4, light);
    stud(ctx, { x: eye.x + .7, y: eye.y }, 1.7, ink);
    if (model.id === 'hare') {
      ctx.fillStyle = light;
      ctx.beginPath();
      ctx.ellipse(-6, -50, 3, 17, -.14, 0, Math.PI * 2);
      ctx.fill();
    }
  });
  at(ctx, shoulder, () => ctx.fill(shape(model.armPath)));
  at(ctx, elbow, () => ctx.fill(shape(model.handPath)));
  for (const pivot of [hip, throat, shoulder, elbow]) {
    stud(ctx, pivot, 4.2, ink);
    stud(ctx, pivot, 2.3, light);
  }
  ctx.restore();
}
