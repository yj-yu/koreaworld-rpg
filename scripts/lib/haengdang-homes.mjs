// The long east elevation folds once at the middle of the living rooms.
// A narrow silver wing to the northwest stands behind the service slot.
// The facade returns follow the surveyed corners. Only the outer skin
// bends, leaving the deck, roof edges and original collision ring intact.
const ivory=0xe2e0d6,silver=0x97a5a1,graphite=0x4a6267;
const wall=0xcbcabc,shadow=0x405057;
const {ceil,min,max}=Math;
const corners=new Set([2,4,8,10,11,14,18]);
const service=new Set([0,1,2,3,4,5,17,18]);

// Window spans on each strip, expressed as fractions of its measured
// length. Indices 0..7 have four panes, 8..11 have two, 12..15 have
// guard rails, 16..18 are narrow lights and 19 marks louvred vents.
const bays={
  0:[[.066,.205,17],[.237,.474,4],[.53,.675,14],[.72,.786,19],[.825,.944,10]],
  1:[[.054,.121,19],[.176,.314,16],[.377,.648,6],[.722,.85,13],[.877,.938,19]],
  3:[[.119,.429,20],[.484,.83,20]],
  5:[[.24,.71,10]],
  6:[[.049,.951,20]],
  7:[[.057,.168,19],[.33,.548,16],[.721,.89,18]],
  9:[[.12,.304,8],[.34,.507,11],[.635,.721,18],[.831,.918,17]],
  12:[[.071,.319,0],[.367,.513,14],[.547,.61,19],[.65,.749,18],[.778,.938,10]],
  13:[[.044,.233,5],[.307,.409,12],[.535,.59,19],[.61,.716,13],[.771,.954,7]],
  15:[[.055,.28,3],[.358,.484,12],[.52,.597,19],[.689,.814,10],[.886,.953,16]],
  16:[[.25,.72,19]],
  17:[[.096,.38,9],[.42,.895,1]],
};

function curved(k,w,i){
  if(!corners.has(i))return [w];
  // Each short chamfer becomes four chords. The two halves of the
  // northeast corner each turn through only half a quadrant.
  const R=w.length*(i===10||i===11?.052:.104);
  const points=Array.from({length:5},(_,j)=>{
    const t=j/4;
    const [x,,z]=w.p(t*w.length,0,4*t*(1-t)*R);
    return [x,z];
  });
  return points.slice(1).map((p,j)=>k.strip(points[j],p));
}

// The darker band across the base rises gently at the centre of the
// long front. Carry panel joints across the curve without stretching.
function riseAt(side,t){
  const u=side===12?t*.427:side===13?.427+t*.573:0;
  return 4*u*(1-u);
}
function stone(k,w,side,y,h,a,b){
  if(b<=a)return;
  const {p,length:l}=w;
  const gray=service.has(side)||side===6;
  const step=(h-y)/(k.site.floors-4);
  const range=t=>{
    if(gray)return [y,h];
    const rise=riseAt(side,t/l);
    return [y,y+step*(2.09+rise*1.58),y+step*(5.09+rise*1.68),h];
  };
  function plate(a,b){
    const m=range(a),n=range(b);
    for(let j=1;j<m.length;j++){
      const A=m[j-1],B=m[j],C=n[j],D=n[j-1];
      const band=side===6||side===3||side===4||side===5?1:gray||j===2?2:0;
      const at=(x,Y,t)=>k.uv('stone',(band+.024+x)/3,1,(h-t)/(h-y),(h-Y)/(h-y));
      const [bl,tl]=at(0,B,A),[br,tr]=at(min(.95,(b-a)/2.17),C,D);
      k.face([p(a,A),p(a,B),p(b,C),p(b,D)],[bl,tl,tr,br]);
    }
    if(side===12||side===13)k.detail(()=>{
      // In the east view a narrow shadow traces the lower edge of
      // the grey course. Stop the joint at every recessed window.
      k.face([p(a,m[1]-.03,.012),p(a,m[1]+.045,.012),
        p(b,n[1]+.045,.012),p(b,n[1]-.03,.012)],graphite);
    });
  }
  const n=ceil((b-a)/2.48);
  for(let j=0;j<n;j++)plate(a+(b-a)*j/n,a+(b-a)*(j+1)/n);
}

function elevation(k,w,side,y,h){
  const {length:l,surface,end}=w;
  const spans=bays[side]??[];
  let t=0;
  for(const [a,b,col] of spans){
    const L=l*a,R=l*b;
    stone(k,w,side,y,h,t,L);
    t=R;
    const index=col<8?(col+k.site.index)%8:
      col<16?(col&~3)+(col+k.site.index)%4:col;
    const depth=side===6?-.13:col===19?-.042:-.098;
    surface(L,R,y,h,depth,k.uv('flat',index/21,(index+1)/21));
    end(L,y,h,0,depth,shadow);
    end(R,y,h,depth,0,silver);
    w.cap(L,R,y+.012,depth,0,silver);
    w.cap(L,R,h-.014,0,depth,graphite);
    // Short spandrels between the lower windows continue the arc.
    const step=(h-y)/(k.site.floors-4);
    if((side===12||side===13)&&col!==19){
      const rise=riseAt(side,(a+b)/2);
      for(let row=3;row<=6;row++){
        if(row<2.09+rise*1.58||row>5.09+rise*1.68)continue;
        const top=y+step*row;
        k.detail(()=>{
          const a=top-.105*step,b=top+.105*step;
          surface(L,R,a,b,-.017,0x9caab1);
          w.cap(L,R,a,-.017,depth,shadow);
          w.cap(L,R,b,depth,-.017,silver);
        });
      }
    }
    // Selected large windows have a deeper metal centre return. Some
    // narrow utility windows sit behind small balcony guards.
    k.detail(()=>{
      if(col<12||col===20){
        const mid=(L+R)/2;
        surface(mid-.036,mid+.036,y,h,depth+.049,graphite);
        end(mid+.036,y,h,depth+.049,depth,shadow);
        end(mid-.036,y,h,depth,depth+.049,silver);
      }else if(col<16){
        // The first six guards are visible up close from the garden.
        for(let row=0;row<6;row++){
          const Y=y+(row+.417)*step;
          surface(L-.04,R+.04,Y,Y+.068,.089,silver);
          w.cap(L-.04,R+.04,Y+.068,depth,.089,ivory);
          if(row>=3)continue;
          for(let i=1;i<6;i++){
            const x=L+(R-L)*i/6;
            surface(x-.018,x+.018,y+step*(row+.081),Y,.062,silver);
          }
        }
      }
    });
  }
  stone(k,w,side,y,h,t,l);
  w.surface(0,l,y,y+.32,.016,service.has(side)?graphite:silver);
}

// The smaller grey wing has a taller, open steel crown. Leave a clear
// break across the recessed shaft instead of bridging both wings.
function lattice(k,w,side,y,corner){
  if(side===6||side===7||side===16)return;
  const high=service.has(side);
  const {length:l,cap,surface,end}=w;
  const base=y+.82,h=y+(high?5.28:2.92);
  const steel=0x84969c;
  const beam=(Y,t,c)=>{
    surface(0,l,Y,Y+t,.02,c);
    surface(l,0,Y,Y+t,-.139,graphite);
    cap(0,l,Y+t,-.139,.02,silver);
    cap(0,l,Y,.02,-.139,shadow);
  };
  beam(h-.17,.17,steel);
  surface(0,l,h-.32,h-.182,.026,k.uv('liner',0,min(1,l/11)));
  const n=high?4:2;
  for(let i=1;i<n;i++){
    const at=base+(h-base)*i/n;
    surface(0,l,at,at+.121,.017,k.uv('liner',0,min(1,l/13)));
    surface(l,0,at,at+.121,-.112,steel);
  }
  surface(0,l,base-.412,base-.184,.066,k.uv('liner',0,min(1,l/12)));
  surface(0,l,base+.117,base+.353,.014,k.uv('liner',0,min(1,l/12)));
  surface(l,0,base+.117,base+.353,-.052,steel);
  // The steel mesh turns the corners of both wings. Complete its
  // inside faces for a player looking out from the service core.
  function upright(a,b){
    surface(a,b,base,h,-.003,steel);
    surface(b,a,base,h,-.104,steel);
    k.detail(()=>{
      end(a,base,h,-.104,-.003,shadow);
      end(b,base,h,-.003,-.104,silver);
    });
  }
  if(corner){
    if(corner%2===1)upright(l-.077,l);
    if(side===8&&corner===1)upright(0,.072);
    return;
  }
  const count=max(2,ceil(l/.986));
  for(let j=0;j<=count;j++){
    const x=.057+j*(l-.114)/count;
    upright(x-.049,x+.049);
  }
  // Rolled flanges under the taller grille cast legible bands on
  // the narrow wing when looking up along the recessed shaft.
  if(high)k.detail(()=>{
    for(let j=1;j<n;j++){
      const y=base+(h-base)*j/n;
      cap(0,l,y,.017,-.112,shadow);
      cap(0,l,y+.121,-.112,.017,silver);
    }
  });
}

function envelope(k,w,y,h,side){
  const skin=curved(k,w,side);
  for(const span of skin)elevation(k,span,side,y,h);
  // Retain the entire original parapet collision and roof profile.
  k.edge(w,0,w.length,h,.84);
  for(const [i,span] of skin.entries())lattice(k,span,side,h,skin.length>1?i+1:0);
  if(skin.length>1){
    const edge=skin.map(s=>s.p(0,0));
    edge.push(skin.at(-1).p(skin.at(-1).length,0));
    // Return the parapet to the straight collision edge under the
    // grille. The original roof angle and landing stay unobstructed.
    for(const s of skin){
      const {length:l,surface}=s;
      surface(0,l,h,h+.824,0,graphite);
    }
    k.roof(edge.map(([x,,z])=>[x,z]),h+.824,silver);
  }
  if(side===9||side===15)k.nameplate(w,w.length/2,h+1,.24,.98,k.site.sign);
}

// Twin cooling fans fit the same housings and occupied volumes as
// the service plan. The rotor blades share one thin top surface.
function unit(k,x,z,w,d,y,height){
  const box=k.rect(x-w/2,x+w/2,z-d/2,z+d/2),top=y+height;
  k.block(x-w/2,x+w/2,z-d/2,z+d/2,y,top,0x6a808b,0xb4bdbb);
  for(const s of k.sides(box)){
    s.surface(.137,s.length-.137,y+.36,top-.15,.025,k.uv('vent'));
  }
  const r=min(w*.208,d*.37);
  for(const cx of [x-w*.242,x+w*.242]){
    const rim=k.circle(cx,z,r,12),hub=k.circle(cx,z,r*.27,6);
    k.roof(rim,top+.012,0x213143);
    k.roof(hub,top+.055,silver);
    k.detail(()=>{
      for(let j=0;j<6;j++){
        const at=([a,b],v)=>[a,top+v,b];
        k.face([at(hub[j],.034),at(hub[(j+1)%6],.034),
          at(rim[2*j+1],.034),at(rim[2*j],.034)],0x677b80);
      }
    });
  }
}

function roof(k,y){
  const {landing:[x,z],h}=k.site;
  // There is no H on these roofs. Land on the flat service core.
  const top=[x-5.26,x+5.26,z-5.2,z+5.2];
  k.shed(top,y,h-.24);
  // Meet the inside of the 24 cm perimeter cap without doubling
  // its upward-facing triangles, especially at the lift stop.
  const inner=k.rect(x-5.02,x+5.02,z-4.96,z+4.96);
  k.face(inner.reverse().map(([u,v])=>[u,h,v]),k.uv('coping'));
  k.volume(k.rect(...top),h-.24,h,0);
  k.proxy(top,y,h,wall,0);
  for(const s of k.sides(k.rect(...top))){
    k.edge(s,0,s.length,h-.57,.57);
    k.detail(()=>{
      for(const t of [.18,.5,.82]){
        const u=s.length*t;
        s.surface(u-.045,u+.045,y+.54,h-.76,.096,silver);
        s.end(u-.045,y+.54,h-.76,.033,.096,graphite);
        s.end(u+.045,y+.54,h-.76,.096,.033,graphite);
      }
    });
  }
  k.shed([x-.17,x+5.61,z-14.48,z-6.16],y,y+3.45);
  k.shed([x-12.52,x-6.26,z-10.72,z-6.72],y,y+2.01);
  for(let j=0;j<3;j++){
    const u=x-9.04,v=z-3.67+j*3.97;
    unit(k,u,v,4.23,2.89,y,1.61);
    k.volume(k.rect(u-2.12,u+2.12,v-1.45,v+1.45),y,y+1.67);
  }
  for(let j=0;j<4;j++){
    const u=x-6.52+j*3.38,v=z+7.32;
    unit(k,u,v,2.87,2.41,y,1.38);
    k.volume(k.rect(u-1.44,u+1.44,v-1.21,v+1.21),y,y+1.44);
  }
}

export function apartments(k,deck){
  const top=k.site.h-5.44;
  const faces=k.tier(k.outline,deck,top,0x799086);
  for(const [i,w] of faces.entries()){
    envelope(k,w,deck,top,i);
  }
  const [x,z]=k.site.landing;
  k.proxy([x-11.11,x+8.28,z-9.01,z+12.37],-7,top,ivory);
  k.proxy([x-11.11,x-5.76,z-10.83,z-9.01],-7,top,ivory);
  k.proxy([x-1.96,x+9.09,z-14.12,z-9.01],-7,top,wall);
  roof(k,top);
}
