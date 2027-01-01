import { poseAt } from './replay.js';

const label = (ko, en) => document.documentElement.lang === 'en' ? en : ko;

export function ghostSwitch(menu) {
  const row = document.createElement('label');
  row.className = 'rc-ghost';
  const box = document.createElement('input');
  box.type = 'checkbox';
  box.checked = true;
  row.append(box, label('최고 기록 차량 표시', 'Show personal best ghost'));
  menu.append(row);
  return box;
}

// A local top-down replay. Never re-run physics or move the player's car.
export function review(card, run, previous, saved, fmtT) {
  const wrap = document.createElement('div');
  wrap.className = 'rc-review';
  card.querySelector('.rc-fbtn').before(wrap);
  if (saved === false) {
    const note = document.createElement('small');
    note.textContent = label('이 기록은 다시 보기로 저장하지 못했습니다.', 'Could not save this replay.');
    wrap.append(note);
  }
  if (!run) return;
  const { frames, duration, splits } = run;
  const play = document.createElement('button');
  play.className = 'rc-btn';
  play.type = 'button';
  const bar = document.createElement('input');
  bar.type = 'range';
  bar.min = '0';
  bar.max = String(duration);
  bar.step = '1';
  bar.value = '0';
  bar.setAttribute('aria-label', label('재생 위치', 'Replay position'));
  const out = document.createElement('span');
  const map = document.createElement('canvas');
  map.width = 900;
  map.height = 216;
  map.setAttribute('aria-label', label('이번 주행 경로', 'Route of this run'));
  const ctx = map.getContext('2d');
  if (!ctx) return;
  wrap.append(map, play, bar, out);

  let left = Infinity, right = -Infinity, top = Infinity, bottom = -Infinity;
  for (const f of frames) {
    left = Math.min(left, f.x); right = Math.max(right, f.x);
    top = Math.min(top, f.z); bottom = Math.max(bottom, f.z);
  }
  const scale = Math.min(850/Math.max(1,right-left), 166/Math.max(1,bottom-top));
  const x = f => 450 + (f.x-(left+right)/2)*scale;
  const y = f => 108 + (f.z-(top+bottom)/2)*scale;
  const track = new Path2D();
  frames.forEach(f => track.lineTo(x(f),y(f)));
  const gates = splits.map(t => poseAt(run,t));
  const dot = (f,r,color) => {
    ctx.beginPath(); ctx.arc(x(f), y(f), r, 0, Math.PI*2);
    ctx.fillStyle = color; ctx.fill();
  };
  let raf = 0, last = 0;
  function draw(t) {
    const f = poseAt(run,t);
    ctx.clearRect(0,0,map.width,map.height);
    ctx.lineWidth = 6; ctx.lineJoin = 'round'; ctx.strokeStyle = '#6c95ba'; ctx.stroke(track);
    gates.forEach((g,i) => dot(g,7,splits[i] <= t ? '#6ee7b7' : '#dbeafe'));
    dot(f,15,'#082843'); dot(f,10,'#50dcff');
    bar.value = String(t);
    const time = fmtT(t/1000).slice(0,-2);
    bar.setAttribute('aria-valuetext', time);
    out.textContent = time + '  ' + Math.round(Math.abs(f.speed)*3.6) + ' km/h';
  }
  function pause() {
    cancelAnimationFrame(raf);
    raf = 0;
    play.textContent = label('다시 보기','Replay');
  }
  function tick(now) {
    const t = Math.min(duration, +bar.value + Math.max(0,now-last));
    last = now;
    draw(t);
    if (t < duration) raf = requestAnimationFrame(tick); else pause();
  }
  play.onclick = () => {
    if (raf) return pause();
    if (+bar.value === duration) draw(0);
    play.textContent = label('일시 정지','Pause');
    last = performance.now();
    raf = requestAnimationFrame(tick);
  };
  bar.oninput = () => { pause(); draw(+bar.value); };
  pause(); draw(0);
  if (previous) {
    const details = document.createElement('details');
    const title = document.createElement('summary');
    title.textContent = label('이전 최고 기록과 체크포인트 비교', 'Checkpoint gaps to previous best');
    details.append(title);
    splits.forEach((time,i) => {
      const row = document.createElement('div');
      const diff = time - previous.splits[i];
      row.textContent = 'CP' + (i+1) + '   ' + fmtT(time/1000) + '   ' + (diff > 0 ? '+' : '') + (diff/1000).toFixed(3) + 's';
      details.append(row);
    });
    wrap.append(details);
  }
  return pause;
}
