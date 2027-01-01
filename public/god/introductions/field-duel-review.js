import { cheapest } from './field-press.js';
import { reviewTurn } from './field-duel.js';

export function duelReview(ui,replay) {
  const { tr,root,add,button,input,clue,title,person,units,kind,chart,line } = ui;
  const { table,report,side,step } = replay;
  const { sheet } = table;
  const { winner,mode,traces } = report;
  const summary = add(root,'article');
  add(summary,'strong',title(sheet));
  const result = winner == null ? tr('무승부','Draw') : person(mode,winner)+tr(' 승리',' wins');
  add(summary,'h3',result).dataset.key = 'duelResult';
  for (const [i,t] of traces.entries()) {
    add(summary,'div',person(mode,i)+' / '+units(t.paid)+tr(' / 질문 ',' / Questions ')+t.history.length);
  }
  add(summary,'small',tr('완료된 대전의 두 숨은 경로와 질문 순서가 포함됩니다.',
    'This replay includes both hidden trails and all questions.'));
  input(summary,'duelCode',tr('복사할 복기 코드','Replay to copy'),report.code);
  const tabs = add(root,'nav');
  for (const i of [0,1]) {
    button(tabs,'duelSide'+i,person(mode,i),() => {
      replay.side = i;
      replay.step = 0;
    }).setAttribute('aria-pressed',String(side === i));
  }
  const trace = traces[side];
  const card = add(root,'article');
  add(card,'strong',tr('찾은 경로 ','Recovered trail ')+line(trace.path));
  chart(card,tr,sheet,trace.path);
  const row = table.routes.find(r => r.path.every((v,i) => v === trace.path[i]));
  // The retrospective minimum may exploit foreknowledge of the final
  // answer and excludes ambiguous trails, just as the duel does.
  const best = cheapest({ ...sheet,rows:table.routes },row);
  add(card,'small',tr('답을 알고 고를 때 필요한 최소 잉크 ','Minimum ink with hindsight ')+units(best.cost));
  for (const [i,v] of row.cells.entries()) {
    if (best.mask & (1<<i)) add(card,'div',clue(tr,sheet,i,v));
  }
  const nav = add(root,'nav');
  for (const [i,h] of trace.history.entries()) {
    button(nav,'duelStep'+i,(i+1)+tr('수 / ',' / ')+h.before+' → '+h.after,() => {
      replay.step = i;
    }).setAttribute('aria-pressed',String(step === i));
  }
  const turn = reviewTurn(table,trace,step);
  const actual = trace.history[step];
  const analysis = add(root,'article');
  add(analysis,'strong',tr('실제 답 / ','Actual answer / ')+clue(tr,sheet,actual.column,actual.value));
  add(analysis,'small',tr('아래 비용은 이 질문부터 최악의 답이 이어졌을 때의 잉크입니다. 다음 질문부터는 분석가가 고른다고 가정합니다.',
    'Costs start at this question and assume the worst possible answers. The analyst chooses all later questions.'));
  add(analysis,'p',tr('추가 위험 ','Extra risk ')+units(turn.excess)).dataset.key = 'duelExcess';
  function explain(label,column,forecast) {
    add(analysis,'strong',label+' / '+kind(sheet.columns[column])+' / '+units(forecast.worst));
    for (const branch of forecast.branches) {
      const answer = clue(tr,sheet,column,branch.value);
      const next = branch.next == null ? tr('해결','Solved') : kind(sheet.columns[branch.next]);
      add(analysis,'div',answer+' → '+branch.remaining+' / '+units(branch.cost)+' / '+next,
        branch.value === row.cells[column] ? 'ok' : '');
    }
  }
  explain(tr('실제 선택','Your choice'),actual.column,turn.played);
  if (actual.column !== turn.advice.column) {
    explain(tr('분석가의 선택','Analyst choice'),turn.advice.column,turn.preferred);
  } else add(analysis,'small',tr('분석가와 같은 질문입니다.','The analyst chose the same question.'));
}
