import { trailOptions, planTrail, relaxTrail } from './field-itinerary.js';
import { cardinal } from './field-chart.js';
import { sight } from './field-course.js';

export async function trailPanel({ add, tr, select, button, show, valid, network, state,
  root, from, remaining, minutes, metres }) {
  const points = [from, ...remaining.map(r => r.point)];
  const names = [tr('여기', 'Here'), ...remaining.map(r => r.label)];
  const leg = i => names[i] + ' → ' + names[i+1];
  const status = add(root, 'p');
  status.setAttribute('role', 'status');
  const options = await trailOptions(network, points, { ...state, active: valid,
    progress: (n,count) => {
      status.textContent = tr('이동 경로 계산 ', 'Planning leg ') + n + ' / ' + count;
    } });
  if (!options || !valid()) return;
  const modes = options.map(() => 'auto');
  const settings = { modes, goal: 'seconds' };
  const labels = {
    walk: tr('총 도보', 'Total walk'),
    entries: tr('지하철 이용 구간', 'Metro legs'),
    changes: tr('총 환승', 'Total changes'),
    minutes: tr('총 예상 시간', 'Total estimate'),
  };
  const amount = (key,n) => key === 'walk' ? metres(n) : key === 'minutes' ? minutes(60*n) : String(n);
  const limits = {
    walk: [500,1000,2000,3000,5000,8000,12000,20000],
    entries: options.map((_,i) => i),
    changes: [0,1,2,3,4,6,8,10],
    minutes: [15,30,45,60,90,120,180,240],
  };
  for (const key of Object.keys(limits)) settings[key] = Infinity;
  const method = { auto: tr('자동', 'Auto'), walk: tr('걷기', 'Walk'), rail: tr('지하철', 'Metro') };
  const allWalk = options.reduce((sum,row) => sum + row[0].walk, 0);
  root.replaceChildren();
  add(root, 'h3', tr('남은 코스 전체 계획', 'Remaining trail plan'));
  add(root, 'small', tr('모두 걸으면 ', 'Walk all the way ') + metres(allWalk) + ' / ' +
    minutes(options.reduce((s,r) => s + r[0].seconds, 0)));
  add(root, 'small', tr('위에서 선택한 역 제외와 구간별 한도를 따릅니다. 아래 한도는 남은 코스 전체에 적용됩니다. 도보 거리는 구간마다 미터 단위로 올립니다.',
    'Uses your station exclusions and per-leg limits above. Limits below apply to the whole remaining trail. Walks round up to metres per leg.'));
  const controls = add(root, 'nav');
  const result = add(root, 'div');
  result.setAttribute('aria-live', 'polite');
  function filters() {
    controls.replaceChildren();
    select(controls, 'trailGoal', tr('우선순위', 'Priority'),
      ['minutes','walk','changes','entries'].map(k => ({ id: k === 'minutes' ? 'seconds' : k,
        title: tr('최소 ', 'Minimize ') + labels[k] })), settings.goal, value => {
        settings.goal = value;
        draw();
      });
    for (const [key,list] of Object.entries(limits)) {
      const values = [...new Set([...list,settings[key],Infinity])].sort((a,b) => a-b);
      select(controls, 'trail_' + key, labels[key], values.map(id => ({ id,
        title: labels[key] + ' / ' + (id === Infinity ? tr('제한 없음', 'Any') : amount(key,id)) })),
      settings[key], value => {
        settings[key] = Number(value);
        draw();
      });
    }
    for (const [i,mode] of modes.entries()) {
      select(controls, 'trailMode' + i, leg(i), Object.entries(method).map(([id,text]) =>
        ({ id, title: leg(i) + ' / ' + text })), mode, value => {
        modes[i] = value;
        draw();
      });
    }
    button(controls, 'trailReset', tr('전체 한도와 수단 초기화', 'Reset totals and modes'), () => {
      modes.fill('auto');
      for (const key of Object.keys(limits)) settings[key] = Infinity;
      filters();
      draw();
    });
  }

  function draw(page = 0) {
    if (!valid()) return;
    const { failed, plans } = planTrail(options,settings);
    result.replaceChildren();
    if (!plans.length) {
      add(result, 'p', tr('이 구간까지 갈 수 없습니다. ', 'First unreachable leg ') + leg(failed),
        'warn').dataset.key = 'trailFailed';
      const fixes = relaxTrail(options, settings);
      if (!fixes.length) add(result, 'small', tr('여러 조건을 풀거나 위의 역 조건을 바꾸세요.',
        'Relax several limits or adjust station filters above.'));
      for (const [i,{ key,value }] of fixes.entries()) {
        const label = key === 'mode' ? leg(value) + ' / ' + method.auto : labels[key] + ' / ' + amount(key,value);
        button(result, 'trailFix' + i, tr('이렇게 변경 ', 'Change to ') + label, () => {
          if (key === 'mode') modes[value] = 'auto';
          else settings[key] = value;
          filters();
          draw();
        });
      }
      return;
    }
    const plan = plans[page];
    const bar = add(result, 'nav');
    add(bar, 'strong', tr('선택지 ', 'Alternative ') + (page+1) + ' / ' + plans.length).dataset.key = 'trailReady';
    if (plans.length > 1) {
      const turn = delta => draw((page + delta + plans.length) % plans.length);
      button(bar, 'trailPrev', tr('이전', 'Previous'), () => turn(-1));
      button(bar, 'trailNext', tr('다음', 'Next'), () => turn(1));
    }
    add(result, 'p', minutes(plan.seconds) + ' / ' + metres(plan.walk) + ' / ' +
      labels.changes + ' ' + plan.changes + ' / ' + labels.entries + ' ' + plan.entries);
    let elapsed = 0;
    for (const [i,step] of plan.steps.entries()) {
      elapsed += step.seconds;
      const part = add(result, 'details');
      part.dataset.key = 'trailStep' + i;
      add(part, 'summary', leg(i) + ' / ' + (step.entries ? method.rail : method.walk) +
        tr(' / 누적 ', ' / Elapsed ') + minutes(elapsed));
      if (step.entries) show(step, 'Step' + i, part, points[i], points[i+1], i === 0);
      else add(part, 'p', cardinal(tr, sight(points[i],points[i+1]).sector) + ' ' +
        metres(step.walk) + ' / ' + minutes(step.seconds));
    }
    add(result, 'small', tr('도착을 확인한 뒤 새 위치에서 다시 계획하세요. 시간은 이동만 포함합니다.',
      'Replan from your new position after check-in. Times cover travel only.'));
  }
  filters();
  draw();
}
