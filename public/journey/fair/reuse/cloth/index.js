import {element,button} from '../../../directory-controls.js';
import {request,turn,plan,place,complete} from './pattern.js';
import {threaded,distance,stitch,seams,tailor} from './thread.js';
import {picture,letter,swatch} from './loom.js';

function orders(t) {
  return [
    {
      title:t('장터 심부름 가방','Market tote'),
      brief:t('채소를 나르는 상인이 입구에 무늬를 부탁했어요.','A produce seller wants a motif at the opening.'),
      result:t('끈을 달아 아침 장터로 보냈어요.','Handles on, ready for the morning market.'),
    },
    {
      title:t('야외 극장 방석','Theatre cushion'),
      brief:t('객석 가운데를 무늬로 표시해 달라는 주문이에요.','The theatre would like a motif across the centre of the seat.'),
      result:t('가장자리를 감싸고 안에 솜을 넣었어요.','Bound around the edge and filled with batting.'),
    },
    {
      title:t('책방 창가 가리개','Bookshop shade'),
      brief:t('낮은 책장에 맞춰 아래쪽에 무늬를 넣어요.','Match the low bookshelves with a motif along the bottom.'),
      result:t('봉에 걸고 밑단에 술을 달았어요.','Hung from a rod and finished with a fringe.'),
    }
  ];
}

const size = ({w,h})=>w+' × '+h;
const modes = ['order','cut','arrange','stitch','deliver'];
const firstFree = (board,job)=>job.pieces.findIndex((_,i)=>!board.cells.includes(i));

export function mount({root,seed,level,month,t,finish,back,signal}) {
  if (signal?.aborted) return;
  const shop = element('section',root,null,'cloth-loom');
  const sheet = element('link',shop);
  sheet.rel = 'stylesheet';
  sheet.href = new URL('./loom.css',import.meta.url).href;
  const content = element('div',shop);
  const queue = orders(t);
  const titles = [
    t('현수막의 두 번째 쓰임','Another life for a banner'),
    t('쓸 만한 천 자르기','Cut around the eyelets'),
    t('주문 무늬 맞추기','Match the pattern'),
    t('솔기 잇기','Join the seams'),
    t('조각보 완성','Patchwork delivered')
  ];
  const motif = [
    t('매화','Plum blossom'),t('물결','Ripple'),t('잎새','Leaf'),
    t('가오리연','Stingray kite'),t('햇살','Sun'),t('산봉우리','Peaks')
  ];
  let phase=0, kind, job, board, selected, rotated, history, hint='', usedGuide=false;
  let strips, sewn, route, optimum, focus, reverse=false, ended=false;
  const live = ()=>!ended && !signal?.aborted && root.contains(shop);
  function press(parent,caption,action,key,guide=false) {
    const btn = button(parent,caption,()=>{
      if (!live() || !content.contains(btn)) return;
      const keyboard = document.activeElement===btn;
      hint = '';
      const previous = phase;
      action();
      if (!live()) return;
      render();
      if (previous!==phase) {
        content.querySelector('h3').focus();
      } else if (keyboard) {
        const target = guide ? content.querySelector('[data-guide]') :
          [...content.querySelectorAll('button')].find(b=>b.dataset.loom===key && !b.disabled);
        (target || content.querySelector('[data-guide]'))?.focus({preventScroll:true});
      }
    });
    btn.dataset.loom = key;
    if (guide) btn.dataset.guide = '';
    return btn;
  }
  const row = parent=>element('div',parent,null,'df-row');
  const note = text=>element('p',content,text,'df-note');
  const primary = (label,doIt)=>press(content,label,doIt,'next',true).className='df-main';
  function selectOrder(id) {
    kind = id;
    job = request(seed,month,level,kind);
    startBoard(1);
  }
  function startBoard(index) {
    phase = index;
    board = phase===1 ? job.sheet : job.blank;
    history = [];
    selected = 0;
    rotated = false;
  }
  function beginSewing() {
    phase = 3;
    strips = seams(board);
    sewn = threaded(job.start);
    route = tailor(strips);
    optimum = route(sewn).cost;
    focus = 0;
    history = [];
  }
  function gallery() {
    note(t('축제에서 거둔 천 현수막으로 한 면을 만들어요. 바탕과 마감 재료는 공방에서 내줍니다.',
      'Make a front panel from a recovered fabric banner. The studio supplies backing and trim.'));
    const list = element('div',content,null,'df-list');
    const featured = (seed+month)%queue.length;
    queue.forEach(({title,brief},id)=>{
      const tile = press(list,'',()=>selectOrder(id),'order'+id,id===featured);
      tile.classList.add('loom-order');
      const preview = request(seed,month,level,id);
      const order = plan(preview.blank,preview.pieces);
      const face = order.reduce((state,step)=>place(state,preview.pieces,step.id,step.rotated,step.cell),preview.blank);
      const art = element('div',tile,null,'loom-sample');
      art.append(picture(face,month,{strips:[],state:threaded([-3,-3]),focus:null},id));
      const desc = element('span',tile);
      element('strong',desc,title);
      element('span',desc,brief);
    });
    note(t('직접 재단하고 최단 경로로 이으면 별 세 개입니다. 도움을 받아도 물건을 완성할 수 있어요.',
      'Cut and sew on your own with the shortest thread for three stars. Guided work still delivers the order.'));
  }
  function setPiece(id,flip=false) {
    selected = id;
    rotated = flip;
  }
  function undo() {
    const old = history.pop();
    if (phase===3) {
      sewn = old.sewn;
      focus = old.id;
    } else {
      board = old.board;
      setPiece(old.selected,old.rotated);
    }
  }
  function cut(id,flip,cell) {
    const next = place(board,job.pieces,id,flip,cell);
    if (!next) {
      hint = phase===1 ? t('구멍과 이미 자른 곳을 피해 천 안에 맞춰 주세요.',
        'Keep the piece on the cloth, away from holes and earlier cuts.') :
        t('조각이 겹치거나 무늬 위치가 맞지 않아요. 같은 글자의 마름모를 덮어야 해요.',
          'Avoid overlaps and cover all diamonds with the matching letter.');
      return;
    }
    history.push({board,selected:id,rotated:flip});
    board = next;
    setPiece(firstFree(board,job));
  }
  function controls() {
    const shelf = row(content);
    const undoBtn = press(shelf,t('한 번 되돌리기','Undo last move'),undo,'undo');
    undoBtn.disabled = !history.length;
    const reset = press(shelf,t('이 단계 다시','Restart this step'),()=>{
      if (phase===3) beginSewing();
      else startBoard(phase);
    },'reset');
    reset.disabled = !history.length;
  }
  function tray() {
    const parts = element('div',content,null,'loom-tray');
    job.pieces.forEach((piece,id)=>{
      const pick = press(parts,'',()=>setPiece(id),'part'+id);
      const name = letter(id)+' '+size(selected===id&&rotated?turn(piece):piece);
      pick.setAttribute('aria-label',name+' '+motif[id]);
      pick.setAttribute('aria-pressed',String(selected===id));
      pick.append(swatch(month,id));
      pick.append(document.createTextNode(name));
      pick.disabled = board.cells.includes(id);
    });
    if (selected<0) return;
    const part = job.pieces[selected];
    const bar = row(content);
    const caption = letter(selected)+' '+motif[selected]+' / '+size(rotated?turn(part):part);
    element('strong',bar,caption);
    if (part.w!==part.h) {
      press(bar,t('90도 돌리기','Rotate 90°'),()=>{rotated=!rotated;},'turn');
    }
  }
  function boardView() {
    const frame = element('div',content,null,'loom-board');
    frame.append(picture(board,month));
    frame.style.setProperty('--across',String(board.width));
    frame.style.setProperty('--down',String(board.height));
    frame.style.aspectRatio = board.width+'/'+board.height;
    const layer = element('div',frame,null,'loom-cells');
    function preview(cell) {
      const next = selected<0 ? null : place(board,job.pieces,selected,rotated,cell);
      [...layer.children].forEach((el,i)=>{
        el.classList.toggle('loom-ghost',next?.cells[i]===selected);
      });
    }
    board.cells.forEach((id,i)=>{
      const btn = press(layer,'',()=>cut(selected,rotated,i),'cell'+i);
      const at = t('행 번호','Row')+' '+(Math.floor(i/board.width)+1)+' / '+t('열 번호','Column')+' '+(i%board.width+1);
      const mark = board.pins[i]!=null ? letter(board.pins[i]) : '';
      const label = id===-2 ? t('금속 고리','Eyelet') : id===-1 ? mark : letter(id);
      btn.setAttribute('aria-label',at+' '+label);
      btn.disabled = id!==-1;
      btn.onpointerenter = btn.onfocus = ()=>preview(i);
      btn.onpointerleave = btn.onblur = ()=>preview(-1);
    });
  }
  function guide(label,act) {
    const bar = row(content);
    press(bar,label,()=>{
      usedGuide = true;
      act();
    },'guide',true);
  }
  function patch() {
    if (phase===1) note(t('조각을 고르고 왼쪽 위 모서리를 누르세요. 금속 고리를 뺀 모든 칸을 씁니다.',
      'Pick a patch, then tap its top left corner. Use every square except the eyelets.'));
    else note(t('천을 돌려서 빈칸 없이 놓으세요. 마름모 글자에 맞는 조각으로 덮어요.',
      'Turn the patches to fill the panel. Cover each diamond with its matching letter.'));
    tray();
    boardView();
    if (complete(board)) {
      if (phase===1) primary(t('천 조각 옮기기','Take cut pieces to the frame'),()=>startBoard(2));
      else primary(t('바늘에 실 꿰기','Thread the needle'),beginSewing);
    } else {
      const step = plan(board,job.pieces)?.[0];
      if (step) {
        guide(t('한 조각 도움받기','Fit one patch for me'),()=>{
          cut(step.id,step.rotated,step.cell);
          hint = t('놓은 조각','Patch placed')+' '+letter(step.id)+' / '+size(step.rotated?turn(job.pieces[step.id]):job.pieces[step.id]);
        });
      } else {
        note(t('남은 조각을 다 놓을 수 없어요. 한 수씩 되돌려 보세요.',
          'The remaining pieces cannot fit. Undo a step to make room.'));
        press(content,t('한 수 풀기','Remove the last patch'),undo,'unpick',true).className='df-main';
      }
    }
    controls();
  }
  function pull(id,side) {
    const next = stitch(strips,sewn,id,side);
    if (!next) return;
    history.push({sewn,id});
    sewn=next;
    const available = strips.findIndex((_,i)=>!(sewn.used & (1<<i)));
    focus = available<0 ? null : available;
  }
  function showWork(final) {
    const frame = element('div',content,null,'loom-work');
    frame.append(picture(board,month,{strips,state:sewn,focus,start:job.start,reverse:!final&&reverse},final?kind:null));
    const stats = t('솔기 길이','Seam length')+' '+sewn.stitches+' / '+
      t('뒷실 길이','Back thread')+' '+sewn.waste+' / '+t('뒷실 최솟값','Minimum back thread')+' '+optimum;
    note(stats);
  }
  function sew() {
    note(t('노란 고리가 바늘입니다. 솔기와 시작점을 골라 뒷실을 아껴요. 뒷실은 가로와 세로로만 갑니다.',
      'The gold ring marks your needle. Choose a seam and starting end to save thread. Back thread runs along the grid.'));
    showWork(false);
    if (focus!==null) {
      const picker = element('div',content,null,'loom-seams');
      strips.forEach(([a,b],id)=>{
        const line = (id+1)+' '+(a[0]===b[0]?'↕':'↔')+' '+distance(a,b);
        const btn = press(picker,line,()=>{focus=id;},'seam'+id);
        btn.disabled = !!(sewn.used & (1<<id));
        btn.setAttribute('aria-pressed',String(focus===id));
        btn.setAttribute('aria-label',t('솔기 번호','Seam number')+' '+(id+1)+' / '+a.join(',')+' → '+b.join(','));
      });
      const starts = row(content);
      strips[focus].forEach((point,side)=>{
        const cost=distance(point,sewn.tip);
        const label=(side?'2 → 1':'1 → 2')+' / '+t('뒷실','Thread behind')+' +'+cost;
        const btn=press(starts,label,()=>pull(focus,side),'pull'+side);
        btn.className='loom-pull';
      });
      guide(t('한 줄 도움받기','Sew one seam for me'),()=>{
        const {id,side}=route(sewn);
        pull(id,side);
        hint = t('이은 솔기','Joined seam')+' '+(id+1)+' / '+(side?'2 → 1':'1 → 2');
      });
    } else {
      primary(t('가장자리 마감하기','Finish the edges'),()=>{phase=4;});
    }
    press(row(content),reverse?t('앞면 보기','Show front'):t('뒷실 확인','Check the back'),()=>{
      reverse=!reverse;
    },'side');
    controls();
  }
  function delivery() {
    showWork(true);
    const stars = 1+Number(!usedGuide)+Number(sewn.waste===optimum);
    element('strong',content,queue[kind].result);
    note(t('남김없이 쓴 천','Fabric squares reused')+' '+board.cells.length+
      ' / '+t('받은 별','Stars earned')+' '+stars+' / 3');
    if (usedGuide) note(t('다음엔 도움 없이 완성하면 별 하나가 더 생겨요.',
      'Complete the next order without help for one more star.'));
    if (sewn.waste>optimum) note(t('뒷실을 가장 짧게 쓰면 별 하나가 더 생겨요.',
      'Use the minimum back thread for another star.'));
    primary(t('주문품 건네기','Hand over the order'),()=>{ended=true;finish(stars);});
    press(row(content),t('바느질 다시 하기','Redo the sewing'),beginSewing,'resew');
  }
  function render() {
    content.replaceChildren();
    shop.dataset.cloth = modes[phase];
    const heading = element('h3',content,titles[phase]);
    heading.tabIndex=-1;
    if (phase) element('strong',content,queue[kind].title+' / '+size({w:job.blank.width,h:job.blank.height}));
    if (hint) element('p',content,hint,'loom-notice').setAttribute('role','status');
    [gallery,patch,patch,sew,delivery][phase]();
    press(row(content),t('공방 나가기','Leave the sewing room'),()=>{ended=true;back();},'exit');
  }
  render();
}
