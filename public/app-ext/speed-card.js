// 새 그래픽(WebGPU) 시험 페이지의 속도 표시와, 지금 게임과 같은 길에서 한 번에 비교하는 기능.
// 시험 페이지에서는 늘, 기본 게임에서는 ?meter=1이거나 비교가 이어질 때만 받는다 (index.html).
const KEY = 'seoulworld-rpg.speed.v1', LATE = 10 * 60e3;
// 강남대로 한가운데에서 북쪽으로 (docs/WEBGPU.md의 기준 구간)
const ROAD = { x: 4358, z: 7544, heading: 343 * Math.PI / 180 }, SPEED = 16, STILL = 10, DRIVE = 12;
const wait = ms => new Promise(done => setTimeout(done, ms));
const until = async (ok, ms = 250) => { let v; while (!(v = ok())) await wait(ms); return v; };
const load = () => { try { const s = JSON.parse(sessionStorage.getItem(KEY)); return s && Date.now() - s.at < LATE ? s : null; } catch { return null; } };
const save = s => { try { s ? sessionStorage.setItem(KEY, JSON.stringify(s)) : sessionStorage.removeItem(KEY); return true; } catch { return false; } };

export function summary(gaps, work = []) {
  if (!gaps.length) return null;
  const sorted = [...gaps].sort((a, b) => a - b), mean = a => a.reduce((x, y) => x + y, 0) / a.length;
  return { ms: mean(gaps), slow: sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * .99))], longest: sorted.at(-1), work: work.length ? mean(work) : 0 };
}
// 같은 계산을 시켜 기기가 그때 얼마나 바빴는지 본다. 두 측정에서 크게 다르면 비교를 믿기 어렵다.
export function chore() {
  let best = Infinity;
  for (let k = 0; k < 5; k++) { const from = performance.now(); let x = 1; for (let i = 0; i < 2e6; i++) x = (x * 16807) % 2147483647; best = Math.min(best, performance.now() - from + (x < 0)); }
  return best;
}
export const shaky = (a, b) => a > 0 && b > 0 && Math.max(a, b) / Math.min(a, b) > 1.4;
export const pages = here => /webgpu\.html$/.test(here) || globalThis.__koopClassic ? './?gl=1' : './webgpu.html?';

// 한 줄 결론. 이동 평균이 비슷하면 느린 1%로 가른다. 두 쪽 모두 화면 주사율에 막힌 경우도 여기서 '비슷'이 된다.
export function verdict({ now, new: next } = {}) {
  if (next?.closed) return ['새 그래픽은 재는 중에 브라우저가 페이지를 닫았습니다'];
  if (now?.closed) return ['지금 게임은 재는 중에 브라우저가 페이지를 닫았습니다'];
  if (!now || !next) return ['두 그래픽을 비교하지 못했습니다'];
  const mean = now.drive.ms / next.drive.ms, slow = now.drive.slow / next.drive.slow;
  const gain = Math.abs(mean - 1) >= .08 ? mean : Math.abs(slow - 1) >= .15 ? slow : 1;
  return gain > 1 ? ['새 그래픽이 {0}배 빠릅니다', gain.toFixed(gain < 1.1 ? 2 : 1)] : gain < 1 ? ['새 그래픽이 {0}배 느립니다', (1 / gain).toFixed(gain > .91 ? 2 : 1)] : ['두 그래픽의 속도가 비슷합니다'];
}
// 끊기면 두 그래픽 모두 화면을 스스로 낮춘다. 그린 점의 수가 크게 다르면 속도만으로는 견줄 수 없다.
export function sharper({ now, new: next } = {}) {
  const k = next?.pixels / now?.pixels;
  return k >= 1.25 ? ['새 그래픽이 점을 {0}배 더 많이 그렸습니다', k.toFixed(1)] : k <= .8 ? ['지금 게임이 점을 {0}배 더 많이 그렸습니다', (1 / k).toFixed(1)] : null;
}
// 그대로 붙여 보낼 수 있는 결과 글. 자리나 이름처럼 사람을 알 수 있는 것은 넣지 않는다.
export function report(results, { device = '', reason = '', note = '', at = new Date() } = {}, tr = s => s) {
  const names = { now: '지금 게임', new: '새 그래픽' }, [line, number] = verdict(results), ms = v => v < 10 ? v.toFixed(1) : String(Math.round(v));
  const lines = ['KO-OP ' + tr('그래픽 비교'), tr(line.replace('{0}', number))];
  const more = sharper(results);
  if (more) lines.push(tr(more[0].replace('{0}', more[1])));
  if (note) lines.push(tr(note));
  for (const k of ['now', 'new']) {
    const r = results[k];
    if (!r?.drive) continue;
    lines.push('', tr(names[k]), `${tr('이동할 때 평균')}: ${ms(r.drive.ms)} ms (${Math.round(1000 / r.drive.ms)} fps)`, `${tr('이동할 때 느린 1%')}: ${ms(r.drive.slow)} ms`,
      `${tr('서 있을 때 평균')}: ${ms(r.still.ms)} ms`, `${tr('가장 길게 멈춤')}: ${ms(Math.max(r.still.longest, r.drive.longest))} ms`, `${tr('프로세서가 쓴 시간')}: ${ms(r.drive.work)} ms`);
    if (r.about) lines.push(r.about);
  }
  lines.push('', ...[device, reason, at.toISOString().slice(0, 16) + 'Z'].filter(Boolean));
  return lines.join('\n');
}

export function speedCard(W = window) {
  const D = W.document, G = () => W.__game, R = () => W.__koopRenderer;
  const kind = () => R() ? 'new' : 'now', gaps = [], work = [];
  const tr = s => W.__i18n?.tr?.(s) ?? s;
  let open = false, busy = '', results = null, note = '', reason = '', sent = '', byHand = false, last = 0;
  const root = D.createElement('div');
  root.id = 'speed-card';
  root.innerHTML = `<style>
#speed-card{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 4px);transform:translateX(-50%);display:flex;flex-direction:column-reverse;align-items:center;z-index:60;font:600 12px/1.35 system-ui,sans-serif;color:#fff;text-align:center}
@media(max-width:500px){#speed-card{left:45%}}
#speed-card button{font:inherit;color:inherit;border:0;border-radius:10px;background:rgba(15,23,42,.78);padding:5px 10px;min-height:30px;touch-action:manipulation}
#speed-card button:active{background:rgba(51,65,85,.95)}
#speed-card .box[hidden]{display:none}#speed-card .box{margin-bottom:4px;padding:10px;border-radius:12px;background:rgba(15,23,42,.92);width:min(320px,88vw);box-sizing:border-box;text-align:left;font-weight:500}
#speed-card table{width:100%;border-collapse:collapse;margin:6px 0;font-variant-numeric:tabular-nums}#speed-card td{padding:2px 0}#speed-card td+td{text-align:right}
#speed-card .go,#speed-card .send,#speed-card .mirror{width:100%;min-height:40px;background:#2563eb;margin-top:6px}#speed-card .send{background:#15803d}#speed-card .mirror{background:#334155}#speed-card pre{margin:6px 0 0;max-height:30vh;overflow:auto;white-space:pre-wrap;user-select:text;-webkit-user-select:text;font:11px/1.4 ui-monospace,monospace}</style><button type="button" class="chip" aria-expanded="false"></button><div class="box" hidden></div>`;
  const chip = root.querySelector('.chip'), box = root.querySelector('.box');
  const n = v => v == null || !Number.isFinite(v) ? '-' : v < 10 ? v.toFixed(1) : String(Math.round(v));
  const row = (label, ...cells) => `<tr><td>${label}</td>${cells.map(c => `<td>${c}</td>`).join('')}</tr>`;
  // 비침은 셰이더부터 달라서 페이지를 다시 열어야 바뀐다. 자리는 저장 기록이 지킨다.
  const mirrored = () => new URLSearchParams(W.location.search).get('mirror') === '1';
  function mirror() {
    const q = new URLSearchParams(W.location.search);
    if (mirrored()) q.delete('mirror'); else q.set('mirror', '1');
    W.__koopGo?.(); // 비침 단추를 눌러 그래픽 설정을 바꿀 때만
    W.location.search = q;
  }
  const both = f => [f(results.now), f(results.new)].map(v => n(v) + ' ms');
  // 화면 조건: 같은 숫자라도 더 작은 화면으로 잰 것이면 뜻이 다르다
  const about = () => {
    const canvas = D.getElementById('c'), picture = R()?.picture, info = R()?.backend?.device?.adapterInfo;
    return [canvas && `${canvas.width} x ${canvas.height}`, picture?.scale && `${Math.round(picture.scale * 100)}%`, picture?.tier || G()?.env?.quality, picture && mirrored() && 'mirror=1', info && [info.vendor, info.architecture].filter(Boolean).join(' ')].filter(Boolean).join(', ');
  };
  const pixels = () => { const canvas = D.getElementById('c'); return canvas ? canvas.width * canvas.height * (R()?.picture?.scale || 1) ** 2 : 0; };
  const text = () => report(results, { note, reason, device: `${W.navigator.userAgent}, ${W.screen?.width} x ${W.screen?.height} @${W.devicePixelRatio}` }, tr);
  async function send() {
    const message = text(), phone = W.matchMedia?.('(pointer: coarse)').matches;
    try {
      if (phone && W.navigator.share) await W.navigator.share({ text: message });
      else { await W.navigator.clipboard.writeText(message); sent = '복사했습니다. 붙여 넣어 보내면 됩니다.'; }
    } catch (e) { if (e?.name !== 'AbortError') { byHand = true; sent = '아래 글을 길게 눌러 복사하세요.'; } }
    paint();
  }
  function paint() {
    const s = summary(gaps, work);
    chip.textContent = busy || (s ? `${Math.round(1000 / s.ms)} fps, ${n(s.ms)} ms` : '...');
    if (!open) return;
    const canvas = D.getElementById('c'), size = canvas ? `${canvas.width} x ${canvas.height}` : '-';
    const [line, number] = results ? verdict(results) : [], more = results && sharper(results);
    const scale = R()?.picture?.scale, table = results?.now?.drive && results?.new?.drive
      ? row('', '지금 게임', '새 그래픽') + row('서 있을 때 평균', ...both(r => r.still.ms)) + row('이동할 때 평균', ...both(r => r.drive.ms)) + row('이동할 때 느린 1%', ...both(r => r.drive.slow)) + row('가장 길게 멈춤', ...both(r => Math.max(r.still.longest, r.drive.longest))) + row('프로세서가 쓴 시간', ...both(r => r.drive.work))
      : row('그래픽', R() ? '새 그래픽 (WebGPU)' : '지금 게임 (WebGL)') + (s ? row('한 장면 평균', n(s.ms) + ' ms') + row('느린 1%', n(s.slow) + ' ms') + row('가장 길게 멈춤', n(s.longest) + ' ms') + row('프로세서가 쓴 시간', n(s.work) + ' ms') : '') + row('화면 크기', size + (scale ? ` (${Math.round(scale * 100)}%)` : ''));
    box.innerHTML = `${line ? `<b>${tr(line.replace('{0}', number))}</b>` : ''}${more ? `<div>${tr(more[0].replace('{0}', more[1]))}</div>` : ''}${note ? `<div>${note}</div>` : ''}<table>${table}</table>${results ? `<button type="button" class="send">결과 보내기</button>${sent ? `<div>${sent}</div>` : ''}${byHand ? '<pre translate="no"></pre>' : ''}` : ''}${busy || !R() ? '' : `<button type="button" class="mirror" aria-pressed="${mirrored()}">${mirrored() ? '젖은 길과 유리의 비침 끄기' : '젖은 길과 유리의 비침 켜기'}</button><div style="opacity:.75;margin-top:2px">페이지를 다시 엽니다. 켜면 조금 느려질 수 있습니다.</div>`}${busy ? '' : '<button type="button" class="go">지금 게임과 비교하기 (약 1분)</button><div style="opacity:.75;margin-top:6px">강남대로로 옮겨 재고, 끝나면 있던 자리로 돌아옵니다. 숫자가 작을수록 부드럽습니다.</div>'}`;
    const pre = box.querySelector('pre');
    if (pre) pre.textContent = text();
  }
  chip.onclick = () => { open = !open; box.hidden = !open; chip.setAttribute('aria-expanded', open); paint(); };
  box.onclick = e => { if (e.target.closest('.go')) start(); else if (e.target.closest('.send')) send(); else if (e.target.closest('.mirror')) mirror(); };
  const frame = now => {
    // 다른 탭에 가려졌던 동안은 세지 않는다
    if (last && now - last < 5000 && !D.hidden) { gaps.push(now - last); work.push(G()?.workMs || 0); if (!sampling && gaps.length > 240) { gaps.shift(); work.shift(); } }
    last = D.hidden ? 0 : now;
    W.requestAnimationFrame(frame);
  };
  let sampling = false;
  async function sample(seconds, each) {
    gaps.length = work.length = 0; sampling = true;
    const from = performance.now(); let was = from;
    await new Promise(done => { const step = () => { const now = performance.now(); each?.(Math.min(.1, (now - was) / 1000)); was = now; now - from < seconds * 1000 ? W.requestAnimationFrame(step) : done(); }; W.requestAnimationFrame(step); });
    sampling = false;
    return summary(gaps, work);
  }
  const face = st => { st.camYaw = -ROAD.heading; st.yaw = st.camYaw + Math.PI; st.camPitch = .28; };
  async function measure() {
    const g = G(), { st } = g;
    busy = '측정 준비 중'; paint();
    if (await g.safeTeleport(ROAD.x, ROAD.z) === false) return null;
    face(st); await wait(12000);
    busy = '서서 재는 중'; paint();
    const before = chore();
    const still = await sample(STILL);
    busy = '움직이며 재는 중'; paint();
    const drive = await sample(DRIVE, dt => { st.pos.x += Math.sin(ROAD.heading) * SPEED * dt; st.pos.z -= Math.cos(ROAD.heading) * SPEED * dt; face(st); });
    return { still, drive, chore: (before + chore()) / 2, about: about(), pixels: pixels() };
  }
  let retry;
  async function start(state = null) {
    if (busy) return;
    const g = G(), p = g?.st?.pos;
    if (!p) return;
    results = null; note = reason = sent = ''; byHand = false;
    state ||= { at: Date.now(), place: { x: p.x, z: p.z, camYaw: g.st.camYaw, yaw: g.st.yaw }, results: {}, tries: retry || {} };
    retry = null;
    const other = state.results[kind()], tries = state.tries ||= {};
    // 첫 측정 도중 닫혔으면 다시 누른 자리에서 시작한다. 두 번 닫히면 그것이 결과다.
    let got = null;
    if (!other) {
      if (tries[kind()] >= 2) got = { closed: true };
      else { tries[kind()] = (tries[kind()] || 0) + 1; save({ ...state, at: Date.now() }); got = await measure(); }
    }
    if (got) state.results[kind()] = got;
    if (got && Object.keys(state.results).length < 2 && save({ ...state, at: Date.now() })) {
      const q = new URLSearchParams(W.location.search);
      for (const k of ['tier', 'time', 'gpu', 'meter']) q.delete(k);
      W.__koopGo?.(); // 사람이 재기를 눌렀다 (index.html)
      W.location.href = pages(W.location.pathname) + (q.size ? '&' + q : '');
      return;
    }
    save(null);
    results = state.results; busy = '';
    if (other) {
      note = '이 기기에서는 새 그래픽을 쓸 수 없어 지금 게임으로 열었습니다.';
      try { reason = 'WebGPU: ' + (W.navigator.gpu ? sessionStorage.getItem('seoulworld-rpg.gpu.why') || '?' : 'none'); } catch {}
    }
    else if (!got) note = '지금 자리에서는 강남대로로 갈 수 없어 재지 못했습니다.';
    else if (shaky(results.now?.chore, results.new?.chore)) note = '재는 동안 기기가 다른 일로 바빴습니다. 한 번 더 재면 더 정확합니다.';
    open = true; box.hidden = false; chip.setAttribute('aria-expanded', true); paint();
    await g.safeTeleport(state.place.x, state.place.z);
    for (const k of ['yaw', 'camYaw']) if (Number.isFinite(state.place[k])) g.st[k] = state.place[k];
  }
  D.body.append(root); W.requestAnimationFrame(frame); setInterval(paint, 1000);
  const pending = load();
  if (pending && !pending.results?.now && !pending.results?.new) {
    // 첫 결과가 없는 기록은 사람을 강남대로 옮기거나 다음 페이지를 열 이유가 아니다.
    retry = pending.tries; save(null);
  } else if (pending) (async () => {
    busy = '측정 준비 중'; paint();
    (await until(() => { const b = D.getElementById('start'); return b && !b.disabled && G()?.st ? b : null; })).click();
    await until(() => G().worldFrames > 2 && D.getElementById('loading')?.style?.display === 'none');
    busy = ''; start(pending);
  })();
  return { start, get results() { return results; } };
}
