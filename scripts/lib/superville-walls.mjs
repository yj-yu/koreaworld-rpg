import {storeys} from './superville-glass.mjs';

const quartz=0xe7e4df,white=0xf4f2ea,stone=0xd3cfc5,trim=0xb8b7ad;
const iron=0x676965,bronze=0x887f78,steel=0x869595;
const {round,min,max,abs}=Math;

// Full-height returns disappear into the slab above and the sill below.
function pier(w,l,r,y,h,d,D,front,side){
  w.surface(l,r,y,h,D,front);
  w.end(l,y,h,d,D,side);
  w.end(r,y,h,D,d,side);
}

// Repeat only the interior divisions. The outside jambs are part of
// the cladding, and the mullions line up with the atlas in both ranges.
function mullions(w,a,b,n,y,h,d){
  for(let i=1;i<n;i++){
    const t=w.length*(a+(b-a)*i/n);
    w.surface(t-.055,t+.055,y,h,d,white);
  }
}

// On A and B the upper gallery is glazed across the bands of small
// windows below. Step the glass back behind the projecting balcony sills.
function gallery(k,w,y,roof,spine){
  const {length:l,surface,cap}=w;
  const inset=l*.119,top=roof-.56;
  for(const [a,b] of [[0,inset],[l-inset,l]])surface(a,b,y,top,0,k.uv('stone'));
  const width=l-2*inset;
  pier(w,inset,l-inset,y,top,0,.124,k.uv('crown'),steel);
  for(const i of [-1,1]){
    const x=l/2+i*width*.183;
    pier(w,x-.43,x+.43,y,top,.096,.19,spine?bronze:iron,steel);
    for(let j=1;j<4;j++){
      const h=y+(top-y)*j/4;
      surface(x-.45,x+.45,h-.164,h+.164,.225,quartz);
    }
    const u=l/2+i*width/2;
    pier(w,u-.124,u+.124,y,top,-.05,.21,quartz,trim);
  }
  if(spine)pier(w,l*.467,l*.533,y,top,.1,.223,iron,bronze);
  surface(0,l,y-.169,y+.214,.578,white);
  cap(0,l,y+.214,-.086,.578,stone);
  cap(0,l,y-.169,.578,-.016,bronze);
  k.detail(()=>{
    const at=t=>(inset+t*width)/l;
    mullions(w,at(0),at(.298),6,y,top,.148);
    mullions(w,at(.333),at(.667),6,y,top,.148);
    mullions(w,at(.702),at(1),6,y,top,.148);
  });
}

export function flats(k,w,y,roof,section){
  const {length:l,surface,cap,end,extrusion:rib}=w;
  const {levels,attic,rows}=storeys(k.site);
  const top=roof-.57,n=levels-attic,body=top-attic*(top-y)/levels;
  if(l<9){
    // The narrow folds at the three tips are pale cladding with small
    // panel joints. Their outer edges cast a long vertical shadow.
    const pieces=Math.ceil((top-y)/8.35);
    for(let i=0;i<pieces;i++)
      surface(0,l,y+(top-y)*i/pieces,y+(top-y)*(i+1)/pieces,0,k.uv('stone',0,min(1,l/11.5)));
    surface(0,.144,y,top,.057,trim);
    surface(0,l,top,roof,0,quartz);
    return;
  }
  const side=!attic&&abs(w.dx)>.91;
  const spine=k.site.wing==='b'&&section===0;
  const name=side||spine?'side':'flat';
  const reverse=section%2===0;
  // The square blocks have paired stair glazing on the short axis. Four
  // pale outside bays on the other faces frame the inset grille columns.
  const sectionEdges=side?[0,.269,.411,.589,.731,1]:[0,.03,.197,.374,.626,.803,.97,1];
  const depths=side?[.284,.09,.018,.09,.284]:[.049,.338,.16,spine?.032:.206,.16,.338,.049];
  for(let i=0;i<depths.length;i++){
    const a=sectionEdges[i],b=sectionEdges[i+1],d=depths[i];
    // Reuse groups of full-height bays to keep enough pixels in a
    // single window for the opening light and the lower guard.
    for(let j=0;j<n;j+=9){
      const last=min(j+9,n),start=round(6*(1-last/n))+(i*5+section)%3;
      const pane=k.uv(name,reverse?1-a:a,reverse?1-b:b,(start+last-j)/rows,start/rows);
      surface(a*l,b*l,y+(body-y)*j/n,y+(body-y)*last/n,d,pane);
    }
    end(a*l,y,body,i?depths[i-1]:0,d,stone);
    if(i===depths.length-1)end(b*l,y,body,d,0,stone);
    cap(a*l,b*l,y,d,0,trim);
  }
  if(side){
    for(const t of [.269,.411,.589,.731]){
      const x=t*l;
      pier(w,x-.145,x+.145,y,body,.067,.362,quartz,trim);
    }
    k.detail(()=>{
      mullions(w,.269,.411,4,y,body,.132);
      mullions(w,.589,.731,4,y,body,.132);
      // Reinforce the lower casements seen beside the paired vertical
      // lights. The same division is painted into the levels above.
      const pitch=(body-y)/n;
      for(const left of [.177,.758])for(let j=0;j<5;j++){
        const a=l*left,b=a+.065*l,x=(a+b)/2,h=y+j*pitch;
        surface(x-.041,x+.041,h+.21*pitch,h+.75*pitch,.325,white);
        surface(a,b,h+.332*pitch,h+.357*pitch,.34,quartz);
        cap(a,b,h+.21*pitch,.283,.368,trim);
      }
    });
  }else{
    for(const t of [.03,.197,.374,.626,.803,.97]){
      const x=t*l;
      pier(w,x-.099,x+.099,y,body,0,.39,quartz,trim);
    }
    k.detail(()=>{
      mullions(w,.03,.197,4,y,body,.357);
      if(!spine)mullions(w,.374,.626,6,y,body,.228);
      mullions(w,.803,.97,4,y,body,.357);
    });
  }
  for(let i=1;i<n;i++){
    const h=y+(body-y)*i/n;
    if(side){
      k.detail(()=>surface(l*.269,l*.731,h-.11,h+.072,.207,steel));
      continue;
    }
    // Deep projecting glass at both ends has narrow individual ledges.
    // The middle bays keep a continuous pale stone sill instead.
    k.detail(()=>{
      surface(l*.197,l*.803,h-.188,h+.201,.266,quartz);
      cap(l*.197,l*.803,h+.201,.024,.266,white);
      for(const t of [.03,.803]){
        const a=l*t,b=l*(t+.167);
        surface(a,b,h-.119,h+.084,.535,white);
        cap(a,b,h+.084,.318,.535,trim);
        cap(a,b,h-.119,.535,.318,iron);
      }
    });
  }
  if(attic)gallery(k,w,body,roof,spine);
  rib(-.07,l+.07,top,roof+.068,-.17,.433,quartz,white,trim);
  surface(0,l,top+.21,top+.338,.457,trim);
  k.detail(()=>{
    const count=round(l/2.92);
    for(let i=0;i<count;i++){
      const x=(i+.5)*l/count;
      surface(x-.147,x+.147,top-.13,top+.23,.489,white);
    }
  });
}

export function arcade(k,w,y,roof){
  const {length:l,extrusion:rib,surface,cap}=w;
  const broad=l>28,{rows,levels}=storeys(k.site);
  const offset=w.dx>0?0:1;
  surface(0,l,y,roof,0,k.uv(broad?'flat':'side',0,1,(levels+offset)/rows,offset/rows));
  for(const t of broad?[.01,.362,.638,.99]:[.03,.97]){
    const x=l*t;
    pier(w,x-.173,x+.173,y,roof,-.017,.207,quartz,trim);
  }
  k.detail(()=>{
    for(let i=1;i<levels;i++){
      const h=y+(roof-y)*i/levels;
      const a=broad?.39*l:l;
      const band=(x,u)=>{
        surface(x,u,h-.148,h+.131,.17,trim);
        cap(x,u,h+.131,-.018,.17,white);
        cap(x,u,h-.148,.17,-.018,bronze);
      };
      band(0,a);
      if(broad){
        band(l-a,l);
        if((i+offset)%2)surface(a,l-a,h-.149,h+.15,.065,stone);
      }
    }
    if(broad)mullions(w,.392,.608,6,y,roof,.041);
  });
  rib(-.08,l+.08,roof-.56,roof,-.15,.36,stone,white,trim);
}

// The long low wing on the street has a row of individual windows
// below a projecting stone cornice, with small square blocks at the eave.
export function shopWing(k,w,y,h){
  const {length:l,surface,extrusion:rib,p}=w;
  const count=round(l/3.48);
  for(let i=0;i<count;i++){
    const a=i*l/count,b=(i+1)*l/count;
    const col=i%4;
    surface(a,b,y,h,0,k.uv('podium',col/4,(col+1)/4));
    pier(w,max(0,a-.348),a+.348,y,h-.18,-.04,.24,quartz,stone);
    k.detail(()=>{
      const u=(a+b)/2;
      surface(u-.052,u+.052,y+.27,h-.77,.059,white);
      surface(a,b,y+1.52,y+1.61,.08,white);
      for(const x of [a+(b-a)*.25,b-(b-a)*.25]){
        surface(x-.18,x+.18,h-.376,h-.079,.47,white);
        w.cap(x-.18,x+.18,h-.376,.47,.411,bronze);
      }
      if(!i)return;
      // Tapered metal brackets sit between the upper windows, just
      // below the two rows of stone trim seen on the lower street wing.
      k.face([p(a-.118,h-1.31,.26),p(a-.56,h-.53,.442),
        p(a+.56,h-.53,.442),p(a+.118,h-1.31,.26)],iron);
    });
  }
  pier(w,l-.348,l,y,h-.18,-.04,.24,quartz,stone);
  rib(0,l,h-.57,h,-.09,.434,quartz,white,stone);
  surface(0,l,h-.51,h-.428,.451,bronze);
  surface(0,l,h,h+.73,.057,stone);
  surface(0,l,h+.57,h+.69,.077,trim);
}

// Leave the shared lobby, canopy and door approach entirely exposed.
// Beside them use the local slope at each pier rather than one level
// from the middle of the parcel.
export function plinth(k){
  const {base,door,ry,x,z,ground,wing}=k.site;
  const c=Math.cos(ry),s=Math.sin(ry),y0=ground(x,z),shop=wing==='shops';
  const grade=([u,,v])=>ground(x+c*u+s*v,z+c*v-s*u)-y0;
  for(const [index,w] of k.sides(k.outline).entries()){
    const {length:l,surface,cap,p}=w;
    const spans=index===door?[[0,l/2-6.55],[l/2+6.55,l]]:[[0,l]];
    for(const [a,b] of spans){
      if(b-a<.2)continue;
      const n=max(1,round((b-a)/(shop?3.56:6.14)));
      for(let i=0;i<n;i++){
        const t=a+(b-a)*i/n,u=a+(b-a)*(i+1)/n;
        const left=grade(p(t,0,.14))-.47,right=grade(p(u,0,.14))-.47;
        const low=min(left,right),width=u-t;
        if(width<2.53){
          surface(t,u,low,base,.104,k.uv('stone',0,min(1,width/6)));
          continue;
        }
        const sill=base-(shop?3.76:4.04),col=(i+index)%4;
        surface(t,u,sill,base,.118,k.uv('podium',col/4,(col+1)/4));
        surface(t,u,sill-.5,sill+.24,.32,quartz);
        cap(t,u,sill-.5,.32,.03,trim);
        const r=t+min(.79,width*.18);
        surface(t,r,low,base,.415,quartz);
        k.detail(()=>{
          w.end(t,low,base,.03,.415,stone);
          w.end(r,low,base,.415,.03,stone);
        });
        surface(r,u,sill+1.02,sill+1.107,.143,white);
        if(shop){
          surface(r,u,low,sill-.5,.112,k.uv('display',col/4,(col+1)/4));
        }else{
          surface(r,u,low,sill-.5,.112,k.uv('podium',col/4,(col+1)/4,.953,.34));
          surface(r,u,sill-.74,sill-.5,.134,iron);
        }
        k.detail(()=>{
          for(let level=sill-1.21;level>left;level-=.777)
            surface(t,r,level,level+.047,.439,trim);
          for(const v of [.25,.5,.75]){
            const q=r+v*(u-r);
            surface(q-.058,q+.058,sill+.234,base-.32,.149,white);
          }
        });
      }
      surface(a,b,base-.36,base,.253,stone);
    }
  }
}
