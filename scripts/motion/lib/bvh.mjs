// Minimal BVH reader: joints in file order, channels as stored, one Float64Array per frame.
export function parseBVH(text) {
  const lines = text.split(/\r?\n/), joints = [], stack = [];
  let i = 0, cur = -1, end = false, nCh = 0;
  for (; i < lines.length; i++) {
    const t = lines[i].trim().split(/\s+/);
    if (t[0] === 'ROOT' || t[0] === 'JOINT') {
      joints.push({ name: t[1], parent: cur, offset: [0, 0, 0], channels: [], at: 0, tip: null });
      stack.push(cur); cur = joints.length - 1;
    } else if (t[0] === 'End') { end = true; }
    else if (t[0] === 'OFFSET') {
      const o = t.slice(1, 4).map(Number);
      if (end) joints[cur].tip = o; else joints[cur].offset = o;
    } else if (t[0] === 'CHANNELS') { joints[cur].channels = t.slice(2); joints[cur].at = nCh; nCh += +t[1]; }
    else if (t[0] === '}') { if (end) end = false; else cur = stack.pop(); }
    else if (t[0] === 'MOTION') break;
  }
  let dt = 1 / 60;
  const frames = [];
  for (i++; i < lines.length; i++) {
    const l = lines[i].trim();
    if (!l || l.startsWith('Frames:')) continue;
    if (l.startsWith('Frame Time:')) { dt = +l.slice(11); continue; }
    const v = Float64Array.from(l.split(/\s+/), Number);
    if (v.length !== nCh || v.some(x => !Number.isFinite(x))) throw new Error(`bad BVH frame ${frames.length}: ${v.length} of ${nCh} values`);
    frames.push(v);
  }
  if (!joints.length || !frames.length) throw new Error('empty BVH');
  return { joints, frames, dt };
}
