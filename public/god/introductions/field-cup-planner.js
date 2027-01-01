import { channelPlans, stages } from './field-cup.js';

// Try different preset allocations without revealing which calls
// achieve the quoted prices. A forecast never mutates the live desk.
export function forecast(v,prices,choices) {
  if (v.entry || v.result || !Array.isArray(choices) || choices.length !== stages) return null;
  let cost = v.spent, remaining = v.available;
  for (let i = v.totals.length; i < stages; i++) {
    const mode = choices[i];
    if (![0,1,2].includes(mode) || !prices[i]) return null;
    remaining -= Number(mode !== 0);
    cost += prices[i][mode];
  }
  return { cost,remaining };
}

export function cupPlanner(env,round,v,begin) {
  const { add,tr,root,title,tuning,beats } = env;
  const box = add(root,'details');
  box.dataset.key = 'cupPlan';
  add(box,'summary',tr('단축권 배치 연습','Try preset allocations'));
  add(box,'small',tr('각 채널에서 가장 효율적으로 전송한 경우의 비용입니다. 이번 판을 시작하기 전까지 단축권을 쓰지 않습니다.',
    'Each price assumes optimal calls for that channel. Presets are spent only when you start a roll.'));
  const left = v.totals.length;
  const prices = round.prices ??= [];
  const choices = round.choices ??= Array(stages).fill(0);
  const status = add(box,'p');
  status.setAttribute('role','status');
  status.dataset.key = 'cupForecast';
  const rows = add(box,'div');
  let busy = false, ready = false;
  box.ontoggle = async () => {
    if (busy || ready || !box.open) return;
    busy = true;
    for (let i = left; i < stages; i++) {
      if (prices[i]) continue;
      status.textContent = tr('채널 비교 중 ','Comparing channels ')+(i+1)+' / '+stages;
      await new Promise(resolve => setTimeout(resolve,0));
      if (!box.isConnected || !box.open) { busy = false; return; }
      prices[i] = channelPlans(round.schedule.films[i]).map(p => p.cost);
    }
    for (let i = left; i < stages; i++) {
      const label = add(rows,'label');
      label.style.display = 'block';
      add(label,'div',(i+1)+'. '+title(round.schedule.films[i]));
      const pick = add(label,'select');
      pick.dataset.key = 'cupChoice'+i;
      pick.style.maxWidth = '100%';
      for (const [mode,cost] of prices[i].entries()) {
        add(pick,'option',tuning[mode]+' / '+beats(cost)).value = mode;
      }
      pick.value = choices[i];
      pick.onchange = () => { choices[i] = Number(pick.value); refresh(); };
    }
    const go = env.button(box,'cupApply',tr('이 배치로 이번 판 시작','Start this roll as planned'),() => {
      if (forecast(v,prices,choices).remaining >= 0) begin(choices[left]);
    });
    function refresh() {
      const { cost,remaining } = forecast(v,prices,choices);
      go.disabled = remaining < 0;
      if (remaining < 0) {
        status.textContent = tr('단축권이 '+(-remaining)+'장 부족합니다.','Over budget by '+(-remaining)+' presets.');
        return;
      }
      status.textContent = tr('완주 예상 최저 ','Projected minimum ')+beats(cost)+
        tr(' / 남는 단축권 ',' / Presets left ')+remaining;
      if (round.ghost && cost > round.ghost.cost) status.textContent +=
        tr(' / 이 배치로는 상대 비용을 넘습니다.',' / This allocation cannot match the rival.');
    }
    refresh();
    ready = true;
    busy = false;
  };
}
