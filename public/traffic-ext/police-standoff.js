// 차에서 내린 경찰관과 플레이어의 대치 (번들 밖 모듈, police-foot.js가 부른다): 언제 경고하고, 언제 붙잡고, 언제 삼단봉을 쓰는가.
// 경찰청 '경찰 물리력 행사의 기준과 방법에 관한 규칙'의 순서를 따른다: 먼저 말로 멈추라고 하고, 따르면 붙잡아 수갑을 채운다(subdue.js).
//   달아나거나 덤비면 경찰봉으로 팔과 다리를 친다. 그만두고 다시 가만히 서면 때리지 않고 붙잡는다.
// 경찰특공대는 경고도 대화도 없이 곧바로 때려눕혀 제압한다(게임 규칙으로 정한 것). 시간, 거리, 힘은 추정이다.
//
//   say(글)  경찰관이 한 말: 곁의 말풍선(police-foot.js). 없으면 알림 줄
//   mode  '' | 'warn' (멈추라고 한다) | 'yield' (3초 가만히 있었다: 붙잡으러 간다) | 'resist' (삼단봉)
import { REACH } from '../life/blow.js';

export const RULE = { stand: 3, pace: .45, grace: 1.5, hear: 10, forget: 5, far: 30, reach: 1.2, land: REACH.baton, gap: .5, beat: [1.15, 1.75], harm: 14, swat: 20, armour: .8, plate: .5 };

export function createStandoff({ lifeText = k => k, onToast, panel = () => {}, say = m => onToast?.(m) }) {
  let mode = '', still = 0, moved = 0, t = 0, away = 0, own = false, hard = false, told = false;
  const show = o => { if (o) { own = true; panel(o); } else if (own) { own = false; panel(null); } };
  const enter = m => { mode = m; t = 0; still = moved = 0; };
  function reset() { show(null); mode = ''; still = moved = t = away = 0; hard = told = false; }
  /** lvl, near: 플레이어를 보는 가장 가까운 경찰관까지(m), swat: 특공대원이 곁에 있다, pace: 플레이어의 빠르기, struck: 마지막 주먹 뒤 지난 초, held: 붙잡혔거나 제압되는 중,
   *  freed: 방금 뿌리쳤다, able: 두 발로 걷는 중(앉아 있거나 쓰러져 있으면 false), down: 쓰러졌다 */
  function step(dt, { lvl = 0, near = Infinity, swat = false, pace = 0, struck = Infinity, held = false, freed = false, able = true, down = false }) {
    if (!lvl) { if (mode || own) reset(); return mode; }
    if (down) { show(null); return mode; }
    away = near > RULE.far ? away + dt : 0; if (away > RULE.forget) { reset(); return mode; }
    t += dt; const quiet = pace < RULE.pace && struck > .6; still = quiet ? still + dt : 0;
    if (swat && !hard) { hard = true; if (!held && mode !== 'resist') enter('resist'); onToast?.(lifeText('swatHit')); }
    if (freed && mode !== 'resist') enter('resist');
    if (!mode) { if (near < RULE.hear) { enter('warn'); say(lifeText('copStop')); } }
    else if (mode === 'warn') {
      if (!quiet && t > RULE.grace) moved += dt;                                     // 듣고 멈출 틈을 준다
      if (struck < t && struck < .5 || moved > .7) { enter('resist'); if (!told) { told = true; say(lifeText('baton')); } } else if (still >= RULE.stand) enter('yield');
    } else if (mode === 'yield') { if (!held && (!quiet && able && t > .3)) enter('resist'); }
    else if (!hard && !held && still >= RULE.stand) enter('yield');
    if (held || !able && mode !== 'warn') show(null);
    else if (mode === 'warn') show({ title: '경찰관이 멈추라고 합니다', line: '3초 동안 가만히 서 있으면 붙잡혀 체포됩니다', k: still / RULE.stand });
    else if (mode === 'yield') show({ title: '가만히 서 있습니다', line: '경찰관이 붙잡으러 옵니다' });
    else if (mode === 'resist' && !hard && (still > .4 || t < 3.2)) show({ title: '경찰관이 삼단봉을 꺼냈습니다', line: '가만히 서면 멈추고, 계속 맞서면 쓰러질 때까지 때립니다', k: still / RULE.stand });
    else show(null);
    return mode;
  }
  return {
    step, reset, get mode() { return mode; }, get hard() { return hard; },
    /** 지금 때려도 되나: 멈춰 선 사람은 때리지 않는다. 특공대는 가리지 않는다 */
    beats: swat => mode === 'resist' && (swat || still < .35),
    get still() { return still; },
    dispose: reset,
  };
}
