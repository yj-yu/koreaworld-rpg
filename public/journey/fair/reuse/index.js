import {element,button} from '../../directory-controls.js';
import {seedOf} from '../season.js';
import {edition,next,update,blank,trades} from './ledger.js';
import {round,drive,routes,receipt,uses,value,names,optimize} from './rounds.js';
import {draw} from './map.js';
export {records} from './ledger.js';

const load={
  cloth:()=>import('./cloth/index.js'),
  timber:()=>import('./timber/index.js'),
  dishes:()=>import('./dishes/index.js'),
};
const rating=n=>'★'.repeat(n)+'☆'.repeat(3-n);

export function openYard({root,run,signal,t,leave,store,heading}) {
  const id=edition(run);
  const {level,month}=run;
  let row=store.read(id),scope;
  const labels=[t('현수막 재봉실','Banner studio'),t('부스 목공소','Timber shop'),t('다회용기 회수소','Dish station')];
  const goods=[t('천','Fabric'),t('목재','Timber'),t('그릇','Dishes')];
  const note=[
    t('도안을 고르고 조각을 잘라 이어 붙여요.','Cut and piece a patchwork design.'),
    t('부스 널빤지를 재단하고 조립해요.','Cut and fit reclaimed stall boards.'),
    t('반납품을 가려 씻고 가게로 돌려보내요.','Sort, wash and return service sets.'),
  ];
  const seed=key=>seedOf({...run,round:row.week},key);
  const client=i=>(i+1)+'. '+t(...names[i]);
  const week=()=>t('나눔 주간','Collection week')+' '+row.week+' / 3';
  const save=data=>{store.write(id,data);row=data;};
  const dialog=root.closest('dialog');
  const alive=token=>!token.aborted&&!signal.aborted&&dialog.open;
  const container=element('section',root);
  root.replaceChildren(container);
  const link=element('link',root);
  link.rel='stylesheet';
  link.href=new URL('./yard.css',import.meta.url).href;
  signal.addEventListener('abort',()=>scope?.abort(),{once:true});

  function screen(name,plain=false) {
    scope?.abort();
    scope=new AbortController();
    container.className=plain?'':'ry';
    container.replaceChildren();
    container.dataset.yard=name;
    container.tabIndex=-1;
    dialog.scrollTop=0;
    container.focus({preventScroll:true});
    if (store.offline&&!plain)element('p',container,t('저장소를 쓸 수 없거나 다른 탭에서 변경했습니다. 이 창에만 기록합니다.','Storage unavailable or changed elsewhere. Progress stays in this window.'));
    return scope.signal;
  }
  function act(parent,text,key,run,main=false) {
    const token=scope.signal;
    const b=button(parent,text,()=>{
      if(alive(token)&&container.contains(b)&&!b.disabled)run();
    });
    b.dataset.yardAction=key;
    if(main)b.className='ry-primary';
    return b;
  }
  function sheet(title) {
    const box=element('div',container,null,'ry-sheet');
    element('strong',box,heading+' / '+week());
    element('h2',box,title);
    return box;
  }
  const tools=()=>element('div',container,null,'ry-tools');
  const home=()=>act(tools(),t('공방 마당으로','Yard home'),'home',yard);
  function yard() {
    if(row.week===row.receipts.length)return archive();
    screen('home');
    const box=sheet(t('다시 쓰는 축제','Festival second life'));
    element('p',box,t('세 공방을 마치고 동네 여섯 곳 중 세 곳을 골라 나눔 수레를 보내세요. 주문과 지도는 게임 설정입니다.','Finish three workshops and send the cart to three of six neighbours. Orders and map are fictional.'));
    const plan=round(seed('street'),level,row.stars);
    draw(box,plan,[],[],t);
    const stack=element('div',container,null,'ry-trades');
    trades.forEach((trade,i)=>{
      const b=act(stack,labels[i],trade,()=>work(trade));
      element('strong',b,rating(row.stars[i]));
      element('span',b,note[i]);
    });
    const count=row.stars.filter(Boolean).length;
    act(container,t('나눔 주문표','Donation board')+'  '+count+'/3','orders',()=>dispatch(plan),true).disabled=count<3;
    element('p',container,t('공방을 마치면 최고 별점을 저장합니다. 도중에 나가면 해당 공방부터 다시 합니다. 지역과 달, 난이도별로 최근 120건을 보관해요.','Each completed shop saves its best rating. Leaving midway restarts that shop. The last 120 district, month and level combinations are kept.'),'ry-note');
    if(row.receipts.length)act(tools(),t('지난 배송 전표','Previous receipts'),'history',archive);
    act(tools(),t('축제단으로','Back to festival'),'leave',leave);
  }
  async function work(trade) {
    const token=screen(trade,true);
    const pane=element('section',container);
    element('p',pane,t('작업대를 펼치는 중','Preparing workbench'));
    const back=()=>{if(alive(token))yard();};
    try {
      const {mount}=await load[trade]();
      if(!alive(token))return;
      pane.replaceChildren();
      mount({root:pane,t,month,level,signal:token,back,seed:seed(trade),finish:stars=>{
        if(!alive(token))return;
        save(update(row,trade,stars));
        yard();
      }});
    } catch {
      if(!alive(token))return;
      screen('retry');
      element('p',container,t('작업대를 불러오지 못했습니다.','Could not load the workbench.'));
      act(tools(),t('다시 시도','Try again'),'retry',()=>work(trade));
      home();
    }
  }
  function archive() {
    screen('archive');
    const finished=row.receipts.length===row.week;
    const complete=row.receipts.length===3;
    const box=sheet(complete?t('세 번의 나눔을 마쳤어요','Three weeks of giving'):t('수레 배송 전표','Cart receipts'));
    const score=row.receipts.reduce((s,r)=>s+r.score,0);
    element('h3',box,'★ '+score+' / 36');
    row.receipts.forEach((r,i)=>{
      element('h3',box,t('주차','Week')+' '+(i+1)+'   ★ '+r.score+'/12   '+r.time+t('분',' min'));
      r.clients.forEach((c,k)=>element('p',box,client(c)+' / '+t(...uses[c][k])));
    });
    if(!finished)return home();
    if(complete){
      element('p',box,score>=32?t('동네에서 다음 축제 수레도 맡아 달래요.','The neighbours have asked you back for the next festival.'):t('다음 축제에는 다리 건너는 횟수를 줄여 봐요.','Next time, try combining trips across the bridge.'));
      act(container,t('새로 시작하기','Start over'),'reset',()=>{
        screen('confirm');
        sheet(t('이번 지역의 세 주 기록을 지울까요?','Clear these three weeks for this edition?'));
        act(tools(),t('기록 유지','Keep records'),'keep',archive);
        act(tools(),t('이 기록만 지우기','Clear this edition'),'clear',()=>{save(blank());yard();});
      });
    }else act(container,t('다음 주 열기','Open next week'),'next',()=>{save(next(row));yard();},true);
    act(tools(),t('축제단으로','Back to festival'),'leave',leave);
  }

  function dispatch(plan) {
    const best=optimize(plan);
    let clients=[],path=[];
    function orders() {
      screen('orders');
      const k=clients.length;
      const box=sheet(k<3?t('나눌 물품','Offer')+' / '+goods[k]:t('출발 준비','Ready to leave'));
      element('p',box,t('한 곳에 한 품목씩. 첫 희망은 5점, 대체품은 2점에 필요한 만큼의 공방 별점을 더해요.','One gift per address. First choice earns 5, alternate earns 2, plus workshop stars up to demand.'));
      draw(box,plan,clients,[],t);
      clients.forEach((c,i)=>element('p',box,client(c)+' / '+t(...uses[c][i])+' +'+value(plan,i,c)));
      if(k<3){
        const list=element('div',container,null,'ry-orders');
        for(const c of plan.customers){
          const points=value(plan,k,c.id);
          if(!points||clients.includes(c.id))continue;
          const trial=[...clients,c.id];
          const title=client(c.id)+'  /  '+c.close+t('분',' min')+'\n'+t(...uses[c.id][k])+'  +'+points;
          act(list,title,'client'+c.id,()=>{clients=trial;orders();}).disabled=!optimize(plan,trial);
        }
        act(container,t('추천 주문 한 곳 선택','Choose one suggested order'),'suggest',()=>{
          clients.push(optimize(plan,clients).clients[k]);orders();
        },true);
      }else act(container,t('수레 운행 시작','Start the cart'),'drive',road,true);
      if(k)act(tools(),t('마지막 선택 취소','Undo selection'),'undo',()=>{clients.pop();orders();});
      home();
    }
    function road() {
      screen('delivery');
      const state=drive(plan,clients,path);
      const box=sheet(t('다리 하나, 수레 한 대','One bridge, one cart'));
      draw(box,plan,clients,state.log,t);
      element('strong',box,state.time+t('분',' min')+' / '+t('쓴 용량','Used capacity')+' '+state.load+'/3');
      element('p',box,t('목재는 두 칸, 나머지는 한 칸. 별표로 돌아오면 다시 실어요. 한 칸 이동과 정차는 각각 1분, 늦으면 3점 감점입니다.','Timber uses two slots, other goods one. Reload at the star. Each block and stop takes a minute. A late stop costs 3 points.'));
      element('p',box,t('점수 × 5에서 시간을 뺀 값','Points × 5 minus minutes')+'  '+state.merit+' / '+t('전체 최고','Best overall')+' '+best.merit);
      for(const step of state.log)element('div',box,(step.k===3?'★':client(step.to.id))+' / '+step.time+t('분',' min')+(step.late?t(' 지각',' late'):''));
      function go(k){path.push(k);road();}
      if(!state.done) {
        const list=tools();
        clients.forEach((c,k)=>{
          if(state.visited.has(k))return;
          const after=drive(plan,clients,[...path,k]);
          const when=after?after.time:t('재적재 필요','Reload');
          act(list,client(c)+' / '+goods[k]+' '+when+' / '+plan.customers[c].close+t('분',' min'),'drop'+k,()=>go(k)).disabled=!after;
        });
        act(list,t('★ 공방 복귀','★ Depot'),'depot',()=>go(3)).disabled=!state.load;
        const options=routes(plan,clients,path).sort((a,b)=>b.merit-a.merit);
        act(container,t('다음 길 안내받기','Follow next direction'),'suggest',()=>go(options[0].path[path.length]),true);
      } else {
        const r=receipt(plan,clients,path);
        act(container,t('전표 확정','File receipt')+' ★ '+r.score+'/12','sign',()=>{
          save({...row,receipts:[...row.receipts,r]});archive();
        },true);
      }
      const bar=tools();
      if(path.length)act(bar,t('한 정거장 취소','Undo stop'),'undo',()=>{path.pop();road();});
      act(bar,t('주문 다시 고르기','Choose again'),'revise',()=>{path=[];clients=[];orders();});
      home();
    }
    orders();
  }
  yard();
}
