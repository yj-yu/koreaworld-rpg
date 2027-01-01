// What the player sees and presses in the MILES exercise: the two squads and the clock, the sight, rounds and verdict, a card before
// and after, and on a phone two buttons. Korean is the source text; public/i18n/en.json has the English.
import { ROUNDS, clockText } from './miles-rules.js';

// whole phrases, since single words such as 단발 mean something else elsewhere in the game
export const SAID = ['판정: 정상', '판정: 경상', '판정: 중상', '판정: 사망'], HITS = ['적중', '적중: 경상', '적중: 중상', '적중: 사망'];
const NAMES = ['청팀', '홍팀'], WHY = { out: ['상대 분대 전원 아웃', '우리 분대 전원 아웃'], flag: ['깃발을 지켜 냄', '깃발을 빼앗김'], time: ['시간 종료', '시간 종료'] };
const CSS = `#miles{position:fixed;inset:0;z-index:43;pointer-events:none;color:#f6f9fd;font:600 15px/1.35 var(--task-font,"Pretendard Variable",system-ui,sans-serif);text-shadow:0 1px 3px rgb(0 0 0/75%)}
#miles[hidden],#miles [hidden]{display:none!important}
#miles .top{position:absolute;top:calc(66px + var(--mb-t,0px));left:50%;transform:translateX(-50%);display:flex;align-items:center;gap:12px;padding:7px 14px;border-radius:12px;background:rgb(10 17 28/78%);font-variant-numeric:tabular-nums;white-space:nowrap}
#miles .top b{min-width:1.4em;text-align:center;font-size:20px}#miles .blue{color:#8dbaff}#miles .red{color:#ff9a8f}#miles .clock{min-width:3em;text-align:center;font-size:17px}
#miles .flag{position:absolute;top:calc(116px + var(--mb-t,0px));left:50%;transform:translateX(-50%);font-size:14px;white-space:nowrap}
#miles .sight{position:absolute;left:50%;top:50%;width:26px;height:26px;margin:-13px 0 0 -13px;opacity:.9}#miles .sight path{fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;filter:drop-shadow(0 0 1px #000)}
#miles .sight .hit{stroke:#ffd34d;opacity:0}#miles .sight.on .hit{opacity:1}#miles .told{position:absolute;left:50%;top:calc(50% + 24px);transform:translateX(-50%);color:#ffd34d;font-size:15px;white-space:nowrap}
#miles .gun{position:absolute;right:calc(20px + var(--mb-r,0px));bottom:calc(20px + var(--mb-b,0px));text-align:right;padding:8px 14px;border-radius:12px;background:rgb(10 17 28/78%);font-variant-numeric:tabular-nums}#miles .gun b{font-size:22px}#miles .gun p{margin:0;font-size:13px;color:#cfdaea}#miles .gun .bad{color:#ffb38a}
#miles .card{position:absolute;left:50%;top:22%;transform:translateX(-50%);width:max-content;max-width:min(460px,calc(100vw - 32px));box-sizing:border-box;padding:14px 20px;border-radius:14px;background:rgb(10 17 28/88%);text-align:center}
#miles .card strong{display:block;font-size:21px}#miles .card p{margin:6px 0 0;font-size:14px;font-weight:500;color:#cfdaea;text-wrap:balance}
#miles .edge{position:absolute;inset:0;box-shadow:inset 0 0 90px 10px rgb(255 120 50/60%);opacity:0;transition:opacity .5s}#miles .edge.on{opacity:1;transition:none}
#miles .veil{position:absolute;inset:0;background:#05070b;opacity:0;transition:opacity .28s}#miles .veil.on{opacity:1}
#miles button{pointer-events:auto;border:0;color:#fff;font:inherit;cursor:pointer;touch-action:none;-webkit-user-select:none;user-select:none}
#miles .out{position:absolute;right:calc(20px + var(--mb-r,0px));bottom:calc(122px + var(--mb-b,0px));min-height:36px;padding:0 13px;border-radius:12px;background:rgb(10 17 28/78%);font-size:13px;white-space:nowrap}#miles .out:hover{background:rgb(38 52 74/90%)}#miles .out:active{background:rgb(60 80 110/90%)}
#miles .pad{display:none}body.mb-touch #miles .pad{display:block}#miles .pad button{position:absolute;display:grid;place-items:center;border-radius:50%;background:rgb(16 27 45/72%);box-shadow:inset 0 0 0 1.5px rgb(255 255 255/38%)}#miles .pad button.on{background:rgb(64 110 190/85%)}#miles .pad svg{width:46%;height:46%;fill:none;stroke:#fff;stroke-width:2;stroke-linecap:round;stroke-linejoin:round}
#miles .fire{right:calc(22px + var(--mb-r,0px));bottom:calc(96px + var(--mb-b,0px));width:78px;height:78px}#miles .low{right:calc(112px + var(--mb-r,0px));bottom:calc(84px + var(--mb-b,0px));width:58px;height:58px}#miles .mode{right:calc(108px + var(--mb-r,0px));bottom:calc(154px + var(--mb-b,0px));width:52px;height:52px;font-size:13px}
body.mb-touch #miles .gun{padding:5px 11px}body.mb-touch #miles .gun b{font-size:17px}
body.mb-touch:not(.mb-land) #miles .top{top:calc(150px + var(--mb-t,0px))}body.mb-touch:not(.mb-land) #miles .flag{top:calc(248px + var(--mb-t,0px))}body.mb-touch #miles .out{min-height:44px;bottom:auto;right:auto;top:calc(64px + var(--mb-t,0px));left:calc(50% + 134px)}body.mb-touch:not(.mb-land) #miles .out{top:calc(198px + var(--mb-t,0px));left:50%;transform:translateX(-50%)}body.mb-touch:not(.mb-land) #miles .card{top:calc(254px + var(--mb-t,0px))}
body.miles-on :is(#mb-actions,#explore-use:not(.miles-keep)){visibility:hidden}`;
const HTML = `<div class="veil"></div><div class="edge"></div><div class="top"><span class="blue"></span><b class="blue n0"></b><span class="clock"></span><b class="red n1"></b><span class="red"></span></div><div class="flag"></div>
<svg class="sight" viewBox="0 0 26 26" aria-hidden="true"><path d="M13 1v7M13 18v7M1 13h7M18 13h7"/><path class="hit" d="M5 5l5 5M21 5l-5 5M5 21l5-5M21 21l-5-5"/></svg><div class="told"></div>
<div class="gun"><b></b><p class="how"></p><p class="me"></p></div><div class="card" role="status"><strong></strong><p></p><p></p></div><button type="button" class="out"></button>
<div class="pad"><button type="button" class="fire"><svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="6"/><path d="M12 2v5M12 17v5M2 12h5M17 12h5"/></svg></button><button type="button" class="low"><svg viewBox="0 0 24 24"><path d="M12 3v11M7 10l5 5 5-5M5 20h14"/></svg></button><button type="button" class="mode"></button></div>`;

/** on: { fire(down), low(), mode(), leave() } */
export function openHud(on) {
  const D = document, el = D.createElement('div'), css = D.createElement('style'), seen = new Map(); css.textContent = CSS; el.id = 'miles'; el.innerHTML = HTML; D.head.append(css); D.body.append(el); D.body.classList.add('miles-on');
  const q = s => el.querySelector(s), put = (s, text) => { if (seen.get(s) === text) return; seen.set(s, text); q(s).textContent = text; }, show = (s, yes) => q(s).toggleAttribute('hidden', !yes);
  put('span.blue', NAMES[0]); put('span.red', NAMES[1]); put('.out', '장비 반납'); const touch = D.body.classList.contains('mb-touch');
  for (const [s, label] of [['.fire', '레이저 쏘기'], ['.low', '앉기와 서기'], ['.mode', '한 발과 세 발 바꾸기']]) q(s).setAttribute('aria-label', label);
  const press = (s, down, up) => { const b = q(s); b.addEventListener('pointerdown', e => { e.preventDefault(); e.stopPropagation(); try { b.setPointerCapture(e.pointerId); } catch { /* the finger is already gone */ } if (up) b.classList.add('on'); down(); }); if (up) for (const k of ['pointerup', 'pointercancel', 'lostpointercapture']) b.addEventListener(k, () => { b.classList.remove('on'); up(); }); b.addEventListener('contextmenu', e => e.preventDefault()); };
  press('.fire', () => on.fire(true), () => on.fire(false)); press('.low', on.low); press('.mode', on.mode); q('.out').addEventListener('click', e => { e.stopPropagation(); on.leave(); });
  let hitT = 0, edgeT = 0;
  return {
    el,
    /** v: { left: [blue, red], clock, side, flag: { side, held, need }, rounds, burst, state, low, out, live } */
    show(v, dt) {
      put('.n0', String(v.left[0])); put('.n1', String(v.left[1])); put('.clock', clockText(v.clock)); show('.flag', v.flag.side != null && v.live); if (v.flag.side != null) put('.flag', `${NAMES[v.flag.side]} 깃발 ${Math.floor(v.flag.held)}/${v.flag.need}초`);
      put('.gun b', `${v.rounds}/${ROUNDS}`); put('.how', v.burst ? '세 발' : '한 발'); put('.mode', v.burst ? '세 발' : '한 발'); put('.me', SAID[v.state]); q('.me').classList.toggle('bad', v.state > 0); q('.low').classList.toggle('on', v.low);
      show('.sight', !v.out && v.live); show('.pad', !v.out && v.live); show('.gun', !v.out || !touch);
      if ((hitT -= dt) <= 0) { q('.sight').classList.remove('on'); put('.told', ''); } if ((edgeT -= dt) <= 0) q('.edge').classList.remove('on');
    },
    card(title, line = '', more = '') { show('.card', !!title); if (title) { put('.card strong', title); put('.card p', line); put('.card p:last-child', more); } },
    brief(s, need) { this.card(`${s}초 뒤에 시작합니다`, `상대 분대를 모두 아웃시키거나 가운데 건물의 깃발을 ${need}초 동안 지키면 이깁니다`, touch ? '오른쪽 단추로 쏘고 앉습니다. 레이저라서 아무도 다치지 않습니다' : '클릭이나 Q로 쏘기, 오른쪽 클릭 조준, T 앉기, N 한 발과 세 발. 레이저라서 아무도 다치지 않습니다'); },
    result(over, me) { this.card(over.won == null ? '비겼습니다' : over.won === me.side ? '이겼습니다' : '졌습니다', WHY[over.why][over.won === me.side ? 0 : 1], `맞힌 수 ${me.hits}, 쏜 레이저 ${me.shots}발`); },
    hit(verdict) { hitT = .9; q('.sight').classList.add('on'); put('.told', verdict); }, struck() { edgeT = .35; q('.edge').classList.add('on'); }, veil(yes) { q('.veil').classList.toggle('on', yes); },
    close() { el.remove(); css.remove(); D.body.classList.remove('miles-on'); },
  };
}
