// Lower storey of the palace gate. The walls, footings and steps share
// local coordinates with the collision volumes. The court is uphill.
import {addBox,addEntasisPillar,addQuad,addStrut} from './heritage-park-kit.mjs';
export function palaceEntrance({b,coll,plat,angle,X,Z,F,L,threshold,steps,drop,red,green,teal,slate}){
  const box=(...args)=>addBox(b,...args),bar=(...args)=>addStrut(b,...args);
  const both=[-1,1],stone=0xa59e90,iron=0x382d27,inner=1.77,edge=X+.48;
  const posts=[-X,-inner,inner,X],round=v=>+v.toFixed(5);
  function floor(a,d,h,i){
    box(-edge,edge,h-1.42,h,a,d,i%2?0xb6ad9e:0xc6bdaa);
    const pts=[[-edge,a],[edge,a],[edge,d],[-edge,d]].map(([x,z])=>[
      round(x*Math.cos(angle)+z*Math.sin(angle)),round(z*Math.cos(angle)-x*Math.sin(angle))]);
    plat.push({pts,slope:[round(h),0,0]});
    coll.push([-edge,edge,a,d,round(h)]);
    for(let j=1;j<9;j++){
      const x=edge*(j/4-1);
      box(x-.008,x+.008,h,h+.003,a,d,0x706b62);
    }
  }
  floor(-3.41,3.55,threshold,0);
  // Carry the court-side stone down to both slopes. The second tread
  // bridges the low side when only the coarser terrain has arrived.
  for(let i=0;i<2;i++)floor(round(-3.86-i*.45),round(-3.41-i*.45),threshold-(i+1)*drop,i+1);
  for(let i=0;i<steps;i++)floor(round(3.55+i*.45),round(4+i*.45),threshold-(i+1)*drop,i+1);
  box(-edge,edge,F-.29,F,-Z-.44,Z+.44,0x6a3026,0,{bottom:true});
  coll.push([-edge,edge,-Z-.44,Z+.44,F+.99,angle,F-.29]);
  for(const x of posts)for(const z of [-Z,0,Z]){
    const r=z===Z?.32:.27;
    box(x-r,x+r,threshold,threshold+1.81,z-r,z+r,stone);
    addEntasisPillar(b,x,z,threshold+1.81,F,.259,.263,.225,red,16);
    coll.push([x-r,x+r,z-r,z+r,F]);
  }
  // Closed central leaves. The two outer leaves fold against the sides.
  for(const s of both){
    for(let i=0;i<9;i++){
      const u=i*inner/9;
      box(s*u,s*(u+inner/9-.005),threshold+.02,F-.3,-.1,.1,i%3?0x783328:0x84382a);
      box(s*(X-.27),s*(X-.16),threshold+.02,F-.3,-.18+u,-.186+u+inner/9,red);
    }
    for(const h of [1.02,1.89,2.76,3.63]){
      box(0,s*inner,h,h+.11,-.21,-.1,0x532c23);
      for(let j=0;j<13;j++){
        const x=s*(j+.5)*inner/13;
        box(x-.024,x+.024,h+.03,h+.08,.1,.133,iron);
      }
    }
    for(let j=0;j<16;j++){
      const point=i=>[s*.208+.115*Math.sin(i*Math.PI/8),2.03+.119*Math.cos(i*Math.PI/8),.173];
      bar(point(j),point(j+1),.026,iron);
    }
    box(s*.155,s*.26,2.1,2.24,.1,.189,iron);
    box(s*(X-.08),s*(X+.08),threshold,F-.29,-Z,Z,0x75392c);
    coll.push([s*X-.29,s*X+.29,-Z,Z,F]);
    // Granite and brick enclosure walls under projecting tiled coping.
    box(s*X,s*L,-1.45,2.13,-.26,.26,0xbab3a5);
    coll.push([s<0?-L:X,s<0?-X:L,-.29,.29,2.35]);
    for(const k of both){
      for(let j=0;j<10;j++)for(let i=0;i<17;i++){
        const u=X+i*.48+(j%2)*.24,v=Math.min(L,u+.451),y=-.57+j*.267;
        if(v<=u)continue;
        const t=k*.268;
        addQuad(b,[s*u,y,t],[s*v,y,t],[s*v,y+.233,t],[s*u,y+.233,t],j>5?0x504e4d:(i+j)%3?0x888179:0x766f68);
      }
      for(let i=0;i<39;i++){
        const x=s*(X+(L-X)*(i+.5)/39);
        bar([x,2.38,0],[x,2.15,k*.43],.085,slate);
      }
      if(k>0)bar([s*X,2.33,0],[s*L,2.33,0],.117,slate);
      bar([s*X,2.1,k*.42],[s*L,2.1,k*.42],.143,slate);
    }
    box(s*X,s*L,2.08,2.21,-.41,.41,slate);
  }
  // Small west wicket set into the wall.
  for(const s of both){
    for(let i=0;i<10;i++){
      const x=-8.99+i*.18;
      box(x,x+.17,-.16,2.12,s*.27,s*.34,red);
    }
    for(const x of [-9.04,-7.16])box(x-.088,x+.088,-.21,2.48,s*.25,s*.432,0x632c23);
    box(-9.22,-6.98,2.12,2.47,s*.23,s*.48,green);
    box(-9.32,-6.88,2.45,2.55,0,s*.72,slate);
    for(let i=0;i<14;i++){
      const x=-9.29+i*.183;
      bar([x,2.95,0],[x,2.56,s*.75],.12,slate);
      bar([x+.08,2.88,0],[x+.08,2.51,s*.75],.124,0x565457);
    }
  }
  coll.push([-9.42,-6.78,-.75,.75,3.06]);
  bar([-9.42,2.98,0],[-6.78,2.98,0],.17,slate);
  coll.push([-inner,inner,-.22,.14,F]);
  for(const x of posts)box(x-.154,x+.154,F-.51,F-.285,-Z-.35,Z+.35,0x5f3125,0,{bottom:true});
  for(let j=0;j<9;j++){
    const v=-Z+j*Z/4;
    box(-X,X,F-.41,F-.285,v-.071,v+.071,0x673025,0,{bottom:true});
  }
  // Painted infill over each bay under the balcony rail.
  for(const s of both)for(let j=0;j<24;j++){
    const x=(j-11.5)*.4,v=s*(Z+.39);
    box(x-.18,x+.18,F+.22,F+.49,v-.051,v+.051,0x722d25);
    const t=v+s*.055;
    addQuad(b,[x-.158,F+.36,t],[x,F+.25,t],[x+.158,F+.36,t],[x,F+.47,t],green);
    addQuad(b,[x-.091,F+.36,t+s*.004],[x,F+.32,t+s*.004],[x+.091,F+.36,t+s*.004],[x,F+.4,t+s*.004],0xedc282);
  }
  // Cantilevered balcony, with alternating turned rails and painted caps.
  for(const side of [false,true])for(const s of both){
    const U=(side?Z:X)+.39,V=(side?X:Z)+.39,n=side?15:25;
    const p=(u,y,d=0)=>side?[s*(V+d),F+y,u]:[u,F+y,s*(V+d)];
    for(const h of [.04,.2,.38,.93])bar(p(-U,h),p(U,h),h<.3?.18:.105,red);
    for(let i=0;i<=n;i++){
      const u=U*(2*i/n-1);
      bar(p(u,-.17),p(u,.92),.089,red);
      bar(p(u,.72),p(u,.84),.116,green);
      bar(p(u,.84),p(u,.89),.156,teal);
    }
  }
}

// Right-to-left tablet and four vertical couplet boards, set in original
// type from the front view. Reserve the top half for the beam decorations.
export function couplets(b,flowerUV,X,Z){
  for(const [i,x] of [-X,-1.77,1.77,X].entries()){
    const v=Z+.273;
    addBox(b,x-.172,x+.172,2.34,4.1,v-.049,v,0x443428);
    addQuad(b,[x-.166,2.35,v+.01],[x+.166,2.35,v+.01],[x+.166,4.09,v+.01],[x-.166,4.09,v+.01],0xffffff,2);
    const a=i*.25+.056,c=a+.138;
    flowerUV.push(a,1,c,1,c,.5,a,.5);
  }
}
export function palaceLettering(){
  const columns=['大將軍御下威信','良刺史宣上恩德','鎭百里閱貔貅士','守一城講龍虎韜'];
  return Buffer.from('<svg xmlns="http://www.w3.org/2000/svg" width="512" height="512">'+
    '<rect width="512" height="512" fill="#f1e9d3"/><g font-family="Noto Serif CJK KR" font-weight="bold" text-anchor="middle" fill="#242126">'+
    '<text x="256" y="108" font-size="111" letter-spacing="23">樓南漢</text>'+
    columns.map((line,i)=>Array.from(line,(ch,j)=>'<text x="'+(64+128*i)+'" y="'+(287+36*j)+'" font-size="34">'+ch+'</text>').join('')).join('')+
    '</g></svg>');
}
