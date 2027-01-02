import {button,element} from '../../../directory-controls.js';
import {orders,roles,blueprint,randomSequence,readySlots} from './plans.js';
import {inventory,offcut} from './cutting.js';
import {adjustment,heights} from './fitting.js';
import {commission,begin,advance,remainingParts,guide,results} from './workbench.js';
import {sketch,jigView} from './drawings.js';

const letter=i=>String.fromCharCode(65+i);
const lengthText=n=>n+' mm';

export function mount({root,seed,level,month,t,finish,back}) {
  const orderBook=orders(t);
  const names=roles(t);
  const shop=element('section',root,null,'ft-shop');
  const sheet=element('link',shop);
  sheet.rel='stylesheet';
  sheet.href=new URL('./timber.css',import.meta.url).href;
  const page=element('div',shop);
  const titles={
    order:t('기증처 고르기','Choose a recipient'),
    cut:t('목재 재단','Cut the stock'),
    join:t('틀 조립','Assemble the frame'),
    level:t('수평 맞추기','Level the jig'),
    receipt:t('목공 인수증','Workshop receipt')
  };
  let state,job,choice,notice='',closed=false;
  function text(value,cls) {return element('p',page,value,cls);}
  function row(cls='') {return element('div',page,null,'df-row '+cls);}
  function add(parent,label,key,run) {
    const node=button(parent,label,()=>{
      if (!closed&&root.contains(shop)&&page.contains(node)&&!node.disabled) run();
    });
    node.dataset.wood=key;
    return node;
  }
  function select(kind) {
    job=commission(seed,level,month,kind);
    state=begin(job);
    notice='';
    choice=null;
    render();
  }
  function act(command,key) {
    const next=advance(job,state,command);
    if (next===state) {
      notice=t('이 자리에 맞는 길이를 다시 살펴보세요.','Check the length needed at this position.');
    } else {
      state=next;
      notice='';
      choice=null;
    }
    render(key);
  }
  function markGuide(node) {
    node.dataset.guide='';
    return node;
  }
  function main(label,run) {
    const node=markGuide(add(page,label,'next',run));
    node.className='df-main';
    return node;
  }
  function exit() {
    closed=true;
    back();
  }
  function tools(move,description,undo) {
    const bar=row('ft-toolbar');
    markGuide(add(bar,description,'guide',()=>act(move,'guide')));
    if (undo) add(bar,t('한 수 취소','Undo'),'undo',()=>act({type:'undo'},'undo'));
  }
  function choose() {
    text(t('축제 부스를 해체하고 남은 널을 새 가구로 바꿔요. 길이와 주문은 게임용 예시예요.',
      'Turn salvaged stall boards into furniture. Dimensions and orders are fictional.'));
    const cards=element('div',page,null,'df-row ft-choices');
    const featured=(seed+month)%orderBook.length;
    orderBook.forEach((entry,kind)=>{
      const card=add(cards,'','order-'+kind,()=>select(kind));
      const preview=blueprint(kind,level,randomSequence(seed));
      sketch(card,{kind,joints:preview},preview.map(j=>j.index));
      element('strong',card,entry.title);
      if (kind===featured) {
        markGuide(card);
        element('div',card,t('이달의 의뢰','Featured request'),'ft-tag');
      }
    });
  }
  function picker(available) {
    const selected=available.includes(choice)?choice:available[0];
    const bar=row('ft-strip');
    const bySize=new Map();
    for (const i of available) {
      const n=job.joints[i].length;
      if (!bySize.has(n)) bySize.set(n,[]);
      bySize.get(n).push(i);
    }
    for (const [size,pieces] of bySize) {
      const key='select-'+size;
      const pick=add(bar,lengthText(size)+' × '+pieces.length,key,()=>{
        choice=pieces[0];
        notice='';
        render(key);
      });
      pick.setAttribute('aria-pressed',String(pieces.includes(selected)));
    }
    return selected;
  }
  function strip(parent,stock,length,longest) {
    const bar=element('span',parent,null,'ft-line');
    bar.setAttribute('aria-hidden','true');
    const fits=offcut(stock,length)>=0;
    const width=value=>100*value/longest+'%';
    if (fits) element('i',bar,null,'ft-preview').style.width=width(length);
    element('i',bar).style.width=width(fits?offcut(stock,length):stock);
  }
  function cut() {
    const bundle=inventory(job,state.cuts);
    const {stock,missing,saved}=bundle;
    text(t('남은 조각은 300 mm부터 다시 써요. 톱날은 한 번에 3 mm를 쓰고, 길이가 딱 맞으면 그대로 씁니다.',
      'Save offcuts of 300 mm or more. A cut costs 3 mm. Exact fits need no cut.'));
    if (!missing.length) {
      text(t('다시 쓸 길이','Reusable length')+' '+lengthText(saved)+' / '+t('최대','Best')+' '+lengthText(job.best),'ft-match');
      main(t('조립대로 이동','Move to assembly'),()=>act({type:'next'}));
      add(row(),t('마지막 재단 취소','Undo last cut'),'undo',()=>act({type:'undo'}));
      return;
    }
    text(t('필요한 길이와 널을 차례로 선택하세요. 연두색이 잘라낼 부분이에요.',
      'Choose a required length, then a board. Mint shows the portion to take.'));
    const piece=picker(missing);
    const length=job.joints[piece].length;
    const rack=element('div',page,null,'df-list ft-stock');
    const longest=Math.max(...job.stock);
    stock.forEach((size,board)=>{
      const key='board-'+board;
      const end=offcut(size,length);
      const control=add(rack,letter(board)+' '+lengthText(size),key,()=>act({type:'cut',piece,board},key));
      control.disabled=end<0;
      if (end>=0) {
        control.setAttribute('aria-label',control.textContent+', '+t('재단 후','After cut')+' '+lengthText(end));
      }
      strip(control,size,length,longest);
    });
    const move=guide(job,state);
    if (move.type==='undo') {
      text(t('최대로 남기려면 앞선 재단을 되돌려요.','Undo a cut to recover the best possible yield.'),'ft-message');
    } else {
      text(t('최대로 남길 수 있는 길이','Best reusable length')+' '+lengthText(job.best),'ft-match');
    }
    tools(move,move.type==='undo'?t('최적 경로로 한 수 복귀','Undo towards best yield'):
      t('추천 재단','Suggested cut')+' '+letter(move.board)+' / '+lengthText(job.joints[move.piece].length),state.cuts.length>0&&move.type!=='undo');
  }
  function join() {
    const installed=state.joins.map(j=>j.index);
    const slots=readySlots(job.joints,installed);
    sketch(page,job,installed);
    if (!slots.length) {
      main(t('수평 지그에 올리기','Set on levelling jig'),()=>act({type:'next'}));
      return;
    }
    text(orderBook[job.kind].request);
    text(t('널을 고른 뒤 조립할 번호를 눌러요.','Pick a board, then a numbered position.'),'ft-tag');
    const piece=picker(remainingParts(job,state));
    const bar=row('ft-strip');
    for (const slot of slots) {
      const {index,role,length}=slot;
      const key='place-'+index;
      add(bar,(index+1)+' '+names[role]+'\n'+lengthText(length),key,()=>act({type:'join',piece,index},key));
    }
    const move=guide(job,state);
    tools(move,t('추천 조립','Suggested fit')+' '+lengthText(job.joints[move.piece].length)+' → '+(move.index+1),installed.length>0);
    if (!installed.length) add(row(),t('재단표 다시 보기','Review cuts'),'previous',()=>act({type:'previous'}));
  }
  function levelJig() {
    const {jig}=job;
    const {pads,slides}=state;
    jigView(page,jig,pads);
    const {steps,move}=adjustment(jig,pads);
    text(t('이동 횟수','Moves')+' '+slides.length+' / '+t('최소','Fewest')+' '+job.minimum,'ft-tag');
    if (!steps) {
      text(t('모든 받침이 수평선에 닿았어요.','All supports meet the level line.'),'ft-match');
      main(t('작품 기증하기','Donate the finished piece'),()=>act({type:'next'}));
      return;
    }
    text(t('노란 쐐기를 한 장씩 옆으로 옮겨 모든 높이를 5에 맞추세요.',
      'Slide one yellow shim to a neighbor at a time. Bring each height to 5.'));
    const bar=row('ft-strip');
    const values=heights(jig,pads);
    for (const [i,h] of values.entries()) {
      for (const to of [i-1,i+1]) {
        if (to<0||to>=pads.length) continue;
        const key='slide-'+i+'-'+to;
        const control=add(bar,letter(i)+' → '+letter(to),key,()=>act({type:'slide',from:i,to},key));
        control.disabled=!pads[i];
        control.setAttribute('aria-label',control.textContent+', '+h+' → '+(h-1)+', '+values[to]+' → '+(values[to]+1));
      }
    }
    tools({type:'slide',...move},t('추천 이동','Suggested slide')+' '+letter(move.from)+' → '+letter(move.to),slides.length>0);
    if (slides.length+steps>job.minimum) {
      add(row(),t('수평만 다시 맞추기','Reset jig only'),'reset',()=>{
        state={...state,pads:jig.initial,slides:[]};
        render();
      });
    }
  }
  function receipt() {
    const {stars,saved,scrap,dust}=results(job,state);
    sketch(page,job,job.joints.map(j=>j.index));
    text(orderBook[job.kind].report);
    text(t('다시 쓸 길이','Reusable length')+' '+lengthText(saved)+' / '+t('최대','Best')+' '+lengthText(job.best),'ft-match');
    text(t('짧은 조각','Short scraps')+' '+lengthText(scrap)+', '+t('톱밥 손실','Kerf loss')+' '+lengthText(dust));
    text(t('이동 횟수','Moves')+' '+state.slides.length+' / '+t('최소','Fewest')+' '+job.minimum);
    text(t('기증, 최대 재사용, 최소 이동에 별 하나씩 받아요.',
      'Earn one star each for donation, best yield and fewest moves.'));
    main(t('인수증 받기','Collect receipt')+' ('+stars+'/3)',()=>{
      closed=true;
      finish(stars);
    });
  }
  function render(focus) {
    const phase=state?.phase??'order';
    shop.dataset.timberStep=phase;
    page.replaceChildren();
    if (state) text(orderBook[job.kind].title+' / '+state.joins.length+' '+t('조립 완료','fitted'),'ft-tag');
    const heading=element('h3',page,titles[phase]);
    heading.tabIndex=-1;
    const message=text(notice,'ft-message');
    message.setAttribute('role','status');
    ({order:choose,cut,join,level:levelJig,receipt})[phase]();
    const nav=row('ft-toolbar');
    if (state&&phase!=='receipt') add(nav,t('다른 주문으로 다시 시작','Restart with another order'),'orders',()=>{
      state=null;
      notice='';
      render();
    });
    if (phase!=='receipt') add(nav,t('목공소 나가기','Leave workshop'),'leave',exit);
    const node=focus&&page.querySelector('[data-wood="'+focus+'"]');
    if (node&&!node.disabled) node.focus({preventScroll:true});
    else if (phase!=='order') heading.focus({preventScroll:true});
  }
  render();
}
