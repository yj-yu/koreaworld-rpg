// Recovered lengths and all dimensions are fictional workshop orders in mm.
// Every board has the same cross section. Stock has already been inspected and
// trimmed at each end. The jigs and hardware come from the workshop.
export function orders(t) {
  return [
    {
      title:t('동네 책장','Street library'),
      request:t('마을 문고에 그림책을 세울 선반이 필요해요. 양옆을 세운 뒤 아래부터 채워요.',
        'The reading room needs shelves for picture books. Stand the sides and work from the bottom up.'),
      report:t('책장을 채운 첫 손님이 그림책 한 권을 두고 갔어요.',
        'The first visitor left a picture book on the new shelf.')
    },
    {
      title:t('화분 받침대','Planter stand'),
      request:t('모종을 바닥에서 띄워 주세요. 두 다리를 이은 다음 가로대를 걸고 위에 널을 놓아요.',
        'Keep the seedlings off the floor. Join the two feet, fit the rails and lay slats across the top.'),
      report:t('받침대 위에 모종을 놓으니 물이 고이지 않아요.',
        'The seedlings now drain freely on their new stand.')
    },
    {
      title:t('덩굴 시렁','Garden trellis'),
      request:t('텃밭 콩이 감고 오를 길을 내요. 두 기둥에 가로대를 잇고 덩굴살을 붙여요.',
        'Give the beans a path up. Join the posts with rails and add uprights for the vines.'),
      report:t('콩 줄기가 첫 가로대를 감고 올라가기 시작했어요.',
        'Bean vines have begun to climb the first rail.')
    }
  ];
}

export const roles=t=>({
  side:t('옆판','Side panel'),
  shelf:t('선반','Shelf'),
  foot:t('받침목','Foot'),
  rail:t('가로대','Rail'),
  top:t('윗널','Top slat'),
  post:t('기둥','Post'),
  stave:t('덩굴살','Upright')
});

export function randomSequence(seed) {
  let state=seed>>>0;
  return bound=>{
    state=(Math.imul(1664525,state)+1013904223)>>>0;
    return Math.floor(state*bound/4294967296);
  };
}

export function shuffle(list,draw) {
  const copy=list.slice();
  for (let i=copy.length-1;i>0;i--) {
    const j=draw(i+1);
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

export function blueprint(kind,level,draw) {
  const size=level+1;
  const joints=[];
  function member(role,length,x1,y1,x2,y2,after=[],thickness=13) {
    joints.push({role,length,x1,y1,x2,y2,after,thickness,index:joints.length});
  }
  const span=440+draw(10)*20;
  if (kind===0) {
    const height=300*(size-1)+100+draw(3)*20;
    for (const x of [67,253]) member('side',height,x,26,x,174);
    for (let i=0;i<size;i++) {
      const y=158-i*118/(size-1);
      member('shelf',span,74,y,246,y,i===0?[0,1]:[i+1]);
    }
  } else if (kind===1) {
    const foot=280+draw(5)*10;
    for (const x of [65,217]) member('foot',foot,x,150,x+40,80,[],18);
    member('rail',span,60,138,222,138,[0,1]);
    member('rail',span,100,68,262,68,[0,1]);
    const length=foot+60;
    for (let i=0;i<size;i++) {
      const x=78+i*123/(size-1);
      member('top',length,x-12,149,x+40,55,[2,3],24);
    }
  } else {
    const height=900+draw(5)*50;
    for (const x of [80,240]) member('post',height,x,20,x,177);
    for (const y of [55,132]) member('rail',span,53,y,267,y,[0,1]);
    for (let i=0;i<size;i++) {
      const x=110+i*100/(size-1);
      member('stave',height-220,x,27,x,160,[2,3],9);
    }
  }
  return joints;
}

export function readySlots(joints,used) {
  return joints.filter(j=>!used.includes(j.index)&&j.after.every(i=>used.includes(i)));
}

export function canInstall(job,used,index,piece) {
  const joint=job.joints[index];
  return !!joint&&piece?.length===joint.length&&readySlots(job.joints,used).includes(joint);
}
