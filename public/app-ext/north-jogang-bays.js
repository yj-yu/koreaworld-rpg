const ink=0x474c4b,shadow=0x525655,grey=0xbebdb4,strip=0xc9c9be;
const glass=[0x62737b,0x465563,0x6e7c80,0x495558,0x51595d,0x5a6668];
const paint=[0xece7d7,0xd8d9cf,0xd6d2c6],pegs=[0xa95e48,0xc6cecb,0x727e93,0x926154,0xd1c6ae];
export function flats(m,index,a,b,floor,door,near){
  const {face,block,pane}=m;
  // A pane owns a room even where the lower floor has an iron grille.
  let unit=index;
  function window(x,y,z,w,h,A,B,bars=false){
    const p=(i,j,t)=>[x+A*i-B*t,y+j,z+B*i+A*t];
    const slab=(i,j,u,v,t,col,thin=false)=>face([
      p(i,j,t),p(i+u,j,t),p(i+u,j+v,t),p(i,j+v,t)],col,thin);
    const left=-w*.5;
    slab(left-.091,-.103,w+.182,h+.203,.016,shadow);
    unit=(unit+1)%6;
    pane(x-.032*B,y,z+.032*A,w,h,glass[unit],A,B);
    slab(-.034,0,.068,h,.049,unit===3?0x9f9e8d:0x878888);
    slab(left,h*.692,w,.056,.061,0x7a7970);
    if(!near)return;
    slab(left-.116,-.129,w+.232,.083,.093,strip,true);
    slab(left-.062,-.045,.052,h+.105,.051,0xb3b5af,true);
    slab(-left+.01,-.045,.052,h+.105,.051,0x938e83,true);
    if(unit===2||unit===5){
      const v=unit===2?-w*.44:w*.229;
      slab(v,.049,w*.218,h*.626,.045,unit===2?0xb4b2a2:0x7d7069,true);
      slab(v+.027,.045,w*.033,h*.626,.056,0xc3c1b2,true);
    }
    slab(left+.013,h*.895,w*.95,.027,.054,0x99a2a4,true);
    if(!bars)return;
    for(let j=1;j<7;j++)if(j!==4)slab(left+w*j/7-.018,-.044,.036,h+.091,.118,0x383d40,true);
    for(const j of [.28,.61])slab(left-.052,h*j,w+.104,.035,.134,ink,true);
  }
  for(let r=0;r<3;r++){
    const y=.71+floor*r;
    for(const s of [-1,1]){
      const x=s*5.99;
      window(2.057*s,y+.78,b,1.53,1.443,1,0,r<2);
      // The shaded return is 1.17 m deep, with a separate jamb and door.
      block(x,y,b-1.149,3.49,2.57,.044,0xabaea7);
      window(x-.48*s,y+.71,b-1.127,1.058,1.383,1,0);
      block(x+.792*s,y+.14,b-1.093,.841,2.132,.091,0x666c67);
      window(x+.792*s,y+1.073,b-1.044,.615,.885,1,0);
      block(x,y-.044,b-.518,3.655,.165,1.374,0x96958a);
      block(x,y+.105,b+.049,3.554,.758,.167,paint[(r+index+(s<0?1:0))%3]);
      block(x,y+.824,b+.069,3.598,.087,.211,0xa5a396);
      // Two light wells in each gable end, aligned with the side rooms.
      for(const side of [-1,1])window(s*a,y+.848,side*2.977,1.319,1.27,0,-s,r===0);
      for(const u of [3.03,7.17])window(u*s,y+.926,-b,1.441,1.269,-1,0,r===0);
      if(near){
        const pv=(s>0&&(index===0?r>0:r===2))||(s<0&&index===1&&r===1);
        if(pv)collector(face,block,x+.16*s,y+.922,b+.111,1.18+.12*index);
        else if(r===1||(r===2&&s<0))line(face,block,x,y,b,index*3+r+(s<0?2:0));
        // The lintel leaches into the older coat of lime.
        for(let n=0;n<3;n++){
          const u=x-1.522+n*.688,k=.12+((index+2*r+n)%5)*.074;
          face([[u,y+.813-k,b+.145],[u+.092,y+.807-k,b+.145],
            [u+.263,y+.814,b+.145],[u,y+.814,b+.145]],0xb7b7ad,true);
        }
      }
    }
  }
  // The lane faces the back wall. Expose the stair landing halfway up.
  block(0,door-.35,-b-.052,2.243,2.707,.155,grey);
  block(0,door-.209,-b-.156,1.7,2.412,.063,0x464c4b);
  for(const s of [-1,1])block(.393*s,door+.032,-b-.192,.743,2.029,.04,0x73847d);
  for(const s of [-1,1]){
    block(.128*s,door+.902,-b-.231,.043,.212,.073,0xc4b9a1);
    block(.394*s,door+1.38,-b-.223,.563,.52,.047,0x4b5a61);
    block(.394*s,door+1.623,-b-.254,.581,.04,.043,0xb9bcb2);
  }
  block(0,door+2.353,-b-.33,2.805,.122,.765,0x8f918b);
  for(const h of [Math.max(door+2.727,4.621),7.082])window(0,h,-b,1.255,1.1,-1,0);
}

function collector(face,block,x,y,z,w){
  // Positive t follows the slope down toward the viewer.
  const p=(u,t,l)=>[x+w*u,y+.539-.554*t+l*.728,z-.073+.482*t+l];
  const cell=(a,b,c,d,v,col)=>face([p(a,d,v),p(b,d,v),p(b,c,v),p(a,c,v)],col,true);
  cell(-.5,-.025,.5,1.04,0,0xb7bab7);
  cell(-.474,0,.474,1,.016,0x2b455e);
  for(const i of [-.31,-.156,0,.156,.31])cell(i-.006,0,i+.006,1,.027,0x768692);
  for(const i of [.241,.492,.751])cell(-.471,i,.471,i+.018,.029,0x8496a2);
  for(const s of [-1,1]){
    block(x+s*w*.39,y-.031,z-.082,.046,.547,.044,0x585e60,true);
    block(x+s*w*.39,y-.06,z+.107,.046,.061,.564,0x626665,true);
  }
}

function line(face,block,x,y,z,id){
  const h=y+1.917;
  block(x,h,z-.152,3.56,.022,.022,0x444a48,true);
  for(let j=0;j<3;j++){
    const c=x+j*.766-.783,v=z-.15-.017*j;
    const l=h-.555-(id+j*5)%4*.137,col=pegs[(j+id)%pegs.length];
    const p=(a,b,d=0)=>[c+a,b,v+d];
    const part=(u,a,w,b,color)=>{
      const q=[p(u,l,a),p(w,l,b),p(w,h),p(u,h)];
      face(q,color,true);
      face(q.reverse(),color,true);
    };
    part(-.311,.023,-.133,.071,col);
    part(-.133,.071,.026,.01,0xb4b0a6);
    part(.026,.01,.296,.069,col);
    for(const t of [-.199,.221])block(c+t,h-.05,v,.041,.104,.054,0x826a50,true);
  }
}
