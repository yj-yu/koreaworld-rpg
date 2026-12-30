// Positive offsets go right when seen from outside the room.
// The wings of the house on the bend face each other across its yard.
export function front(room,side){
  const {l,r,b,f}=room;
  const a=[1,0,-1,0][side],d=[0,-1,0,1][side];
  const span=a?r-l:f-b;
  const x=(l+r-d*(r-l))/2,z=(b+f+a*(f-b))/2;
  return {x,z,a,d,span,side,turn:-90*side};
}

export function openings({id,rooms},room,entry){
  const i=rooms.indexOf(room);
  function bay(side,x,w,low=1.26,h=.94,style='sash'){
    entry(front(room,side),x,w,low,h,style);
  }
  const inset=(s,p)=>bay(s,p,.88,1.58,.51,'vent');
  const door=(s,p)=>bay(s,p,1.34,.126,2.026,'door');
  if(id===2652){
    if(i===3){
      for(const sign of [-1,1])inset(0,sign*2.86);
    }else if(i===0){
      bay(0,0,3.37,.53,1.978,'screen');
      for(const sign of [-1,1])bay(2,sign*2.37,1.63);
    }else{
      const side=i===1?1:3;
      bay(side,-1.41,2.13,.481,1.832,'screen');
      bay(side,1.39,1.59,.65,1.61,'screen');
      inset(4-side,1.81);
    }
    return;
  }
  if(i){
    if(id===2661||id===2663)inset(0,0);
    else if(id===2459)bay(2,0,1.46);
    else bay(room.l<0?1:3,0,1.52);
    return;
  }
  switch(id){
    case 2660:door(0,.38);bay(2,0,1.67);break;
    case 2661:bay(0,2,1.85);bay(2,0,2.39);break;
    case 2663:door(0,1.69);bay(2,0,1.74);break;
    case 2664:bay(0,-1.74,1.7);door(0,1);break;
    case 2401:inset(2,-2.31);inset(2,2.1);door(0,0);bay(3,0,1.9);break;
    case 2402:inset(2,-3.65);door(2,.52);inset(2,3.65);bay(0,-.44,2.49);break;
    case 2412:inset(2,0);bay(1,0,1.46);break;
    case 2413:inset(2,1.51);bay(0,1.49,1.76);break;
    case 2383:inset(2,1.95);inset(2,-1.95);inset(3,0);break;
    case 2381:bay(0,-1.99,2.08);inset(2,-2.8);door(2,1.41);break;
    case 2380:bay(0,-2.25,2.31);inset(2,-3.87);inset(2,3.26);break;
    case 2459:door(0,0);inset(0,5.31);inset(0,-4.84);break;
  }
}
