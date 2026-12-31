import { journey, roadBook } from './road.js';

function scenic(id,minute){
 const night=minute%1440>=1140||minute%1440<360;
 const town=['dae','ik','gw','jeon'].includes(id);
 const dusk=minute%1440>=960;
 const colour=night?'#33425b':dusk?'#d98261':'#9acbca';
 const train=`<g transform="translate(383 125)"><path fill="#fff6d3" d="M0 5h232q32 0 52 28v9H0z"/><path stroke="#b44c38" stroke-width="8" d="M0 32h281"/><path stroke="#284956" stroke-width="13" stroke-dasharray="22 7" d="M5 17h236"/><path stroke="#273f44" stroke-width="5" d="M-80 45h410"/></g>`;
 const roofs=`<path fill="#25484a" d="M330 173h375v-21l-25-11-53-20-62 23-49-33-68 27-46-17z"/><path stroke="#efa353" stroke-width="8" stroke-dasharray="12 7" d="M390 156h270"/>`;
 const fields=`<path fill="#547155" d="M250 189l310-80 160 14v88H250"/><path fill="none" stroke="#c8a84d" stroke-width="10" d="M370 184l199-62m-98 70 118-66m-34 73 57-71m32 72-5-71m65 67-41-65"/>`;
 return `<svg viewBox="0 0 720 210" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><path fill="${colour}" d="M0 0h720v210H0z"/><circle cx="540" cy="68" r="39" fill="#fff2c1"/>
 <path fill="#63847e" d="M0 78L60 91 153 48 233 78 335 42 446 98 476 93 500 118 617 123 682 93 720 97V210H0"/>
 <path fill="#375e57" d="M0 77L156 39 255 101 300 77 361 103 403 89 465 130H0z"/>
 ${town?(id==='dae'||id==='ik'?train:roofs):fields}
 <path fill="#173f40" d="M0 0h278l140 210H0z" opacity=".64"/>
 <path fill="#1a4042" d="M0 180Q100 112 280 170T720 184v28H0"/>
 </svg>`;
}

export function mountRoad(root, options={}){
  const book=options.book||roadBook(), {places,shifts}=book;
  const title=['만 원으로 땅끝까지','One postcard south'];
  const conclusions={
    post:['걸어 다니는 우체국','A post office on foot','제때 건넨 세 통의 편지가 사람들을 이었다. 돌아오는 길에는 내 이름 앞으로 쓴 편지가 기다린다.','Three letters delivered in time. On the road home there is one waiting for you.'],
    friends:['소금꽃을 기억하는 두 친구','The friends who remembered the salt','사진의 글씨와 뱃사람의 기억을 맞췄다. 두 사람에게 같은 바다를 한 장씩 그려 보낸다.','You put the photograph and the salt worker’s memories together. Each friend gets a drawing of the same sea.'],
    table:['긴 식탁','The long table','한지에 군고구마를 그렸다. 따로 만난 사람들이 엽서 속에서는 한 상에 둘러앉았다.','On a sheet of hanji, everyone you met on the road sits down to share the harvest.'],
    letter:['답장이 도착했습니다','Return to sender','“끝까지 왔어요. 여기서는 돌아갈 길이 시작되네요.” 빈칸 아래에 오늘의 파도를 그렸다.','“I made it. This is where the road home begins.” Underneath you draw today’s waves.'],
    late:['마지막 우편차가 떠났다','The last post has gone','엽서는 다음 여행에 보내기로 했다. 다음에는 어느 마을에서 더 오래 머물까?','You keep the card for another trip. Where would you linger next time?']
  };
  let language=options.en?1:0, game=options.game||journey(book,options.history||[]), live=true, confirm=false;
  const bi=(k,e)=>language?e:k;
  const cash=n=>n.toLocaleString('en-US')+bi('원',' won');
  const time=n=>bi(`${Math.floor(n/1440)+1}일차 `,`Day ${Math.floor(n/1440)+1} `)+String(Math.floor(n%1440/60)).padStart(2,'0')+':'+String(n%60).padStart(2,'0');
  const duration=m=>(m>=60?Math.floor(m/60)+bi('시간 ','h '):'')+(m%60?m%60+bi('분','m'):'');
  const el=(parent,tag,cls,content)=>{
    const node=document.createElement(tag);
    if(cls)node.className=cls;
    if(content!=null)node.textContent=content;
    parent.append(node);return node;
  };
  let paint=0, saving=false;
  function render(){
    const revision=++paint;
    const s=game.state,place=places[s.place],job=shifts[s.place];
    root.replaceChildren();
    const paper=el(root,'article','south');
    const button=(parent,label,fn,cls='')=>{
      const b=el(parent,'button',cls,label);
      b.type='button';
      b.onclick=()=>{if(live&&!saving&&paint===revision&&(!options.current||options.current()))fn()};
      return b;
    };
    const header=el(paper,'header','mast');
    el(header,'b','',title[language]);
    button(header,bi('English','Korean'),()=>{language=1-language;render()},'lang');
    const panorama=el(paper,'div','panorama');
    panorama.innerHTML=['mok','salt','end'].includes(s.place)?options.art:scenic(s.place,s.minute);
    const band=el(panorama,'div','band');
    el(band,'small','',time(s.minute)+'   /   '+bi('4일차 18시 마감','Due day 4, 18:00'));
    el(band,'h2','',s.ending?conclusions[s.ending][language]:place[language]);
    const money=el(paper,'div','meter');
    el(money,'strong','',cash(s.won));
    el(money,'span','',bi('체력 ','Energy ')+s.energy+'/6  '+('●'.repeat(s.energy)+'○'.repeat(6-s.energy)));
    const page=el(paper,'div','body');
    const path=el(page,'div','path');
    for(const p of s.route)el(path,'span','',places[p][language]);
    const line=document.createElement('div');line.className='story';
    if(!s.events.length){
      const choose=el(page,'details','origins');
      el(choose,'summary','',bi('전국 출발지 선택','Choose a starting point'));
      const list=el(choose,'div','actions');
      for(const key of Object.keys(shifts)){
        if(key==='salt'||key==='dae')continue;
        button(list,places[key][language],()=>move('start:'+key));
      }
    }
    if(!s.ending&&options.atStop&&!options.atStop(s.place)){
      page.append(line);
      el(page,'p','story',bi('이 장은 현장에 도착해 걸어서 열 수 있어요. 길을 따라 이동한 뒤 다시 열어 주세요.','Follow the map and open this chapter on foot when you arrive.'));
      button(page,bi('지도에 목적지 표시','Set map destination'),()=>options.guide(s.place,place[language]),'maplink');
      button(page,bi('위치 다시 확인','Check position'),render,'reset');
      button(page,confirm?bi('처음부터 다시 시작','Confirm restart'):bi('다시 시작','Restart'),()=>{if(confirm)move('reset');else{confirm=true;render()}},'reset');
      return;
    }
    const last=s.events.at(-1);
    if(last?.result?.mail)el(page,'p','win',last.result.wage?bi('제시간에 전달했어요. ','Delivered on time. ')+'+'+cash(last.result.wage):bi('늦었지만 편지는 도착했어요.','Late, but the letter arrived.'));
    else if(last?.result)el(page,'p','win',job[6+language]+'  '+last.result.quality+'/3   +'+cash(last.result.wage));
    page.append(line);
    line.setAttribute('aria-live','polite');
    if(s.ending){
      el(line,'p','',conclusions[s.ending][2+language]);
      el(line,'b','',bi('답장에 남긴 기억','Travelling companions'));
      for(const [id,r] of Object.entries(s.stamps))
        el(line,'p','',places[id][language]+', '+shifts[id][language]+'  '+r.quality+'/3  +'+cash(r.wage));
      const earned=s.events.reduce((sum,v)=>sum+(v.result?.wage||0)+Math.max(0,-v.cost),0);
      el(line,'p','',bi('길에서 번 돈 ','Earned ')+cash(earned)+bi(' / 쓴 돈 ',' / Spent ')+cash(10000+earned-s.won));
    }else if(s.work.length){
      el(line,'b','',job[language]+'   '+s.work.length+' / 3');
      el(line,'p','',job[2+language]);
      for(let n=1;n<s.work.length;n++)el(line,'div','muted','✓ '+job[4][n-1][s.work[n]*2+language]);
    }else{
      el(line,'p','',place[2+language]);
      if(s.place==='dae')el(line,'div','muted',bi('세 번 선택해서 여비를 벌고 남쪽으로 떠나세요. 지역별 일은 한 번씩 할 수 있어요.','Make three decisions to earn money. Each local job is available once.'));
      if(s.place==='end')el(line,'div','muted',bi('누구에게 답장을 쓸까요?','Who gets your reply?'));
      if(s.place==='mok'&&!s.stamps.salt)el(line,'div','muted',bi('배는 왕복 선불입니다. 광주 사진관과 도초도 소금밭의 기억을 모아 보세요.','Ferries include the return. Collect memories from the photo shop and salt fields.'));
    }
    if(s.parcel&&!s.ending)el(page,'p','win','✉ '+places[s.parcel.to][language]+' / '+time(s.parcel.due)+' / +'+cash(s.parcel.fee));
    if(s.delivered.length)el(page,'div','muted',bi('정시 배달 ','Letters on time ')+s.delivered.length+(s.delivered.length>=3?' ✓':' / 3'));
    const controls=el(page,'div','actions');
    let failure;
    function move(id){
      const candidate=id==='reset'?journey(book):game.preview(id);
      function finish(ok){
        saving=false;
        if(!live||revision!==paint)return;
        if(!ok){
          if(!failure)failure=el(line,'p','win',bi('저장하지 못했습니다. 여행을 다시 열어 주세요.','Save failed. Reopen your trip.'));
          return;
        }
        game=candidate;confirm=false;render();
      }
      let written;
      try{
        written=options.commit?options.commit(candidate.save(),candidate.state,s.place):true;
      }catch{
        finish(false);
        return;
      }
      if(written&&typeof written.then==='function'){
        saving=true;
        written.then(finish,()=>finish(false));
      }else finish(written);
    }
    for(const a of game.actions()){
      const cost=[duration(a.time),a.cost?((a.cost>0?'−':'+')+cash(Math.abs(a.cost))):'',a.fatigue?bi('체력 ','Energy ')+(a.fatigue>0?'−':'+')+Math.abs(a.fatigue):''].filter(Boolean);
      if(a.note)cost.push(places[a.note[0]][language],duration(a.note[1]),'+'+cash(a.note[2]));
      if(a.wait)cost.push(bi('대기 포함 ','incl. wait ')+duration(a.wait));
      if(a.id==='work')cost.unshift(bi('45분 / 최대 1,400원','45m / up to 1,400 won'));
      let name=a.labels[language];
      if(a.to)name+=' → '+places[a.to][language]+(a.to==='salt'?bi(' 왕복',' return'):'');
      if(a.note)name='✉ '+name;
      const b=button(controls,'',()=>move(a.id),a.to?'ride':a.id==='work'||s.work.length?'job':'');
      el(b,'strong','',name);
      if(cost.length)el(b,'small','',cost.join('   /   '));
    }
    if(!s.work.length&&!s.ending&&!s.parcel&&s.place!=='end'){
      for(const [from,to,mode,fare,minutes,energy] of book.legs){
        if(from!==s.place||to==='salt'&&s.route.includes('salt'))continue;
        const price=to==='salt'?fare*2:from==='salt'?0:fare;
        const need=[];
        if(price>s.won)need.push(cash(price-s.won)+bi(' 부족',' short'));
        if(energy>s.energy)need.push(bi('체력 ','Energy ')+energy);
        if(need.length)el(page,'div','muted',places[to][language]+', '+need.join(' / '));
      }
    }
    if(!s.work.length&&!s.ending&&s.energy<2)
      el(page,'p','muted',bi('체력이 부족하면 쉴 수 있어요. 가능한 이동만 표시합니다.','Rest to recover energy. Only available routes are shown.'));
    if(options.guide)button(page,bi('현재 장의 지도 위치','Guide me to this chapter'),()=>options.guide(s.place,place[language]),'maplink');
    const foot=el(page,'div','foot');
    button(foot,confirm?bi('처음부터 다시 시작','Confirm restart'):bi('다시 시작','Restart'),()=>{if(confirm)move('reset');else{confirm=true;render()}},'reset');
    if(confirm)button(foot,bi('계속하기','Continue'),()=>{confirm=false;render()},'reset');
    else el(foot,'span','',bi('게임용 여비와 시간, 실제 운행 정보 아님','Fictional fares and schedules'));
  }
  render();
  return ()=>{live=false;root.replaceChildren()};
}

export const roadStyle = ".south summary{cursor:pointer;padding:12px 0;font-weight:700}.south .origins .actions{max-height:240px;overflow:auto}.south .origins{margin:6px 0}.south{font:15px/1.55 system-ui,sans-serif;background:#fffaf0;color:#183b3d;max-width:680px;margin:auto;border:1px solid #dad8c9;border-radius:18px;overflow:hidden;word-break:keep-all;overflow-wrap:anywhere}.south *{box-sizing:border-box}.south .mast,.south .meter,.south .foot{display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap}.south .mast{padding:10px 18px;font-size:17px;letter-spacing:-.6px}.south button{color:inherit;font:inherit;background:#fffdf9;min-height:46px;border:1px solid #d7d7c7;border-radius:12px;cursor:pointer;text-align:left;padding:10px 14px;touch-action:manipulation}.south button:hover{border-color:#168679;background:#edf6ed}.south button:focus-visible{outline:3px solid #d08335;outline-offset:1px}.south .panorama{isolation:isolate;position:relative;display:flex;align-items:end;height:clamp(125px,29vw,185px);background:#194b48;color:#fff}.south svg{position:absolute;inset:0;width:100%;height:100%;z-index:-1}.south .band{padding:15px 20px;text-shadow:0 1px 4px #173637}.south h2{font-size:clamp(23px,5vw,34px);margin:2px 0;line-height:1.25;letter-spacing:-1px}.south .meter{padding:9px 18px;background:#173f40;color:#ffe7b9;font-size:13px}.south .meter strong{font-size:19px;font-variant-numeric:tabular-nums}.south .body{padding:15px 18px 9px}.south .path{display:flex;gap:5px;flex-wrap:wrap}.south .path span{font-size:12px;padding:2px 8px;background:#e7e8da;border-radius:6px}.south .path span:last-child{color:white;background:#ae482b}.south .actions{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,225px),1fr));gap:8px;margin-top:14px}.south .actions button{display:flex;flex-direction:column;justify-content:center}.south .job{background:#17655b;color:white;border-color:transparent}.south .job:hover{background:#144c44}.south small{font-size:12px;display:block}.south .actions small{opacity:.86;margin-top:4px}.south .foot{font-size:11px;color:#5b655e;border-top:1px dashed #d1c7ae;margin-top:16px}.south .reset,.south .lang{border:none;background:transparent;font-size:13px;text-decoration:underline;padding:5px}.south .story{margin:14px 0}.south p{margin:9px 0}.south .muted{font-size:13px;color:#526863}.south .win{background:#fbebc7;padding:10px;border-radius:9px}.south .maplink{margin-top:12px;width:100%;text-align:center}";
export const roadArt = "<svg viewBox=\"0 0 720 210\" preserveAspectRatio=\"xMidYMid slice\" aria-hidden=\"true\"><defs><linearGradient id=\"south-haze\" x2=\"0\" y2=\"1\"><stop stop-color=\"#f6d6a1\"/><stop offset=\"1\" stop-color=\"#ef9970\"/></linearGradient><linearGradient id=\"south-fog\"><stop stop-color=\"#173b42\"/><stop offset=\".8\" stop-color=\"#143134\" stop-opacity=\"0\"/></linearGradient></defs><path fill=\"url(#south-haze)\" d=\"M0 0h720v210H0z\"/><circle cx=\"527\" cy=\"79\" r=\"48\" fill=\"#fff0b9\"/><path fill=\"#b47b6e\" d=\"M0 78L60 91 153 48 233 78 335 42 446 98 476 93 500 118 617 123 682 93 720 97V210H0\"/><path fill=\"#53716a\" d=\"M0 77L156 39 255 101 300 77 361 103 403 89 465 130H0z\"/><path fill=\"#457f80\" d=\"M0 122h720v88H0z\"/><path stroke=\"#ffdaa2\" opacity=\".9\" stroke-width=\"3\" d=\"M476 126h95m-74 6h58m-73 7h54m-31 10h57m-84 12h43m-19 10h27m-91 22h59\"/><path fill=\"#20535b\" d=\"M484 210l70-31 29-9 37-34 63-13 37 21v66\"/><path fill=\"#163b3d\" d=\"M0 133l90-48 126 27 35 37 68 15 75 46H0m510 0 81-25 23 4 64-35 42-2v58\"/><path fill=\"#fff3cc\" d=\"M616 135l6-64h19l6 60z\"/><path fill=\"#ad4934\" d=\"M620 89h23l1 14h-26zm-4-18h31v6h-31zm2-13 13-11 14 11z\"/><path fill=\"#1f4547\" d=\"M622 58h19v13h-19zm6 61h6v14h-6z\"/><path fill=\"#ffe78e\" d=\"M625 60h5v9h-5zm8 0h5v9h-5z\"/><g fill=\"none\" stroke=\"#254c51\" stroke-width=\"2.6\" stroke-linecap=\"round\"><path d=\"M395 44q8-2 14 6 3-8 12-9m13-12q7 0 10 5 4-6 10-6M370 61q6 0 9 4 2-5 9-6\"/></g><path fill=\"url(#south-fog)\" d=\"M0 0h720v210H0z\"/></svg>";