// Only the simulator decides who played. The contract, wallet and career
// stay on this device, just like the other jobs.
import { athlete, contractSheet, tr, won } from './athlete.js';
import { SEC, worth } from './pay.js';
import { HZ } from '../sites/jamsil-football/clock.js';
import { shirts, roles, teams } from '../sites/jamsil-football/match.js';
import { dress } from '../sites/jamsil-football/squad.js';

const stats = ['goals','passes','tackles','saves'];
const totals = ['games','ticks','earned','bonus','fixture','through',...stats];
const period = SEC.football()*HZ;
const valid = slot => Number.isInteger(slot) && slot>=0 && slot<22;
const positions = {GK:'골키퍼',RB:'오른쪽 풀백',CB:'중앙 수비수',LB:'왼쪽 풀백',DM:'수비형 미드필더',CM:'중앙 미드필더',RW:'오른쪽 윙어',ST:'스트라이커',LW:'왼쪽 윙어'};
const shirt = i => '#' + shirts[i%11] + ' ' + roles[i%11];
const mark = slot => tr(teams[+(slot>=11)]) + ' ' + shirt(slot);
export function profile(data) {
  if (!valid(data?.slot)) return null;
  const row = {slot:data.slot};
  for (const k of totals) row[k] = Number.isSafeInteger(data[k]) && data[k]>=0 ? data[k] : 0;
  row.bonus = Math.min(100,row.bonus);
  return row;
}

export function create(c,D) {
  const g = globalThis.__game, q = g.quests, duty = athlete(g,D);
  const gate = duty.home('잠실 주경기장 동문',37.51594482,127.07407353);
  // Played and not yet paid, in ticks. It belongs to the citizen who played
  // it, so it never enters the shared career record or the next body.
  let row = profile(q.state.football), previous, receipt, until = 0, unpaid = 0;
  const save = () => q.saveFootball(row);
  function kit() {
    if (!row) return;
    const slot = row.slot, {gear} = dress(slot).opts;
    c.st.costume = {id:'duty-football-'+slot, dress(p) {
      delete p.trim; delete p.outer; p.acc = {};
      return {gear};
    }};
  }
  function sign(slot) {
    if (!valid(slot) || duty.stopped || c.st.seat?.jamsilPlayer) return false;
    duty.cancel();
    previous = null;
    row = profile({...row,slot});
    kit(); save(); D.show(rest());
    return true;
  }
  function rest() {
    const contract = ['contract',row ? '계약과 기록' : '선수 계약',q.showDuty];
    if (!row) return {panel,setup:true,name:'프로축구 선수',line:'소속 팀과 등번호를 고르세요.',acts:[contract]};
    const signed = row;
    return {panel,setup:false,title:'⚽ '+mark(row.slot),name:gate.name,x:gate.x,z:gate.z,
      line:'선수 참가에서 테두리가 있는 등번호를 고르세요.',
      acts:[['stadium','동문 이동',()=>row===signed && duty.go(gate)],contract]};
  }
  function panel(parent,close) {
    const {add,box,select,confirm} = contractSheet(parent,'프로축구 선수',row,close);
    const team = select('소속 팀'), spot = select('등번호와 포지션');
    teams.forEach((t,i)=>{ add(team,'option',tr(t)).value=i; });
    roles.forEach((role,i)=>{ add(spot,'option',shirt(i)+' / '+tr(positions[role])).value=i; });
    team.value = +(row?.slot>=11);
    spot.value = row ? row.slot%11 : 9;
    add(box,'p',tr(gate.name));
    if (row) {
      const record = add(box,'div','','q-pro-stats');
      add(record,'b',tr('통산 기록')+'   /   '+tr('{n}경기').replace('{n}',row.games)+'   /   '+tr('{m}분 {s}초').replace('{m}',Math.floor(row.ticks/(HZ*60))).replace('{s}',Math.floor(row.ticks/HZ)%60));
      const line = (a,x,b,y)=>add(record,'div',tr(a)+' '+x+'   /   '+tr(b)+' '+y);
      line('개인 득점',row.goals,'패스 성공',row.passes);
      line('태클 성공',row.tackles,'선방',row.saves);
      add(record,'strong',tr('누적 보수')+'   '+won(row.earned));
    }
    add(box,'small',tr('계약한 자리에서 직접 뛴 시간 1분마다 보수와 경험치를 받아요. 득점, 패스 성공, 태클 성공, 선방에는 성과급이 붙어요.'));
    add(box,'small',tr('보수는 2025년 K리그1 국내 선수 평균 연봉을 게임 시간에 맞춰 나눈 추정치입니다.'));
    if (c.st.seat?.jamsilPlayer) {
      team.disabled = spot.disabled = true;
      add(box,'small',tr('경기에서 나온 뒤 계약을 바꿀 수 있어요.'));
      add(box,'button',tr('닫기')).onclick = close;
    } else confirm(()=>sign(+team.value*11 + +spot.value));
  }

  // Take deltas from the last accepted snapshot. Rejoining, replacing the
  // host or selecting another shirt must never replay a previous minute.
  function leave() {
    if (previous && q.dutyNow===D.mission && q.state.football?.slot===row.slot) save();
    previous = null; until = 0;
  }
  function post(game,me) {
    const s = game.s, play = s.players[me]?.play;
    if (duty.stopped || !row || row.slot!==me || game.slot!==me || game.want!==me ||
        !play || q.dutyNow!==D.mission || s.tick<0) {
      if (previous) leave();
      return;
    }
    const same = previous && previous.fixture===s.fixture && previous.id===game.id;
    if (same && previous.time>=s.tick) return;
    const old = previous;
    previous = {...play,fixture:s.fixture,id:game.id,time:s.tick};
    if (!same || row.games && row.fixture===s.fixture && s.tick<=row.through) return;
    if (row.games && row.fixture===s.fixture && old.time<row.through) return;
    const elapsed = s.tick-old.time, delta = play.ticks-old.ticks;
    if (elapsed>10*HZ || delta<0 || delta>elapsed || stats.some(k=>play[k]<old[k] || play[k]-old[k]>elapsed)) return;
    if (!delta && stats.every(k=>old[k]===play[k])) return;
    const first = !row.games || row.fixture!==s.fixture;
    if (first) { row.games++; row.fixture = s.fixture; }
    row.through = s.tick;
    const before = row.ticks;
    row.ticks += delta;
    unpaid += delta;
    for (const k of stats) row[k] += play[k]-old[k];
    row.bonus = Math.min(100,row.bonus + 50*(play.goals-old.goals) + 5*(play.passes-old.passes)
      + 15*(play.tackles-old.tackles) + 25*(play.saves-old.saves));
    const due = unpaid >= period;
    if (due) pay(period);
    if (first || due || stats.some(k=>old[k]!==play[k]) || Math.floor(before/(10*HZ))!==Math.floor(row.ticks/(10*HZ))) save();
  }
  function pay(ticks) {
    unpaid -= ticks;
    const base = worth('football',SEC.football()*ticks/period);
    if (!(base>0)) return;
    D.here();
    const r = D.done({base,tip:base*row.bonus/100,xp:Math.round(150*ticks/period)});
    row.bonus = 0;
    if (r) {
      row.earned += r.won;
      receipt = '+'+won(r.won)+'   /   +'+r.xp+' XP';
      until = performance.now()+4200;
    }
  }
  // Pay a started minute to the citizen who played it: before the wallet
  // changes hands and at clocking out. Once it has changed, drop the rest.
  function settle() {
    if (unpaid>0 && row && !duty.stopped && q.dutyNow===D.mission) { pay(unpaid); save(); }
    unpaid = 0;
  }
  const drop = () => { unpaid = 0; };
  return {rest,panel,sign,post,leave,get player(){return row;},
    start() {
      kit();
      globalThis.addEventListener?.('koop:body-save',settle);
      globalThis.addEventListener?.('koop:body',drop);
      duty.start();
    },
    stop() {
      leave(); settle(); duty.stop();
      globalThis.removeEventListener?.('koop:body-save',settle);
      globalThis.removeEventListener?.('koop:body',drop);
    },
    status(now) { return now<until ? receipt : tr('다음 보수까지 {n}초').replace('{n}',Math.ceil((period-unpaid)/HZ)); }
  };
}
