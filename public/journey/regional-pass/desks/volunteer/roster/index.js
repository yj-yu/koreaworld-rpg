import { chapters, schedule } from './schedules.js';
import { unavailable, planner, target, scorecard } from './planner.js';
import { words } from './words.js';

export function start({ title, note, action, t, finish, exit, desk, route }) {
  const w = words(t);
  const results = [];
  const leave = () => action(t('그만두기','Leave'),exit);

  function brief() {
    title(t('근무표 짜기','Staff the desk'));
    note(desk.name + ' / ' + desk.day);
    note(w.registration(desk));
    note(t('세 번의 모의 근무에서 두 손님을 동시에 맡을 두 사람을 골라요. 손님마다 맞는 담당자를 배정하면 2점이에요.',
      'Plan three practice shifts. Choose two volunteers for two simultaneous requests. A matching volunteer earns 2 points per request.'));
    note(t('언어 지원이 없거나 기재되지 않은 경우에는 통역 연결을 연습해요. 실제 통역을 보장하지 않아요.',
      'For unavailable or unlisted languages, practice making a referral. No actual interpreting service is promised.'));
    action(t('첫 근무표','First shift'),()=>open(0),true);
    action(t('근무 규칙','Shift rules'),()=>rules(brief));
    leave();
  }

  function rules(back) {
    title(t('근무 규칙','Shift rules'));
    note(t('색은 봉사자 명찰이에요. 각 명찰 옆의 일만 맡을 수 있어요. 지도와 경로 안내도 다른 일이에요.',
      'Each volunteer wears a coloured badge. They can handle only the jobs listed beside it. Maps and routes are separate skills.'));
    note(t('두 사람을 고르면 손님을 더 많이 도울 수 있는 순서로 배정해요. 한 명이 두 손님을 동시에 맡을 수 없어요.',
      'Your pair is assigned in the order that helps the most visitors. One person cannot handle both requests.'));
    note(t('이전 조원이 필요한 때는 직전 조에서 한 명 이상 남기면 1점을 더 받아요. 담당자를 바꿔도 돼요.',
      'When a handover is requested, keeping at least one person from the last team earns 1 point. They may switch jobs.'));
    note(t('두 번 연속 근무하면 한 번 쉬어요. 외근 중이거나 횟수를 다 채운 사람도 쉴 차례예요.',
      'After two consecutive periods a volunteer must rest for one. Off-site workers and those at their limit cannot take a turn.'));
    note(t('끝까지 근무표를 채울 수 있는 조만 표시해요. 손님을 기다리게 한 경우에도 나중에 고칠 수 있어요.',
      'Only pairs that allow you to fill the remaining shifts appear. If visitors have to wait, you can revise the rota.'));
    note(t('세 근무표에서 모은 점수를 전체 배점으로 나눠 100점으로 환산해요. 되돌리기와 힌트는 무료예요.',
      'Your combined points across three shifts are scaled to 100. Undo and hints are free.'));
    action(t('돌아가기','Back'),back,true);
    leave();
  }

  function open(index) {
    const game = schedule(desk, route, chapters[index]);
    const engine = planner(game);
    const label = (index+1) + '/' + chapters.length + ' ' + w.chapters[game.id];
    const plan = [];

    function draw() {
      const report = engine.inspect(plan);
      if (report.done) return review(report);
      const { state, choices } = report;
      const turn = state.turn;
      const call = game.calls[turn];
      title(label + ' / ' + (turn+1) + '/' + game.calls.length);
      note(w.interval(call,turn) + ' / ' + call.stop);
      note(w.duties(call));
      if (call.repeat) note(t('이전 조 ','Last team ') + w.teamName(game,report.log.at(-1).step));
      note(t('현재 점수 ','Points ') + report.score + '/' + report.maximum);
      for (const [i,worker] of game.crew.entries()) {
        const closed = unavailable(game,state,i);
        const status = closed ? w.reason[closed] :
          t('남은 횟수 ','Left ') + (worker.capacity - state.counts[i]);
        note(w.role(worker) + ' / ' + status);
      }
      action(t('전체 일정','Full schedule'),timeline);
      action(t('추천과 이유','Get a hint'),()=>suggest(report));
      for (const option of choices) {
        action(w.teamName(game,option),()=>check(option));
      }
      if (turn) action(t('직전 조 취소','Undo last team'),undo);
      action(t('근무 규칙','Shift rules'),()=>rules(draw));
      leave();
    }

    function undo() {
      plan.pop();
      draw();
    }

    function timeline() {
      title(label);
      if (!game.calls[0].interval) note(t('등록 시간이 없어 순서만 표시해요.',
        'Opening hours are missing. Only the order of calls is shown.'));
      else note(t('등록 시간 안에서 나눈 가상 근무 구간이에요.','Practice periods divide the registered hours.'));
      for (const [i,call] of game.calls.entries()) {
        const prefix = i === plan.length ? t('지금 / ','Now / ') : '';
        note(prefix + w.interval(call,i) + ' / ' + call.stop);
        note(w.duties(call));
        const away = game.crew.filter(worker=>worker.away.includes(i));
        if (away.length) note(t('외근 / ','Away / ') + away.map(worker=>w.badges[worker.colour]).join(', '));
      }
      action(t('근무표로','Back to rota'),draw,true);
      leave();
    }

    function suggest(report) {
      const best = report.choices.filter(c=>c.value === report.best);
      const team = best[0];
      const i = report.state.turn;
      title(t('남은 시간 살펴보기','Looking ahead'));
      note(w.teamName(game,team));
      w.outcome(game,team,i).forEach(line=>note(line));
      note(t('이 조를 고르면 남은 일정에서 얻을 수 있는 최고 점수는 ',
        'This team keeps the best possible remaining score at ') + team.value + '.');
      const more = report.choices.find(c=>c.points === team.points && c.value < team.value);
      if (more) {
        note(w.teamName(game,more) + t(' 조도 지금 점수는 같지만 이후 배정이 어려워져요. 줄어드는 점수 ',
          ' would score the same now but limit your later choices. Points lost ') + (team.value-more.value));
      } else if (best.length > 1) {
        note(t('같은 최고점에 도달할 수 있는 조의 수 ','Equally good pairs ') + best.length);
      }
      action(t('추천 조 배정','Assign suggested team'),()=>assign(team),true);
      action(t('직접 고르기','Choose myself'),draw);
      leave();
    }

    function check(option) {
      const i = plan.length;
      title(w.teamName(game,option));
      note(w.interval(game.calls[i],i) + ' / ' + game.calls[i].stop);
      w.outcome(game,option,i).forEach(line=>note(line));
      note(t('이번 배점 ','This period ') + option.points + '/' + target(game.calls[i]));
      if (i+1 < game.calls.length) {
        const resting = game.crew.filter((worker,n)=>unavailable(game,option.next,n));
        if (resting.length) note(t('다음에 쉴 사람 ','Unavailable next ') +
          resting.map(worker=>w.badges[worker.colour]).join(', '));
      }
      action(t('이 조로 확정','Confirm this pair'),()=>assign(option),true);
      action(t('다른 조 살펴보기','Try another pair'),draw);
      leave();
    }

    function assign(team) {
      plan.push([team.a,team.b]);
      draw();
    }

    function review(report) {
      title(label + ' / ' + report.score + '/' + report.maximum);
      const trouble = report.log.findIndex(entry=>entry.lost > 0);
      if (trouble >= 0) {
        const line = w.interval(game.calls[trouble],trouble);
        note(t('처음으로 만점을 놓친 배정은 ','The first choice that ruled out a perfect score was ') + line + '.');
        action(t('그때부터 다시 짜기','Revise from there'),()=>{
          plan.splice(trouble);
          draw();
        });
      } else note(t('기다리는 손님 없이 근무를 마쳤어요.','Your team served everyone without delays.'));
      const last = index === chapters.length - 1;
      action(last ? t('전체 근무 결과','All shifts') : t('다음 근무표','Next shift'),()=>{
        results.push({ game, report });
        if (last) summary();
        else open(index+1);
      },true);
      for (const [i,{step}] of report.log.entries()) {
        const call = game.calls[i];
        note(w.interval(call,i) + ' / ' + w.teamName(game,step) + ' / ' + step.points + '/' + target(call));
        if (step.points < target(call)) w.outcome(game,step,i).forEach(line=>note(line));
      }
      action(t('직전 조 취소','Undo last team'),undo);
      leave();
    }

    draw();
  }

  function summary() {
    const total = scorecard(results);
    title(t('전체 근무 결과','All shifts') + ' / ' + total.percent + '/100');
    for (const { game, report } of results) note(w.chapters[game.id] + ' / ' + report.score + '/' + report.maximum);
    note(t('바로 도운 손님 ','Served right away ') + total.visits);
    note(t('기다린 손님 ','Delayed ') + total.delayed);
    note(t('인수인계 성공 ','Successful handovers ') + total.carries);
    action(t('점수 기록','Record score'),()=>finish(total.percent),true);
    leave();
  }

  brief();
}
