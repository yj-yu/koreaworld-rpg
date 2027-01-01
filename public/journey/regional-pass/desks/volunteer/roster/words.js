import { clock } from './schedules.js';

export function words(t) {
  const skills = {
    map:t('지도','Maps'),
    route:t('경로','Routes'),
    refer:t('통역 연결','Referral'),
    english:t('영어','English'),
    japanese:t('일본어','Japanese'),
    chinese:t('중국어','Chinese'),
  };
  const badges = {
    blue:t('파랑','Blue'),
    green:t('초록','Green'),
    gold:t('노랑','Yellow'),
    red:t('빨강','Red'),
    violet:t('보라','Purple'),
  };
  const reason = {
    away:t('외근','Away'),
    limit:t('배정 완료','At limit'),
    break:t('휴식','Break'),
  };
  const chapters = {
    summer:t('여름의 첫 안내','Summer welcome'),
    winter:t('겨울의 인수인계','Winter handover'),
    relay:t('단체 손님 맞이','Group arrivals'),
  };
  function task(item) {
    if (item.skill !== 'refer') return skills[item.skill];
    return skills[item.language] + ' → ' + skills.refer;
  }
  function interval(call,i) {
    if (!call.interval) return '#' + (i+1);
    return call.interval.map(clock).join(' ~ ');
  }
  function teamName(game,team) {
    return team.workers.map(index=>badges[game.crew[index].colour]).join(' + ');
  }
  function duties(call) {
    const labels = call.tasks.map(task);
    if (call.repeat) labels.push(t('이전 조원 한 명 필요','Retain one volunteer'));
    return labels.join(' / ');
  }
  function role(worker) {
    return badges[worker.colour] + ' / ' + worker.skills.map(s=>skills[s]).join(', ');
  }
  function registration(desk) {
    return ['english','japanese','chinese'].map((s,i)=>{
      const mark = desk.languages?.[i];
      const status = mark === 'Y' ? t('가능','Yes') :
        mark === 'N' ? t('불가','No') : t('미기재','Unknown');
      return skills[s] + ' ' + status;
    }).join(' / ');
  }
  function outcome(game,step,turn) {
    const call = game.calls[turn];
    const lines = call.tasks.map((item,i)=>{
      const name = badges[game.crew[step.workers[i]].colour];
      const state = step.matched[i] ? t('응대','Served') : t('대기','Delayed');
      return task(item) + ' / ' + name + ' / ' + state;
    });
    if (call.repeat) lines.push(step.carry ?
      t('이전 조원이 이어서 안내했어요.','A returning volunteer continued the case.') :
      t('이전 조원이 없어 다시 설명했어요.','The visitor had to explain the case again.'));
    return lines;
  }
  return { skills, badges, reason, chapters, task, interval, teamName, duties, role, registration, outcome };
}
