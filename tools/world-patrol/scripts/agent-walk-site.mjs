// 에이전트 순찰 기록을 한 장짜리 보고 페이지로 묶는다 (npm run agent:walk -- site).
// out/agent-walk/site/ 에 index.html, img/(기록 화면), video/(걸으며 녹화한 영상)를 만든다. 이 폴더를 그대로 아티팩트로 올린다.
// 자료는 findings.jsonl 과 videos/index.jsonl 뿐이고, 페이지에는 그 둘에서 쓰는 칸만 넣는다.
import fs from 'node:fs';
import path from 'node:path';
import { readFindings } from './agent-walk.mjs';

const rows = f => (fs.existsSync(f) ? fs.readFileSync(f, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l)) : []);
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const SEV = { high: '높음', mid: '중간', low: '낮음' }, STATUS = { open: '조사 전', confirmed: '실제와 다름 확인', rejected: '오류 아님', 'needs-info': '자료 부족', fixed: '고침, PR 없음', 'pr-draft': 'PR 초안', pr: 'PR 열림', 'pr-merged': 'PR merge 됨', 'pr-closed': 'PR 닫힘 (merge 안 됨)', gone: '다른 commit 으로 사라짐', 'needs-decision': '확인됨, 고칠 방향 결정 필요', doubted: '고쳤으나 의문' };

// 영상이 수백 개로 쌓이면 복사는 느리고 자리를 두 배로 쓴다: 같은 디스크면 hard link, 안 되면 복사
const place = (src, dst) => { try { fs.linkSync(src, dst); } catch { fs.copyFileSync(src, dst); } };

export function buildSite(OUT) {
  const SITE = path.join(OUT, 'site');
  fs.rmSync(SITE, { recursive: true, force: true });
  fs.mkdirSync(path.join(SITE, 'img'), { recursive: true }); fs.mkdirSync(path.join(SITE, 'video'), { recursive: true });
  const files = ['index.html'];
  // 영상: 파일 이름의 한글을 빼고 v01.webm 처럼 옮긴다
  const vids = rows(path.join(OUT, 'videos', 'index.jsonl')).filter(v => fs.existsSync(path.join(OUT, 'videos', v.file))).map((v, i) => {
    const as = `video/v${String(i + 1).padStart(2, '0')}.webm`;
    place(path.join(OUT, 'videos', v.file), path.join(SITE, as)); files.push(as);
    return { ...v, as, n: i + 1 };
  });
  const put = (src, as) => { if (!src || !fs.existsSync(src)) return null; place(src, path.join(SITE, as)); files.push(as); return as; };
  const finds = readFindings().map(f => ({ ...f, img: put(f.shot, `img/${f.id}.jpg`), before: put(f.fix?.before, `img/${f.id}-before.jpg`), after: put(f.fix?.after, `img/${f.id}-after.jpg`), vid: vids.find(v => v.file === f.video) || null }));
  const bySev = L => [...L].sort((a, b) => ['high', 'mid', 'low'].indexOf(a.sev) - ['high', 'mid', 'low'].indexOf(b.sev));
  const live = f => !['pr-merged', 'rejected', 'gone'].includes(f.status), isPr = f => f.status.startsWith('pr') || f.status === 'fixed', n = s => finds.filter(f => f.sev === s && live(f)).length, open = finds.filter(live).length, count = st => finds.filter(f => f.status === st).length;
  const km = (vids.reduce((a, v) => a + (v.walked || 0), 0) / 1000).toFixed(2);
  const card = f => {
    const p = f.pose, cmd = `__game.shot(${p.lat}, ${p.lon}, ${p.heading}, ${p.eye}, ${p.pitch}, ${p.fov}, 0)`;
    return `<article class="case" data-sev="${f.sev}" data-status="${esc(f.status)}" id="case-${f.id.toLowerCase()}">
  ${f.img ? `<a class="shot" href="${f.img}"><img src="${f.img}" alt="${esc(f.title)}" loading="lazy" /></a>` : ''}
  <div class="body">
    <p class="meta"><span class="no">${f.id}</span><span class="sev">${SEV[f.sev] || f.sev}</span><span class="cat">${esc(f.cat)}</span><span class="st">${STATUS[f.status] || esc(f.status)}</span>${f.doubted ? '<span class="st" style="color:var(--high);border-color:var(--high)">수정에 의문</span>' : ''}</p>
    <h3>${esc(f.title)}</h3>
    <p class="where">${esc(f.place || '')}, ${p.lat}, ${p.lon}, ${esc(p.tod)}${f.world?.sha ? `, 본 commit ${esc(f.world.sha)}` : ''}${f.rechecks?.length ? `, 다시 봄 ${esc(f.rechecks.at(-1).world.sha)} (${f.rechecks.at(-1).result === 'gone' ? '사라짐' : '아직 있음'})` : ''}</p>
    <div class="more">
    ${f.note ? `<p class="note">${esc(f.note)}</p>` : ''}
    ${f.evidence ? `<div class="ev"><p class="evh">조사: ${STATUS[isPr(f) || f.status === 'gone' ? 'confirmed' : f.status]}${f.evidence.confidence ? `, 확신 ${({ high: '높음', medium: '중간', low: '낮음' })[f.evidence.confidence]}` : ''}</p><p>${esc(f.evidence.summary)}</p>${f.evidence.real ? `<p><b>실제:</b> ${esc(f.evidence.real)}</p>` : ''}${f.evidence.sources.length ? `<ul>${f.evidence.sources.map(x => `<li><a href="${esc(x.url)}">${esc(x.title)}</a> (${esc(x.license)}): ${esc(x.shows)}</li>`).join('')}</ul>` : ''}${f.evidence.cause ? `<p><b>원인:</b> ${esc(f.evidence.cause)}</p>` : ''}${f.evidence.blocked ? `<p><b>결정 필요:</b> ${esc(f.evidence.blocked)}</p>` : ''}${f.evidence.fix_hint ? `<p><b>고칠 방향:</b> ${esc(f.evidence.fix_hint)}</p>` : ''}</div>` : ''}
    ${f.fix ? `<div class="ev fx"><p class="evh">고침${f.fix.pr ? `: <a href="${esc(f.fix.pr)}">${esc(f.fix.pr.replace(/^https?:\/\/github\.com\//, ''))}</a>` : ''}</p>${f.fix.summary ? `<p>${esc(f.fix.summary)}</p>` : ''}${f.before && f.after ? `<div class="ba"><figure><img src="${f.before}" alt="고치기 전" loading="lazy" /><figcaption>전</figcaption></figure><figure><img src="${f.after}" alt="고친 뒤" loading="lazy" /><figcaption>후</figcaption></figure></div>` : ''}</div>` : ''}
    ${f.reopen ? `<div class="ev"><p class="evh" style="color:var(--high)">다시 엶</p><p>${esc(f.reopen.note)}</p></div>` : ''}
    </div>
    <button type="button" class="morebtn" hidden aria-expanded="false">더 보기</button>
    <div class="replay"><code>${esc(cmd)}</code><button type="button" data-copy="${esc(cmd)}">복사</button></div>
    ${f.vid ? `<p class="link"><a href="#walk-${f.vid.n}">이 장면이 찍힌 순찰 영상 ${f.vid.n}</a></p>` : ''}
  </div>
</article>`;
  };
  const walk = v => `<figure class="walk" id="walk-${v.n}">
  <video controls preload="none" src="${v.as}"></video>
  <figcaption><b>순찰 ${v.n}. ${esc(v.place || '')}</b><span>${v.walked} m, 영상 ${v.seconds}초 (${v.speed}배로 감음), ${esc(v.tod)}, ${esc(String(v.at).slice(0, 16).replace('T', ' '))} UTC</span><span>${v.from.join(', ')} 에서 ${v.to.join(', ')} 까지</span></figcaption>
</figure>`;
  const html = `<!DOCTYPE html>
<html lang="ko">
<head>
<meta charset="utf-8" />
<meta name="viewport" content="width=device-width, initial-scale=1" />
<title>세상 순찰 기록</title>
<meta name="claude:search" content="3D 도시 세상을 에이전트가 눈높이로 걸어 다니며 찾은 오류 목록과 순찰 영상을 모은 보고 페이지. 기록마다 화면, 위치, 심각도, 설명, 같은 시점을 다시 보는 명령이 있고 심각도로 걸러 볼 수 있다. 순찰 일지, 결함 보고서, QA 리포트." />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link href="https://fonts.googleapis.com/css2?family=IBM+Plex+Mono:wght@400;600&family=IBM+Plex+Sans+KR:wght@400;500;700&display=swap" rel="stylesheet" />
<style>
/* 배치: 순찰 일지. 위에 요약 한 줄, 그 아래 사건 카드(왼쪽 화면, 오른쪽 조서)가 세로로, 끝에 순찰 영상 격자. */
:root {
  --paper: #f3f4f1; --sheet: #ffffff; --ink: #18212b; --soft: #5b6672; --line: #d5d9d6; --badge: #1f4e8c;
  --high: #b3261e; --mid: #a86400; --low: #4a6178; --ok: #1e7a4c;
  --body: "IBM Plex Sans KR", "Apple SD Gothic Neo", "Malgun Gothic", sans-serif; --mono: "IBM Plex Mono", ui-monospace, Menlo, monospace;
}
@media (prefers-color-scheme: dark) { :root:not([data-theme="light"]) { color-scheme: dark; --paper: #12171d; --sheet: #1a2129; --ink: #e6eaee; --soft: #98a3ae; --line: #2c3742; --badge: #7fb0ee; --high: #ff8a80; --mid: #f0b458; --low: #9db4ca; --ok: #6fd3a0; } }
:root[data-theme="dark"] { color-scheme: dark; --paper: #12171d; --sheet: #1a2129; --ink: #e6eaee; --soft: #98a3ae; --line: #2c3742; --badge: #7fb0ee; --high: #ff8a80; --mid: #f0b458; --low: #9db4ca; --ok: #6fd3a0; }
* { box-sizing: border-box; }
body { margin: 0; background: var(--paper); color: var(--ink); font: 400 16px/1.65 var(--body); }
main { max-width: 1040px; margin: 0 auto; padding: 32px 20px 64px; display: flex; flex-direction: column; gap: 28px; }
header { display: flex; flex-direction: column; gap: 10px; border-bottom: 2px solid var(--ink); padding-bottom: 18px; }
.eyebrow { margin: 0; font: 600 12px/1 var(--mono); letter-spacing: .12em; color: var(--badge); }
h1 { margin: 0; font-size: 30px; line-height: 1.25; text-wrap: balance; }
h2 { margin: 0; font-size: 20px; }
header p.lead { margin: 0; color: var(--soft); max-width: 65ch; }
.tally { display: flex; flex-wrap: wrap; gap: 8px 22px; margin: 4px 0 0; padding: 0; list-style: none; font: 400 14px/1.4 var(--mono); font-variant-numeric: tabular-nums; }
.tally b { font-size: 22px; font-weight: 600; margin-right: 6px; }
.tally .high b { color: var(--high); } .tally .mid b { color: var(--mid); } .tally .low b { color: var(--low); }
.bar { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 12px; }
.filters { display: flex; flex-wrap: wrap; gap: 6px; }
button { font: 500 13px/1 var(--body); color: var(--ink); background: var(--sheet); border: 1px solid var(--line); border-radius: 4px; padding: 8px 12px; cursor: pointer; }
button:hover { border-color: var(--ink); } button:focus-visible, a:focus-visible { outline: 2px solid var(--badge); outline-offset: 2px; }
button[aria-pressed="true"] { background: var(--ink); color: var(--paper); border-color: var(--ink); }
.cases { display: flex; flex-direction: column; gap: 16px; }
.case { display: grid; align-items: start; grid-template-columns: minmax(0, 5fr) minmax(0, 6fr); background: var(--sheet); border: 1px solid var(--line); border-left: 6px solid var(--low); }
.case[data-sev="high"] { border-left-color: var(--high); } .case[data-sev="mid"] { border-left-color: var(--mid); }
.case[hidden] { display: none; }
.shot { display: block; background: #0c1116; } .shot img { display: block; width: 100%; height: auto; max-width: 100%; object-fit: cover; aspect-ratio: 16 / 9; }
.body { padding: 16px 18px; display: flex; flex-direction: column; gap: 8px; min-width: 0; }
.body p, .body h3 { margin: 0; }
.meta { display: flex; flex-wrap: wrap; gap: 8px; align-items: center; font: 600 12px/1 var(--mono); }
.meta .no { color: var(--badge); } .meta .sev { padding: 4px 7px; border-radius: 3px; color: var(--sheet); background: var(--low); }
.case[data-sev="high"] .sev { background: var(--high); } .case[data-sev="mid"] .sev { background: var(--mid); }
.meta .cat, .meta .st { padding: 3px 7px; border: 1px solid var(--line); border-radius: 3px; color: var(--soft); font-weight: 400; }
h3 { font-size: 18px; line-height: 1.4; text-wrap: balance; }
.where { font: 400 12.5px/1.5 var(--mono); color: var(--soft); overflow-wrap: anywhere; }
.note { font-size: 15px; max-width: 65ch; }
.replay { display: flex; gap: 8px; align-items: center; } .replay code { flex: 1; min-width: 0; overflow-x: auto; white-space: nowrap; font: 400 12.5px/1 var(--mono); padding: 9px 10px; background: var(--paper); border: 1px solid var(--line); border-radius: 4px; }
a { color: var(--badge); } .link { font-size: 14px; }
.more { display: flex; flex-direction: column; gap: 8px; } .more.fold { max-height: 8.6em; overflow: hidden; -webkit-mask-image: linear-gradient(#000 62%, transparent); mask-image: linear-gradient(#000 62%, transparent); }
.morebtn { align-self: flex-start; padding: 6px 10px; color: var(--badge); }
details.done { border-top: 1px solid var(--line); padding-top: 14px; } details.done > summary { cursor: pointer; font: 700 20px/1.4 var(--body); } details.done > summary span { font: 400 14px/1 var(--mono); color: var(--soft); margin-left: 8px; }
details.done .cases { margin-top: 16px; } details.done .case { opacity: .85; }
.ev { border-top: 1px solid var(--line); padding-top: 10px; display: flex; flex-direction: column; gap: 6px; font-size: 14.5px; } .ev ul { margin: 0; padding-left: 18px; } .ev li { overflow-wrap: anywhere; }
.evh { font: 600 12px/1.4 var(--mono); color: var(--badge); } .case[data-status="rejected"] { opacity: .72; } .case[data-status="pr-merged"] { border-left-color: var(--ok); } .fx .evh { color: var(--ok); }
.ba { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; } .ba figure { margin: 0; } .ba img { display: block; width: 100%; max-width: 100%; } .ba figcaption { font: 400 12px/1.6 var(--mono); color: var(--soft); }
.walks { display: grid; grid-template-columns: repeat(auto-fill, minmax(300px, 1fr)); gap: 16px; }
.walk { margin: 0; background: var(--sheet); border: 1px solid var(--line); display: flex; flex-direction: column; }
.walk video { display: block; width: 100%; aspect-ratio: 16 / 9; background: #0c1116; }
.walk figcaption { padding: 12px 14px; display: flex; flex-direction: column; gap: 2px; } .walk figcaption span { font: 400 12.5px/1.5 var(--mono); color: var(--soft); overflow-wrap: anywhere; }
.empty, footer { color: var(--soft); font-size: 14px; } footer { border-top: 1px solid var(--line); padding-top: 16px; max-width: 75ch; }
@media (max-width: 720px) { .case { grid-template-columns: 1fr; } h1 { font-size: 24px; } }
</style>
</head>
<body>
<main>
<header>
  <p class="eyebrow">KO-OP WORLD PATROL</p>
  <h1>세상 순찰 기록</h1>
  <p class="lead">에이전트가 시민 눈높이(1.6 m)로 실제 걷기 속도와 충돌 그대로 걸어 다니며 본 것 가운데, 세상이 잘못 만들어진 곳을 적었습니다. 화질이나 그리기 성능 문제는 여기 적지 않습니다.</p>
  <ul class="tally">
    <li><b>${open}</b>남은 기록</li><li><b>${count('confirmed')}</b>확인됨</li><li><b>${finds.filter(f => ['pr', 'pr-draft'].includes(f.status)).length}</b>PR 열림</li><li><b>${count('pr-merged')}</b>PR merge 됨</li><li class="high"><b>${n('high')}</b>높음</li><li class="mid"><b>${n('mid')}</b>중간</li><li class="low"><b>${n('low')}</b>낮음</li><li><b>${vids.length}</b>순찰 영상</li><li><b>${km}</b>km 걸음</li>
  </ul>
</header>
<section>
  <div class="bar"><h2>남은 기록</h2>
    <div class="filters" role="group" aria-label="심각도로 거르기">
      ${['all', 'high', 'mid', 'low'].map((k, i) => `<button type="button" data-f="${k}" aria-pressed="${!i}">${k === 'all' ? '모두' : SEV[k]} ${finds.filter(f => live(f) && (k === 'all' || f.sev === k)).length}</button>`).join('')}
    </div>
  </div>
</section>
<section class="cases">
${finds.some(live) ? bySev(finds.filter(live)).map(card).join('\n') : '<p class="empty">남은 기록이 없습니다.</p>'}
</section>
${finds.some(f => !live(f)) ? `<details class="done"><summary>처리된 기록<span>${finds.filter(f => !live(f)).length}건: PR merge 됨, 다른 commit 으로 사라짐, 오류 아님</span></summary>
<section class="cases">
${bySev(finds.filter(f => !live(f))).map(card).join('\n')}
</section></details>` : ''}
<section><h2>순찰 영상</h2></section>
<section class="walks">
${vids.length ? vids.map(walk).join('\n') : '<p class="empty">아직 영상이 없습니다.</p>'}
</section>
<footer>기록은 화면에서 본 것만 적었고, 원인은 따로 확인했다고 쓴 곳이 아니면 추정입니다. 실제 장소와 다르다는 판단 가운데 실제 자료로 확인하지 않은 것은 설명에 그렇게 적었습니다. 영상은 걷는 동안 세상 전체를 빨리 감아 찍은 것입니다. 고쳐진 기록은 같은 시점에서 다시 찍어 닫습니다.</footer>
</main>
<script>
document.querySelectorAll('[data-f]').forEach(b => b.addEventListener('click', () => {
  document.querySelectorAll('[data-f]').forEach(x => x.setAttribute('aria-pressed', String(x === b)));
  document.querySelectorAll('main > .cases .case').forEach(c => { c.hidden = b.dataset.f !== 'all' && c.dataset.sev !== b.dataset.f; });
}));
// 긴 기록은 접어 두고 '더 보기'로 편다. 넘치지 않는 기록에는 단추를 달지 않는다.
const fold = () => document.querySelectorAll('.more').forEach(m => {
  const b = m.nextElementSibling; if (b.dataset.open) return;
  m.classList.add('fold'); const long = m.scrollHeight > m.clientHeight + 8;
  m.classList.toggle('fold', long); b.hidden = !long;
});
document.querySelectorAll('.morebtn').forEach(b => b.addEventListener('click', () => {
  const m = b.previousElementSibling, open = m.classList.toggle('fold') === false;
  b.dataset.open = open ? '1' : ''; b.setAttribute('aria-expanded', String(open)); b.textContent = open ? '접기' : '더 보기';
}));
fold(); addEventListener('load', fold); document.fonts?.ready.then(fold);
document.querySelector('details.done')?.addEventListener('toggle', fold);
if (location.hash.startsWith('#case-') && document.querySelector('details.done ' + location.hash)) document.querySelector('details.done').open = true;
document.querySelectorAll('[data-copy]').forEach(b => b.addEventListener('click', async () => {
  try { await navigator.clipboard.writeText(b.dataset.copy); b.textContent = '복사됨'; } catch { b.textContent = '직접 골라 복사하세요'; }
  setTimeout(() => { b.textContent = '복사'; }, 1600);
}));
</script>
</body>
</html>
`;
  fs.writeFileSync(path.join(SITE, 'index.html'), html);
  return { dir: SITE, files, findings: finds.length, videos: vids.length };
}
