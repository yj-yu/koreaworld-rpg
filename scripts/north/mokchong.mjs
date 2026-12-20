// The surviving ritual compound in Unhak 2-dong. The approach is on the
// axis of OSM way 253147331. Spans are estimates from the NRICH photographs
// and the oblique view published in 2020. No destroyed wing is reconstructed.
import { PI, TAU, cos, sin, tint, mix, TEX } from './model-kit.mjs';

const pair=[-1,1], halfPi=PI/2;
const each=(n,f)=>{for(let i=0;i<n;i++)f(i);};
const list=(n,f)=>Array.from({length:n},(_,i)=>f(i));
const seeded=n=>()=>((n=Math.imul(1664525,n)+1013904223>>>0)/4294967296);
const white=0xffffff, wood=0x9d472d, red=0x863623, dark=0x4a261c, brown=0x66321f;
const green=0x366656, mint=0x9cb897, ash=0xafa697, stone=0xd9cdb7, lime=0xeae2cd;
const shadow=0x31231d, tile=0x58534b, ochre=0xc29565;

const uv=(x,y)=>[(x/256-.009)/.982,1-(y/256-.009)/.982];
const patch=(i,x,y,X,Y)=>[i,[uv(x,Y),uv(X,Y),uv(X,y),uv(x,y)]];
const timber=(...a)=>patch(TEX.screen,...a);
const masonry=(...a)=>patch(TEX.ryomyong,...a);
const relief=(...a)=>patch(TEX.rim,...a);
const beam=timber(4,4,252,45), roses=timber(5,55,251,82);
const grate=timber(5,93,48,216), faded=timber(55,92,108,217);
const loop=timber(115,92,142,217), limewash=timber(150,91,254,218);
const vents=timber(6,226,251,250), scallop=timber(6,226,40,250);
const tiles=masonry(4,5,177,133), slats=masonry(186,4,250,63);
const rock=masonry(185,75,252,138), rubble=masonry(4,139,169,206), grain=masonry(178,146,252,206);
const reverseRubble=masonry(169,139,4,206);
const brick=masonry(5,212,104,251), runBand=masonry(115,214,250,248);
const inscription=relief(4,4,84,251), worn=relief(92,4,132,66);
const lintel=relief(92,70,133,109), coping=relief(141,168,250,191);
const tablet=relief(140,5,252,89), soil=relief(140,97,252,163);
const boards=relief(141,198,251,252);
const up=([x,y,z],h)=>[x,y+h,z];
const texture=(m,a,b,c,d,color,art)=>m.face(a,b,c,d,color,art?.[0],art?.[1]);
function panel(m,x,z,w,b,t,c,art){
  texture(m,[x-w/2,b,z],[x+w/2,b,z],[x+w/2,t,z],[x-w/2,t,z],c,art);
}
function plane(x,z,w,d,y){
  return [[x-w/2,y,z+d/2],[x+w/2,y,z+d/2],[x+w/2,y,z-d/2],[x-w/2,y,z-d/2]];
}
function cap(m,x,z,w,d,y,c,art){
  texture(m,...plane(x,z,w,d,y),c,art);
}
function belt(m,a,b,color,art){
  each(a.length,i=>{
    const j=(i+1)%a.length;
    texture(m,a[i],a[j],b[j],b[i],color,art);
  });
}
function slab(m,x,z,w,d,b,t,c,art,top=c){
  const q=plane(x,z,w,d,t);
  belt(m,plane(x,z,w,d,b),q,c,art);
  if(top!=null)texture(m,...q,top,art);
}
function ends(m,w,d,f){
  for(const s of pair){
    m.frame(0,s*d/2,s>0?0:PI,()=>f(w,s>0?0:2));
    m.frame(s*w/2,0,-s*halfPi,()=>f(d,s>0?1:3));
  }
}
function ring(x,y,z,w,d,n=8,offset=0){
  return list(n,i=>[x+w*cos(TAU*i/n+offset),y,z+d*sin(TAU*i/n+offset)]);
}
function fan(m,a,p,color){
  each(a.length,i=>m.tri(p,a[i],a[(i+1)%a.length],color));
}
function mound(m,x,y,z,w,h,d,color,n=7,peak=.27){
  const q=ring(x,y,z,w,d,n);
  fan(m,q,[x+w*peak,y+h,z],color);
  fan(m,q,[x-w*.12,y-.67*h,z],tint(color,.89));
}
function section(m,x,z,r,b,t,c,n=8){
  belt(m,ring(x,b,z,r,r,n),ring(x,t,z,r*.915,r*.915,n),c);
}
function pillar(m,x,z,b,t,r,c=wood,scarf=false){
  slab(m,x,z,r*2.38,r*2.38,b,b+.22,0xc0b8a9,rock);
  section(m,x,z,r,b+.22,t,c,10);
  section(m,x,z,r+.013,t-.12,t-.06,dark);
  if(scarf)panel(m,x,z+r+.019,r*1.4,b+.25,t-.14,white,loop);
}
function disk(m,x,y,z,r,c,n=8){
  const p=list(n,i=>[x+cos(i*TAU/n)*r,y+sin(i*TAU/n)*r,z]);
  for(let j=2;j<n;j++)m.tri(p[0],p[j-1],p[j],c);
}
function stud(m,x,y,z,r){
  const q=[[x-r,y,z],[x,y+r,z],[x+r,y,z],[x,y-r,z]];
  fan(m,q,[x,y,z+.046],0x403530);
}

// One tiled pitch. Rolls stay perpendicular to the eaves at the rake and
// in the centre. UV seams follow the curves of the purlins.
function pitch(m,at,n,rises,color=0xbabbb9){
  each(n,i=>{
    const p=i/n,q=(i+1)/n;
    each(rises.length-1,j=>{
      const u=rises[j],v=rises[j+1];
      const art=masonry(4,5+128*u,177,5+128*v);
      texture(m,at(p,v),at(q,v),at(q,u),at(p,u),color,art);
    });
  });
}
function ridge(m,at,n,w,h,alongX=true,c=lime,open=false){
  const end=(p,o,b)=>[p[0]+(alongX?0:o),p[1]+b,p[2]+(alongX?o:0)];
  function shape(t){
    const p=at(t);
    return [end(p,-w,-.06),end(p,-w*.76,h),end(p,w*.76,h),end(p,w,-.06)];
  }
  let a=shape(0);
  if(!open)m.face(...a,c);
  for(let i=1;i<=n;i++){
    const b=shape(i/n);
    each(3,j=>m.face(a[j],a[j+1],b[j+1],b[j],j===1?tile:c));
    a=b;
  }
  m.face(...a,c);
}
function trim(m,edge,span,n,sign=1){
  // Thick fascia, painted rafter tails and separate projecting clay ends.
  each(n,i=>{
    const a=edge(i/n),b=edge((i+1)/n);
    texture(m,up(a,-.19),up(b,-.19),up(b,-.04),up(a,-.04),white,roses);
    m.face(up(a,-.04),up(b,-.04),b,a,0x342f2b);
  });
  const qty=6*n;
  each(qty+1,i=>{
    const [x,y,z]=edge(i/qty),rad=Math.min(.069,.22*span/qty);
    disk(m,x,y+.013,z+.035*sign,rad,tile,6);
    if(i>0&&i<qty&&i%2===0)disk(m,x,y+.013,z+.057*sign,rad*.54,ash,5);
  });
}
function rake(m,at,side){
  // Gable board is recessed behind the white-tipped edge tiles.
  each(5,i=>{
    const a=at(i/5),b=at((i+1)/5);
    m.face(a,b,up(b,-.2),up(a,-.2),brown);
  });
  ridge(m,at,5,.132,.19,false,lime,true);
  const a=at(1);
  const u=[a[0],a[1]+.176,a[2]+side*.076];
  m.beam(up(a,-.13),u,.156,lime,6);
  disk(m,u[0],u[1],u[2]+side*.087,.091,ash,8);
  disk(m,u[0],u[1],u[2]+side*.111,.065,lime,7);
}
const ease=t=>1-t-.32*t*(1-t);
const curl=t=>Math.pow(Math.abs(t),3);
function roof(m,w,d,y,h,opt={}){
  const n=opt.n||Math.max(2,Math.round(w/1.86)), aw=w/2,ad=d/2;
  const rise=opt.curl??.20;
  const slope=(s,u,t)=>[aw*u,y+h*ease(t)+rise*curl(u)*(.76+.24*t),s*t*(ad+.12*curl(u))];
  for(const s of pair){
    const at=(p,t)=>slope(s,p*2-1,t);
    const shade=opt.tile||0xb5b6b6;
    if(opt.cross && s===1){
      // The cut along the two valleys leaves a gap only for the projecting
      // bay of the shrine. It has its own ridge, hip, gable and timberwork.
      for(const sign of pair){
        const split=opt.cross/aw;
        const outer=(p,t)=>slope(1,sign*(split+(1-split)*p),t);
        pitch(m,outer,2,[0,.33,.69,1],shade);
        // The central wedge of the transverse roof survives behind each
        // diagonal valley. Keep its tile rows aligned with the two wings.
        const z=(p,t)=>slope(1,sign*split*p,t);
        each(4,j=>each(4-j,i=>{
          const a=(j+i)*.25,v=j*.25;
          const p=z(a,v),q=z(a+.25,v),b=z(a+.25,v+.25);
          const l=i%2===j%2?4:90,r=l+86;
          const A=uv(l,5+128*v),B=uv(r,5+128*v),C=uv(r,5+128*v+32);
          m.tri(p,q,b,shade,TEX.ryomyong,[A,B,C]);
          if(i)m.tri(p,b,z(a,v+.25),shade,TEX.ryomyong,[A,C,uv(l,5+128*v+32)]);
        }));
        const under=t=>up(outer(t,1),-.195);
        texture(m,under(0),under(1),up(outer(1,.59),-.23),up(outer(0,.59),-.23),white,slats);
        trim(m,p=>outer(p,1),aw-opt.cross,2);
      }
    }else{
      pitch(m,at,n,[0,.3,.65,1],shade);
      each(n,i=>{
        const p=i/n,q=(i+1)/n;
        texture(m,up(at(p,1),-.19),up(at(q,1),-.19),up(at(q,0),-.23),up(at(p,0),-.23),white,slats);
      });
      trim(m,u=>at(u,1),w,n,s);
    }
    const d0=opt.depth??ad-.823, w0=opt.wall||aw-.83;
    const top=slope(s,0,d0/ad)[1]-.025;
    m.frame(0,s*(d0-.075),s>0?0:PI,()=>{
      const count=Math.max(1,Math.round(w/1.8));
      each(count,i=>{
        const x=w0*(2*(i+.5)/count-1);
        panel(m,x,0,w0*2/count,y-(opt.close||.468),top,0xdde3cf,beam);
        panel(m,x,.039,w0*2/count,y-.28,y-.135,white,roses);
      });
      const qty=Math.round((w-.67)/.43);
      for(let i=0;i<=qty;i++){
        const u=2*i/qty-1;
        const [x,t,z]=slope(1,u*.94,1);
        if((opt.cross && s>0 && Math.abs(x)<opt.cross)||Math.abs(Math.abs(x)-w0)<.14)continue;
        const p=up(slope(1,u*.94,(d0-.2)/ad),-.22);
        p[2]-=d0-.075;
        const a=[x,t-.20,z-d0+.013];
        m.beam(p,a,.081,green);
        disk(m,x,t-.196,z-d0+.054,.053,0xe2d6aa,5);
      }
    });
    if(opt.rakes!==false)for(const q of pair)rake(m,t=>slope(s,q,t),s);
    // Peak of the timber tympanum at the wall, with return eaves.
    for(const q of pair){
      const off=opt.wall||aw-.83;
      const at=t=>slope(s,q*off/aw,t);
      each(4,i=>{
        const a=up(at(i/4),-.13),b=up(at((i+1)/4),-.13);
        texture(m,[a[0],y-.53,a[2]],[b[0],y-.53,b[2]],b,a,0xb85432,grain);
      });
      m.beam(up(at(0),-.23),up(at(.56),-.22),.104,brown);
      m.beam(up(at(.56),-.22),up(at(1),-.18),.11,brown);
    }
  }
  ridge(m,p=>slope(1,p*2-1,0),n,.154,opt.hip||.245);
}
// A projecting 丁-shaped antechamber with a gabled upper face and a
// separate little hip. The two tiled planes meet the older transverse
// pitch at the valley rather than running straight through one another.
function porchRoof(m){
  const aw=2.98, run=7.46;
  const join=q=>[aw*q,3.77+2.18*ease(q)+.23*curl(aw*q/5.78)*(.76+.24*q),q*(3.84+.12*curl(aw*q/5.78))];
  const rim=q=>[q*aw,4.16+1.96*ease(q)+.176*(1-q),run+.15*curl(q)];
  const edge=u=>[aw*u,3.99+.26*curl(u),8.35+.16*curl(u)];
  for(const s of pair){
    const slope=(u,q)=>{
      const a=join(q),b=rim(q);
      const [x,y,z]=mix(a,b,u);
      return [s*x,y-.074*sin(u*PI),z];
    };
    pitch(m,slope,4,[0,.29,.64,1],0xbabcbb);
    const valley=t=>slope(0,t);
    each(4,i=>m.beam(up(valley(i/4),.048),up(valley((i+1)/4),.048),.116,0x5b574f,5));
    each(4,i=>{
      const u=i/4,v=(i+1)/4;
      texture(m,up(slope(u,1),-.2),up(slope(v,1),-.2),up(slope(v,.38),-.26),up(slope(u,.38),-.26),white,slats);
      const a=slope(u,1),b=slope(v,1);
      texture(m,up(a,-.19),up(b,-.19),up(b,-.016),up(a,-.016),white,runBand);
    });
    const rakeAt=q=>slope(1,q*.63);
    ridge(m,rakeAt,4,.119,.24,true,lime,true);
    each(4,i=>{
      const a=rakeAt(i/4),b=rakeAt((i+1)/4);
      texture(m,[a[0],4.41,run-.152],[b[0],4.41,run-.152],up(b,-.08),up(a,-.08),0xac4829,grain);
    });
    const r=rakeAt(1);
    const side=slope(1,1);
    const p0=[s*2.89,r[1]+.08,r[2]];
    m.face(p0,[p0[0],p0[1]-.245,p0[2]],up(r,-.22),r,lime);
    m.face(side,r,p0,up(side,.14),0xa09b8e);
    ridge(m,u=>mix(r,p0,u),2,.121,.19);
    m.beam(up(r,-.14),[s*.08,6.025,run+.01],.118,dark);
    const a=[s*aw,4.45,run+.06],b=edge(s);
    ridge(m,u=>mix(a,b,u),2,.1,.16,false);
    for(let i=0;i<6;i++){
      const t=(i+.5)/6,h=mix(rakeAt(0),r,t);
      disk(m,h[0],h[1]-.27,run+.02,.063,brown,6);
    }
  }
  const lip=u=>[aw*u,4.51+.135*curl(u),run+.055*curl(u)];
  pitch(m,(p,t)=>mix(lip(2*p-1),edge(2*p-1),t),4,[0,.56,1]);
  trim(m,u=>edge(2*u-1),aw*2,4);
  each(4,i=>{
    const a=i/2-1,b=(i+1)/2-1;
    texture(m,up(edge(a),-.19),up(edge(b),-.19),[aw*b,3.56,6.5],[aw*a,3.56,6.5],white,slats);
  });
  ridge(m,u=>[0,5.95+.346*u-.074*sin(u*PI),run*u],5,.16,.21,false);
  m.beam([0,6.30,run],[0,6.57,run+.12],.17,0x6d685f,7);
}


// The approach descends towards the watercourse. The outside of the wall
// follows that grade while the packed-earth courtyard stays level.
const WALL=14.38, FRONT=24, BACK=-22.4, TOP=-3.50;
function deck(m,x,z,w,d,b,y,c,art=rock,side=c){
  m.tread(x,z,w,d,y);
  slab(m,x,z,w,d,b,y,side,art,c);
}
function paving(m,x,z,w,d,y,c,n,r,art=soil){
  each(n,i=>each(r,j=>{
    const X=x+w*((i+.5)/n-.5),Z=z+d*((j+.5)/r-.5);
    cap(m,X,Z,w/n,d/r,y,tint(c,.978+.022*cos(7.2*i-3.79*j)),art);
  }));
}
function court(m){
  m.tread(0,(TOP+FRONT)/2,WALL*2,FRONT-TOP,0);
  paving(m,0,(TOP+FRONT)/2,WALL*2,FRONT-TOP,0,0xdac9ad,7,8);
  m.tread(0,(BACK+TOP)/2,WALL*2,TOP-BACK,.30);
  paving(m,0,(BACK+TOP)/2,WALL*2,TOP-BACK,.30,0xd6c6a9,6,5);
  panel(m,0,TOP,WALL*2-.42,.15,.30,0xbca58c,rock);
  // One low tread along the whole change of courtyard level.
  deck(m,0,TOP+.20,WALL*2-.36,.40,-.03,.15,stone);
  const course=(x,z,w,b,t,num,dir=1)=>{
    each(num,i=>{
      const u=x+((i+.5)/num-.5)*w;
      panel(m,u,z,w/num,b,t,tint(stone,1+.035*cos(i*5)),rock);
      if(i)panel(m,u-w/(2*num),z+dir*.022,.024,b,t,0x827663);
    });
  };
  // Rear chamber and projecting front bay, with two different returns.
  const y=.60;
  deck(m,0,-10.86,11.0,7.36,.25,y,0xdfd2c1);
  m.tread(0,-5.03,5.86,4.30,y);
  cap(m,0,-5.03,5.86,4.30,y,stone,rock);
  for(const q of pair)m.frame(q*2.93,-5.03,-q*halfPi,()=>panel(m,0,0,4.3,.22,y,stone,rock));
  for(const s of pair)course(4.22*s,-7.14,2.54,.31,y,3);
  course(0,-2.84,5.91,.16,y,5);
  deck(m,0,-2.33,1.68,.36,-.02,.18,0xc5b7a1);
  deck(m,0,-2.69,1.68,.36,-.02,.38,0xe1d4bf);
  for(const s of pair){
    deck(m,s*4.15,-7.00,1.66,.43,.27,.46,stone);
    deck(m,s*5.66,-10.03,.39,2.14,.27,.46,stone);
  }
  deck(m,-8.61,-17.87,9.2,5.46,.21,.50,0xcbbda6);
}
function parapet(m,w,y,outer=false){
  const n=Math.round(w/2.8);
  const base=outer?-1.6:-.48;
  const ca=outer?0xfffdf9:0xe2dbcc;
  // Fieldstones and flush, pale mortar on the front. The side of the long
  // wall has a darker base hidden by the bank near the south end.
  slab(m,0,0,w,.42,base,y,0x89806d,undefined,null);
  for(const s of pair){
    const face=outer&&s===1;
    each(n,i=>{
      const x=w*((i+.5)/n-.5);
      const c=tint(face?0xffffff:ca,.978+.026*cos(4.2*i+s));
      const a=(i/n-.5)*w,b=((i+1)/n-.5)*w,z=s*.235;
      texture(m,[a,y-1.9,z],[b,y-1.9,z],[b,y,z],[a,y,z],c,i%3?rubble:reverseRubble);
      if(outer)panel(m,x,s*.23,w/n,-1.55,y-1.9,0xb59f87,rubble);
      if(!outer&&y<1.85)panel(m,x,s*.23,w/n,-1.52,y-1.9,0xae907b,rubble);
      panel(m,x,s*.269,w/n,y-.12,y,face?0xe4daca:0x9a8e78);
    });
  }
  slab(m,0,0,w+.05,.63,y-.01,y+.09,0x3b342c,undefined,null);
  for(const s of pair)each(n,i=>{
    const x=w*(i/n-.5),p=x+w/n;
    texture(m,[x,y+.076,.36*s],[p,y+.076,.36*s],[p,y+.232,0],[x,y+.232,0],0x99948d,tiles);
    const k=(x+p)/2;
    for(const a of [x,k])panel(m,a+w/(4*n),.366*s,w/(2*n),y-.045,y+.103,white,coping);
  });
  slab(m,0,0,w+.06,.122,y+.208,y+.265,0x49423c);
}
function walls(m){
  for(const s of pair){
    m.frame(s*WALL,(FRONT+BACK)/2,halfPi,()=>{
      const d=FRONT-BACK;
      m.frame((TOP-BACK)/2,0,0,()=>parapet(m,FRONT-TOP,1.82));
      m.frame(-(FRONT-TOP)/2,0,0,()=>parapet(m,d-(FRONT-TOP),2.14));
    });
    m.rect(s*WALL,(FRONT+BACK)/2,.52,FRONT-BACK,2.37);
    const w=WALL-3.47;
    m.frame(s*(WALL-w/2),FRONT,0,()=>parapet(m,w,1.79,true));
    m.rect(s*(WALL-w/2),FRONT,w,.56,2.05);
  }
  m.frame(0,BACK,0,()=>parapet(m,2*WALL-.4,2.11));
  m.rect(0,BACK,2*WALL,.52,2.38);
}
function steps(m){
  // Two open leaves in the side bay leave the central ceremonial doors shut.
  deck(m,0,24.30,8.46,4.92,-1.66,.10,0xd8c7a9);
  deck(m,2.31,24,2.03,.32,.07,.26,0xc6b699);
  const n=7,d=.4;
  for(let i=0;i<n;i++){
    const z=26.76+(i+.5)*d,t=-.08-i*.18;
    m.tread(0,z,4.28,d,t);
    panel(m,0,z+d/2,4.28,t-.185,t,stone,rock);
    cap(m,0,z,4.28,d,t,0xe6dbc9,rock);
    for(const q of [1,2,3]){
      const x=4.24*((q+(i%2-.5)*.39)/4-.5);
      panel(m,x,z+d*.5+.023,.024,t-.18,t,0x817869);
      cap(m,x,z,.022,d-.02,t+.014,0xa39484);
    }
  }
  for(const s of pair){
    const x=2.30*s;
    const a=[x,.18,26.55],b=[x,-1.16,29.63];
    m.beam(a,b,.224,0xd9ccb6);
    slab(m,x,26.663,.268,.28,.079,.315,0xd4c7af,rock);
    for(const t of [.29,.71]){
      const p=mix(a,b,t);
      m.beam(p,mix(a,b,t+.011),.246,0xa39882);
    }
    // There is no ramp on the sloping grass either side of the flight.
    m.rect(x,28.04,.20,3.05,.29);
    const side=2.45*s;
    m.turf(()=>{
      m.face([side,-1.31,29.37],[(WALL+.09)*s,-1.31,28.31],
        [(WALL+.09)*s,-.1,24.21],[side,-.07,26.29],0x87915e);
      m.tri([side,-.07,26.29],[(WALL+.09)*s,-.10,24.21],[side,-.07,24.21],0x788450);
    });
    m.face([side,-1.52,24.16],[side,-1.51,29.37],[side,-1.31,29.37],[side,-.07,26.29],0x877055);
    m.face([s*(WALL+.08),-1.63,24.16],[s*(WALL+.08),-1.60,28.31],
      [s*(WALL+.08),-1.31,28.31],[s*(WALL+.08),-.10,24.21],0x907d61);
    slab(m,s*8.51,28.91,12.15,.19,-1.6,-1.20,0x94856d,rock);
    m.rect(s*9.32,26.4,10.28,4.34,.52);
    m.rect(s*3.3,27.84,1.76,2.10,.40);
  }
  // Small interpretive tablet and stone bollard to the right of the stairs.
  const x=4.55,z=29.53;
  slab(m,x,z,1.68,.59,-1.52,-1.15,0xbdb7aa,rock);
  slab(m,x,z,1.42,.22,-1.15,.08,0xdfddd1,rock);
  panel(m,x,z+.143,1.40,-1.13,.061,white,tablet);
  slab(m,3.29,z,.20,.25,-1.48,-.66,0xe2dec8,rock);
  m.rect(x,z,1.67,.63,.08);m.rect(3.29,z,.23,.26,-.65);
}


// Bracket heads and separate projecting blocks. The porch has the deepest
// bracket set, the auxiliary hall has a single, quieter row of beam ends.
function brackets(m,x,z,y,size,deep){
  const s=size;
  const block=(w,d,k,b,h,c,art)=>{
    const X=w*s,Z=d*s,B=y+b*s;
    slab(m,x,z+k*s,X,Z,B,B+h*s,c);
    panel(m,x,z+(k+d*.5)*s+.024,X*.98,B,B+h*s,white,art);
  };
  block(.383,.59,.073,0,.16,mint,runBand);
  block(.698,.906,.234,.16,.14,green,roses);
  if(deep){
    block(.54,1.22,.33,.30,.19,0x648268,beam);
    for(const s1 of pair){
      const p=[x+s*.20*s1,y+s*.28,z+s*.63];
      m.beam(p,[x+s*.39*s1,y+s*.46,z+s*.78],s*.086,ochre);
    }
  }
  for(const s1 of pair){
    const X=x+s*s1*.22,Z=z+s*.44;
    m.beam([x,y+.06*s,z+.16*s],[X,y+.31*s,Z],s*.11,brown);
  }
}
function fascia(m,w,y,h,n,rich){
  const d=w/n;
  slab(m,0,0,w,.235,y,y+h,green);
  each(n,i=>{
    const x=(i+.5)*d-w/2;
    panel(m,x,.153,d,y+.014,y+h,white,beam);
    if(rich)panel(m,x,.174,d,y+h-.088,y+h+.086,white,roses);
  });
}
function hinge(m,x,z,y,r){
  const c=0x34271e;
  m.box(x,z,r*1.68,.046,y-.074,y+.072,c);
  disk(m,x,y,z+.052,.042,0x2a241f,6);
  disk(m,x,y,z+.076,.028,0xb29764,5);
  const point=i=>[x+r*.76*cos(i*PI/4),y-r+r*.83*sin(i*PI/4),z+.074];
  each(8,i=>m.beam(point(i),point(i+1),.033,c));
}
function gatePlank(m,w,b,t,dir){
  const x=dir*w/2;
  slab(m,x,0,w,.13,b,t,brown);
  for(const s of pair){
    panel(m,x,.088*s,w,b,t,s>0?white:0xd5b8aa,boards);
    if(s<0){
      for(const h of [b+.22,t-.22])m.box(x,-.153,w-.06,.065,h-.048,h+.05,wood);
    }
  }
  for(const y of [b+.222,t-.227])for(let i=0;i<6;i++)stud(m,dir*w*(i+.5)/6,y,.105,.062);
  hinge(m,dir*(w-.119),.143,(b+t)/2+.06,.079);
}
function entrance(m){
  steps(m);
  m.frame(0,FRONT,0,()=>{
    const span=3.47;
    const centres=[-3.47,-1.25,1.25,3.47];
    for(const x of centres){
      for(const s of pair)pillar(m,x,s*1.06,.10,Math.abs(x)>2?2.65:3.17,.163);
      m.rect(x,0,.34,2.37,3.00);
    }
    for(const s of pair){
      m.frame(s*span,0,-s*halfPi,()=>{
        slab(m,0,0,1.864,.151,.18,2.74,wood);
        for(const k of pair){
          panel(m,0,.11*k,1.86,.36,1.28,white,limewash);
          panel(m,0,.11*k,1.86,1.34,2.53,white,limewash);
        }
      });
    }
    for(const [x,w,h,open]of [[0,2.50,2.94,false],[-2.36,2.22,2.56,false],[2.36,2.22,2.56,true]]){
      const top=h-.27;
      const b=open?.26:.29;
      if(!open){
        slab(m,x,0,w,.37,.10,b,red);
        m.rect(x,0,w,.34,h);
      }
      const dx=w/2-.13;
      for(const s of pair){
        m.frame(x+s*dx,0,open?s*1.48:0,()=>gatePlank(m,dx-.02,b,top,-s));
        if(open)m.rect(x+s*(dx-.04),-.45,.15,.96,top);
      }
      if(!x){
        each(12,i=>slab(m,(i-5.5)*.175,0,.039,.06,top,h,red));
        m.box(0,0,2.29,.085,top+.094,top+.13,brown);
      }else{
        slab(m,x,0,w-.25,.16,top,h,red);
        panel(m,x,.119,w-.32,top+.02,h-.02,white,vents);
      }
      for(const s of pair){
        m.frame(x,s*1.06,s===1?0:PI,()=>{
          fascia(m,w-.148,h,.293,1,false);
          for(const col of pair)brackets(m,col*(w*.5-.233),.03,h,.721,false);
          panel(m,0,.198,w*.623,h+.023,h+.274,white,lintel);
        });
      }
      slab(m,x,-.016,w-.231,.103,h-.04,h+.30,brown);
      m.frame(x,0,0,()=>{
        const central=x===0;
        const width=central?3.45:3.10;
        roof(m,width,3.47,h+.471,central?.59:.52,{wall:w*.5-.047,curl:.075,n:2,hip:.15});
      });
    }
  });
}
function bay(m,x,z,w,b,h,leaves=4,washed=false){
  const n=leaves;
  const d=(w-.16)/n;
  slab(m,x,z,w-.081,.085,b,b+h+.354,dark);
  each(n,i=>{
    const X=x+d*(i+.5-n/2);
    panel(m,X,z+.102,d-.02,b+.05,b+h,white,washed?faded:grate);
    if(i===0||i===n-1)slab(m,x+(w*.5-.092)*(i?-1:1),z+.169,.064,.066,b,b+h,0x7a432f);
  });
  panel(m,x,z+.085,w-.13,b+h+.046,b+h+.30,0xe5ece0,vents);
  slab(m,x,z+.137,w-.17,.072,b-.022,b+.031,red);
}
function hall(m){
  m.frame(0,-10.84,0,()=>{
    const z=2.56,r=4.62,y=3.77;
    const b=.6,t=.77;
    slab(m,0,0,9.37,5.17,b,t,0x7a4c35,grain);
    m.rect(0,0,9.54,5.35,4.7);
    // Front has sliding paper doors behind the projecting porch. Leave
    // the porch accessible but keep the shrine proper out of the route.
    for(const s of pair){
      bay(m,s*3.08,z,3.08,t,1.86);
      m.frame(0,-z,PI,()=>bay(m,s*3.08,0,3.08,t,1.86,4,true));
      m.frame(s*r,0,-s*halfPi,()=>{
        for(const q of pair)bay(m,q*z/2,0,z,t,1.8,3,true);
        pillar(m,0,0,b,3.36,.161);
        fascia(m,z*2+.15,2.98,.383,2,false);
        brackets(m,0,0,3.14,.83,false);
      });
    }
    bay(m,0,z,3.08,t,1.86,4,true);
    panel(m,0,z+.218,2.97,.796,3.04,0x302d29,faded);
    m.frame(0,-z,PI,()=>bay(m,0,0,3.08,t,1.86,4,true));
    for(const s of pair){
      m.frame(0,s*z,s>0?0:PI,()=>{
        fascia(m,9.54,3.02,.388,3,true);
        for(const x of [-4.62,-1.54,1.54,4.62]){
          pillar(m,x,0,b,3.22,.17,wood,Math.abs(x)>4.5);
          brackets(m,x,0,3.035,1,true);
        }
      });
    }
    cap(m,0,0,9.11,5.02,3.30,0x345445);
    roof(m,11.56,7.68,y,2.18,{wall:4.67,n:6,cross:2.98,curl:.23,depth:2.53});
    // Grain and gaps between the planks are visible from the open bay.
    m.tread(0,4.7,3.13,4.44,.78);
    slab(m,0,4.76,3.20,4.26,.60,.76,0x663822);
    each(12,i=>cap(m,(i-5.5)*.26,4.72,.249,4.3,.78,tint(0xa0633e,.91+.096*cos(13*i)),grain));
    for(const s of pair){
      m.frame(1.54*s,4.70,-s*halfPi,()=>{
        for(const p of pair){
          bay(m,p*1.04,0,2.07,.82,1.98,3);
          panel(m,p*1.04,-.11,2.0,.845,2.8,0x98a294,faded);
        }
        fascia(m,3.738,3.15,.39,2,true);
        pillar(m,0,0,b,3.31,.123);
        for(const q of [-1.425,0,1.425])brackets(m,q,0,3.268,1.044,true);
        m.rect(0,0,4.27,.26,3.23);
      });
      const x=1.54*s;
      pillar(m,x,6.84,b,3.36,.172);
      slab(m,x,7.12,.16,.85,3.671,3.873,green);
      m.rect(x,6.84,.35,.34,3.4);
      // The front leaves on both sides expose the central opening.
      const u=1.005*s;
      slab(m,u,6.846,.76,.18,.78,2.80,brown);
      for(const t of pair)panel(m,u,6.96-(t<0?.23:0),.709,.82,2.765,t>0?white:0x9d9989,faded);
      m.rect(u,6.84,.76,.22,2.84);
      brackets(m,x,6.84,3.298,1.026,true);
      m.beam([x*.7,3.35,6.71],[x*1.57,3.795,7.85],.168,green);
      m.beam([x,3.42,2.94],[x,3.42,6.64],.132,brown);
    }
    panel(m,0,6.92,2.78,2.824,3.057,white,vents);
    slab(m,0,6.84,2.86,.114,2.806,3.12,brown);
    m.frame(0,6.84,0,()=>fascia(m,3.42,3.085,.389,1,true));
    panel(m,0,6.581,2.809,3.399,4.1,0xdfebcf,beam);
    for(let i=0;i<6;i++)brackets(m,-1.57+i*.628,7.008,3.421,.782,false);
    for(let i=0;i<5;i++){
      const z=3.03+.82*i;
      cap(m,0,z,3.08,.82,3.50,0x426155,slats);
      slab(m,0,z+.35,2.53,.11,3.33,3.431,green);
      panel(m,0,z+.438,2.495,3.33,3.45,white,runBand);
    }
    porchRoof(m);
  });
}
function serviceHall(m){
  m.frame(-8.61,-17.87,0,()=>{
    const x=3.95,z=1.89;
    m.rect(0,0,8.11,4.00,3.03);
    slab(m,0,0,7.84,3.71,.50,.638,brown);
    for(const s of pair){
      m.frame(s*x,0,-s*halfPi,()=>{
        for(const q of pair)bay(m,.94*q,0,1.83,.64,1.68,3,true);
        pillar(m,0,0,.50,2.67,.125);
        fascia(m,3.74,2.57,.28,2,false);
      });
      m.frame(0,s*z,s>0?0:PI,()=>{
        for(const p of [-1,0,1])bay(m,p*2*x/3,0,2*x/3,.64,1.67,3,s<0);
        for(const p of [-1,-1/3,1/3,1]){
          pillar(m,p*x,0,.50,2.70,.157,wood,Math.abs(p)===1);
          brackets(m,p*x,.105,2.63,.694,false);
        }
        fascia(m,x*2+.18,2.57,.33,3,false);
      });
    }
    roof(m,9.52,5.54,3.16,1.32,{wall:x+.016,hip:.171,n:5,depth:z});
  });
}


// Four lobed feet, raised scutes over engraved borders, a curled tail and
// a short dragon head distinguish the stele pedestal from a smooth dome.
function turtle(m){
  const pale=0xd1c5af,grey=0xb1a693;
  const plate=(w,d,y)=>[
    [-w+.16,y,d],[w-.16,y,d],[w,y,d-.15],[w,y,-d+.15],
    [w-.16,y,-d],[-w+.16,y,-d],[-w,y,-d+.15],[-w,y,d-.15]
  ];
  const a=plate(1.23,1.72,.27),b=plate(1.214,1.70,.39),c=plate(1.095,1.54,.51);
  belt(m,a,b,0xbcae97,rock);belt(m,b,c,stone,rock);fan(m,c,[0,.51,0],ash);
  // The carapace rises in an arch over the neck and then narrows into
  // the surface supporting the slab. The loops along each flank cross
  // several concentric scutes rather than following their outlines.
  const lift=(a,h)=>a.map((p,i)=>up(p,h*Math.max(0,sin(i*TAU/a.length))**7));
  const foot=ring(0,.50,0,.971,1.255,16);
  const rim=lift(ring(0,.694,0,1.062,1.382,16),.32);
  const band=lift(ring(0,.79,0,1.086,1.394,16),.305);
  const shoulder=lift(ring(0,1.014,0,.938,1.227,16),.151);
  const upper=lift(ring(0,1.176,0,.774,.886,16),.039);
  const crown=ring(0,1.248,0,.626,.429,16);
  belt(m,foot,rim,grey);
  belt(m,rim,band,pale,rock);
  const scutes=(a,b,u,v)=>belt(m,a,b,0xe0d9ca,relief(91,116+136*u,133,116+136*v));
  scutes(band,shoulder,.55,1);scutes(shoulder,upper,.22,.55);scutes(upper,crown,0,.22);
  fan(m,crown,[0,1.25,0],pale);

  // Narrow projecting ridges follow the brow and cheeks. Thickness is
  // measured in a plane normal to the approximated centreline.
  const roll=(pts,w,c,n=5)=>{
    let ring0;
    for(let i=0;i<pts.length;i++){
      const [x,y,z,r=1]=pts[i],p=pts[Math.max(i-1,0)],q=pts[Math.min(i+1,pts.length-1)];
      const yaw=Math.atan2(q[2]-p[2],q[0]-p[0]);
      const alt=Math.atan2(q[1]-p[1],Math.hypot(q[0]-p[0],q[2]-p[2]));
      const ring1=list(n,j=>{
        const u=w*r*cos(j*TAU/n),v=w*r*sin(j*TAU/n);
        return [x-u*sin(yaw)-v*sin(alt)*cos(yaw),y+v*cos(alt),z+u*cos(yaw)-v*sin(alt)*sin(yaw)];
      });
      if(i)belt(m,ring0,ring1,c);
      ring0=ring1;
    }
  };
  function oval(x,y,z,w,h,d,c,n=7){
    const ring0=ring(x,y,z,w,d,n);
    const ring1=ring(x,y+h*.657,z,w*.78,d*.78,n);
    fan(m,ring0,[x,y-h,z],tint(c,.91));
    belt(m,ring0,ring1,c);
    fan(m,ring1,[x,y+h,z],c);
  }
  for(const s of pair){
    for(const q of pair){
      const x=.74*s,z=1.001*q;
      oval(x,.599,z,.307,.217,.361,grey);
      each(4,i=>{
        const f=(i-1.5)*.126;
        oval(x+s*(.102+f*.64),.577,z+q*(.183-f*.737),.119,.113,.123,pale,6);
      });
    }
    // The near and far ends curl down. Interpolate on the same courses
    // as the shell so the carving remains embedded in the curving stone.
    const arc=(i,t=0,r=0)=>{
      const u=(i+16)%16,k=Math.floor(u),l=(k+1)%16;
      const a=t<0?band:shoulder,b=t<0?shoulder:upper;
      const p=mix(mix(a[k],a[l],u-k),mix(b[k],b[l],u-k),t<0?1+t:t);
      return [s*(p[0]+r*cos(TAU*i/16)),p[1]+r*.65,p[2]+r*sin(TAU*i/16)];
    };
    for(let j=-3;j<=3;j++){
      const u=j*.46,t=.09+.124*cos(j*2.63);
      const p=arc(u,t,-.025);
      oval(...p,.118,.116,.162,tint(pale,1-.039*sin(j*6.5)),7);
    }
    for(const v of pair){
      const p=(i,t,r)=>arc(v*i,t,r);
      roll([p(1.15,.04,0),p(1.46,.155,.064),p(1.667,.172,.055),p(1.823,-.16,.053),
        p(1.854,-.527,.048),p(1.69,-.671,.048),p(1.578,-.41,.043),p(1.609,-.294,-.074)],.063,pale,6);
    }
    const brow=[arc(2.5,-.32,-.067),arc(2.84,-.54,.016),arc(3.25,-.641,.011),
      arc(3.69,-.629,.015),arc(4,-.537,0)];
    roll(brow,.046,pale);
  }
  const front=(z,y,w,h,n=12)=>list(n,i=>[w*cos(TAU*i/n),y+h*sin(TAU*i/n),z]);
  const neck=front(1.229,.829,.35,.238),chin=front(1.558,.844,.256,.218);
  belt(m,neck,chin,grey);
  belt(m,chin,front(1.672,.87,.236,.176),pale);
  const skull=front(1.485,.943,.224,.17),nose=front(1.749,.94,.21,.098);
  belt(m,skull,nose,tint(pale,1.017));
  fan(m,nose,[0,.94,1.798],pale);
  const mouth=front(1.783,.814,.153,.061,10);
  fan(m,mouth,[0,.814,1.771],0x665545);
  const jaw=front(1.805,.73,.21,.066);
  belt(m,front(1.52,.769,.196,.106),jaw,grey);
  fan(m,jaw,[0,.737,1.84],stone);
  roll([[-.17,.895,1.76],[-.094,.914,1.829],[0,.926,1.842],[.094,.914,1.829],[.17,.895,1.76]],.042,stone,7);
  roll([[-.16,.745,1.772],[-.09,.741,1.816],[0,.753,1.823],[.09,.741,1.816],[.16,.745,1.772]],.034,pale,6);
  oval(0,1.019,1.761,.097,.092,.066,pale,8);
  oval(0,1.097,1.61,.178,.071,.112,pale,8);
  for(const s of pair){
    const c=pts=>pts.map(([x,y,z,r])=>[x*s,y,z,r]);
    oval(.142*s,1.02,1.673,.083,.072,.083,0xbaae9c);
    oval(.135*s,1.019,1.694,.069,.065,.085,stone);
    roll(c([[.03,1.043,1.75],[.067,1.107,1.676],[.121,1.133,1.586],[.189,1.128,1.559],[.213,1.068,1.513],[.163,1.007,1.493]]),.041,stone,6);
    oval(.054*s,.992,1.798,.072,.052,.077,pale,7);
    disk(m,.062*s,.988,1.872,.022,0x877767,6);
    roll(c([[.107,.99,1.619],[.15,.97,1.703],[.205,.99,1.688],[.219,1.031,1.631],[.182,1.054,1.566]]),.031,grey);
    roll(c([[.128,.732,1.775],[.151,.783,1.798],[.151,.85,1.803],[.141,.876,1.762]]),.03,stone);
    roll(c([[.074,.913,1.78],[.136,.898,1.807],[.189,.916,1.774],[.236,.971,1.691],[.251,.974,1.62],[.197,.924,1.579]]),.057,pale,6);
    roll(c([[.164,.788,1.643],[.238,.805,1.571],[.253,.851,1.521],[.228,.895,1.453],[.19,.88,1.496]]),.047,stone);
    roll(c([[.144,1.02,1.642],[.26,1.035,1.604],[.31,1.016,1.522],[.308,.971,1.445],[.366,.942,1.396],[.35,.909,1.312]]),.049,pale,6);
    roll(c([[.142,.928,1.605],[.268,.913,1.585],[.292,.898,1.538],[.258,.873,1.449],[.26,.835,1.368]]),.039,grey);
  }
  roll([[0,.731,-1.235],[.037,.664,-1.422],[.112,.657,-1.476],[.185,.682,-1.411],[.176,.674,-1.289]],.059,grey);
}
function stele(m){
  turtle(m);
  m.rect(0,.06,2.43,3.47,1.2);
  m.rect(0,.04,1.16,.72,3.96);
  slab(m,0,0,1.125,.675,1.19,1.276,0xb9b09e,rock);
  slab(m,0,0,.994,.527,1.256,1.302,0xdbcdb5,rock);
  slab(m,0,0,.889,.417,1.296,3.683,0x6e6861,rock);
  panel(m,0,.231,.87,1.302,3.677,white,inscription);
  m.frame(0,-.23,PI,()=>panel(m,0,0,.878,1.286,3.667,0xc0b4a1,worn));
  const capstone=(x,z,y)=>list(12,i=>{
    const u=[1,1,.5,0,-.5,-1,-1,-1,-.5,0,.5,1][i];
    const v=[0,1,1,1,1,1,0,-1,-1,-1,-1,-1][i];
    return [x*u,y+.082*(u*v)**2,z*v];
  });
  const a=capstone(.584,.39,3.66),b=capstone(.652,.426,3.79),c=capstone(.69,.454,3.907);
  belt(m,a,b,0xbead93,rock);belt(m,b,c,0xe1d1b1,rock);
  fan(m,a,[0,3.66,0],ash);fan(m,c,[0,4.03,0],stone);
  for(const s of pair){
    m.frame(0,0,s>0?0:PI,()=>{
      for(let i=-2;i<=2;i++){
        const x=i*.24,y=3.803+.081*(i/2)**2;
        mound(m,x,y,.427,.146,.092,.042,0xd6c3a3,6);
        const a=[x-.081,y-.023,.459],b=[x+.003,y+.05,.473],c=[x+.074,y,.467];
        m.beam(a,b,.032,0x9c8e7e);m.beam(b,c,.032,stone);
      }
    });
  }
  m.beam([-.69,3.968,0],[0,4.035,0],.072,stone);
  m.beam([.69,3.968,0],[0,4.035,0],.072,stone);
}
function lattice(m,x,z,w,b,t,n,band=true){
  const d=(w-.07)/n;
  each(n,i=>slab(m,x+w*((i+.5)/n-.5),z,Math.min(.056,d*.43),.056,b,t,wood));
  if(band)for(const s of pair)slab(m,x,z+.018,w,.072,(t+b)/2+s*.114-.024,(t+b)/2+s*.114+.024,red);
  slab(m,x,z,w,.108,b-.053,b,red);
  slab(m,x,z,w,.096,t,t+.058,brown);
}
function grilleDoors(m){
  for(const s of pair){
    m.frame(s*1.063,2.122,s>0?-.99:.99,()=>{
      const centre=-s*.528;
      lattice(m,centre,0,.933,1.009,2.229,6);
      for(const x of [centre-.486,centre+.486])slab(m,x,0,.077,.124,.367,2.276,red);
      for(const y of [.425,.626,.785,.912])slab(m,centre,0,.9,.101,y-.075,y+.068,wood,grain);
      m.rect(centre,0,1.047,.10,2.3);
      hinge(m,-s*.14,.064,1.28,.051);
    });
  }
}
function shelter(m){
  m.frame(9.18,1.27,halfPi,()=>{
    const a=2.94,d=2.10;
    deck(m,0,0,6.54,4.76,-.17,.109,0xd4c5a9);
    deck(m,0,0,6.18,4.37,.077,.274,0x9f9683,rock);
    // Individual stone flags and a few darker damp joints under the turtle.
    each(12,i=>each(8,j=>{
      const x=(i-5.5)*.472,z=(j-3.5)*.487;
      if(Math.abs(x)<.96&&Math.abs(z)<1.36)return;
      cap(m,x,z,.461,.475,.297,tint(j===7?0xb4a98e:0x938e7a,1+.078*cos(2.44*i+3.62*j)),rock);
    }));
    for(const s of pair){
      m.frame(0,s*d,s>0?0:PI,()=>{
        for(const x of [-a,-1.225,1.225,a]){
          slab(m,x,0,.365,.376,.274,.775,0xbabdac,rock);
          section(m,x,0,.16,.774,3.106,wood,10);
          brackets(m,x,0,3.018,.98,true);
          m.rect(x,0,.328,.362,3.18);
        }
        for(const [x,w] of [[-2.09,1.412],[0,2.16],[2.09,1.412]]){
          if(s>0&&x===0){
            slab(m,0,0,w,.228,.272,.334,red);
            m.tread(0,0,w,.24,.334);
          }else{
            slab(m,x,0,w,.23,.274,.797,0xe1d9c8);
            for(const k of pair)panel(m,x,k*.134,w,.297,.772,white,brick);
            lattice(m,x,0,w,.826,2.226,x===0?15:10);
            m.rect(x,0,w,.221,2.961);
          }
          slab(m,x,0,w,.104,2.28,2.488,brown);
          for(const k of pair)panel(m,x,k*.076,w,2.289,2.461,white,vents);
          lattice(m,x,0,w,2.526,2.977,x===0?13:8,false);
        }
        fascia(m,5.81,3.021,.388,3,true);
      });
      m.frame(s*a,0,-s*halfPi,()=>{
        panel(m,0,.177,4.224,3.022,3.953,0xb95936,grain);
        // On the narrow ends the red vertical boards run well down past
        // the eave brackets. Their lower edges dip toward the centre.
        each(24,i=>{
          const x=(i-11.5)*.242;
          const y=2.66+.72*(x/2.84)**2;
          const c=tint(0xaf4b2e,1+.088*cos(i*11));
          const h=3.874+1.405*ease(Math.abs(x)/2.94);
          panel(m,x,.674,.241,y,h,c,grain);
          m.face([x-.121,y,.673],[x+.121,y,.673],[x+.121,y,.14],[x-.121,y,.14],brown);
          if(i===0||i===23){
            const q=x+Math.sign(x)*.121;
            m.face([q,y,.15],[q,y,.68],[q,h,.68],[q,h,.15],red);
          }
        });
        for(const q of pair)m.beam([0,5.245,.70],[q*2.93,3.788,.70],.111,brown);

        slab(m,0,0,d*2,.21,.264,.795,0xb9aa92);
        for(const q of pair){
          for(const e of pair)panel(m,.98*q,.129*e,1.95,.326,.783,0xb7afa4,brick);
        }
        slab(m,0,0,d*2-.17,.19,.795,3.37,red);
        m.rect(0,0,d*2,.236,3.95);
        for(const q of pair){
          for(const y of [.831,1.983])panel(m,.978*q,-.118,1.89,y,y+1.054,white,limewash);
        }
        slab(m,0,-.194,.126,.097,.804,3.21,wood);
        each(14,i=>panel(m,(i-6.5)*.296,.151,.287,.864,3.031,tint(0xbb5336,1+.088*cos(3.4*i)),grain));
        fascia(m,d*2-.213,3.055,.346,2,false);
      });
    }
    grilleDoors(m);
    // Visible cross beams leave the upper ridge open above the monument cap.
    for(const x of [-2.85,-1.24,1.24,2.85]){
      m.frame(x,0,halfPi,()=>fascia(m,4.13,3.36,.274,2,false));
      slab(m,x,0,.177,.245,3.61,4.962,green);
      for(const s of pair)m.beam([x,3.60,s*1.147],[x,4.46,s*.13],.127,0x4c745c);
    }
    for(const s of pair)slab(m,0,s*1.07,5.91,.223,4.37,4.62,green);
    slab(m,0,0,5.98,.217,4.90,5.17,brown);
    roof(m,7.88,5.95,4.022,1.419,{n:5,wall:2.807,curl:.161,hip:.206,close:1.01,depth:2.024});
    stele(m);
  });
}


// The two high crowns frame the portal. The bare branches and the turf
// are kept separate from the summer leaves for the seasonal draw ranges.
const shadeTrees=[
  [-10.92,3.34,0,12.86,4.13,.42,0x6e8939],
  [5.48,4.86,0,11.77,3.83,.34,0x6b8835],
  [-10.62,-9.43,.30,10.66,3.68,.37,0x658335],
  [8.93,-11.86,.30,9.05,2.72,.22,0x7e9241],
  [-.25,-18.45,.30,10.24,2.33,.23,0x91a845]
];
const evergreens=[[-10.73,13.24,5.19,2.02],[10.47,15.54,5.98,2.19]];
function crown(m,x,y,z,w,h,d,rng,c,n){
  const a=rng(),rim=list(n,i=>{
    const p=TAU*(i+a)/n,r=.87+rng()*.24;
    return [x+cos(p)*w*r,y+(rng()-.48)*.47*h,z+sin(p)*d*r];
  });
  const peak=[x+(rng()-.5)*.51*w,y+h,z+(rng()-.5)*.48*d];
  const base=[x+w*.19,y-h*.67,z-d*.18];
  each(n,i=>{
    const p=rim[i],q=rim[(i+1)%n],k=.86+.23*rng();
    m.tri(p,q,peak,tint(c,k));
    m.tri(q,p,base,tint(c,k*.78));
  });
}
function hardwood(m,x,z,b,h,r,w,c){
  const rng=seeded(Math.round(x*12931+z*8264)),bark=0x68503c;
  const near=m.near;
  const knots=near?9:4;
  const tip=[x+.16,h*.68,z-.25];
  let trunk=ring(x,b,z,1.73*w,1.66*w,knots);
  for(const [u,y,v,t]of [[.04,.43,.08,1.18],[-.16,2.68,.25,.94],[.12,h*.42,.035,.74],[.16,h*.67,-.25,.36]]){
    if(near){
      const next=ring(x+u,b+y,z+v,t*w,t*w,knots);
      each(knots,i=>{
        const j=(i+1)%knots;
        texture(m,trunk[i],trunk[j],next[j],next[i],tint(bark,.92+.127*cos(i*4.6)),grain);
      });
      trunk=next;
    }
  }
  if(!near){
    m.beam([x,b,z],tip,.62,0x695641,3);
    m.foliage(()=>{
      const y=b+h*.667;
      crown(m,x,y,z,r,h*.256,r*.94,rng,c,6);
      crown(m,x+.3,y+h*.169,z-.34,r*.72,h*.173,r*.67,rng,tint(c,1.11),5);
    });
    return;
  }
  m.rect(x,z,w*2.36,w*2.43,h*.62);
  each(7,i=>{
    const t=(i+.21*rng())*TAU/7,dx=cos(t),dz=sin(t),r=w*(2.4+rng());
    const a=[x+w*dx*.66,b+.63,z+w*dz*.66],p=[x+dx*r,b+.029,z+dz*r];
    const q=[x+w*dx*1.65,b,z+w*dz*1.65];
    for(const k of pair){
      const s=[q[0]+dz*k*w*.68,b,q[2]-dx*k*w*.68];
      m.tri(a,p,s,bark);
      m.tri(a,s,[x,b,z],0x5b4432);
    }
  });
  each(8,i=>{
    const a=(i+.61*rng())*TAU/8,dx=cos(a),dz=sin(a);
    const H=b+h*(.285+.042*i),span=r*(.55+.29*rng());
    const p=[x,H,z],q=[x+dx*span*.39,H+.98+.56*rng(),z+dz*span*.38];
    const e=[x+dx*span*.75,H+.97+h*.13,z+dz*span*.73];
    const t=[x+dx*span,H+h*.28,z+dz*span];
    const size=w*(1.1-i*.066);
    m.beam(p,q,size*.87,bark,6);m.beam(q,e,size*.65,bark,5);m.beam(e,t,size*.36,bark,5);
    for(const s of pair){
      const v=mix(q,e,rng());
      const u=[t[0]+s*dz*1.3,t[1]+.18+.5*rng(),t[2]-s*dx*1.3];
      m.beam(v,u,.109,bark);
      const j=[u[0]+dx*.76,u[1]+.7,u[2]+dz*.66];
      m.beam(u,j,.049,bark,3);
      m.beam(u,[u[0]-dx*.51,u[1]+.68,u[2]-dz*.36],.035,bark,3);
    }
    m.foliage(()=>{
      const y=Math.min(b+h*.837,H+h*.29);
      crown(m,t[0],y,t[2],r*.523,h*.145,r*.62,rng,tint(c,.88+.22*i/7),7);
      each(3,j=>{
        const x=t[0]+(rng()-.5)*r*.88,z=t[2]+(rng()-.5)*r*.91;
        crown(m,x,y+(rng()-.5)*.21*h,z,r*.303,h*.12,r*.346,rng,tint(c,.87+.37*rng()),6);
      });
    });
  });
  m.foliage(()=>crown(m,x,b+h*.807,z,r*.78,h*.213,r*.74,rng,tint(c,1.07),8));
}
function evergreen(m,x,z,h,w){
  const rng=seeded(Math.round(37*h));
  if(!m.near){
    m.tri([x-w,.37,z],[x+w,.37,z],[x,h,z],0x49562b);
    m.tri([x,.37,z-w],[x,.37,z+w],[x,h,z],0x475926);
    return;
  }
  section(m,x,z,.144,0,h*.8,0x584335);
  m.rect(x,z,.48,.45,h*.72);
  for(let i=0;i<6;i++){
    const q=i/6,r=w*(1-.78*q),y=h*(.22+.73*q);
    crown(m,x+.16*sin(1.29*i),y,z,r,.207*h,r*.75,rng,0x526332,7);
    each(5,j=>{
      const a=j*TAU/5+.59*i;
      crown(m,x+r*cos(a)*.69,y+.18*rng(),z+r*sin(a)*.63,r*.43,.112*h,r*.49,rng,
        tint(0x606c39,.78+rng()*.31),6);
    });
  }
}
function garden(m){
  for(const q of shadeTrees)hardwood(m,...q);
  for(const q of evergreens)evergreen(m,...q);
  if(!m.near)return;
  const rng=seeded(3705);
  for(const [x,z,h,r] of [[-6.15,-3.08,1.19,.875],[6.13,-3.15,1.13,.84],[-11.95,6.65,1.08,.73],[13.39,5.74,1.08,.62]]){
    m.rect(x,z,r*1.36,r*1.27,h);
    section(m,x,z,.101,0,h*.57,0x604235,5);
    crown(m,x,h*.62,z,r,h*.53,r*.95,rng,0x607226,7);
    each(8,j=>{
      const a=j*TAU/8;
      crown(m,x+.615*r*cos(a),h*(.609+rng()*.19),z+.632*r*sin(a),r*.53,h*.323,r*.457,rng,
        tint(0x738a29,.84+rng()*.43),6);
    });
  }
  for(const [x,z,w,d] of [[-12.54,5.16,2.69,17.26],[13.17,1.31,1.48,8.29],[-10.28,-2.71,1.5,1.21]]){
    m.turf(()=>{
      cap(m,x,z,w,d,.028,0x8e9052);
      each(Math.ceil(d*2.85),i=>{
        const p=x+(rng()-.5)*w*.92,q=z+(rng()-.5)*d;
        const c=tint(0x6c853b,.91+.45*rng());
        each(6,j=>{
          const a=j*TAU/6+.3*i,b=.24+.234*rng();
          const r=cos(a)*.17,s=sin(a)*.17;
          m.tri([p-s*.29,.024,q+r*.29],[p+r,b,q+s],[p+s*.28,.024,q-r*.27],c);
        });
      });
    });
    const n=Math.ceil(d/.95);
    for(const s of pair){
      each(n,i=>{
        const t=z+((i+.5)/n-.5)*d;
        slab(m,x+s*w/2,t,.126,d/n-.014,.00,.088,tint(ash,.95+.12*rng()),rock);
      });
      slab(m,x,z+s*d/2,w,.118,.0,.094,ash,rock);
    }
  }
}


// Several hundred triangles are enough at the outer radius. Preserve the
// compound silhouette, the stepped gate and a white-edged 丁-shaped ridge.
function outline(m,w,d,y,rise,wx,dz,b,n,front){
  const h=y+rise;
  if(wx>0)slab(m,0,0,wx,dz,b,y,red,undefined,null);
  else{
    for(const s of pair)slab(m,s*.986,0,.18,dz-.12,b,y-.53,red,undefined,null);
    slab(m,0,0,2.111,dz-.033,y-.53,y,green,undefined,null);
  }
  const wings=[-1,0,1],edge=(u,v)=>[u*w/2,(v?y:h)+Math.abs(u)*.19,v*d*.5];
  for(const q of pair){
    for(const i of [0,1]){
      const a=wings[i],b=wings[i+1];
      texture(m,edge(a,q),edge(b,q),edge(b,0),edge(a,0),0xa7a39d,tiles);
      if(q>0)m.face(edge(a,0),edge(b,0),up(edge(b,0),.18),up(edge(a,0),.18),lime);
    }
    const l=edge(q,0),a=edge(q,1),c=edge(q,-1);
    m.tri(l,a,c,red);
    for(const p of [a,c])m.face(l,p,up(p,.12),up(l,.17),lime);
  }
  if(n>0){
    const u=wx/n;
    each(n,j=>panel(m,u*(j-(n-1)*.5),dz/2+.035,u*.845,b+.09,y-.61,0xefddc7,front));
    panel(m,0,dz/2+.042,wx,y-.59,y-.118,white,beam);
  }
}
function distant(m){
  slab(m,0,.8,28.76,46.4,-1.53,0,0xb1a289,rubble,null);
  cap(m,0,.8,28.76,46.4,0,0xd2bd9e,soil);
  for(const s of pair){
    m.frame(s*WALL,.80,halfPi,()=>slab(m,0,0,46.64,.52,-1.56,2.07,stone,rubble,tile));
    m.frame(s*8.89,FRONT,0,()=>slab(m,0,0,10.80,.57,-1.61,1.99,white,rubble,tile));
  }
  slab(m,0,BACK,28.64,.56,-.79,2.37,stone,rubble,tile);
  slab(m,0,-9.01,11.04,11.92,0,.54,0xc3b8a5);
  m.frame(0,-10.84,0,()=>outline(m,11.56,7.68,3.77,2.21,9.38,5.17,.54,3,grate));
  m.frame(0,-6.93,halfPi,()=>outline(m,7.72,5.90,4.03,2.09,5.82,3.31,.54,0));
  panel(m,0,-3.96,2.56,.69,2.92,0x5a5046,faded);
  for(const q of pair)panel(m,q*.953,-3.92,.72,.69,2.92,white,faded);
  m.frame(-8.61,-17.87,0,()=>outline(m,9.53,5.54,3.18,1.36,8.03,3.85,.03,3,grate));
  m.frame(9.18,1.27,halfPi,()=>outline(m,7.92,6.02,4.02,1.52,5.99,4.28,0,3,grate));
  slab(m,0,24.2,8.46,5.1,-1.52,.1,stone);
  m.face([-2.15,-1.3,29.53],[2.15,-1.3,29.53],[2.15,.1,26.75],[-2.15,.1,26.75],stone);
  for(const s of pair){
    m.frame(s*2.36,24,0,()=>outline(m,3.10,3.52,3.03,.55,s<0?2.20:0,2.21,.11,s<0?1:0,boards));
  }
  m.frame(0,24,0,()=>outline(m,3.46,3.52,3.43,.60,2.5,2.22,.11,1,boards));
}
export function mokchong(m){
  if(m.near){
    court(m);walls(m);hall(m);shelter(m);serviceHall(m);entrance(m);
  }else distant(m);
  garden(m);
}
