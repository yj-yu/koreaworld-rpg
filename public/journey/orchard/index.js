import { element, button, tr, openDirectory } from '../directory-controls.js';
import { fruit, weather, customers, date } from './years.js';
import { jobs, choices, stages, tend, nextVigour } from './work.js';
import { upgrades, channels, retryAt } from './packing.js';
import { advance, begin, readLedger, restore, score, writeLedger } from './ledger.js';
import { basketLine, chooseDay, pack } from './counter.js';

export function openOrchard({ row, title, signal, parent }) {
  if (!parent.open || signal.aborted) return;
  const view = openDirectory('fruit-market','과수원 출하 연습','');
  if (!view) return;
  const { dialog,status,controller } = view;
  dialog.translate = false;
  const panel = element('section',dialog);
  const activeGame = globalThis.__game;
  const body = () => {
    const npc = activeGame?.npc;
    return (typeof npc === 'function' ? activeGame.npc() : npc)?.life?.n?.uuid;
  };
  const actor = body();
  const owner = globalThis.__god?.s;
  let snapshot = owner?.visit?.fruitMarket;
  let ledger = snapshot;
  let current;
  let saved = true;
  signal.addEventListener('abort',()=>dialog.close(),{ once:true,signal:controller.signal });

  function live(node) {
    if (!dialog.open || !dialog.contains(node)) return false;
    if (signal.aborted || !parent.open || activeGame !== globalThis.__game || body() !== actor || owner !== globalThis.__god?.s) {
      dialog.close();
      return false;
    }
    return true;
  }

  function action(bar,name,run) {
    const b = button(bar,tr(name),()=>{ if (live(b) && !b.disabled) run(); });
    return b;
  }

  function header(line) {
    panel.replaceChildren();
    status.textContent = line;
    status.tabIndex = -1;
    status.focus({ preventScroll:true });
    dialog.scrollTop = 0;
    if (!saved) element('small',panel,tr('이 창에서만 이어서 할 수 있어요.'));
  }

  function save(game) {
    if (!game) return;
    current = game;
    ledger = writeLedger(ledger,game);
    if (owner && owner === globalThis.__god?.s && owner.visit?.fruitMarket === snapshot &&
        (!snapshot || snapshot.version === 1)) {
      owner.visit ||= {};
      owner.visit.fruitMarket = snapshot = ledger;
      try {
        globalThis.__god.sv?.();
      } catch {
        saved = false;
      }
    } else saved = false;
    render();
  }

  function commit(move) {
    save(advance(current,move));
  }

  function home() {
    const { current:run, records } = readLedger(ledger,row.digit);
    header(title);
    element('small',panel,tr('가상의 과수원과 주문으로 세 해 동안 출하해요. 장날은 등록 자료를 따르고 실제 돈은 쓰지 않아요.'));
    element('small',panel,tr('장날 숫자가 같은 시장에서는 같은 연습을 이어서 해요.'));
    element('small',panel,tr('마친 과수원') + ' ' + Object.keys(records).length + '/' + fruit.length);
    if (run) {
      const bar = element('div',panel,null,'md-actions');
      action(bar,'출하 연습 이어서 하기',()=>{
        current = run;
        render();
      });
      element('small',panel,tr(run.orchard.title));
    }
    for (const orchard of fruit) {
      const card = element('article',panel);
      element('strong',card,tr(orchard.title));
      element('p',card,tr(orchard.brief));
      if (records[orchard.id]) element('small',card,tr('세 해 최고점') + ' ' + records[orchard.id]);
      const bar = element('div',card,null,'md-actions');
      const b = action(bar,'이 과수원 맡기',()=>{
        if (!run) return save(begin(orchard,row.digit));
        header(tr(orchard.title));
        element('p',panel,tr('이 장날에 진행 중인 연습을 바꿀까요? 최고점은 남아요.'));
        const links = element('div',panel,null,'md-actions');
        action(links,'새 연습 시작',()=>save(begin(orchard,row.digit)));
        action(links,'돌아가기',home);
      });
      b.setAttribute('aria-label',tr('이 과수원 맡기') + ' / ' + tr(orchard.title));
    }
  }

  function rewind(n) {
    save(restore(current.orchard,row.digit,current.moves.slice(0,n)));
  }

  function work() {
    const { plan,state } = current;
    const step = state.work.length;
    element('strong',panel,tr(stages[step]));
    element('p',panel,[plan.spring,plan.summer,plan.autumn].map(s=>tr(weather[s])).join(' / '));
    element('small',panel,tr('작업비 잔액') + ' ' + state.budget + ' / ' +
      tr('나무 힘') + ' ' + state.vigour + '/4');
    element('small',panel,basketLine(state.grade,state.count));
    element('small',panel,tr('수확 기간') + ' ' + date(plan.from) + ' ~ ' + date(plan.until));
    const hints = element('details',panel);
    element('summary',hints,tr('올해 주문과 나무 힘'));
    const demand = customers[plan.order].demand;
    for (const [i,channel] of channels.entries()) {
      element('small',hints,tr(channel.name) + ' ' + demand[i]);
    }
    element('p',hints,tr('첫 장날에는 선물, 마지막에는 가공용, 그 사이에는 장터 주문이 하나 늘어요.'));
    element('p',hints,tr('나무 힘이 클수록 열매가 많이 열려요. 솎기는 한 칸을 더하고, 솎지 않으면 두 칸 이상일 때 한 칸이 줄어요.'));
    element('p',hints,tr('네 번째 작업까지 작업비를 나눠 써요. 남은 작업비는 다음 해로 넘어가지 않아요.'));
    for (const key of choices(plan,step)) {
      const job = jobs[key];
      const preview = tend(plan,state,key);
      const card = element('article',panel);
      const bar = element('div',card,null,'md-actions');
      const b = action(bar,job.name,()=>commit(['work',key]));
      b.disabled = !preview;
      element('small',card,tr(job.effect));
      element('small',card,tr('작업비') + ' ' + job.cost);
      if (preview) element('div',card,basketLine(preview.grade,preview.count));
    }
  }

  function results() {
    const { rounds,phase,state,equipment } = current;
    const last = rounds.at(-1);
    const { result } = last;
    if (phase === 'short') {
      element('strong',panel,tr(result.contract ?
        '전체 수량이 모자라요.' :
        '가장 중요한 주문이 모자라요.'));
      const tip = retryAt(current.orchard,last,equipment);
      if (tip.step === 'pack') {
        element('p',panel,tr('지금 수확한 양으로도 주문을 맞출 수 있어요. 배분 제안을 확인해 보세요.'));
      } else if (tip.step === 'pick') {
        element('p',panel,tr('이렇게 따고 출하하면 목표를 채울 수 있어요.') + ' ' +
          date(tip.batch.pickDay) + ' → ' + date(tip.batch.marketDay));
      } else {
        element('p',panel,tr('날짜만 바꿔서는 어려워요. 이번 해 밭일을 바꿔야 해요.'));
      }
      const bar = element('div',panel,null,'md-actions');
      action(bar,'다시 포장하기',()=>rewind(-1));
      action(bar,'수확 날짜 바꾸기',()=>rewind(-2));
      action(bar,'이번 해 다시 하기',()=>rewind(-6));
    } else if (phase === 'invest') {
      element('strong',panel,tr('다음 해를 위한 투자'));
      element('small',panel,tr('다음 해 나무 힘') + ' ' + nextVigour(state) + '/4');
      for (const [key,part] of Object.entries(upgrades)) {
        if (equipment.includes(key)) continue;
        const bar = element('div',panel,null,'md-actions');
        action(bar,part.name,()=>commit(['invest',key]));
        element('small',panel,tr(part.effect));
      }
    } else {
      element('strong',panel,tr('세 해 연속 출하 성공'));
      element('p',panel,tr('출하 점수') + ' ' + score(current));
      element('p',panel,tr(current.orchard.brief));
    }
    for (const { batch,result,plan } of rounds.slice().reverse()) {
      const card = element('article',panel);
      element('strong',card,date(batch.marketDay) + ' / ' + tr(customers[plan.order].name));
      element('small',card,tr('출하 점수') + ' ' + result.points);
      for (const [i,channel] of channels.entries()) {
        element('div',card,tr(channel.name) + ' ' + result.amounts[i] + '/' + batch.demand[i]);
      }
      element('small',card,tr('남은 과일') + ' ' + result.leftover);
    }
  }

  function render() {
    const { phase,orchard,plan,rounds,equipment } = current;
    const controls = { game:current,panel,live,action,commit };
    const working = phase === 'work' || phase === 'pack' || phase === 'pick';
    const year = rounds.length + Number(working);
    header(tr(orchard.title) + ' / ' + year + ' / 3');
    element('small',panel,title + ' / ' + tr(customers[plan.order].name));
    if (equipment.length) element('small',panel,equipment.map(id=>tr(upgrades[id].name)).join(' / '));
    if (phase === 'work') work();
    else if (phase === 'pick') chooseDay(controls);
    else if (phase === 'pack') pack(controls);
    else results();
    const bar = element('div',panel,null,'md-actions');
    if (working && current.moves.length) action(bar,'직전 선택 취소',()=>rewind(-1));
    action(bar,'과수원 목록',home);
  }
  home();
  return dialog;
}
