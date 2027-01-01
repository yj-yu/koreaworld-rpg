import { hangCloth } from './cloth-art.js';
import { stageStencil } from './paper-light.js';
import { decoration } from './charms.js';
import { prepare, silhouette } from './screen.js';
import { controls, drag, hitTest, landmarks } from './rig.js';
import { actor } from './players.js';

function accessory(ctx, frame) {
  const { prop, anchor } = frame;
  if (prop === 'none') return;
  ctx.save();
  ctx.translate(400 + anchor * 49, 0);
  ctx.lineCap = 'round';
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#3c2437';
  ctx.fillStyle = '#9d3330';
  if (prop === 'kite') {
    ctx.stroke(new Path2D('M0 114 Q-19 166 21 174 Q55 187 36 221'));
    ctx.fill(new Path2D('M0 45 L39 81 L0 128 L-39 81Z'));
    ctx.stroke(new Path2D('M-39 81 L39 81 M0 45 L0 128'));
    ctx.fill(new Path2D('M-11 139 L9 149 L9 137 L-11 151Z M17 167 L27 187 L39 174 L14 182Z'));
  } else if (prop === 'flower') {
    ctx.stroke(new Path2D('M-9 414 Q-17 335 7 294 M-11 372 Q-15 354 -36 341 M-5 343 L27 324'));
    for (const [x, y] of [[-36, 341], [27, 324], [7, 294]]) {
      ctx.save();
      ctx.translate(x, y);
      for (let petal = 0; petal < 5; petal++) {
        ctx.rotate(Math.PI * 2 / 5);
        ctx.beginPath();
        ctx.ellipse(0, -10, 7, 10, 0, 0, 2 * Math.PI);
        ctx.fill();
      }
      ctx.fillStyle = '#ffd482';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }
  } else if (prop === 'bell') {
    ctx.stroke(new Path2D('M0 19 V154'));
    ctx.fill(new Path2D('M-31 109 Q-24 109 -21 84 C-17 54 17 54 21 84 Q24 109 31 109Z M-5 154 L10 144 L2 167 L-9 183Z'));
    ctx.stroke(new Path2D('M-31 110 H31 M-6 117 Q0 125 6 117'));
  } else {
    ctx.fill(new Path2D('M-68 340 L-31 371 H29 L68 340 L26 350 L0 310 L-27 350Z'));
    ctx.stroke(new Path2D('M-68 340 L0 357 L68 340 M-25 350 L0 311 L26 350'));
    ctx.stroke(new Path2D('M-78 380 H12 M28 380 H72 M-19 388 H40'));
  }
  ctx.restore();
}

// The second rod enters from the opposite side. Mirroring the operator's
// light and stage coordinates keeps both puppets on the same screen grid.
function reflect(pose) {
  return { ...pose, x: -pose.x, light: -pose.light };
}

export function duplex(canvas, commit) {
  const ctx = canvas.getContext('2d');
  let selected, piece, pose, finger;
  function render(cast, frame, side) {
    selected = side;
    finger = null;
    ctx.setTransform(canvas.width / 800, 0, 0, canvas.height / 450, 0, 0);
    ctx.drawImage(prepare(canvas, frame.set), 0, 0, 800, 450);
    ctx.save();
    ctx.beginPath();
    ctx.rect(22, 22, 756, 390);
    ctx.clip();
    if (frame.stencil) stageStencil(ctx, frame.stencil, frame.tick || 0);
    if (frame.hanging) decoration(ctx, frame.hanging, frame.tick || 0);
    if (frame.curtain) hangCloth(ctx, frame.curtain, frame.tick || 0);
    accessory(ctx, frame);
    const poses = [frame.left, reflect(frame.right)];
    const order = frame.left.depth > frame.right.depth ? [0, 1] : [1, 0];
    for (const i of order) {
      if (!(frame.visible & (1 << i))) continue;
      ctx.save();
      if (i) {
        ctx.translate(800, 0);
        ctx.scale(-1, 1);
      }
      silhouette(ctx, poses[i], actor(cast[i]), frame.set, false);
      ctx.restore();
    }
    if (side !== null && frame.visible & (1 << side)) {
      piece = actor(cast[side]);
      pose = poses[side];
      const points = landmarks(pose, piece);
      for (const name of ['body', 'nose', 'head', 'elbow', 'wrist', 'tail', 'near', 'far']) {
        const point = points[name];
        ctx.fillStyle = side ? '#8af0e9' : '#ffc561';
        ctx.strokeStyle = '#2e1d32';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(side ? 800 - point.x : point.x, point.y, 9, 0, 2 * Math.PI);
        ctx.fill();
        ctx.stroke();
      }
    } else selected = null;
    ctx.restore();
  }
  function point(event) {
    const box = canvas.getBoundingClientRect();
    const x = 800 * (event.clientX - box.left) / box.width;
    return { x: selected ? 800 - x : x, y: 450 * (event.clientY - box.top) / box.height };
  }
  canvas.onpointerdown = event => {
    if (selected === null || !event.isPrimary || event.button !== 0) return;
    const handle = hitTest(pose, piece, point(event), 40);
    if (!handle) return;
    finger = { id: event.pointerId, key: handle.key };
    canvas.setPointerCapture(finger.id);
  };
  canvas.onpointercancel = canvas.onlostpointercapture = () => { finger = null; };
  canvas.onpointerup = event => {
    if (finger?.id !== event.pointerId) return;
    const next = drag(pose, piece, controls, finger.key, point(event));
    finger = null;
    commit(selected, selected ? reflect(next) : next);
  };
  return render;
}
