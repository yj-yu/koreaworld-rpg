import { cupPlanner } from './field-cup-planner.js';
import { airtime, betterCup, cups, cupSchedule, radioCup, readCup, stages } from './field-cup.js';
import { cupReview } from './field-cup-review.js';

const records = new Map();
let selected = 0, active = false, round = null;
const cupName = (tr,id) => tr('대회 ','Cup ')+(id+1)+' / '+(2+Math.floor(id/15))+tr('구간',' legs');

export function cupPanel(ui,root,sites,districts,title,cardText,button,redraw) {
  const { add,tr } = ui;
  const tuning = [tr('기본','Standard'),tr('행 단축','Row preset'),tr('열 단축','Column preset')];
  const beats = n => n + tr('칸',' units');
  const env = { add,tr,root,button,title,cardText,tuning,beats };
  let preview, invalid = false, abandon = false;
  function start(id,ghost) {
    const schedule = cupSchedule(sites,districts,id);
    if (!schedule || (ghost && (ghost.id !== id || ghost.stamp !== schedule.stamp))) return;
    round = { schedule,ghost,run:radioCup(schedule),review:0,tick:0 };
    selected = id;
    preview = null;
    abandon = invalid = false;
  }
  function lobby() {
    add(root,'p',tr('두 사람이 기기를 번갈아 사용합니다. 다섯 판의 전송 비용 합계가 작을수록 좋습니다. 동점이면 전송 횟수가 적은 팀이 이깁니다.',
      'Pass one device between two readers. Spend the least airtime over five rolls. Fewer calls break ties.'));
    add(root,'small',tr('대회에서는 힌트와 개별 판 재시작을 쓸 수 없습니다. 새로고침하면 도전과 개인 기록이 사라집니다.',
      'No hints or single-roll restarts. Reloading clears attempts and local records.'));
    const pick = add(root,'select');
    pick.dataset.key = 'cupSelect';
    pick.style.maxWidth = '100%';
    pick.setAttribute('aria-label',tr('대회 선택','Select cup'));
    for (let i = 0; i < cups; i++) add(pick,'option',(records.has(i) ? '✓ ' : '')+cupName(tr,i)).value = i;
    pick.value = selected;
    pick.onchange = () => {
      if (!pick.isConnected || ui.signal.aborted) return;
      selected = Number(pick.value);
      preview = null;
      invalid = false;
      redraw('cupSelect');
    };
    const schedule = cupSchedule(sites,districts,selected);
    if (!schedule) return;
    add(root,'p',schedule.films.map(title).join(' → '));
    add(root,'small',tr('완주한 대회 ','Cups finished ')+records.size+' / '+cups);
    const best = records.get(selected);
    const nav = add(root,'nav');
    button(nav,'cupStart',tr('다섯 판 시작','Start five rolls'),() => start(selected));
    if (best) button(nav,'cupRaceBest',tr('자체 기록에 도전 ','Race your best ')+beats(best.cost),
      () => start(selected,best));

    const box = add(root,'article');
    add(box,'strong',tr('다른 팀의 기록에 도전','Race another team'));
    add(box,'small',tr('CUP1 코드를 검토해도 완주 기록은 바뀌지 않습니다.',
      'Reviewing a CUP1 code never changes local results.'));
    const input = add(box,'textarea');
    input.style.width = '100%';
    input.maxLength = 160;
    input.dataset.key = 'cupInput';
    input.setAttribute('aria-label',tr('받은 대회 코드','Received cup code'));
    button(box,'cupRead',tr('기록 검토','Review challenge'),() => {
      preview = readCup(sites,districts,input.value.trim());
      invalid = !preview;
    });
    if (invalid) add(box,'p',tr('코드 또는 코스 버전을 확인하세요.','Check the code and roll version.'),'warn').dataset.key = 'cupInvalid';
    if (preview) {
      add(box,'p',cupName(tr,preview.id)+' / '+beats(preview.cost)+' / '+preview.calls+
        tr('회',' calls')).dataset.key = 'cupPreview';
      button(box,'cupRace',tr('이 팀과 대결','Race this team'),() => start(preview.id,preview));
    }
  }

  function exitControls(v) {
    const nav = add(root,'nav');
    button(nav,'cupPause',tr('일반 모드로 돌아가기','Back to normal play'),() => {
      active = abandon = false;
    });
    if (v.result) {
      button(nav,'cupAgain',tr('같은 대회 재도전','Retry cup'),() => start(selected,round.ghost));
      button(nav,'cupList',tr('대회 목록','Cup list'),() => { round = null; });
    } else if (abandon) {
      button(nav,'cupQuit',tr('진행 기록을 지우고 나가기','Discard this run'),() => {
        round = null;
        abandon = false;
      });
      button(nav,'cupStay',tr('계속하기','Continue'),() => { abandon = false; });
    } else button(nav,'cupAbandon',tr('대회 포기','Abandon cup'),() => { abandon = true; });
  }

  function dashboard() {
    add(root,'h3',tr('서울 무전 대회','Seoul radio cup'));
    if (!round) {
      button(root,'cupPause',tr('일반 모드','Normal play'),() => { active = false; });
      lobby();
      return;
    }
    const v = round.run.view(), i = v.totals.length;
    const film = round.schedule.films[i];
    add(root,'strong',cupName(tr,selected)+' / '+beats(v.spent)+tr(' 사용 / 단축권 ',' spent / Presets ')+v.available)
      .dataset.key = 'cupProgress';
    if (!v.entry?.desk.view().open) exitControls(v);
    if (v.result) return cupReview(env,round);
    const bar = add(root,'article');
    add(bar,'strong',(i+1)+' / '+stages+' / '+title(film));
    add(bar,'small',i%2 ? tr('이번 판은 두 번째 사람이 행을 담당합니다.','Reader two takes rows this roll.') :
      tr('이번 판은 첫 번째 사람이 행을 담당합니다.','Reader one takes rows this roll.'));
    if (round.ghost) {
      const target = round.ghost.steps.slice(0,i).reduce((s,r) => s+r.cost,0);
      const ours = v.totals.reduce((s,r) => s+r.cost,0);
      add(bar,'small',tr('완료 구간 누적 / 우리 팀 ','Completed rolls / Us ')+beats(ours)+
        tr(' / 상대 ',' / Rival ')+beats(target)).dataset.key = 'cupSplit';
    }
    if (!v.entry) {
      for (const [n,t] of v.totals.entries()) add(bar,'div',(n+1)+'. '+tuning[t.mode]+' / '+beats(t.cost));
      add(root,'p',tr('숫자 단서는 3칸, 두 사진의 관계는 2칸입니다. 단축권 한 장을 쓰면 이번 판에 선택한 담당자의 전송은 매번 1칸입니다. 선택은 바꿀 수 없습니다.',
        'Numbered clues cost 3 units and comparisons cost 2. Spend one preset to make one reader’s calls cost 1 this roll. The choice is final.'));
      const begin = mode => {
        if (round.run.tune(mode)) abandon = false;
      };
      cupPlanner(env,round,v,begin);
      const nav = add(root,'nav');
      for (const [mode,label] of tuning.entries()) button(nav,'cupTune'+mode,label,() => begin(mode),
        mode !== 0 && !v.available);
    } else add(bar,'small',tuning[v.entry.mode]);
  }

  function next(parent) {
    button(parent,'cupAdvance',round.run.view().totals.length === stages-1 ?
      tr('대회 결과 보기','Finish cup') : tr('다음 판 준비','Prepare next roll'),() => {
      if (!round.run.advance()) return;
      abandon = false;
      const { result } = round.run.view();
      if (result && betterCup(result,records.get(selected))) records.set(selected,result);
    });
  }
  function enter() {
    active = true;
    round?.run.view().entry?.desk.cover();
  }
  round?.run.view().entry?.desk.cover();
  return { active:() => active,entry:() => active && round?.run.view().entry,
    label:() => round ? tr('대회 이어하기','Resume cup') : tr('다섯 판 대회','Five-roll cup'),
    cost:card => beats(airtime(card,round.run.view().entry.mode)),enter,dashboard,next };
}
