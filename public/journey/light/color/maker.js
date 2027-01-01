import { box, button, el, labelled, scope, selected } from './ui.js';
import { channelNames, channels } from './spectra.js';
import { styles } from './styles.js';
import { palette, plateTabs, rails, legend } from './projector-view.js';
import { decode, edit, project, rack, record, restoreBook, sets, start } from './studio.js';
import { panorama } from './scene.js';

const makerStyles = `
#kw-light .kw-color .co-pixels {
  display:grid;grid-template-columns:repeat(7,1fr);gap:3px;max-width:360px;width:100%;margin:auto;
  padding:5px;border-radius:10px;background:#040b19
}
#kw-light .kw-color .co-dot {
  display:grid;place-content:center;min-width:0;min-height:0;aspect-ratio:1;padding:0;
  border-radius:5px;background:#17233b;border:1px solid #40516a;color:#dae5ff;font-size:16px
}
#kw-light .kw-color .co-dot[aria-pressed=true] {background:var(--lamp);box-shadow:none;border-color:#f8f4e888;color:#081529}
#kw-light .kw-color .co-share {width:100%;font-family:ui-monospace,monospace}
#kw-light .kw-color .co-text {display:grid;gap:5px}
`;

const arrows = {ArrowLeft:-1,ArrowRight:1,ArrowUp:-7,ArrowDown:7};
export function nextCell(n,key) {
  if (key==='Home') return n-n%7;
  if (key==='End') return n+6-n%7;
  if ((key==='ArrowLeft' && n%7===0) || (key==='ArrowRight' && n%7===6)) return n;
  const next=n+(arrows[key]??0);
  return next>=0 && next<49 ? next : n;
}

function editor(t,frame,active,cursor) {
  const grid=box('pixels');
  grid.setAttribute('role','group');
  grid.setAttribute('aria-label',t(channelNames[active]));
  grid.style.setProperty('--lamp',active===2?'#84aaff':palette[1<<active]);
  frame.grid.forEach((mask,i)=>{
    const on=Boolean(mask & (1<<active));
    const pixel=selected(button('pixel-'+i,on?channels[active]:'', 'dot'),on);
    pixel.tabIndex=i===cursor?0:-1;
    const label=[t(channelNames[active]),t(['행','Row']),Math.floor(i/7)+1,t(['열','Column']),i%7+1];
    grid.append(labelled(pixel,label.join(' ')));
  });
  return grid;
}

function codeField(t,title,value) {
  const input=el('input','share');
  input.type='text';
  input.spellcheck=false;
  input.autocomplete='off';
  input.setAttribute('autocapitalize','none');
  input.maxLength=84;
  input.value=value;
  const wrapper=el('label','text',t(title));
  wrapper.append(input);
  return {input,wrapper};
}

export function mount({root,t,save,restore,notify,tools}) {
  const ui=scope(root,styles+makerStyles);
  let book=restoreBook(restore);
  if (!book) {
    notify(t(['저장된 그림을 읽지 못해 새 작업을 열었어요.','Could not read the picture. Opened a fresh canvas.']));
    book=start();
  }
  let active=0, cursor=0, letters=false, disposed=false;
  const share=codeField(t,['내 그림 코드','My picture code'],'');
  share.input.readOnly=true;
  const receive=codeField(t,['그림 코드 붙여넣기','Paste a picture code'],'');
  const status=el('span','gold');
  status.setAttribute('role','status');

  function draw(focus) {
    const frame=decode(book.codes[book.cursor]);
    const stage=rack(frame);
    const picture=project(frame);
    const tabs=box('tabs',...sets.map((title,i)=>selected(button('theme-'+i,t(title)),i===frame.theme)));
    const picturePanel=box('panel',tabs,panorama(t(sets[frame.theme]),frame.theme,picture,letters),
      box('controls',selected(button('letters',t(['기호 표시','Show codes'])),letters),
        button('sample',t(['장면 예시','Scene sample'])),button('blank',t(['새 그림','Blank']))),
      legend(t),
      el('span','quiet',t(['슬라이드를 움직여 빛을 겹치세요. 화면 밖으로 나간 빛은 보이지 않아요.',
        'Move the slides to overlap beams. Light outside the screen is cropped.'])),
      rails(t,stage,frame.poses,active),
      box('controls',button('centre',channels[active]+' '+t(['원위치','Recentre'])),
        button('flatten',t(['현재 화면으로 굳히기','Bake visible image']))),
      el('span','quiet',t(['굳히면 화면 안의 빛만 새 슬라이드에 옮기고 위치와 각도를 초기화해요.',
        'Baking makes fresh slides from the visible pixels and resets all positions and turns.'])));
    const desk=box('panel',el('strong','mint',t(['원본 슬라이드','Source slides'])),
      plateTabs(t,stage,frame.poses,active),
      el('span','quiet',t(['색을 고르고 칸을 눌러 켜거나 끄세요. 화살표로 이동하고 스페이스로 바꿀 수도 있어요.',
        'Choose a colour and tap to toggle a cell. Or use arrows to move and Space to toggle.'])),
      editor(t,frame,active,cursor),
      box('controls',button('mirror',t(['좌우 반전','Flip'])),
        button('invert',t(['빛 반전','Invert'])),button('clear',channels[active]+' '+t(['비우기','Clear']))),
      box('controls',button('undo',t(['되돌리기','Undo']),'',book.cursor===0),
        button('redo',t(['다시 적용','Redo']),'',book.cursor===book.codes.length-1)));
    share.input.value=book.codes[book.cursor];
    const exchange=box('panel',share.wrapper,
      box('controls',button('select',t(['코드 선택','Select code'])),
        el('span','quiet',t(['코드를 복사해서 친구에게 보내 보세요.','Copy the code to share your picture.']))),
      receive.wrapper,box('controls',button('load',t(['그림 불러오기','Load picture'])),status));
    ui.draw([box('duet',picturePanel,desk),exchange],focus,'tab-'+active);
  }

  function click(event) {
    const item=event.target.closest('button[data-color]');
    if (disposed || !item || item.disabled || !ui.body.contains(item)) return;
    const key=item.dataset.color;
    const current=decode(book.codes[book.cursor]);
    let updated=book;
    status.textContent='';
    if (key==='select') {
      share.input.focus();
      share.input.select();
      return;
    }
    if (key==='load') {
      const incoming=decode(receive.input.value.trim());
      if (!incoming) {
        status.textContent=t(['코드를 확인하세요. 그림은 그대로예요.','Check the code. Your picture is unchanged.']);
        return;
      }
      updated=record(book,incoming);
      status.textContent=t(['그림을 불러왔어요.','Picture loaded.']);
    } else if (key==='undo'||key==='redo') {
      updated={...book,cursor:book.cursor+(key==='undo'?-1:1)};
    } else if (key.startsWith('tab-')) {
      active=Number(key[4]);
    } else if (key==='letters') {
      letters=!letters;
    } else {
      if (key.startsWith('pixel-')) cursor=Number(key.slice(6));
      updated=record(book,edit(current,active,key));
    }
    if (updated!==book) {
      book=updated;
      save(book);
    }
    draw(key);
    const frame=decode(book.codes[book.cursor]);
    ui.live.textContent=[t(channelNames[active]),t(['빛나는 칸','Lit cells']),
      project(frame).filter(n=>n & (1<<active)).length].join(' ');
  }

  function keydown(event) {
    const key=event.target.dataset.color;
    if (!key?.startsWith('pixel-') || event.altKey || event.ctrlKey || event.metaKey) return;
    if (!Object.hasOwn(arrows,event.key) && !['Home','End'].includes(event.key)) return;
    event.preventDefault();
    event.stopPropagation();
    cursor=nextCell(Number(key.slice(6)),event.key);
    event.target.tabIndex=-1;
    const next=ui.find('pixel-'+cursor);
    next.tabIndex=0;
    next.focus();
  }

  ui.body.addEventListener('click',click);
  ui.body.addEventListener('keydown',keydown);
  tools.step=()=>{if(!disposed)ui.find('pixel-'+cursor).click();};
  draw();
  return ()=>{
    disposed=true;
    ui.body.removeEventListener('click',click);
    ui.body.removeEventListener('keydown',keydown);
    delete tools.step;
    ui.wrap.remove();
  };
}
