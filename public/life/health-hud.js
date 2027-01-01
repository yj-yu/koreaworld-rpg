// 내 체력 표시: 다쳤을 때만 작은 막대, 쓰러지면 화면 아래 가운데에 지금 무엇을 기다리는지 (carjack/carjack.js가 매 프레임 부른다).
//   쓰러져 있는 동안 같은 자리에 뜨는 동네 소식 카드(news.js #nw-here)는 숨긴다. 소식은 폰 뉴스 앱에 남는다.
const LINE = { down: '119에 신고했어요. 구급대를 기다리는 중', claimed: '구급차가 오고 있어요', near: '구급대원이 오고 있어요', treating: '구급대원이 치료하고 있어요',
  police: '경찰관이 연행하러 오고 있어요', air: '응급헬기가 오고 있어요', foot: '119 구조대가 걸어서 오고 있어요' }; // air, foot: 구급차 대신 오는 쪽 (항목의 means, traffic-ext/ambulance.js)
const HEART = 'M12 20.5 4.6 13.2a4.9 4.9 0 0 1 0-6.9 4.9 4.9 0 0 1 6.9 0l.5.5.5-.5a4.9 4.9 0 0 1 6.9 6.9z';
const CSS = `#health{position:fixed;z-index:44;pointer-events:none;right:var(--end-x,16px);top:calc(var(--profile-top,16px) + 68px);width:150px;color:var(--task-text,#f6f9fd);
font:600 12px/1.3 var(--task-font,"Pretendard Variable",system-ui,sans-serif);filter:drop-shadow(0 1px 2px #041228) drop-shadow(0 1px 4px #0c1927c7)}
#health[hidden]{display:none}#health .row{display:flex;align-items:center;gap:6px}#health svg{width:16px;height:16px;fill:#ff8d86;flex:none}
#health i{flex:1;height:6px;border-radius:3px;background:linear-gradient(90deg,#ff8d86 var(--hp),#c7daff40 0)}#health b{min-width:34px;text-align:right}
#health p,#health strong{display:none;margin:0}
body.explore:has(#wanted:not([hidden])) #health:not(.down){top:calc(var(--profile-top,16px) + 122px)}
#health.down{right:auto;top:auto;left:50%;bottom:calc(64px + var(--mb-b,0px));transform:translateX(-50%);width:max-content;max-width:calc(100vw - 32px);padding:12px 16px;border-radius:14px;text-align:center;
background:var(--task-bg,rgb(10 17 28 / 94%));border:1px solid var(--line-hi,rgb(255 255 255 / 22%));filter:none}
#health.down .row{display:none}#health.down strong{display:block;font-size:16px}#health.down p{display:block;margin-top:4px;font-size:14px;font-weight:500;color:var(--task-soft,#bfcee1)}
body.mb-touch #health.down{bottom:calc(22vh + var(--mb-b,0px))}body.mb-land #health.down{bottom:calc(20px + var(--mb-b,0px))}
body:has(#health.down:not([hidden])) #nw-here{visibility:hidden}
body:has(#carried:not([hidden])) #health.down{visibility:hidden}
body:has(#rc-fin[style*="flex"]) #health{visibility:hidden}`;

export function createHealthHud(D) {
  let el = null, shown = '', bar, num, line;
  function make() {
    const style = D.createElement('style'); style.textContent = CSS; D.head.append(style);
    el = D.createElement('div'); el.id = 'health'; el.hidden = true; el.setAttribute('role', 'status');
    el.innerHTML = `<div class="row"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${HEART}"/></svg><i></i><b></b></div><strong>정신을 잃고 쓰러졌어요</strong><p></p>`;
    bar = el.querySelector('i'); num = el.querySelector('b'); line = el.querySelector('p');
    D.body.append(el);
  }
  // CA: life/casualties.js 목록, me: 내가 쓰러져 있을 때의 항목
  return (CA, me, mode) => {
    if (!CA) return;
    const hp = Math.ceil(CA.hp('player')), state = me && (me.state === 'claimed' ? me.near ? 'near' : LINE[me.means] ? me.means : 'claimed' : CA.forPolice?.(me) ? 'police' : me.state), key = me ? state : hp < 100 && mode !== 'fly' ? 'hp' + hp : '';
    if (!me && hp > 0 && hp < 35 && mode !== 'fly') globalThis.__koopSfx?.hold?.('heart', .5 * (1 - hp / 45), undefined, undefined, { rate: 1.25 - hp / 120 }); // 크게 다쳤을 때 제 심장 소리
    if (key === shown) return;
    shown = key; if (!el) make();
    el.hidden = !key; el.classList.toggle('down', !!me);
    el.style.setProperty('--hp', hp + '%'); num.textContent = hp;
    el.setAttribute('aria-label', '체력');
    line.textContent = me ? LINE[state] || '' : '';
  };
}
