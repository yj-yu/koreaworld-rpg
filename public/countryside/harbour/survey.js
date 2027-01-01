import { button, element, openDirectory, tr } from '../../journey/directory-controls.js';
import { visitor } from '../../lib/visitor.js';
import { districtNotes } from './records.js';
import { attempt, questions } from './questions.js';

function source(dialog) {
  const note = element('small', dialog, tr('과거 어장 조사 자료입니다. 현재 영업, 생산량이나 이 장소의 어종을 뜻하지 않습니다.'));
  const link = element('a', note, tr('국립해양조사원 어장정보 (2022년 기준, 공공누리 제1유형, 게임용 집계)'));
  link.href = 'https://www.data.go.kr/data/15130109/fileData.do';
  link.target = '_blank';
  link.rel = 'noreferrer noopener';
  link.style.color = 'inherit';
  link.style.display = 'block';
}

function guide(container, active, notes, data, english, name) {
  const labels = {
    categories:tr('어업 종류별 기록'),
    examples:tr('단일 품목 기록 예시'),
    revisions:tr('개정 연도별 기록'),
    districts:tr('지역별 수록 행 비교') + ' / ' + notes.categories[0].label,
  };
  const rounds = questions(notes);
  function action(text, handler) {
    const b = button(container,text,() => {
      if (active() && container.contains(b)) handler();
    });
    b.className = 'md-switch';
  }
  function show() {
    container.replaceChildren();
    if (rounds.length) action(tr('기록 비교 퀴즈'), play);
    action(tr('해안 조사 실습'),async () => {
      const token = container.firstChild;
      try {
        const { openFieldwork } = await import('./field-guide.js');
        if (active() && token === container.firstChild) {
          openFieldwork({ container, action, show, data, english, name, area:notes.area });
        }
      } catch {
        if (active() && token === container.firstChild) {
          element('p',container,tr('어장 조사 자료를 불러오지 못했습니다.'));
        }
      }
    });
    for (const key of ['categories','examples','revisions','districts']) {
      const values = notes[key];
      if (!values.length) continue;
      const section = element('article',container);
      element('strong',section,labels[key]);
      if (key === 'examples') element('small',section,tr('선정한 품목 일부만 표시합니다. 여러 품목이 함께 적힌 기록은 제외했습니다.'));
      for (const { label,n } of values) {
        const line = element('div',section,null,'md-bar');
        element('span',line,label);
        element('b',line,n);
      }
    }
  }
  function play() {
    const quiz = attempt(rounds);
    function ask(i) {
      container.replaceChildren();
      const item = rounds[i];
      element('strong',container,labels[item.key] + ' / ' + (i+1) + ' / ' + rounds.length);
      element('p',container,tr('위 항목에서 기록 행이 더 많은 쪽은 무엇일까요?'));
      item.choices.forEach(({ label },index) => action(label,() => {
        const result = quiz.answer(item,index);
        if (!result) return;
        container.replaceChildren();
        const text = result.ok ? tr('정답입니다.') : tr('기록 수를 다시 비교해 보세요.');
        element('strong',container,text);
        for (const choice of item.choices) element('p',container,choice.label+' '+choice.n);
        element('p',container,tr('맞힌 문제')+' '+result.correct+' / '+result.index);
        if (result.index < result.total) action(tr('다음 문제'),() => ask(result.index));
        action(tr('도감으로 돌아가기'), show);
      }));
      action(tr('도감으로 돌아가기'), show);
    }
    ask(0);
  }
  show();
}

export async function openSurvey(site) {
  if (!site.active()) return;
  const ui = openDirectory('fishery-notes','어장 학습 도감',tr('불러오는 중'));
  if (!ui) return;
  const { controller, dialog, status } = ui;
  const { signal } = controller;
  const owns = visitor({ G:() => window.__game, signal });
  const active = () => dialog.open && site.active() && owns();
  const release = () => {
    controller.abort();
    dialog.close();
  };
  site.close = release;
  dialog.addEventListener('close',() => {
    if (site.close === release) site.close = null;
  },{ once:true });
  source(dialog);
  const body = element('section',dialog);
  async function load() {
    status.textContent = tr('불러오는 중');
    body.replaceChildren();
    try {
      const url = new URL('../../data/country/fishing-survey.json',import.meta.url);
      const response = await fetch(url,{ signal });
      if (!response.ok) throw Error('Survey unavailable');
      const english = window.__i18n?.on;
      const data = await response.json();
      const notes = districtNotes(data,site.county,english);
      if (!active()) return;
      if (!notes) {
        status.textContent = tr('이 지역에 연결된 과거 어장 자료가 없습니다.');
        return;
      }
      const name = area => english ? area.split(' ').map(word => window.__i18n.place(word) || word).join(' ') : area;
      const area = name(notes.area);
      for (const item of notes.districts) item.label = name(item.label);
      status.textContent = area + ' / ' + tr('전체 기록 행 수') + ' ' + notes.count;
      guide(body,active,notes,data,english,name);
    } catch {
      if (!active()) return;
      status.textContent = tr('어장 조사 자료를 불러오지 못했습니다.');
      const retry = button(body,tr('다시 시도'),() => {
        if (active() && body.contains(retry)) load();
      });
    }
  }
  await load();
}
