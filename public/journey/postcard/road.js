import { expand } from './routes.js';
// All travel times, prices and wages are fictional campaign values.
// No transactions touch the player's ordinary wallet.
export function roadBook(){
  // Game chapters. The names refer to regions; the cast and economy are fictional.
  const places = {
    dae:['대전 서대전역','Seodaejeon','새벽 역전에서 우편 가방을 받았다. 안에 든 건 주소가 지워진 엽서 한 장. 뒷면에는 “바다가 끝나는 곳에서 답장을 써 줘.”','At dawn a porter hands you a postcard with a faded address. “Write back where the land ends.”'],
    ik:['익산','Iksan','환승을 기다리는 동안, 접힌 사진 한 장이 엽서 사이에서 떨어진다. 사진 속 두 사람은 서로 다른 방향을 가리킨다.','A photograph falls from the card. Two friends are pointing in opposite directions.'],
    jeon:['전주','Jeonju','장바구니마다 다른 색의 끈이 묶여 있다. 가게 주인이 손짓한다. “두 손만 잠깐 빌려 줄래요?”','Each basket wears a different ribbon. A stallholder waves you over to help with the queues.'],
    gw:['광주송정','Gwangju Songjeong','골목 사진관 주인이 빛바랜 사진을 알아본다. “저 등 뒤에 보이는 글씨를 살려 볼까요?”','A photographer recognises the faded print. “Shall we bring back the writing in the background?”'],
    mok:['목포','Mokpo','뱃고동이 울린다. 사진 속 작은 배의 이름을 아는 사람이 도초도에 산다고 한다. 바로 남쪽으로 내려갈 수도 있다.','A horn sounds. Someone on Docho knows the boat in the picture. You could also head straight south.'],
    salt:['신안 도초도','Docho, Sinan','작업반장이 소금 묻은 손으로 배 이름을 짚는다. “그 배는 마지막에 두 친구를 태웠지. 비 오기 전에 이것부터 같이 끝내자고.”','A salt worker points at the boat. “Two friends took its last crossing. Help me finish before the rain.”'],
    hae:['해남','Haenam','고구마밭 가장자리에 손으로 그린 지도가 걸려 있다. 마지막 고개를 넘으면 엽서 속 바다다.','A hand-drawn map hangs by a sweet potato field. The sea on the postcard lies just over the last hill.'],
    end:['해남 땅끝','Land’s End','육지가 끝나는 곳에 서니 처음으로 엽서 앞면의 구도가 맞는다. 빈칸을 채울 차례다.','At the end of the peninsula the photograph finally lines up. It is time to write back.']
  };
  // Each decision changes the outcome of a later one. Minutes are campaign time.
  const shifts={
    dae:['첫차 앞 도시락','Breakfast run','도시락을 배달한다. 열차가 들어오기 전까지 누구를 먼저 찾을까?','Deliver breakfast before the train comes in.',
      [['승강장별로 묶기','Sort by platform','이름표부터 확인','Check names'],
       ['바뀐 승강장 방송 듣기','Listen for a platform change','단골에게 길 묻기','Ask a regular'],
       ['한 상자를 나눠 들기','Split the load','주문표에 수령 표시','Collect signatures']],
      ([a,b,c])=>[a===b,b!==c,c===1],
      '가방 밑에 있던 따뜻한 달걀 하나를 나눠 먹었다.','You share the last warm egg from the bag.'],
    ik:['잃어버린 우산','Umbrella desk','비가 그쳤다. 아이가 놓친 우산을 찾느라 출발을 미루고 있다.','A child is about to miss a connection over a lost umbrella.',
      [['손잡이 흠집 그리기','Sketch the handle','우산 색 물어보기','Ask the colour'],
       ['비슷한 우산 펼치기','Open similar ones','손잡이만 모아 보기','Compare the handles'],
       ['아이가 직접 고르게 하기','Let the child choose','방송으로 보호자 찾기','Call the guardian']],
      ([a,b,c])=>[a!==b,c===0,b===1||c===1],
      '우산을 펴니 안쪽에 은하수가 그려져 있었다.','Under the canopy is a painted Milky Way.'],
    jeon:['두 줄로 늘어선 손님','Two queues','손님 셋이 비슷한 꾸러미를 맡겼다. 장터가 붐비기 전에 주인을 찾아주자.','Three shoppers left near-identical bundles. Match them before the rush.',
      [['두 묶음에 표식 달기','Mark two bundles','세 묶음 함께 받기','Take all three'],
       ['이름표 다시 쓰기','Rewrite labels','하나 더 싣기','Load another'],
       ['하나씩 대조하기','Check each order','두 줄로 나눠 받기','Serve two queues']],
      ([a,b,c])=>[a+b>0,!a||!b,!c||!a||!b],
      '손님이 답장을 접을 한지 한 장을 건넸다.','A customer hands you a sheet of hanji for your reply.'],
    gw:['빛바랜 사진관','The faded print','글씨를 읽으려면 창에 비친 빛을 걷어 내야 한다. 사진을 훼손하지 않고 사본을 만들자.','Read the reflection without risking the fragile original.',
      [['사본 먼저 만들기','Copy first','창가에서 살피기','Hold to daylight'],
       ['빛을 옆에서 비추기','Use side lighting','글씨 윤곽 옮기기','Trace the outlines'],
       ['좌우를 뒤집어 읽기','Read in a mirror','골목 지도와 대조','Compare a street map']],
      ([a,b,c])=>[!a,a===b,!c],
      '사진 구석에서 두 글자가 떠올랐다. “도초.”','A word emerges in the corner: Docho.'],
    mok:['부두의 등짐','On the quay','짐표 하나가 물에 젖었다. 다음 배의 짐과 섞이지 않게 옮기자.','One tag is soaked. Sort the cargo before the next boat loads.',
      [['젖은 상자 따로 놓기','Separate wet boxes','같은 배끼리 모으기','Group by boat'],
       ['발송인에게 묻기','Ask the sender','마른 표부터 읽기','Read the dry tags'],
       ['선적 순서 재확인','Recheck the manifest','짐수레부터 돌려주기','Return the cart']],
      ([a,b,c])=>[a===b,!b,!c],
      '선원이 오래된 배 이름을 엽서 귀퉁이에 적었다.','A deckhand writes the boat’s old name on the card.'],
    salt:['구름 아래 소금밭','Salt before rain','흰 결정이 부서진다. 짙은 구름이 덮치기 전에 마른 소금 세 묶음을 준비하자.','Prepare three dry bundles before the clouds close in.',
      [['넓게 펴기, 3묶음, 습기 1','Spread three, dampness 1','모아 두기, 마른 2묶음','Stack two dry bundles'],
       ['덮개 씌우기','Cover the heap','더 긁기, 양과 습기 +1','Rake one more, dampness +1'],
       ['다시 말리기, 습기 −1','Dry once, dampness −1','마른 묶음 하나 받기','Take one dry bundle']],
      ([a,b,c])=>[3-a+b+c>=3,1-a+b-(1-c)<=0,a===c],
      '두 친구가 배에서 나눠 가졌다는 소금꽃 이야기를 들었다.','You hear about a salt crystal the friends split on board.'],
    hae:['황토밭 마지막 줄','The last row','출하할 고구마 세 바구니를 모아야 한다. 흠집이 나면 따로 표시하자.','Fill three baskets and mark any bruised produce.',
      [['손으로 고르기, 2바구니','Hand-pick two','넓게 걷기, 3바구니, 흠 1','Gather three, one bruised'],
       ['흠 있는 바구니 빼기','Set bruised produce aside','한 줄 더 캐기','Dig another row'],
       ['완충재 덧대기','Add padding','출하 목록 대조','Check the list']],
      ([a,b,c])=>[2+a-(b?0:a)+b>=3,!a||!b,c===Number(!a||!b)],
      '밭주인이 반으로 쪼갠 군고구마를 건넸다. 나머지 반은 길에서 만날 사람 몫이다.','The farmer splits a roasted sweet potato. Half is for a stranger on the road.']
  };
  // Narrative legs are not published services, timetables or real fares.
  const legs = [
    ['dae','ik','rail',2800,80,1],['dae','jeon','bus',4100,125,2],
    ['ik','jeon','bus',1500,55,1],['ik','gw','rail',3400,100,1],
    ['jeon','gw','bus',2900,110,2],['gw','mok','rail',2600,80,1],
    ['gw','hae','bus',3600,140,2],['mok','salt','boat',900,90,1],
    ['salt','mok','boat',900,90,1],['mok','hae','bus',1700,75,1],
    ['hae','end','bus',1200,50,1],['hae','end','walk',0,420,4]
  ];
  const letters={
    dae:['gw',500,800,'빛이 들기 전에 필름 배달','Deliver a roll of film'],
    ik:['jeon',160,450,'우산에 남은 쪽지','Note from the umbrella'],
    jeon:['hae',760,1200,'장터에서 보낸 씨앗 봉투','A packet of seeds'],
    gw:['salt',1450,1600,'사진의 주인을 찾아서','Find the face in the photo'],
    mok:['hae',310,650,'배에서 온 안부','A sailor’s greetings'],
    salt:['end',960,1400,'소금꽃 한 송이','One salt crystal'],
    hae:['end',240,600,'따뜻할 때 전할 간식','Still warm from the field']
  };
  return expand({places,shifts,legs,letters});
}

export function journey(book,history=[]){
  if(!Array.isArray(history)||history.length>256)throw new Error('Invalid travel log');
  const state={place:'dae',minute:360,won:10000,energy:6,stamps:{},route:['dae'],work:[],parcel:null,accepted:[],delivered:[],events:[],ending:null};
  return openRoad(book,state,history);
}

function openRoad(book,state,history){
  const {legs,shifts}=book;
  const deadline=3*1440+1080;
  const modes={rail:['기차','Train'],boat:['배','Ferry'],bus:['버스','Bus'],walk:['걸어서','Walk']};
  function actions(){
    const {place,energy,won,minute,stamps,work,ending}=state;
    const row=shifts[place], available=[];
    if(ending) return available;
    function offer(id,labels,time,cost,fatigue,extra={}){
      if(minute+time>deadline||cost>won||fatigue>energy)return;
      available.push({id,labels,time,cost,fatigue,...extra});
    }
    if(state.parcel?.to===place){
      offer('hand',['편지 전하기','Hand over the letter'],0,0,0);
      return available;
    }
    if(place==='end'){
      if(state.parcel){offer('postbox',['남은 편지 우체통에 맡기기','Forward without a fee'],0,0,0);return available;}
      if(state.delivered.length>=3)offer('post',['길 위의 우편배달부에게','To the road postman'],0,0,0);
      offer('letter',['처음 엽서를 보낸 사람에게','To the sender'],0,0,0);
      if(stamps.salt&&stamps.gw)offer('friends',['사진 속 두 친구에게','To the two friends'],0,0,0);
      if(stamps.jeon&&stamps.hae)offer('table',['길에서 밥을 나눈 사람들에게','To those who fed me'],0,0,0);
      return available;
    }
    if(work.length){
      const choices=row[4][work.length-1];
      for(let i=0;i<2;i++) offer('choose'+i,choices.slice(2*i,2*i+2),15,0,0);
      return available;
    }
    if(!stamps[place]&&energy>=1&&minute+45<=deadline)offer('work',row.slice(0,2),0,0,1);
    if(state.parcel)offer('postbox',['못 가는 편지 우체통에 맡기기','Forward without a fee'],0,0,0);
    const note=book.letters[place];
    if(stamps[place]&&!state.parcel&&!state.accepted.includes(place)&&note)
      offer('take',note.slice(3),0,0,0,{note});
    for(const [from,to,mode,cost,minutes,fatigue] of legs){
      if(place!==from||state.route.includes(to)&&!(from==='salt'&&to==='mok')) continue;
      // The island return is reserved in the outward fare. Never strand a visitor.
      const price=to==='salt'?2*cost:from==='salt'?0:cost;
      const hour=minute%1440,first=mode==='boat'?480:360,last=mode==='boat'?960:1200;
      const wait=mode==='walk'?0:hour<first?first-hour:hour>last?1440-hour+first:0;
      if(to==='salt'&&minute+wait+minutes+90>deadline)continue;
      offer('go:'+to+(to==='end'?':'+mode:''),modes[mode],minutes+wait,price,fatigue,{to,mode,wait});
    }
    if(energy<6){
      offer('nap',['벤치에서 쉬기','Bench break'],120,0,-Math.min(2,6-energy));
      offer('sleep',['숙소에서 자기','Stay overnight'],360,600,energy-6);
      offer('meal',['따뜻한 한 끼','Hot meal'],30,400,-Math.min(3,6-energy));
    }
    // A slow alternative when the onward ticket is out of reach.
    if(won<4200)offer('carry',['짐 나르기','Carry parcels'],180,-500,2);
    return available;
  }
  function apply(id){
    if(!state.events.length && typeof id==='string' && id.startsWith('start:')){
      const start=id.slice(6);
      if(!Object.hasOwn(shifts,start)||start==='salt')throw Error('Invalid origin');
      state.place=start;
      state.route[0]=start;
      state.events.push({id,place:start,cost:0,time:0});
      return;
    }
    const a=actions().find(v=>v.id===id||(id==='go:end'&&v.to==='end'));
    if(!a)throw new Error('Unavailable choice');
    const {place,work}=state;
    state.minute+=a.time;
    state.won-=a.cost;
    state.energy-=a.fatigue;
    let result;
    if(id==='postbox')state.parcel=null;
    else if(id==='take'){
      const [to,span,fee]=a.note;
      state.accepted.push(place);
      state.parcel={from:place,to,due:state.minute+span,fee};
    }else if(id==='hand'){
      const p=state.parcel;
      const wage=state.minute<=p.due?p.fee:0;
      if(wage)state.delivered.push(p.from);
      state.won+=wage;
      result={mail:true,wage};
      state.parcel=null;
    }else if(a.to){
      state.place=a.to;
      state.route.push(a.to);
    }else if(id==='work')work.push(place);
    else if(id==='choose0'||id==='choose1'){
      work.push(Number(id.at(-1)));
      if(work.length===4){
        const quality=shifts[place][5](work.slice(1)).filter(Boolean).length;
        const wage=500+quality*300;
        state.won+=wage;
        state.stamps[place]={quality,wage};
        result={quality,wage};
        work.length=0;
      }
    }else if(['letter','friends','table','post'].includes(id))state.ending=id;
    state.events.push({...a,place,result});
    if(!state.ending&&!actions().length)state.ending='late';
  }
  for(const id of history)apply(id);

  // Stage one choice without replaying the whole trip or mutating the
  // current screen while a storage lock is pending. Past events, earned
  // stamps and the parcel are never edited after they have been created.
  function preview(id){
    if(state.events.length>=256)throw Error('Invalid travel log');
    const copy={...state,stamps:{...state.stamps},route:state.route.slice(),
      work:state.work.slice(),accepted:state.accepted.slice(),
      delivered:state.delivered.slice(),events:state.events.slice()};
    return openRoad(book,copy,[id]);
  }
  return {state,actions,deadline,preview,play(id,revision){
    if(revision!==state.events.length||state.events.length>=256)return false;
    if(!actions().some(a=>a.id===id)&&!(state.events.length===0&&typeof id==='string'&&id.startsWith('start:')&&id!=='start:salt'&&Object.hasOwn(shifts,id.slice(6))))return false;
    apply(id);return true;
  },save:()=>state.events.map(a=>a.id)};
}