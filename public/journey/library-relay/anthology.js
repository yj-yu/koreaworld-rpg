import { element as el } from '../directory-controls.js';
import { libraryAreas } from '../reading-areas.js';
import { chapters } from './editions.js';
import { localReader } from './readers.js';
import { stories } from './stories.js';

export function anthology({ journal, panel, en, action, page, leave, saveFailed, area, names, choose }) {
  const lang = en ? 1 : 0;
  const regionName = region => libraryAreas.find(([key])=>key===region)[lang];
  function index() {
    page(en ? 'Readers’ anthology' : '독자가 쓴 이야기');
    el('p', panel, en ?
      'Collect one local reply per shift type in a region. With all four, match the scenes to their authors and publish a story.' :
      '같은 권역에서 운송 유형별로 답장을 한 통씩 모으세요. 네 통을 모으면 장면마다 글쓴이를 찾아 이야기를 출판할 수 있어요.');
    const list = libraryAreas.map(([region])=>({ region, ...journal.edition(region) }));
    const complete = list.filter(row=>row.edited === 4).length;
    el('strong', panel, (en ? 'Published ' : '출판 완료 ') + complete + ' / ' + list.length);
    action(panel,en ? 'Back to deliveries' : '운송으로 돌아가기',leave);
    list.sort((a,b)=>Number(b.region === area)-Number(a.region === area) ||
      Number(!!b.found)-Number(!!a.found));
    for (const {region,found,edited} of list) {
      const card = el('article',panel);
      const count = chapters.filter((_,i)=>found & (1<<i)).length;
      el('strong',card,regionName(region));
      el('div',card,stories[region].title[lang]);
      el('small',card,found === 15 ?
        (en ? 'Scenes edited ' : '편집한 장면 ') + edited + ' / 4' :
        (en ? 'Local replies ' : '지역 답장 ') + count + ' / 4');
      const label = edited === 4 ? (en ? 'Read story' : '작품 읽기') :
        found === 15 ? (en ? 'Edit story' : '원고 편집') : (en ? 'See letters' : '답장 보기');
      action(card,label,()=>open(region)).setAttribute('aria-label',label + ' / ' + regionName(region));
    }
  }
  function open(region) {
    const story = stories[region];
    const { found, edited } = journal.edition(region);
    page(story.title[lang],region);
    const local = chapters.map(mode=>localReader(region,mode));
    action(panel,en ? 'All stories' : '전체 작품',index);
    if (found !== 15) {
      el('p',panel,en ? 'Any starting library in this region counts.' :
        '이 권역 안에서는 출발 도서관이 달라도 됩니다.');
      for (const [id,mode] of chapters.entries()) {
        const card = el('article',panel);
        el('strong',card,names[mode][lang]);
        if ((1<<id) & found) {
          el('div',card,local[id].reader[lang]);
          el('p',card,local[id].thanks[lang],'relay-note');
        } else {
          action(card,en ? 'Choose this shift' : '이 운송 고르기',()=>choose(region,mode,()=>open(region)));
        }
      }
      return;
    }
    if (edited === 4) {
      el('h3',panel,en ? 'Published edition' : '출판한 이야기');
      for (const line of story.lines) {
        const part = el('article',panel);
        el('p',part,line[1+lang]);
        el('small',part,local[line[0]].reader[lang] + ' / ' + local[line[0]].title[lang]);
      }
      action(panel,en ? 'Back to deliveries' : '운송으로 돌아가기',leave,'relay-main');
      return;
    }
    const current = story.lines[edited];
    const past = story.lines.slice(0,edited);
    if (past.length) {
      const recap = el('details',panel);
      el('summary',recap,en ? 'Story so far' : '앞부분 읽기');
      for (const line of past) el('p',recap,line[lang+1]);
    }
    el('h3',panel,(en ? 'Who wrote this scene? ' : '누가 쓴 장면일까요? ') + (edited+1) + ' / 4');
    el('p',panel,current[lang+1],'relay-note');
    const feedback = el('div',panel);
    feedback.setAttribute('role','status');
    const choices = el('div',panel,null,'relay-authors');
    for (const [id,letter] of local.entries()) {
      if (past.some(line=>line[0] === id)) continue;
      const card = el('article',choices);
      const pick = action(card,letter.reader[lang],()=>{
        if (current[0] !== id) {
          pick.disabled = true;
          feedback.textContent = en ? 'Compare the scene with this reader’s reply. Try another author.' :
            '장면과 이 독자의 답장을 비교해 보세요. 다른 글쓴이를 골라 주세요.';
          details.open = true;
          return;
        }
        if (!journal.publish(region,edited)) return saveFailed();
        open(region);
      });
      const details = el('details',card);
      el('summary',details,letter.title[lang]);
      el('p',details,letter.thanks[lang]);
    }
    if (edited === 3) el('small',panel,en ? 'Confirm the last author to publish.' :
      '마지막 글쓴이를 확인하면 출판됩니다.');
  }
  index();
}
