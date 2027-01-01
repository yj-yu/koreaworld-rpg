import { collected,light,moves } from './steps.js';

export function appearance(block,state,index,t) {
  const tile = block.tiles[index];
  if (state.folded & (1<<index)) return ['×',t('접힌 상자','Folded box'),'#202d35'];
  if (collected(block,state,index)) return ['✓',t('다녀간 자리','Visited sun patch'),'#166052'];
  if (light(block,index,state.beats)) return ['☀',t('햇살','Sunlight'),'#885119'];
  switch (tile) {
    case 'a':
    case 'b': return ['◐',t('다음 박자에 햇살','Sun next beat'),'#634d4b'];
    case '1': return ['▤',t('실외기','Outdoor unit'),'#506385'];
    case '2': return ['▦',t('담장','Wall'),'#71516a'];
    case 'B': return ['🍚',t('밥그릇','Bowl'),'#326038'];
    case '~': return ['≈',t('웅덩이','Puddle'),'#175891'];
    case '+': return ['▧',t('상자','Box'),'#74432d'];
    case '#': return ['',t('막힌 곳','Blocked'),'#0c222b'];
    default: return ['∙',t('골목길','Lane'),'#27545b'];
  }
}

export function board({block,state,t,el,body,go}) {
  const grid = el('div','','display:grid;grid-template-columns:repeat(5,minmax(0,1fr));gap:5px;max-width:282px;margin:10px auto',body);
  grid.setAttribute('role','group');
  grid.setAttribute('aria-label',t('골목 지도','Alley map'));
  const options = moves(block,state);
  const buttons = [];
  for (let i=0; i<25; i++) {
    const current = i===state.at;
    const [symbol,label,bg] = appearance(block,state,i,t);
    const enabled = options.includes(i);
    const edge = enabled ? '#9ffbd6' : 'transparent';
    const style = 'box-sizing:border-box;min-width:0;height:clamp(42px,12vw,51px);padding:0;font:700 23px system-ui;border-radius:10px;color:white;background:'+bg+
      ';border:2px solid '+edge+';cursor:'+(enabled?'pointer':'default');
    const button = el('button',current?'🐈':symbol,style,grid);
    const where = String.fromCharCode(65+i%5)+(1+Math.floor(i/5));
    const here = current ? t('고양이','Cat')+' / ' : '';
    const wait = current && enabled ? ' / '+t('기다리기','Wait') : '';
    button.type = 'button';
    button.disabled = !enabled;
    button.title = here+label+wait;
    button.setAttribute('aria-label',where+' / '+button.title);
    button.onclick = ()=>{ if (enabled) go(i); };
    buttons.push(button);
  }
  return index=>{
    const target = buttons[index];
    target.style.outline = '3px solid #ffca54';
    target.focus({preventScroll:true});
  };
}

export function keyFor(block,t) {
  const labels = [];
  if (block.tiles.includes('1')) labels.push(t('▤ 실외기','▤ Outdoor unit'),t('▦ 담장','▦ Wall'));
  if (/[ab]/.test(block.tiles)) labels.push(t('◐ 다음 박자에 햇살','◐ Sun next beat'));
  if (block.tiles.includes('~')) labels.push(t('≈ 웅덩이 2박','≈ Puddle 2 beats'));
  if (block.tiles.includes('+')) labels.push(t('▧ 일회용 상자','▧ Single-use box'));
  return labels.join(' / ');
}
