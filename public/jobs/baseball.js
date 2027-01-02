// The contract and career belong to the player. Match state stays in the
// existing scorebook. Neither local wages nor wallets travel over the wire.
import { teams, positions, slot, playerKit } from '../grounds/kbo/teams.js';
import { parks } from '../grounds/kbo/parks.js';
import { arrive, requestActivity } from '../ui/activity-arrival.js';
import { number } from '../grounds/kbo/lineup.js';
import { SEC, worth } from './pay.js';

const tr = s => globalThis.__i18n?.on ? globalThis.__i18n.tr(s) : s;
const mark = (club, order) => order ? tr('{n}번 타자').replace('{n}', order) + ' / ' + positions[club.order[order - 1]] : tr('투수');
const totals = ['games', 'pa', 'hits', 'hr', 'rbi', 'walks', 'bf', 'pitches', 'so', 'steals', 'catches', 'earned'];
const valid = n => Number.isInteger(n) && n >= 0 && n < 10;
const won = n => '₩' + n.toLocaleString();
export function profile(data) {
  if (!valid(data?.club) || !valid(data.order)) return null;
  const row = { club: data.club, order: data.order };
  for (const k of totals) row[k] = Number.isSafeInteger(data[k]) && data[k] >= 0 ? data[k] : 0;
  return row;
}

export function create(c, D) {
  const g = globalThis.__game, q = g.quests;
  let row = profile(q.state.baseball), turn, receipt, travel, stopped = false;
  const target = id => {
    const [name, lat, lon] = parks[teams[id].park], o = g.manifest.origin;
    return { name, x: (lon - o.lon) * o.kx, z: (o.lat - lat) * o.kz };
  };
  function nearest() {
    const p = D.me(), dist = t => Math.hypot(t.x - p.x, t.z - p.z);
    return teams.map((_, i) => i).sort((a,b) => dist(target(a)) - dist(target(b)))[0];
  }
  function dress() {
    if (!row) return;
    c.st.costume = { id: 'duty-baseball-' + row.club, dress(p) {
      delete p.trim; delete p.outer; p.acc = {};
      return { gear: playerKit(teams[row.club], true) };
    } };
  }
  function sign(club, order) {
    if (stopped || !valid(club) || !valid(order)) return false;
    if (club !== row?.club || order !== row?.order) turn = receipt = null;
    travel?.abort();
    row = profile({ ...row, club, order });
    q.saveBaseball(row);
    dress();
    D.show(rest());
    return true;
  }
  function rest() {
    const contract = ['contract', row ? '계약과 기록' : '선수 계약', q.showDuty];
    if (!row) return { panel, setup: true, name: '프로야구 선수', line: '소속 구단과 출전할 자리를 고르세요.', acts: [contract] };
    const t = target(row.club), signed = row;
    const goHome = async () => {
      if (stopped || row !== signed || q.dutyNow !== D.mission || travel && !travel.signal.aborted) return false;
      if (c.st.mode !== 'walk' || c.st.home || c.st.seat || c.st.metro || c.st.airView) return D.say('밖에서 걸을 때 이동할 수 있어요.');
      const [, lat, lon, id] = parks[teams[signed.club].park];
      const request = requestActivity(g), move = travel = new AbortController();
      const current = () => !move.signal.aborted && request.latest() && q.dutyNow === D.mission;
      try {
        const done = await g.safeTeleport(t.x, t.z, t.name, lat, lon, { signal: move.signal });
        if (!current() || done === false || done?.ok === false) return false;
        // Use the activity's entrance even when a nearby bulletin loaded first.
        return !!arrive(g, id, t.name, t);
      } catch {
        if (current()) D.say('순간이동에 실패했어요. 다시 시도해 주세요.');
        return false;
      } finally {
        if (travel === move) travel = null;
      }
    };
    return { panel, setup: false, ...t, title: '⚾ ' + tr(teams[row.club].name) + ' / ' + mark(teams[row.club], row.order),
      line: '구장 안에서 야구 경기 보기, 선수 참여를 누르세요.', acts: [['park', '홈구장 이동', goHome], contract] };
  }
  function panel(parent, close) {
    const add = (to, tag, text = '', cls = '') => {
      const el = document.createElement(tag);
      el.className = cls; el.textContent = text; to.append(el); return el;
    };
    const box = add(parent, 'div', '', 'q-exam q-contract');
    add(box, 'b', tr('프로야구 선수'));
    add(box, 'h3', tr(row ? '계약과 기록' : '선수 계약'));
    const fields = add(box, 'div', '', 'q-club');
    function select(title) {
      const label = add(fields, 'label', tr(title));
      return add(label, 'select');
    }
    const club = select('소속 구단'), order = select('출전 자리');
    teams.forEach((team, i) => { add(club, 'option', tr(team.name)).value = i; });
    club.value = row?.club ?? nearest();
    const home = add(box, 'p');
    const update = () => {
      const id = +club.value, selected = order.value || row?.order || 0;
      order.replaceChildren();
      for (let i = 0; i < 10; i++) add(order, 'option', mark(teams[id], i)).value = i;
      order.value = selected;
      home.textContent = tr('홈구장') + '   /   ' + tr(target(id).name);
    };
    club.onchange = update; update();
    if (row) {
      const stats = add(box, 'div', '', 'q-pro-stats');
      add(stats, 'b', tr('통산 기록') + '   /   ' + row.games + ' G');
      add(stats, 'div', tr('타격') + '   ' + row.pa + ' PA   ' + row.hits + ' H   ' + row.hr + ' HR   ' + row.rbi + ' RBI   ' + row.walks + ' BB');
      add(stats, 'div', tr('투구') + '   ' + row.bf + ' BF   ' + row.pitches + ' P   ' + row.so + ' K');
      add(stats, 'div', tr('도루 성공') + ' ' + row.steals + '   /   ' + tr('포구 성공') + ' ' + row.catches);
      add(stats, 'strong', tr('누적 보수') + '   ' + won(row.earned));
    }
    add(box, 'small', tr('투수는 마지막 공을 직접 던지면, 타자는 한 번이라도 스윙하면 타석이 끝날 때 보수와 경험치를 받아요. 안타와 탈삼진에는 성과급이 붙어요.'));
    add(box, 'small', tr('보수는 2026년 KBO 평균 연봉을 게임 시간에 맞춰 나눈 추정치입니다.'));
    const buttons = add(box, 'div', '', 'qbtn-row');
    const confirm = add(buttons, 'button', tr(row ? '계약 저장' : '계약하기'));
    confirm.onclick = () => { if (sign(+club.value, +order.value)) close(); };
    add(buttons, 'button', tr('닫기')).onclick = close;
  }

  const role = m => {
    const i = row && !stopped ? m.s.clubs.indexOf(row.club) : -1;
    return i < 0 ? 0 : slot(i, row.order);
  };
  // A swing earlier in the same plate appearance counts even if the batter
  // takes ball four. Never assign a predecessor's swing to a substitute.
  function post(m, p) {
    const id = role(m);
    if (!id || m.role !== id || q.dutyNow !== D.mission) { turn = null; return; }
    const { book, s, command } = m, player = number(book.roster, id);
    const batter = id === m.batter, pitch = id === m.pitcher && command && command === m.pitch;
    if (turn && (turn.book !== book || turn.half !== s.half || turn.batter !== m.batter || turn.player !== player)) turn = null;
    if (batter && command && command === m.bat) turn = { book, half: s.half, batter: id, player };
    const bat = batter && turn && p.complete, arm = pitch && !p.pick && p.complete;
    if (p.complete || p.s.half !== s.half) turn = null;
    const catchMade = m.index >= 0 && m.localCatch === id && !!m.actions.gloves[m.index]?.grab &&
      (p.field?.glove === m.index || p.field?.legs?.some(l => l.receiver === m.index));
    const stolen = m.attempt && p.steal === 'stolen' && id === (s.on[1] || s.on[0]);
    const ran = m.base > 0 && m.localRun === id && m.actions.runs[m.base] && p.moves[m.base] && !p.outAt[m.base];
    const picked = pitch && p.kind === 'picked';
    if (pitch && !p.pick) row.pitches++;
    if (!bat && !arm && !catchMade && !stolen && !ran && !picked) {
      if (pitch && !p.pick) q.saveBaseball(row);
      return;
    }
    if (!book.appearance) { book.appearance = true; row.games++; }
    if (catchMade) row.catches++;
    if (stolen) row.steals++;
    const hit = bat && ['single','double','triple','homer'].includes(p.kind);
    const strikeout = arm && p.kind === 'strikeout';
    if (bat) {
      row.pa++;
      if (hit) row.hits++;
      if (p.kind === 'homer') row.hr++;
      if (p.kind === 'walk') row.walks++;
      if (p.kind !== 'doublePlay' && p.error == null) row.rbi += p.runs;
    }
    if (arm) { row.bf++; if (strikeout) row.so++; }
    const base = worth('baseball', SEC.baseball(bat ? 'bat' : arm ? 'pitch' : 'play'));
    const bonus = hit && p.kind === 'homer' ? .5 : hit || strikeout || picked || stolen ? .25 : 0;
    D.here(); // Travel to work never completes a play.
    const r = D.done({ base, tip: base * bonus, xp: bat ? 240 : arm ? 65 : 35 });
    if (!r) return;
    row.earned += r.won;
    q.saveBaseball(row);
    receipt = { book, text: '+' + won(r.won) + '   /   +' + r.xp + ' XP', until: performance.now() + 4200 };
  }
  const leave = () => { if (g.st.duty?.job === job) globalThis.__koopDuty?.stop('퇴근했습니다'); };
  // Portrait puts the next travel prompt below a 50px collapsed quest.
  // Reserve the real height of the expanded contract, including wrapped text.
  let size;
  function start() {
    dress();
    globalThis.addEventListener?.('koop:body', leave);
    const card = globalThis.document?.getElementById?.('quest-hud');
    if (card && globalThis.ResizeObserver) {
      size = new ResizeObserver(() => {
        if (!stopped) document.body.style.setProperty('--contract-height', Math.ceil(card.getBoundingClientRect().height + 16) + 'px');
      });
      size.observe(card);
    }
  }
  function stop() {
    stopped = true; receipt = turn = null; travel?.abort();
    globalThis.removeEventListener?.('koop:body', leave);
    size?.disconnect();
    globalThis.document?.body?.style?.removeProperty?.('--contract-height');
  }
  const job = {
    rest, sign, post, role, get player() { return row; },
    start, stop,
    paid(m) { return receipt?.book === m.book && performance.now() < receipt.until ? receipt.text : ''; },
  };
  return job;
}
