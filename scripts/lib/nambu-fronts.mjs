// Elevations are indexed in the original apartment plans. The service
// side of a block can be as long as its primary glazed facade.
const {ceil,round,min,max}=Math;
const snow=0xeeeae1,pale=0xdee0dc,silver=0xafbbbc;
const slate=0x57646b,seal=0x37474c,shade=0x778384;
const pearl=0xd7d0c6,rose=0xc7b6af;

function elevation(k,w,y,h,i){
  const rows=k.site.floors-2,high=h-.644,d=(high-y)/rows,l=w.length;
  const at=r=>y+d*r;
  const tile=(a=0,b=l,depth=0)=>{
    const n=ceil((b-a)/8.65),step=(b-a)/n;
    for(let j=0;j<n;j++){
      const x=a+j*step;
      w.surface(x,x+step,y,high,depth,k.uv('tile',0,step/8.65));
    }
  };
  // Keep the transoms aligned when a whole part of a floor is opaque.
  const windows=(a,b,n,first=0,last=rows,depth=.046,seed=0)=>{
    const p=(i*7+seed+13)%(17-n);
    w.surface(a,b,at(first),at(last),depth,
      k.uv('bay',p/16,(p+n)/16,1-first/rows,1-last/rows));
    const street=k.site.wing==='univill'?[7,9,11].includes(i):
      k.site.wing==='platinum'?i===9:
      k.site.index===169?i===6:k.site.index===170?i===1:i===7;
    if(!street)return;
    // Contrasting rails stay sharp under the eaves, even in front of
    // a partly lowered blind. They sit in front of the glass only.
    k.detail(()=>{
      const step=(b-a)/n;
      for(let j=0;j<n;j++){
        const x=a+step*j;
        for(const fraction of [.25,.5,.75]){
          const u=x+fraction*step;
          w.surface(u-.027,u+.027,at(first),at(last),depth+.017,silver);
        }
      }
      for(let j=first;j<last;j++){
        const height=at(j+(k.site.wing==='platinum'&&j<9?.537:.33));
        w.surface(a,b,height-.026,height+.026,depth+.029,silver);
      }
    });
  };
  const slots=(x,width,r,top=.71,bottom=.24,depth=.068)=>{
    const u=(r*7+i)%16;
    w.surface(x-width/2,x+width/2,at(r+bottom),at(r+top),depth,
      k.uv('bay',u/16,(u+1)/16,1-(r+.17)/rows,1-(r+.85)/rows));
  };
  return {k,w,y,h,i,l,rows,high,d,at,tile,windows,slots};
}

// Horizontal metal heads and shaded undersides. The thin outer lips
// belong to the detailed draw range, but retain the full frame at 420 m.
function lip(f,a,b,y,H,D,tint){
  const {k,w}=f;
  w.surface(a,b,y,H,D,tint);
  w.cap(a,b,y,D,0,shade);
  k.detail(()=>{
    w.cap(a,b,H,0,D,snow);
    w.end(a,y,H,0,D,tint);
    w.end(b,y,H,D,0,tint);
  });
}

function awningLight(k,w,x,m,y,high,d){
  const p=w.p;
  // A top-hung casement projects past the jamb at its bottom edge.
  const a=x-m,b=x+m;
  k.face([p(a,y,d+.21),p(a,high,d),p(b,high,d),p(b,y,d+.21)],0x557482);
  w.surface(a,b,y-.052,y,d+.21,silver);
  w.cap(a,b,high,d-.069,d+.024,silver);
  k.face([p(a,y,d),p(a,high,d),p(a,y,d+.21)],slate);
  k.face([p(b,y,d+.21),p(b,high,d),p(b,y,d)],slate);
}

// Shallow planting visible above the parapet on the street side.
// Limit the leaves to the existing rail so the roof stays walkable.
function planter(k,w,left,right,y,offset=0){
  const plaza=k.site.wing==='platinum';
  const n=ceil((right-left)/.57);
  const x=j=>left+(right-left)*j/n;
  const height=j=>(plaza?.43:.16)+.26*(.5+.5*Math.sin(j*7.018))+.29*(j*13%7)/7;
  const at=(j,top,d)=>w.p(x(j),y+(top?height(j):0),d+offset);
  for(let j=0;j<n;j++){
    const tone=[0x4c6049,0x586b4a,0x405745,0x747c4f][(j*3)%4];
    k.face([at(j,false,.17),at(j,true,.12),at(j+1,true,.12),at(j+1,false,.17)],tone);
    k.detail(()=>k.face([at(j,false,-.19),at(j+1,false,-.19),at(j+1,true,.12),at(j,true,.12)],tone));
  }
  // Low shrubs form irregular clusters on the narrow strip in front
  // of the windows. All branches stay within the lip of the garden.
  const groups=round((right-left)/(plaza?1.26:1.98));
  for(let i=1;i<groups;i++){
    if(i%9===3)continue;
    const cx=left+(right-left)*i/groups;
    const radius=(plaza?.88:.82)+.24*((i*17)%5)/4;
    const H=(plaza?.84:.55)+(plaza?1.26:.84)*((i*7)%11)/10;
    const mid=offset-(plaza?.136:.047),depth=plaza?.417:.239;
    const pt=(a,b,d)=>w.p(cx+radius*a,y+H*b,mid+depth*d);
    const leaf=[0x3a563e,0x4f6842,0x506b51,0x657040][(i*7)%4];
    const top=pt(.14,1,.01),bottom=pt(-.1,.08,0);
    const ring=[pt(-1,.42,.08),pt(-.61,.64,.89),pt(.14,.72,.94),
      pt(.88,.54,.48),pt(.82,.47,-.67),pt(-.44,.66,-.68)];
    for(let j=0;j<6;j++){
      const a=ring[j],b=ring[(j+1)%6];
      k.face([a,top,b],j===2?0x6b7848:leaf);
      k.detail(()=>k.face([a,b,bottom],j%2===1?0x314c38:leaf));
    }
  }
}
// South return visible above the neighbouring Platinum podium. Two
// narrow rows of service balconies break up an otherwise solid end.
function univillReturn(f){
  const {k,w,l,high,at,rows,tile,slots}=f;
  tile();
  const inside=[l*.358,l*.614];
  for(let r=0;r<rows;r++){
    const y=at(r);
    for(const x of inside){
      slots(x,1.192,r,.824,.08);
      const a=x-.721,b=x+.721;
      w.surface(a,b,y+.091,y+.257,.597,pale);
      w.cap(a,b,y+.091,.597,.03,shade);
      w.cap(a,b,y+.257,.03,.597,silver);
      w.surface(a,b,y+1.145,y+1.219,.598,snow);
      w.surface(a,b,y+.525,y+.577,.601,silver);
      k.detail(()=>{
        for(let j=0;j<=6;j++){
          const u=a+(b-a)*j/6;
          w.surface(u-.025,u+.025,y+.237,y+1.162,.594,silver);
        }
        for(const x of [a,b]){
          w.cap(x-.032,x+.032,y+1.212,.04,.598,pale);
          w.end(x,y+.1,y+.249,x===a?.03:.596,x===a?.596:.03,pale);
        }
      });
    }
    for(const x of [l*.193,l*.83]){
      slots(x,.584,r,.655,.474);
      if((r+(x>l/2?1:0))%3!==0)k.detail(()=>awningLight(k,w,x,.297,at(r+.467),at(r+.662),.084));
    }
  }
  w.surface(0,l,high-.197,high,.044,pale);
}

function univill(f){
  const {k,w,l,y,h,i,tile,windows,rows,slots,at,high}=f;
  const street=i===7||i===9||i===11;
  if(i===6)univillReturn(f);
  else if(i===2||l<5){
    tile();
    if(l>7)for(let r=0;r<rows;r++){
      slots(3.02,.99,r);
      slots(l-3.12,1.36,r);
    }
  }else{
    const n=max(1,round(l/3.43)),border=street?.24:.57,step=(l-2*border)/n;
    windows(border,l-border,n,0,rows,.019);
    for(const edge of [0,l-border])w.surface(edge,edge+border,y,high,0,pale);
    for(let j=0;j<=n;j++){
      const x=border+step*j,outer=j===0||j===n||j%2===0;
      const width=outer?.113:.048;
      w.extrusion(x-width,x+width,y,high,-.022,outer?.334:.132,outer?pale:slate,snow,shade);
      if(outer){
        w.surface(x-.047,x+.047,y,high,.352,silver);
        if(street)k.detail(()=>w.surface(x-.017,x+.017,y+.19,high-.23,.368,seal));
      }
    }
    for(let r=0;r<rows;r++){
      const Y=at(r);
      const depth=i===11?.459:.244;
      w.surface(.021,l-.021,Y,Y+.161,depth,pale);
      w.cap(.021,l-.021,Y,depth,.017,shade);
      k.detail(()=>{
        w.cap(.023,l-.022,Y+.161,.024,depth,silver);
        if(!street)return;
        const j=(r*7+i*3)%n;
        if((r+i)%4!==1){
          const x=border+step*(j+.362);
          awningLight(k,w,x,.243,at(r+.493),at(r+.86),.085);
        }
      });
    }
  }
  w.surface(0,l,high,h,0,pale);
  lip(f,0,l,high+.07,h,.437,pale);
  if(street||i===6){
    // Thin steel frames with actual gaps beyond the edge of the deck.
    const start=i===6?l*.683:0;
    const n=ceil((l-start)/1.106);
    w.extrusion(start,l,h-.24,h-.034,.937,1.116,silver,pale,shade);
    w.surface(start,l,h-.087,h-.042,1.129,pale);
    for(let j=0;j<=n;j++){
      const x=start+(l-start)*j/n;
      w.extrusion(x-.099,x+.099,h-.24,h-.04,.243,.971,pale,snow,shade);
    }
    planter(k,w,start+.41,l-.32,h+.183);
  }
}

// The two stacks above the garden have much taller windows than the
// office bands beneath. The broad pinkish return has just one blue slot.
function platinum(f){
  const {k,w,y,h,i,l,rows,high,tile,windows,at,slots}=f;
  const {surface,extrusion:rib}=w;
  const split=9,garden=at(split);
  tile();
  if(i===9){
    // West elevation. The lower floor plate projects in front of the
    // upper wings with a setback planted along the street frontage.
    const side=1.95,step=(l-side*2)/5;
    const front=.982;
    for(let col=0;col<5;col++){
      surface(l*col/5,l*(col+1)/5,y,garden,front,k.uv('tile',0,1,1,1-split/rows));
    }
    w.end(0,y,garden,.002,front,pearl);
    w.end(l,y,garden,front,.002,pearl);
    w.cap(0,l,y,front,.002,shade);
    for(let j=0;j<5;j++){
      const x=side+j*step;
      windows(x,x+step-.154,2,0,split,1.04,j*2);
      surface(x-.14,x,y,garden,1.064,pearl);
      if(j!==4){
        surface(x+step-.783,x+step-.16,y,garden,1.097,k.uv('vent',0,.152));
        surface(x+step-.473,x+step-.437,y,garden,1.111,silver);
      }
    }
    for(let r=0;r<split;r++){
      const a=at(r);
      lip(f,.043,l-.043,a,a+1.061,1.174,pearl);
      surface(side,l-side-.133,a+1.061,a+1.117,1.196,slate);
      k.detail(()=>{
        const x=side+step*(.34+(r*7)%5);
        awningLight(k,w,x,.553,a+1.27,a+1.991,1.092);
      });
    }
    rib(-.055,l+.055,garden-.707,garden+.07,.043,1.703,pearl,snow,shade);
    surface(0,l,garden-.223,garden-.149,1.729,slate);
    const half=l/2;
    const strips=[[1.08,half-3.18],[half+3.18,l-1.08]];
    for(const [a,b] of strips){
      const pitch=(b-a)/5;
      windows(a,b,5,split,rows,.066,a>half?4:0);
      for(let j=0;j<=5;j++){
        const x=a+j*pitch;
        const width=j===0||j===5?.213:.044;
        rib(x-width,x+width,garden,h,-.026,.332,pearl,snow,shade);
      }
      for(let row=split;row<rows;row++){
        const z=at(row);
        surface(a,b,z,z+.39,.198,pale);
        k.detail(()=>{
          w.cap(a,b,z,.198,.026,shade);
          if(row%3!==0){
            const x=a+pitch*((row*3)%5+.365);
            awningLight(k,w,x,.311,at(row+.34),at(row+.664),.093);
          }
        });
      }
      lip(f,a-.51,b+.51,high-.334,h,.64,pale);
    }
    windows(half-1.079,half+1.079,1,split,rows,.032,8);
    for(const dir of [-1,1]){
      const x=half+dir*2.47;
      rib(x-.43,x+.43,garden,h,-.02,.41,rose,pearl,slate);
    }
    planter(k,w,1.51,l-1.49,garden+.079,1.338);
  }else if(i===6||i===0){
    const a=i===6?l*.67:l*.22;
    // Service shaft below, ventilated stairwell to one side above.
    surface(a-1.737,a+1.737,y,garden-1.89,.075,0x354b4f);
    surface(a-1.74,a+1.74,garden-1.605,garden-.983,.044,slate);
    for(let r=0;r<split;r++){
      const Y=at(r);
      surface(a-1.73,a+1.73,Y,Y+.047,.097,silver);
      for(const offset of [-2.48,2.48])slots(a+offset,.571,r,.771,.25);
      for(const x of [l*.16,l*.31]){
        const atX=i===6?x:l-x;
        slots(atX,1.62,r);
        k.detail(()=>w.cap(atX-.81,atX+.81,at(r+.24),.01,.193,silver));
      }
    }
    const x=i===6?l*.386:l*.624;
    windows(x-.78,x+.78,1,split,rows,.043);
    for(const c of [x-.854,x+.854])rib(c-.059,c+.059,garden,h,.023,.232,silver);
    for(let r=split;r<rows;r++){
      const atX=x+(i===6?-2.896:2.896);
      slots(atX,1.128,r,.697,.314);
      if(r%3!==0)k.detail(()=>awningLight(k,w,atX,.51,at(r+.324),at(r+.582),.082));
    }
    lip(f,0,l,garden-.136,garden+.068,.286,pearl);
    lip(f,0,l,high-.152,h,.447,pale);
  }else if(l>7.6){
    const n=max(2,round((l-2.04)/3.3));
    const a=1.12,b=l-1.12;
    windows(a,b,n);
    for(let r=0;r<rows;r++){
      const Y=at(r);
      surface(a,b,Y,Y+(r<split?.854:.53),.162,pearl);
      k.detail(()=>w.cap(a,b,Y,.164,.018,shade));
    }
    for(let j=0;j<=n;j+=2){
      const x=a+(b-a)*j/n;
      rib(x-.152,x+.152,y,high,-.016,.34,pearl,pale,shade);
    }
    lip(f,0,l,garden-.27,garden+.067,.425,pale);
  }else if(l>3.7){
    for(let r=0;r<rows;r++)slots(l*.537,.948,r,.698,.347);
  }
  surface(0,l,high,h,0,pearl);
  rib(0,l,h-.085,h,.006,.467,slate,silver);
}

function sharp(f){
  const {k,w,y,h,i,l,high,tile,windows,at,rows,slots}=f;
  const north=k.site.index===170,west=k.site.index===169;
  const {surface,extrusion:rib}=w;
  const end=north?[0,2,10].includes(i):west?[3,5,9,11].includes(i):[3,8,10,12].includes(i);
  const dark=0x616769,grey=0xb9c3cb,white=0xf2f3ee;
  if(end||l<7.55){
    tile();
    if(l>7.113){
      // The return above the court is almost blank except for high
      // ventilation lights and a narrow stack of service windows.
      const x=l*(i%2?.724:.276);
      if(l>9.12){
        surface(x-1.192,x+1.192,y,high,.045,grey);
        for(let j=0;j<rows;j++){
          slots(x,1.406,j,.749,.324,.071);
          k.detail(()=>w.cap(x-.687,x+.687,at(j+.32),.022,.171,shade));
        }
      }
      if(i%2===0)for(let row=1;row<rows;row++){
        const atX=l-x;
        slots(atX,.645,row,.616,.36);
      }
    }
  }else{
    // Narrow strips of white slab alternate with broader blue-grey
    // piers. At a change in plane keep the sash module, not its count.
    const count=max(2,round(l/3.76));
    const groups=count>6?3:count>3?2:1;
    const border=min(1.427,l*.071);
    const step=(l-2*border)/count;
    const buff=north&&i===1||west&&i===6;
    const warmGroup=west?groups-1:0;
    const accent=0xc6a787;
    for(const x of [0,l-border])surface(x,x+border,y,high,0,pale);
    for(let q=0;q<groups;q++){
      const start=round(count*q/groups),stop=round(count*(q+1)/groups);
      const a=border+start*step,b=border+stop*step;
      const lit=(q+(north||west?i%2:0)+(north?1:0))%2===0;
      const tint=lit?grey:white,d=lit?.151:.281;
      windows(a,b,stop-start,0,rows,.034,start);
      // Full-width light heads with a much thinner metal reveal below.
      for(let j=0;j<rows;j++){
        const H=at(j);
        const tone=buff&&q===warmGroup&&j>=13&&j<21?accent:tint;
        surface(a,b,H-.181,H+.553,d,tone);
        k.detail(()=>{
          w.cap(a,b,H-.181,d,.025,shade);
          w.cap(a,b,H+.552,.033,d,pale);
          surface(a,b,H-.196,H-.128,d+.01,shade);
        });
      }
      for(let u=start;u<stop;u++){
        const x=border+step*u;
        k.detail(()=>{
          for(let j=(3*u+i)%7;j<rows;j+=7){
            const X=x+step*(u%2?.29:.81);
            awningLight(k,w,X,.223,at(j+.337),at(j+.708),.061);
          }
        });
        if(u===start){
          const width=q===0?.185:.368;
          rib(x-width,x+width,y,high,-.025,.335,pale,snow,dark);
        }else{
          surface(x-.094,x+.094,y,high,.131,tint);
          if(buff&&q===warmGroup)surface(x-.162,x+.162,at(13),at(21),.146,accent);
        }
      }
      if(stop===count)rib(b-.145,b+.226,y,high,-.025,.344,white,snow,dark);
    }
  }
  // The upper eave has a dark horizontal reveal below a much wider
  // cap. Parapet collision and the position of the roof do not move.
  surface(0,l,high,h,0,pale);
  if(l>2.17){
    w.extrusion(-.084,l+.084,high+.026,h-.041,-.03,.648,dark,pale,seal);
    surface(.023,l-.023,h-.251,h-.183,.658,silver);
    w.cap(.017,l-.017,h-.037,.026,.663,pale);
  }
}

export function apartments(k,w,low,roof,i){
  const f=elevation(k,w,low,roof,i);
  if(k.site.wing==='univill')univill(f);
  else if(k.site.wing==='platinum')platinum(f);
  else sharp(f);
}

// The existing shop and doorway stay in place. Only the upper strip of
// each retail bay is faced here. Keep the whole entrance bay unobstructed.
export function plinth(k){
  const {base,door,wing}=k.site;
  const centre=wing==='kukje-electronics',villa=wing==='univill';
  const platinum=wing==='platinum';
  const beam=centre?0xd5cec0:platinum?rose:villa?0xc4c4bf:0xaaaeb1;
  const trim=centre?0x576669:villa?0x727978:0x646563;
  for(const [i,w] of k.sides(k.outline).entries()){
    const l=w.length,m=l/2;
    if(centre&&(i<=8||i>=40)){
      const p=(i+18)%57%4;
      w.surface(0,l,base-3.926,base,.106,k.uv('rotunda',p/4,(p+1)/4,1,.875));
      w.surface(0,l,base-4.094,base-3.835,.161,pale);
      w.surface(0,l,base-.334,base,.163,pale);
      continue;
    }
    if(l<1.27)continue;
    const spans=i===door?[[0,m-6.64],[m+6.64,l]]:[[0,l]];
    for(const [a,b] of spans){
      if(b-a<1.193)continue;
      const bays=max(1,round((b-a)/(centre?2.819:3.47)));
      const low=base-(centre?3.926:villa?3.483:platinum?3.216:3.269);
      const count=centre?min(24,bays):min(24,2*bays);
      w.surface(a,b,low,base-.387,.124,k.uv('hall',0,count/24));
      w.surface(a,b,base-(villa?.484:.576),base,.153,beam);
      w.surface(a,b,low-.116,low+.101,.152,trim);
      w.cap(a,b,low-.119,.191,.038,shade);
      if(centre&&l<2.861)continue;
      for(let j=0;j<=bays;j++){
        const x=a+(b-a)*j/bays;
        const t=j===0||j===bays?.184:.098;
        const u=max(a,x-t),v=min(b,x+t);
        w.surface(u,v,low,base,.197,beam);
        if(j===0||j===bays||j%2===0&&l>6){
          w.end(u,low,base,.122,.196,shade);
          w.end(v,low,base,.196,.122,shade);
        }
        if(l>6&&!centre)k.detail(()=>{
          if(villa){
            // The pale stone carries a pair of dark courses.
            for(const h of [low+.065,low+.29])w.surface(u,v,h,h+.083,.221,0x364044);
          }else if(!platinum){
            for(let q=1;q<=4;q++){
              const h=low+q*.61;
              w.surface(u,v,h,h+.048,.212,slate);
            }
          }else w.surface(u+.042,v-.042,low+.137,base-.49,.217,pearl);
        });
      }
      if(l>4)k.detail(()=>{
        w.cap(a,b,base-.57,.248,.05,shade);
        w.surface(a,b,base-.594,base-.497,.261,silver);
        w.surface(a,b,low+.203,low+.268,.161,silver);
      });
    }
  }
}
