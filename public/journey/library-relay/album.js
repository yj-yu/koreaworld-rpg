import { element as el,select } from '../directory-controls.js';
import { libraryAreas } from '../reading-areas.js';
import { thresholds } from './impressions.js';
import { postcards } from './postcards.js';

export function album({panel,journal,en,page,action,leave,saveFailed,fromMail,bind=leave},area,sideIndex) {
  let region = area;
  const lang = en ? 1 : 0;
  const text = (ko,english)=>en ? english : ko;
  const title = text('독자 엽서첩','Readers’ postcards');
  const tools = {
    '1':text('잉크','Ink'),
    '0':text('빈칸 표시','Mark empty'),
    '?':text('지우개','Erase')
  };
  function status(key,side) {
    const board = journal.card(key,side);
    if (board==null) return 'locked';
    if (!board) return 'open';
    return postcards[key][side].puzzle.inspect(board).done ? 'done' : 'open';
  }
  function index() {
    page(title,region);
    action(panel,fromMail ? text('사건으로 돌아가기','Back to case') : text('제본 공방으로','Back to studio'),()=>leave(region));
    const places = libraryAreas.map(row=>{
      const count = thresholds.filter((_,i)=>status(row[0],i)==='done').length;
      return { key:row[0],name:row[lang],count };
    });
    const count = places.reduce((sum,row)=>sum+row.count,0);
    el('h3',panel,text('복원한 엽서 ','Restored ') + count + ' / ' + places.length*2);
    const menu = select(panel,places.map(row=>[row.key,row.name + '  ' + row.count + ' / 2']));
    menu.value = region;
    menu.setAttribute('aria-label',text('엽서 권역','Postcard district'));
    menu.onchange = ()=>{region=menu.value;index();};
    for (const [side,card] of postcards[region].entries()) {
      const row = el('article',panel);
      const state = status(region,side);
      el('strong',row,side ? text('답장','Reply') : text('첫 편지','First letter'));
      el('small',row,card.puzzle.size + ' × ' + card.puzzle.size);
      if (state==='locked') {
        el('p',row,text('이 권역에서 '+thresholds[side]+'권을 제본하면 열립니다.',
          'Bind '+(side ? 'all four books' : 'one book')+' in this district to unlock.'));
        action(row,text('제본하러 가기','Go to binding'),()=>bind(region));
      } else if (state==='done') {
        el('div',row,card.title[lang]);
        action(row,text('엽서 읽기','Read postcard'),()=>open(side));
      } else {
        action(row,text('그림 복원하기','Restore picture'),()=>open(side));
      }
    }
  }
  function open(side) {
    const {puzzle,title:picture,text:message} = postcards[region][side];
    const {size} = puzzle;
    let board = journal.card(region,side) || puzzle.blank;
    let tool = '1';
    const history = [];
    const redo = [];
    const address = i=>text((Math.floor(i/size)+1)+'행 '+(i%size+1)+'열',
      'Row '+(Math.floor(i/size)+1)+', column '+(i%size+1));
    const lineName = line=>line.axis==='row' ? text((line.index+1)+'행','Row '+(line.index+1)) :
      text((line.index+1)+'열','Column '+(line.index+1));
    function store(next,focus) {
      if (next==null || next===board) return;
      if (!journal.stamp(region,side,next)) return saveFailed();
      if (history.length>=64) history.shift();
      history.push(board);
      redo.length = 0;
      board = next;
      render(focus);
    }
    function rewind(from,to) {
      const next = from.at(-1);
      if (!next) return;
      if (!journal.stamp(region,side,next)) return saveFailed();
      to.push(board);
      board = from.pop();
      render();
    }
    function read() {
      page(picture[lang],region);
      const card = el('div',panel,null,'ink-card');
      const image = el('div',card,null,'ink-image');
      image.style.gridTemplateColumns = 'repeat('+size+',1fr)';
      image.setAttribute('role','img');
      image.setAttribute('aria-label',picture[lang]);
      for (const bit of board) el('span',image,null,bit==='1' ? 'ink-black' : '');
      el('p',card,message[lang]);
      action(panel,text('엽서첩으로','Back to album'),index);
      if (!side && status(region,1)!=='locked')
        action(panel,text('답장 펼치기','Open reply'),()=>open(1));
    }
    function render(focus) {
      const {checks,done} = puzzle.inspect(board);
      if (done) return read();
      const dialog = panel.closest('dialog');
      const scroll = dialog?.scrollTop;
      page(title,region);
      action(panel,text('엽서첩으로','Back to album'),index);
      const rules = el('details',panel);
      el('summary',rules,text('숫자 단서 읽는 법','How to read the numbers'));
      el('p',rules,text('왼쪽 숫자는 가로, 위쪽 숫자는 세로로 연속된 잉크 칸의 수입니다. 2 1이면 두 칸과 한 칸 사이를 한 칸 이상 비우세요. 0은 전부 빈칸입니다. 잉크만 모두 맞히면 그림이 완성됩니다.',
        'Each number is a run of ink, read from the left or top. For 2 1, leave at least one gap between two ink squares and one more. Zero means no ink. Only ink is needed to finish.'));
      el('small',panel,text('도구를 고른 뒤 칸을 누르세요. 다시 누르면 지워집니다.',
        'Choose a tool and tap a square. Tap the same mark again to erase it.'));
      const toolbar = el('div',panel,null,'ink-tools');
      const buttons = [];
      for (const type of ['1','0','?']) {
        const b = action(toolbar,tools[type],()=>{
          tool = type;
          for (const [id,button] of buttons) button.setAttribute('aria-pressed',String(id===type));
        });
        b.setAttribute('aria-pressed',String(type===tool));
        buttons.push([type,b]);
      }
      const grid = el('div',panel,null,'ink-grid');
      grid.style.gridTemplateColumns = '3.3em repeat('+size+',minmax(0,1fr))';
      const cells = [];
      el('span',grid,'↓');
      function clue(line) {
        const node = el('span',grid,line.axis==='row' ? line.clue : line.clue.split(' ').join('\n'),'ink-clue');
        if (!line.possible) node.classList.add('ink-error');
        else if (line.ready) node.classList.add('ink-ready');
      }
      for (const line of checks.slice(size)) clue(line);
      for (let i=0;i<board.length;i++) {
        const row = Math.floor(i/size), col = i%size;
        if (!col) clue(checks[row]);
        const bit = board[i];
        const b = action(grid,bit==='0' ? '×' : '',()=>store(puzzle.mark(board,i,bit===tool ? '?' : tool),i),
          bit==='1' ? 'ink-cell ink-black' : 'ink-cell');
        b.setAttribute('aria-label',address(i)+', '+(bit==='?' ? text('미정','Unknown') :
          bit==='0' ? text('빈칸','Empty') : tools['1'])+', '+
          text('가로 ','Across ')+checks[row].clue+', '+text('세로 ','Down ')+checks[size+col].clue);
        b.onkeydown = e=>{
          const next = { ArrowLeft:col ? i-1 : i, ArrowRight:col<size-1 ? i+1 : i,
            ArrowUp:i-size, ArrowDown:i+size }[e.key];
          if (next==null) return;
          e.preventDefault();
          cells[next]?.focus();
        };
        cells.push(b);
      }
      const warning = checks.find(line=>!line.possible);
      if (warning) el('div',panel,lineName(warning)+text('의 표시를 다시 확인하세요.',' has conflicting marks.'),'relay-note');

      const bar = el('div',panel,null,'ink-tools');
      action(bar,text('되돌리기','Undo'),()=>rewind(history,redo)).disabled=!history.length;
      action(bar,text('다시 실행','Redo'),()=>rewind(redo,history)).disabled=!redo.length;
      const help = el('div',panel);
      action(bar,text('단서 보기','Get clue'),()=>{
        const step = puzzle.hint(board);
        if (!step) return;
        help.replaceChildren();
        if (step.erase!=null) {
          cells[step.erase].classList.add('ink-focus');
          el('p',help,address(step.erase)+text('의 표시 하나를 지우고 다시 시작하세요.',' needs correcting. Clear that mark first.'));
        } else {
          for (const mark of step.forced) cells[mark.index].classList.add('ink-focus');
          el('p',help,text(lineName(step)+'에 가능한 배치 '+step.possible+'개에서 모두 같은 칸입니다.',
            lineName(step)+(step.possible===1
              ? ' has only one possible arrangement. Use it to fill the highlighted squares.'
              : ' has '+step.possible+' possible arrangements. The highlighted squares agree in all of them.')));
        }
        const use = action(help,text('단서 적용','Apply clue'),()=>store(puzzle.apply(board)));
        use.scrollIntoView({block:'nearest'});
      });
      if (dialog && scroll) dialog.scrollTop = scroll;
      if (focus!=null) cells[focus].focus({preventScroll:true});
    }
    render();
  }
  if (sideIndex===0 && journal.card(region,0)!=null) open(0);
  else index();
}
