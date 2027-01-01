// D Tower at Gwanghwamun (2014) in fine detail: two towers of stacked blocks, dark and sand coloured metal with some
// nine thousand small square windows, glass blocks under crowns of copper slats, and a podium of copper bands and glass.
// The plan and the 24 floors are mapped (OpenStreetMap). Storeys, window pitch, colours, block order and the podium
// follow three photographs from Jong-ro on Wikimedia Commons (looked at, never copied). The rear walls, the depth of the
// windows, the roofs and the lit rooms are estimates. No emblem, no lettering.
import { hash, pack } from './namsan-hotels.mjs';
import { mix, pair } from './severance-towers.mjs';
import { civicKit } from './civic-detail.mjs';

const {floor,round,min,max}=Math;
export const PODIUM=21.8, CORNER=13.6, HEIGHT=105.5;
const STREET=5, DEPTH=.28, PITCH=1.47, JOINT=.7, LIFT=2.2;
const rect=(x0,z0,x1,z1)=>[[x0,z0],[x1,z0],[x1,z1],[x0,z1]];
// Openings as fractions of the pitch, across and up.
const [A,B]=[.22,.78];

export async function dTower(site) {
  const k=civicKit(site,[['trim',[104,80,66]],['frame',[176,178,174]],['steel',[104,108,110]],['black',[26,24,24]],['copper',[104,73,57]],['copperdark',[66,46,38]],['white',[176,178,176]]],
    {glass:0x78898c,opacity:.46,lights:2,units:280,rough:.5});
  const {cell,uv,png,strip,roof,put,tiled,world,detail,pane,face}=k, g=site.ground, base=g+PODIUM;
  const walls=(ring,fn)=>ring.map(world).forEach((p,i,all)=>{const s=strip(p,all[(i+1)%all.length]);fn(s,s.length,i);});

  // Eight windows across and one storey of three rows. Two sheets of each metal.
  const METAL={dark:[[80,71,65],[95,85,78]],tan:[[176,142,108],[192,158,122]]};
  const skin=(name,X,Y,n)=>cell(name+n,X,Y,248,94,(u,v)=>{
    const a=u*8,b=v*3,c=floor(a),r=floor(b),x=a-c,y=b-r, open=x>A&&x<B&&y>A&&y<B, edge=x<A+.05||x>B-.05||y<A+.05||y>B-.05;
    const seed=c+n*9+(name==='tan'?40:0), pale=r===1&&hash(floor(c/2)+n,name.length)>.45, seam=x<.03||x>.97||y<.03||y>.97, [wall,shade]=METAL[name];
    if(!open)return pair(mix(wall,shade,hash(seed,r+7)).map(q=>q*(seam?.74:1)),[4,4,4]);
    if(edge)return pair(pale?[196,198,194]:wall.map(q=>q*.42),pale?[26,26,24]:[3,3,3]);
    const glass=mix([186,198,206],[96,110,122],hash(seed,r+n)*.75+.25*(y-A)*2), blind=hash(seed+3,r)>.72;
    const lit=hash(floor(c/4)+n*5+name.length,n+31)>.52;
    return pair(blind?mix(glass,[190,190,182],.55):glass,lit?mix([240,216,166],[150,118,76],(y-A)*2).map(q=>q*(.7+.3*hash(seed,r))):[8,10,14]);
  });
  skin('dark',0,606,0);skin('tan',0,702,0);skin('dark',252,494,1);skin('tan',252,590,1);
  // The metal in front of the windows: one long row of panels, stretched along a wall.
  for(const [n,name] of ['dark','tan'].entries())cell(name+'row',252,686+n*14,248,12,(u,v,i)=>{const x=u*32,c=floor(x);return pair(mix(...METAL[name],hash(c+n*50,5)).map(q=>q*(x-c<.1?.76:1)),[4,4,4]);});
  // Copper sheets of the podium, 12 m by 1.3 m, and the corner house with slits for windows, 12 m by 4.3 m.
  const copper=(c,r)=>mix([80,57,46],[112,80,62],hash(c*3+1,r+17));
  cell('sheet',252,716,248,28,(u,v)=>{const x=u*10,c=floor(x),r=floor(v*2);return pair(copper(c,r).map(q=>q*(x-c<.04||v*2-r<.08?.62:.96+.06*hash(floor(x*9),r))),[9,6,4]);});
  cell('slit',252,746,248,78,(u,v)=>{
    const x=u*20,c=floor(x),r=floor(v*3),y=v*3-r, win=hash(c*7+r,91)>.62&&x-c>.16&&x-c<.84&&y>.08&&y<.92;
    if(win)return pair(mix([92,108,112],[40,50,56],y),mix([232,204,150],[120,92,58],y));
    return pair(copper(c,r+3).map(q=>q*(x-c<.06||y<.04?.62:1)),[9,6,4]);
  });

  // A wall of small windows: a flat drawing set back by the depth of the windows, and near the viewer the metal in front of
  // it as long bands and posts with their reveals, so that a wall of 670 windows takes about 330 triangles.
  function punched(s,L,y,Y,name,seed) {
    const n=round(L/PITCH), p=L/n, storeys=round((Y-y)/3.75), F=(Y-y)/storeys, h=F/3, w=8*p;
    for(let j=0;j<storeys;j++)for(let i=0;i<n;i+=8){
      const a=max(DEPTH,i*p), e=min(L-DEPTH,(i+8)*p), u=(a-i*p)/w, U=(e-i*p)/w;
      put(s,a,e,y+j*F,y+(j+1)*F,-DEPTH,name+(hash(seed+i,j*5+seed)>.5?1:0),u,U);
    }
    // Far away the drawing alone stands there: close its corners and rims.
    detail(()=>{
      const row=name+'row', side=(a,d)=>{const q=[s.p(a,y,0),s.p(a,Y,0),s.p(a,Y,-DEPTH),s.p(a,y,-DEPTH)];face(d?q:q.reverse(),uv(name==='tan'?'copper':'black'));};
      for(let r=0;r<=storeys*3;r++){
        const lo=max(y,y+(r-(1-B))*h), hi=min(Y,y+(r+A)*h);
        put(s,0,L,lo,hi,0,row,0,L/47);
        if(hi<Y)s.cap(0,L,hi,-DEPTH,0,uv(name==='tan'?'trim':'steel'));
        if(lo>y)s.cap(0,L,lo,0,-DEPTH,uv('black'));
      }
      for(let c=0;c<=n;c++){
        const l=max(0,(c-(1-B))*p), r=min(L,(c+A)*p);
        s.surface(l,r,y,Y,-.012,uv(row,(c%32+.3)/32,(c%32+.7)/32,.3,.7));
        if(c<n)side(r,true); if(c>0)side(l,false);
      }
    });
  }
  // Rooms behind clear glass with slender posts. band: height of the solid part at the foot of the storey.
  function glazed(s,L,y,h,{band,seed,back=.5,skin='sheet',sash=1.2,out=.14}) {
    const m=y+band,Y=y+h;
    if(skin==='sheet')tiled(s,0,L,y,m,out,'sheet',12,1.3); else s.surface(0,L,y,m,out,uv(skin));
    s.cap(0,L,m,-back,out,uv('copperdark')); s.cap(0,L,y,out,-back,uv('copperdark'));
    for(let a=0,i=0;a<L-.05;a+=12,i++)put(s,a,min(L,a+12),m,Y,-back,'room'+floor(hash(seed+i,round(y*3))*8),0,(min(L,a+12)-a)/12,.06,.72);
    pane([s.p(0,m,0),s.p(0,Y,0),s.p(L,Y,0),s.p(L,m,0)],'glass');
    detail(()=>{const n=max(1,round(L/sash));for(let i=0;i<=n;i++){const a=L*i/n;s.surface(max(0,a-.045),min(L,a+.045),m,Y,.03,uv('frame'));}});
  }

  // ---- podium ---------------------------------------------------------------------------------------------------------------------
  // The street floor below 5 m belongs to the shops of the city tile.
  const F=(PODIUM-STREET)/4;
  walls(site.five,(s,L,i)=>{
    for(let j=0;j<4;j++)glazed(s,L,g+STREET+j*F,F,{band:1.3,seed:i*40+j*7});
    s.extrusion(0,L,base-.12,base+.3,-.55,.14,uv('copper'));
    pane([s.p(0,base+.3,.05),s.p(0,base+1.35,.05),s.p(L,base+1.35,.05),s.p(L,base+.3,.05)],'skin');
  });
  roof(site.five.map(world),base+.02,uv('concrete').slice(0,3));
  walls(site.three,(s,L,i)=>{
    glazed(s,L,g+STREET-.3,3.7,{band:.4,seed:i*9+300});
    tiled(s,0,L,g+STREET+3.4,g+CORNER,.14,'slit',12,4.3);
    s.cap(0,L,g+STREET+3.4,.14,-.5,uv('copperdark'));
    s.extrusion(0,L,g+CORNER,g+CORNER+.9,-.3,.14,uv('copper'));
  });
  roof(site.three.map(world),g+CORNER+.02,uv('concrete').slice(0,3));

  // ---- towers ---------------------------------------------------------------------------------------------------------------------
  for(const [t,{plan:[x0,z0,x1,z1],order}] of site.towers.entries()) {
    let y=base;
    order.forEach(([name,h,ox,oz],n)=>{
      const ring=rect(x0+ox,z0+oz,x1+ox,z1+oz), foot=y+(n?JOINT:LIFT), top=y+h, seed=t*100+n*20;
      // A dark joint, set back, parts the blocks. The lowest one is the glass storey on the terrace.
      walls(rect(x0+.9,z0+.9,x1-.9,z1-.9),(s,L)=>n?s.surface(0,L,y-.05,foot,0,uv('black')):glazed(s,L,y,LIFT,{band:.1,seed,skin:'black',out:.02,back:.4}));
      walls(ring,(s,L,i)=>{
        s.cap(0,L,foot,0,-2,uv(name==='tan'?'trim':'black'));
        if(name!=='glass'){punched(s,L,foot,top,name,seed+i);return;}
        // Glass storeys, then the crown: copper slats in front of the plant.
        const storeys=order[n][4], crown=foot+storeys*3.85;
        for(let j=0;j<storeys;j++)glazed(s,L,foot+j*3.85,3.85,{band:.75,seed:seed+i*9+j*3,skin:'steel',sash:1.47,out:.03,back:.35});
        s.surface(0,L,crown,top,-.7,uv('copperdark'));
        s.cap(0,L,crown,-.7,.03,uv('steel'));
        const slats=round((top-crown)/.8), q=(top-crown)/slats;
        for(let j=0;j<slats;j++){const a=crown+j*q+q*.42; tiled(s,0,L,a,a+q*.58,0,'sheet',12,1.3); detail(()=>s.cap(0,L,a,0,-.7,uv('black')));}
        s.cap(0,L,top,-.7,0,uv('copper'));
        detail(()=>{for(let a=0;a<=L+.01;a+=L/round(L/5.9))s.surface(max(0,a-.09),min(L,a+.09),crown,top,-.35,uv('copper'));});
      });
      const glass=name==='glass', d=glass?.7:DEPTH;
      roof(rect(x0+ox+d,z0+oz+d,x1+ox-d,z1+oz-d).map(world),glass?top-1.4:top-.02,uv(glass?'concrete':'black').slice(0,3));
      // The upper side of the metal between the drawing and the front.
      if(!glass)walls(ring,(s,L)=>s.cap(0,L,top,-DEPTH,0,uv(name==='tan'?'copper':'steel')));
      else {
        // Cooling units and a stair house behind the slats.
        const mx=(x0+x1)/2+ox,mz=(z0+z1)/2+oz;
        k.box(rect(mx-5,mz-9,mx+5,mz+3).map(world),top-1.4,top+.6,'steel');
      }
      y+=h;
    });
  }
  const asset=await pack(k,png);
  return {asset,coll:[
    {pts:site.five,low:g-3,h:base},{pts:site.three,low:g-3,h:g+CORNER},
    ...site.towers.map(({plan})=>({pts:rect(...plan),low:base-1,h:g+HEIGHT})),
  ]};
}
