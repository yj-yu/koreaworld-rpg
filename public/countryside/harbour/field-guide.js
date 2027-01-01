import { element, tr } from '../../journey/directory-controls.js';
import { catalogue, fieldSession, fieldSet, topics } from './fieldwork.js';

export function openFieldwork({ container, action, show, data, english, name, area }) {
  const titles = {
    balance:tr('빠진 기록 수 찾기'),
    share:tr('건수와 비율 구별하기'),
    years:tr('개정 연도 누계 읽기'),
    samples:tr('품목 예시 밖의 기록'),
  };
  const rows = catalogue(data,english);
  const editions = new Map();
  const marks = new Map();
  const type = i => data.types[i][english ? 1 : 0];
  const total = tr('전체 기록 행 수');
  function page(title) {
    container.replaceChildren();
    const heading = element('strong',container,title);
    heading.tabIndex = -1;
    heading.focus({preventScroll:true});
    container.closest('dialog').scrollTop = 0;
  }
  function menu() {
    page(tr('해안 조사 실습'));
    element('p',container,tr('한 주제에 여섯 지역이 나와요. 틀린 문제는 끝에 다시 풀 수 있어요.'));
    for (const topic of topics) {
      const best = marks.get(topic);
      action(titles[topic] + (best === undefined ? '' : '   ' + best + '/6'), () => begin(topic));
    }
    action(tr('도감으로 돌아가기'),show);
  }
  function line(parent,label,value) {
    const strip = element('div',parent,null,'md-bar');
    element('span',strip,label);
    element('b',strip,String(value));
  }
  function evidence(item) {
    const { row, topic } = item;
    const table = element('article',container);
    const caption = topic === 'share' ? type(item.id) : name(row.area);
    element('strong',table,caption);
    if (topic !== 'share') line(table,total,row.total);
    if (topic === 'balance') {
      const counts = row[item.column];
      counts.forEach((n,i) => {
        if (n) line(table,item.column === 'years' ? String(2020+i) : type(i),i === item.hidden ? '?' : n);
      });
      return tr('물음표에 들어갈 기록 수는 몇 건일까요?');
    }
    if (topic === 'share') {
      element('small',table,tr('해당 종류의 기록 수 / 지역 전체 기록 수'));
      for (const peer of item.choices) line(table,name(peer.area),peer.kinds[item.id]+' / '+peer.total);
      return tr('해당 종류의 비율이 더 높은 지역은 어디인가요?');
    }
    if (topic === 'years') {
      row.years.forEach((n,i) => line(table,String(2020+i),n));
      return tr('개정 기록의 누계가 처음으로 기준에 도달한 연도는 언제인가요?')+' '+item.quarters*25+'%';
    }
    line(table,tr('표시한 단일 품목의 종류 수'),row.distinct);
    line(table,tr('표시한 단일 품목의 기록 수'),row.named);
    return tr('선정된 단일 품목 예시에 들어 있지 않은 기록은 몇 건일까요?');
  }
  function explain(item) {
    const { row, topic, choices, answer } = item;
    if (topic === 'share') {
      element('p',container,tr('분모를 같게 만들면 두 분자를 비교할 수 있어요.'));
      choices.forEach((peer,i) => {
        const n = peer.kinds[item.id];
        const other = choices[1-i].total;
        line(container,name(peer.area),n+' × '+other+' = '+n*other);
      });
    } else if (topic === 'years') {
      line(container,tr('필요한 최소 기록 수'),item.threshold);
      item.cumulative.forEach((n,i) => line(container,String(2020+i),n));
    } else {
      const known = topic === 'balance' ? row.total - choices[answer] : row.named;
      element('p',container,row.total+' − '+known+' = '+choices[answer]);
      if (topic === 'samples') element('small',container,tr('목록에 없는 품목이나 여러 품목을 함께 적은 기록도 남을 수 있어요.'));
    }
  }
  function begin(topic) {
    const edition = editions.get(topic) || 0;
    const quiz = fieldSession(fieldSet(rows,area,topic,edition));
    const label = (q,i) => q.topic === 'share' ? name(q.choices[i].area) : String(q.choices[i]);
    function ask() {
      const item = quiz.current();
      page((quiz.review ? tr('오답 다시 풀기') : titles[topic])+'   '+quiz.number+'/'+quiz.size);
      element('p',container,evidence(item));
      item.choices.forEach((_,i) => action(label(item,i),() => {
        const outcome = quiz.pick(item,i);
        if (!outcome) return;
        page(outcome.correct ? tr('정답입니다.') : tr('계산 과정을 확인해 보세요.'));
        if (!outcome.correct) line(container,tr('내가 고른 답'),label(item,i));
        line(container,tr('정답'),label(item,item.answer));
        explain(item);
        if (quiz.current()) action(tr('다음 문제'),ask);
        else {
          if (!quiz.review) {
            marks.set(topic,Math.max(marks.get(topic) || 0,quiz.score));
            editions.set(topic,(edition+1)%61);
          }
          line(container,tr('첫 시도에서 맞힌 문제'),quiz.score+' / 6');
          if (quiz.misses && !quiz.review) action(tr('오답 다시 풀기'),() => { if (quiz.retry()) ask(); });
          action(tr('다른 지역 조합으로 풀기'),() => begin(topic));
        }
        action(tr('주제 목록'),menu);
      }));
      action(tr('주제 목록'),menu);
    }
    ask();
  }
  menu();
}
