import {clock} from '../people/journey.js';
import {boundary} from './window.js';

const phrases = {
  board:[['다음 차','Following bus'],['첫 차 탑승','Boards this bus']],
  red:[['신호 통과','Clear light'],['신호 대기','Waits at light']],
  met:[['약속 놓침','Misses meeting'],['약속 지킴','Makes meeting']]
};

export function evidence({game,add,t,sec,button}) {
  const {scene,task,table,checks,target} = game.sheet;
  const who = i=>t(scene.people[i].label);
  const time = n=>clock(scene,n);
  const desc = (key,value)=>t(phrases[key][Number(value)]);

  function rows(parent,second,includeTimes) {
    const observed = table[second];
    observed.values.forEach((row,i)=>{
      const article = add(parent,'div','record');
      add(article,'strong','',who(i)+' / '+t(scene.people[i].destination));
      const tags = add(article,'div','row');
      for (const key of task.fields) {
        const changed = checks[second].some(c=>c.who===i && c.field===key);
        const label = desc(key,row[key]);
        const pill = add(tags,'span','chip',changed ? '≠ '+label : label);
        if (changed) pill.classList.add('tw-bad');
      }
      if (!includeTimes) return;
      const branch = observed.paths[i];
      const details = add(article,'details');
      add(details,'summary','',t(['시각표 보기','Read times']));
      const list = add(details,'dl','detail');
      function pair(label,value) {
        add(list,'dt','',t(label));
        add(list,'dd','',value);
      }
      pair(['승차 준비','Ready'],time(branch.ready));
      pair(['실제 출발','Leaves'],time(branch.departure));
      pair(['신호에서','At signal'],sec(branch.red));
      pair(['하차','Alights'],time(branch.alight));
      if (branch.connection) {
        pair(['환승 준비','Ready to change'],time(branch.connection.ready));
        pair(['환승차 출발','Connection leaves'],time(branch.connection.leave));
      }
      pair(['약속 장소 도착','At meeting place'],time(branch.arrival));
      pair(['약속 마감','Latest meeting'],time(scene.people[i].close));
    });
  }

  function witness(parent) {
    add(parent,'h4','',t(['목격 기록','Witness note'])+' / '+sec(task.sample));
    add(parent,'p','',t(task.brief));
    rows(parent,task.sample,false);
    add(parent,'p','help',t(['위에 표시된 조건만 비교합니다. 시각은 달라도 됩니다.',
      'Only the conditions shown here must match. Times may differ.']));
  }

  function sample(parent,n) {
    add(parent,'h4','',t(['조사한 출발','Inspected departure'])+' / '+sec(n));
    if (!game.state.seen.includes(n)) {
      add(parent,'p','help',t(['아직 살펴보지 않았어요. 시각을 조사하면 세 사람의 이동이 보입니다.',
        'Inspect this time to see all three journeys.']));
      return;
    }
    const different = checks[n].length>0;
    add(parent,'p',different?'banner':'match-message',different ?
      t(['다른 조건에 ≠를 표시했습니다.','Differences are marked ≠.']) :
      t(['목격 기록과 일치합니다.','Matches the witness note.']));
    rows(parent,n,true);
  }

  function edge(parent,side) {
    const box = add(parent,'div','difference');
    const event = boundary(game.sheet,side);
    const title = side==='start' ? t(['시작 직전','Just before']) : t(['끝 직후','Just after']);
    add(box,'strong','',title);
    if (!event) {
      add(box,'p','help',t(['실험 범위 끝에 닿았습니다.','This is the limit of the experiment.']));
      return;
    }
    add(box,'p','',sec(event.inside)+' → '+sec(event.outside));
    for (const c of event.changes) {
      add(box,'p','',who(c.who)+' / '+desc(c.field,c.before)+' → '+desc(c.field,c.after));
    }
    button(box,'edge-'+side,t(['이 시각 조사','Inspect time']),()=>game.probe(event.outside));
  }

  function explain(parent) {
    add(parent,'h4','',t(['경계 해설','Why these boundaries?']));
    add(parent,'p','',sec(target.start)+' ~ '+sec(target.end)+' / '+t(task.question));
    add(parent,'p','',t(task.note));
    const pair = add(parent,'div','compare');
    edge(pair,'start');
    edge(pair,'end');
    const others = game.sheet.spans.filter(s=>s!==target);
    if (others.length) {
      add(parent,'p','banner',t(['같은 조건의 다른 구간','Other matches'])+' / '+
        others.map(s=>sec(s.start)+' ~ '+sec(s.end)).join(', '));
    }
  }
  return {sample,witness,explain};
}
