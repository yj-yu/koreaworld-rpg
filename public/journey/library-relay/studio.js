import { element as el, select } from '../directory-controls.js';
import { libraryAreas } from '../reading-areas.js';
import { localReader } from './readers.js';
import { chapters } from './editions.js';
import { TURN_LIMIT } from './signatures.js';
import { pressOrder } from './press.js';
import { cutout } from './cutouts.js';

export function studio({ panel,journal,en,area,page,action,leave,choose,names,saveFailed },initialMode) {
  const lang = en ? 1 : 0;
  let region = area;
  const number = n => en ? n + (n===1 ? ' turn' : ' turns') : n + '회';
  const face = n => Math.abs(n) + (n>0 ? (en ? ' front' : ' 앞') : (en ? ' back' : ' 뒤'));
  const finished = key => chapters.filter(mode=>journal.binding(key,mode)?.best).length;
  function albumLink() {
    const launch = action(panel,en ? 'Readers’ postcards' : '독자 엽서첩',async()=>{
      launch.disabled = true;
      try {
        const {album} = await import('./album.js');
        if (!panel.contains(launch) || !panel.isConnected) return;
        album({panel,journal,en,page,action,saveFailed,leave:key=>{region=key;catalogue();}},region);
      } catch {
        launch.disabled = false;
        if (panel.contains(launch)) el('p',panel,en ? 'Could not open the album. Try again.' : '엽서첩을 열지 못했어요. 다시 시도하세요.');
      }
    });
  }
  function catalogue() {
    page(en ? 'Bookbinding studio' : '손제본 공방',region);
    action(panel,en ? 'Leave studio' : '공방 나가기',leave);
    el('p',panel,en ? 'Each completed shift brings a reader’s loose pages to the studio. Bind all four books to open the district collection.' :
      '운송을 마칠 때마다 독자가 쓴 낱장이 도착합니다. 네 권을 제본하면 권역 문고가 열립니다.');
    albumLink();
    const options = libraryAreas.map(row=>[row[0],row[lang] + '  ' + finished(row[0]) + ' / 4']);
    const districts = select(panel,options);
    districts.value = region;
    districts.setAttribute('aria-label',en ? 'Studio district' : '공방 권역');
    districts.onchange = ()=>{
      region = districts.value;
      catalogue();
    };
    const total = libraryAreas.reduce((n,[key])=>n+finished(key),0);
    el('small',panel,(en ? 'Books bound ' : '제본 완료 ') + total + ' / ' + options.length*4);
    if (finished(region)===4)
      action(panel,en ? 'Read the district collection' : '권역 문고 읽기',()=>volume(0),'relay-main');
    for (const mode of chapters) {
      const row = el('article',panel);
      const entry = journal.binding(region,mode);
      el('small',row,names[mode][lang]);
      if (!entry) {
        action(row,en ? 'Get pages by delivering' : '운송하고 낱장 받기',()=>choose(region,mode,catalogue));
        continue;
      }
      const reader = localReader(region,mode);
      el('strong',row,reader.title[lang]);
      el('div',row,reader.reader[lang]);
      if (entry.best) el('small',row,(en ? 'Bound, best ' : '제본 완료, 최고 기록 ') + number(entry.best.length));
      const job = pressOrder(region,mode);
      const done = job.inspect(entry.log).done;
      const text = done ? (en ? 'Open book' : '책 펼치기') : entry.log ?
        (en ? 'Continue binding' : '제본 이어하기') : (en ? 'Bind book' : '책 제본하기');
      action(row,text,()=>desk(mode));
    }
  }

  function cover(mode) {
    const reader = localReader(region,mode);
    const cover = el('div',panel,null,'press-cover');
    cutout(cover,region,chapters.indexOf(mode)%3);
    el('h3',cover,reader.title[lang]);
    el('div',cover,reader.reader[lang]);
    return reader;
  }

  function volume(index) {
    const mode = chapters[index];
    page(en ? 'District collection' : '권역 문고',region);
    action(panel,en ? 'Studio catalogue' : '공방 책장',catalogue);
    const reader = cover(mode);
    el('p',panel,reader.request[lang]);
    el('blockquote',panel,reader.thanks[lang]);
    el('small',panel,(index+1) + ' / 4');
    if (index) action(panel,en ? 'Previous book' : '앞 권',()=>volume(index-1));
    if (index<3) action(panel,en ? 'Next book' : '다음 권',()=>volume(index+1));
    else action(panel,en ? 'Close collection' : '문고 닫기',catalogue);
  }

  function replay(mode,job,log,move) {
    const {turns,firstMiss,minimum} = job.review(log);
    const stack = sheets => sheets.map(face).join(', ');
    function show(i) {
      page(en ? 'Binding replay' : '제본 복기',region);
      action(panel,en ? 'Back to book' : '책으로 돌아가기',()=>desk(mode));
      const picker = select(panel,turns.map((step,j)=>[String(j),
        (j+1) + ' / ' + turns.length + (en ? '   Turn top ' + step.depth : '   위에서 ' + step.depth + '장')]));
      picker.setAttribute('aria-label',en ? 'Turn number' : '뒤집기 순서');
      picker.value = String(i);
      picker.onchange = ()=>show(Number(picker.value));
      const bar = el('div',panel,null,'relay-footer');
      action(bar,en ? 'Previous' : '이전',()=>show(i-1)).disabled = i===0;
      action(bar,en ? 'Next' : '다음',()=>show(i+1)).disabled = i===turns.length-1;
      const before = log.slice(0,i);
      const {remaining,extra} = turns[i];
      const record = el('article',panel);
      el('strong',record,en ? 'Before' : '뒤집기 전');
      el('div',record,stack(job.inspect(before).sheets));
      el('strong',record,en ? 'After' : '뒤집은 뒤');
      el('div',record,stack(job.inspect(log.slice(0,i+1)).sheets));
      el('small',record,(en ? 'Fewest turns left ' : '남은 최소 횟수 ') + number(remaining));
      if (extra) {
        const hint = job.hint(before);
        const box = el('article',panel);
        el('strong',box,en ? 'Save ' + number(extra) + ' by turning the top ' + hint.depth + '.' :
          '위에서 ' + hint.depth + '장을 뒤집으면 ' + number(extra) + ' 줄어듭니다.');
        el('div',box,stack(hint.preview));
      } else el('p',panel,en ? 'This move kept a shortest finish possible.' :
        '이 단계에서는 남은 뒤집기 횟수를 최소로 유지했습니다.');
      if (firstMiss<0) return;
      if (firstMiss!==i)
        action(panel,en ? 'Find first extra turn' : '최단 순서에서 벗어난 첫 단계',()=>show(firstMiss));
      else {
        el('p',panel,en ? 'Keep the first ' + number(i) + ' and try to finish in ' + number(minimum) +
          ' total. Your best record stays saved.' :
          '앞선 ' + number(i) + '를 유지하고 총 ' + number(minimum) + '에 도전하세요. 최고 기록은 남습니다.');
        action(panel,en ? 'Retry from this turn' : '여기부터 다시 도전',()=>move('retry'),'relay-main');
      }
    }
    show(firstMiss<0 ? 0 : firstMiss);
  }

  function desk(mode,showHint=false) {
    const job = pressOrder(region,mode);
    const {log,best} = journal.binding(region,mode);
    const {sheets,fixed,done} = job.inspect(log);
    const reader = localReader(region,mode);
    const move = depth=>{
      if (!journal.bind(region,mode,depth)) return saveFailed();
      desk(mode);
    };
    page(done ? (en ? 'Book bound' : '제본 완료') : reader.title[lang],region);
    action(panel,en ? 'Studio catalogue' : '공방 책장',catalogue);
    if (done) {
      cover(mode);
      albumLink();
      el('p',panel,reader.thanks[lang]);
      const target = job.hint('').remaining;
      el('div',panel,number(log.length) + ' / ' + (en ? 'Best ' : '최고 ') + number(best.length));
      el('strong',panel,best.length===target ? (en ? 'Fewest possible turns!' : '최소 횟수 달성!') :
        (en ? 'Try for ' : '최소 횟수 ') + number(target));
      if (finished(region)===4)
        action(panel,en ? 'Read the district collection' : '권역 문고 읽기',()=>volume(0),'relay-main');
      action(panel,en ? 'Review turns' : '뒤집기 복기',()=>replay(mode,job,log,move));
      action(panel,en ? 'Try again' : '다시 도전',()=>move('reset'));
      return;
    }
    el('p',panel,en ? 'Put 1 at the top and the largest number at the bottom, all fronts showing. Choose a sheet to turn it and every sheet above it over together. Their order also reverses.' :
      '맨 위부터 1번, 2번 순서로 모두 앞면이 보이게 놓으세요. 한 장을 고르면 그 장부터 맨 위까지 통째로 뒤집혀 순서와 앞뒷면이 함께 바뀝니다.');
    const status = el('div',panel,number(log.length) + ' / ' + TURN_LIMIT);
    el('small',status,(en ? 'Correct from the bottom ' : '아래부터 맞춘 장수 ') + fixed + ' / ' + job.size);
    const undo = (showHint || log.length===TURN_LIMIT) && job.review(log).undo;
    if (undo) {
      const box = el('article',panel);
      el('strong',box,en ? 'Undo at least ' + number(undo) + ' to finish within the limit.' :
        '제한 안에 끝내려면 최소 ' + number(undo) + ' 되돌려야 합니다.');
      action(box,en ? 'Undo ' + number(undo) : number(undo) + ' 되돌리기',()=>move('recover'));
    }
    const hint = showHint && !undo && job.hint(log);
    if (hint) {
      const box = el('article',panel);
      el('strong',box,en ? 'Turn the top ' + hint.depth + '. Finish in ' + number(hint.remaining) + '.' :
        '위에서 ' + hint.depth + '장 뒤집기. 남은 최소 횟수 ' + number(hint.remaining));
      el('div',box,(en ? 'After turning ' : '뒤집은 뒤 ') + hint.preview.map(face).join(', '));
    }
    const stack = el('div',panel,null,'press-stack');
    for (const [index,n] of sheets.entries()) {
      const depth = index+1;
      const sheet = action(stack,'',()=>move(depth),'press-sheet');
      sheet.disabled = log.length===TURN_LIMIT;
      if (n<0) sheet.classList.add('press-back');
      if (hint && depth<=hint.depth) sheet.classList.add('press-lift');
      el('span',sheet,face(n));
      el('span',sheet,en ? 'Turn top ' + depth : '위에서 ' + depth + '장 뒤집기');
    }
    if (log.length<TURN_LIMIT) action(panel,showHint ? (en ? 'Hide hint' : '힌트 닫기') : (en ? 'Hint' : '힌트'),()=>desk(mode,!showHint));
    if (log) {
      action(panel,en ? 'Undo turn' : '한 번 되돌리기',()=>move('undo'));
      action(panel,en ? 'Reset stack' : '처음부터 정렬',()=>move('reset'));
      const details = el('details',panel);
      el('summary',details,en ? 'Turns so far' : '지금까지 뒤집은 장수');
      el('p',details,[...log].join(', '));
    }
  }
  if (initialMode && journal.binding(region,initialMode)) desk(initialMode);
  else catalogue();
}
