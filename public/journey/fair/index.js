import {element,button,openDirectory} from '../directory-controls.js';
import {circuit} from './circuit.js';
import {calendarCounts} from '../culture-calendar-core.js';
import {ledger,begin,finish,theme,tents,workshops,recordEncore,seedOf,total,progress} from './season.js';

const games={
  stage:()=>import('./stage/index.js'),
  kitchen:()=>import('./kitchen/index.js'),
  parade:()=>import('./parade/index.js'),
  craft:()=>import('./craft/index.js'),
  garden:()=>import('./garden/index.js'),
  backstage:()=>import('./backstage/index.js'),
  crew:()=>import('./crew.js'),
};

export function openFair({parent,districts,district,month,place,en}) {
  const view=openDirectory('district-fair','우리 동네 축제단','등록 자료 불러오는 중');
  if (!view) return;
  const {dialog,status,controller}=view;
  const t=(ko,english)=>en?english:ko;
  const labels={
    backstage:t('마을 극장','Community theatre'),
    garden:t('공동 텃밭','Community garden'),
    craft:t('도예 공방','Pottery studio'),
    stage:t('야외 무대','Outdoor stage'),
    kitchen:t('먹거리 장터','Food court'),
    parade:t('등불 행렬','Lantern parade'),
    crew:t('봉사자 교대','Volunteer shifts'),
  };
  const pitch={
    stage:t('출연진을 섭외하고 우천 대책, 공연 순서와 조명을 맡아요.','Book performers, arrange rain cover, cues and lights.'),
    kitchen:t('제철 메뉴를 골라 조리하고 손님에게 대접해요.','Plan seasonal dishes, cook and serve guests.'),
    parade:t('등을 꾸미고 행렬 순서와 골목길을 찾아요.','Decorate lanterns, form a procession and navigate streets.'),
    crew:t('앞선 세 행사장의 결과로 마지막 근무표를 짜요.','Use all three results to staff the closing shifts.'),
  };
  const label=key=>labels[key];
  const style=element('link',dialog);
  style.rel='stylesheet';
  style.href=new URL('./theme.css',import.meta.url).href;
  const root=element('section',dialog);
  root.translate=false;
  root.tabIndex=-1;
  status.hidden=true;
  let storage;
  try { storage=window.localStorage; } catch { /* Session play below */ }
  const store=ledger(storage,districts);
  let recovery;
  async function reuse(run,leave) {
    const signal=screen('reuse');
    const page=element('section',root);
    element('p',page,t('나눔 공방을 여는 중','Opening the reuse yard'));
    try {
      const {openYard,records}=await import('./reuse/index.js');
      if(signal.aborted||!dialog.open)return;
      recovery??=records(storage);
      openYard({root:page,run,signal,t,leave,store:recovery,heading:heading(run)});
    } catch {
      if(signal.aborted||!dialog.open)return;
      page.replaceChildren();
      element('p',page,t('공방을 열지 못했습니다. 잠시 후 다시 시도하세요.','Could not open the yard. Please try again.'));
      main(t('돌아가기','Back'),leave,'back');
    }
  }
  const levels=[t('마을 잔치','Village'),t('거리 축제','Street'),t('도시 축전','City')];
  let current,level=1;
  const entry=()=>store.data.active;
  const heading=run=>place(run.district)+' / '+(en?'M'+run.month:run.month+'월')+' / '+levels[run.level-1];
  const stars=n=>'★'.repeat(n)+'☆'.repeat(3-n);
  parent.addEventListener('close',()=>dialog.close(),{once:true,signal:controller.signal});
  controller.signal.addEventListener('abort',()=>current?.abort(),{once:true});

  function screen(name) {
    current?.abort();
    current=new AbortController();
    root.replaceChildren();
    root.dataset.view=name;
    dialog.scrollTop=0;
    root.focus({preventScroll:true});
    if (store.offline) {
      element('p',root,t('저장소를 읽지 못했거나 다른 창에서 변경했습니다. 이후 기록은 이 창에서만 유지됩니다.','Storage unavailable or changed in another tab. Further results stay in this window only.'),'df-note');
    }
    return current.signal;
  }
  function action(el,text,handler,key) {
    const signal=current.signal;
    const b=button(el,text,()=>{
      if (dialog.open && !signal.aborted && root.contains(b) && !b.disabled) handler();
    });
    if (key) b.dataset.fair=key;
    return b;
  }
  function main(text,handler,key) {
    action(root,text,handler,key).className='df-main';
  }
  function banner(run) {
    const box=element('div',root,null,'df-banner');
    element('strong',box,heading(run));
    element('h2',box,theme(run.month,en));
    return box;
  }
  function progressBar(box,run) {
    const row=element('div',box,null,'df-stars');
    const meter=element('progress',row);
    meter.max=12;
    meter.value=total(run);
    meter.setAttribute('aria-label',t('축제 별점','Festival stars'));
    element('strong',row,'★ '+meter.value+'/12');
  }
  function lobby() {
    screen('home');
    const active=entry();
    if (active) {
      const box=banner(active);
      progressBar(box,active);
      main(t('축제 이어가기','Continue festival'),hub,'continue');
      action(element('div',root,null,'df-row'),t('이 기획 접기','Discard this plan'),discard,'discard');
    } else {
      const box=banner({district,month,level});
      const [fest,shows]=calendarCounts(districts.get(district));
      element('div',box,t('모든 연도의 월별 시작일 기록','Recorded starts across all years'));
      element('strong',box,t('축제 시작일','Festival starts')+' '+fest[month-1]+' / '+t('공연 시작일','Show starts')+' '+shows[month-1]);
      element('p',root,t('달력에서 지역과 달을 바꿀 수 있어요. 여기서 여는 축제와 출연진, 음식, 길은 게임 속 설정입니다.','Pick a district and month on the calendar. The festival, performers, dishes and routes here are fictional.'));
      const row=element('div',root,null,'df-row');
      levels.forEach((name,i)=>{
        action(row,name,()=>{
          level=i+1;
          lobby();
          root.querySelector('[aria-pressed="true"]').focus();
        },'level'+(i+1)).setAttribute('aria-pressed',String(level===i+1));
      });
      main(t('첫 행사장 열기','Start planning'),()=>{
        store.commit(begin(store.data,district,month,level));
        hub();
      },'start');
      action(element('div',root,null,'df-row'),t('달력 순회단 연습','Practice the calendar roadshow'),()=>{
        const signal=screen('road');
        circuit({root,districts,district,month,level,t,en,place,signal,leave:lobby,select:stop=>{
          district=stop.name;
          month=stop.month;
          lobby();
        }});
      },'road');
    }
    element('p',root,t('완료한 행사장마다 자동 저장합니다. 진행 도중 나가면 해당 행사장은 처음부터 다시 시작합니다.','Saved after each venue. Leaving mid-game restarts that venue.'),'df-note');
    main(t('축제 포스터 모음','Poster collection')+' / '+store.data.book.length,()=>album(),'album');
    const run=active||{district,month,level};
    action(element('div',root,null,'df-row'),t('폐막 뒤 나눔 공방','After-hours reuse yard')+' / '+heading(run),()=>reuse(run,lobby),'reuse');
  }
  function discard() {
    screen('discard');
    element('p',root,t('진행 중인 축제 기록만 지울까요? 완성한 포스터는 유지됩니다.','Discard the festival in progress? Finished posters will stay.'));
    const row=element('div',root,null,'df-row');
    action(row,t('계속 기획하기','Keep planning'),hub);
    action(row,t('기획 삭제','Discard plan'),()=>{
      store.commit({...store.data,active:null});
      lobby();
    },'confirm-discard');
  }
  function hub() {
    screen('map');
    const run=entry();
    progressBar(banner(run),run);
    action(root,t('‹ 기획실','‹ Studio'),lobby,'home');
    element('p',root,t('원하는 순서로 세 곳을 완주하세요. 그 순서가 마지막 근무표의 이동 경로가 됩니다.','Finish three venues in any order. That order becomes the route for the final roster.'));
    const list=element('div',root,null,'df-list');
    for (const key of tents) {
      const prior=run.results.find(r=>r.tent===key);
      const locked=key==='crew' && run.results.length<3;
      const badge=prior?stars(prior.stars):locked?t('세 곳 완료 후','After three venues'):'›';
      const b=action(list,label(key)+'   '+badge+'\n'+pitch[key],()=>play(key),key);
      b.disabled=!!prior || locked;
    }
  }
  async function play(key,extra=null) {
    const run=extra || entry();
    const back=extra?()=>poster(run,true):hub;
    const signal=screen(key);
    const nav=element('div',root,null,'df-row');
    action(nav,extra?t('‹ 포스터','‹ Poster'):t('‹ 행사장 목록','‹ Venue list'),back,'back');
    element('h2',nav,label(key));
    element('div',root,heading(run),'df-note');
    const frame=element('div',root,t('행사장을 여는 중','Opening venue'),'df-game');
    const live=()=>dialog.open && !signal.aborted && (extra?store.data.book.includes(run):entry()===run);
    try {
      const {mount}=await games[key]();
      if (!live()) return;
      frame.replaceChildren();
      await mount({
        root:frame,seed:seedOf(run,key),level:run.level,en,t,signal,
        region:run.district,month:run.month,label,results:run.results.map(r=>({...r})),
        done({stars:score,summary}) {
          if (!live()) return;
          if (extra) {
            store.commit(recordEncore(store.data,run,key,score));
            screen('encore');
            const panel=banner(run);
            element('h3',panel,label(key)+' / '+stars(score));
            if (summary) element('p',panel,String(summary));
            main(t('포스터로 돌아가기','Return to poster'),()=>poster(store.data.book.find(r=>r.round===run.round),true),'return');
            return;
          }
          const updated=finish(store.data,key,score);
          store.commit(updated);
          if (!updated.active) {
            poster({...run,results:[...run.results,{tent:key,stars:score}]},false);
            return;
          }
          screen('stamp');
          const box=banner(updated.active);
          element('h3',box,label(key)+' / '+stars(score));
          if (summary) element('p',box,String(summary));
          progressBar(box,updated.active);
          main(t('다음 행사장 고르기','Choose next venue'),hub,'next');
        },
      });
    } catch (error) {
      if (!live()) return;
      console.warn('Opening fair venue',error);
      screen('retry');
      element('p',root,t('행사장을 열 수 없습니다. 진행한 기록은 남아 있습니다.','Venue could not open. Completed stops are still saved.'));
      main(t('다시 시도','Try again'),()=>play(key,extra),'retry');
      action(root,t('‹ 행사장 목록','‹ Venue list'),back);
    }
  }

  function poster(run,fromBook) {
    screen('poster');
    const panel=element('div',root,null,'df-poster');
    element('strong',panel,heading(run));
    element('h2',panel,theme(run.month,en));
    element('h3',panel,total(run)===12?t('올해의 기획단','Festival champions'):t('한마음 축제단','Festival crew'));
    run.results.forEach(({tent,stars:n},i)=>element('p',panel,(i+1)+'  '+label(tent)+' / '+stars(n)));
    progressBar(panel,run);
    const best=store.data.book.find(item=>item.district===run.district && item.month===run.month && item.level===run.level);
    if (best) {
      element('h3',root,t('폐막 뒤 마을 체험','After the festival'));
      element('p',root,t('체험 별은 포스터에 따로 모입니다. 도중에 나가면 체험을 다시 시작해요.','These stars are separate. Leaving a workshop restarts it.'),'df-note');
      const extras=element('div',root,null,'df-list');
      workshops.forEach((key,i)=>{
        action(extras,label(key)+' / '+stars(best.encore?.[i] || 0),()=>play(key,best),key);
      });
    }
    main(t('폐막 뒤 나눔 공방','After-hours reuse yard'),()=>reuse(run,()=>poster(run,fromBook)),'reuse');
    if (!fromBook) element('p',root,t('같은 지역, 달, 난이도에서는 최고 기록을 보관합니다.','Only the best score for each district, month and level is kept.'));
    main(t('축제 포스터 모음','Poster collection'),()=>album(),'album');
    action(element('div',root,null,'df-row'),t('‹ 기획실','‹ Studio'),lobby,'home');
  }
  function album(page=0,here=false) {
    screen('album');
    const {book}=store.data;
    const achievements=progress(book);
    const box=element('div',root,null,'df-banner');
    element('h2',box,t('축제 포스터 모음','Poster collection'));
    element('div',box,t('개최 지역','Districts')+' '+achievements.places+' / '+t('모은 달','Months')+' '+achievements.months+'/12');
    element('strong',box,t('만점 지역','Perfect districts')+' '+achievements.perfect+' / ★ '+achievements.stars);
    const row=element('div',root,null,'df-row');
    action(row,t('‹ 기획실','‹ Studio'),lobby,'home');
    action(row,here?t('모든 지역','All regions'):place(district),()=>album(0,!here),'filter');
    const visible=here?book.filter(item=>item.district===district):book;
    element('p',root,t('최근 갱신한 최고 기록 120개까지 보관합니다.','Keeps the 120 most recently updated personal bests.'),'df-note');
    if (!visible.length) element('p',root,t('아직 포스터가 없어요. 봉사자 교대까지 마쳐 보세요.','No posters yet. Complete the volunteer shifts to earn one.'));
    const list=element('div',root,null,'df-list');
    for (const run of visible.slice(page*6,page*6+6)) {
      action(list,heading(run)+'\n'+theme(run.month,en)+' / ★ '+total(run)+'/12',()=>poster(run,true),'poster');
    }
    if (visible.length>6) {
      const nav=element('div',root,null,'df-row');
      action(nav,t('앞 묶음','Previous page'),()=>album(page-1,here)).disabled=!page;
      action(nav,t('다음 묶음','Next page'),()=>album(page+1,here)).disabled=(page+1)*6>=visible.length;
    }
  }
  lobby();
}
