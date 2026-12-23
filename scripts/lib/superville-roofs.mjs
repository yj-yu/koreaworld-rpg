// Open white roof grilles follow the three long sides of A and B,
// and all four walls of C and D. The deck and well below each grille
// keep their existing footprint, clearance and collision height.
const ivory=0xe9e8df,steel=0x728183,shade=0x435158,trim=0xaaa99e;
const {max,min,round,cos,sin,PI}=Math;

function screen(k,w,start,end,y){
  const {p,extrusion:rib,surface,cap}=w;
  const edge=-1.04,back=-5.45,h=y+3.41;
  const outline=[[start,edge],[end,edge],[end,back],[start,back]].map(([u,d])=>{
    const [x,,z]=p(u,0,d);
    return [x,z];
  });
  const sides=k.tier(outline,y,h,shade);
  for(const [i,f] of sides.entries()){
    const l=f.length;
    if(i%2){
      f.surface(0,l,y,h,0,trim);
      f.surface(.48,l-.48,y+.21,h-.18,.031,k.uv('vent'));
    }else{
      f.surface(0,l,y,h,0,k.uv(i===0?'crown':'grid',0,1,.25,0));
      const count=round(l/3.75);
      for(let j=0;j<=count;j++){
        const x=l*j/count;
        f.surface(x-.086,x+.086,y,h,.068,ivory);
      }
    }
  }
  const [a,b,c,d]=k.uv('grid');
  cap(start,end,h+.024,back,edge,[a,d,c,b]);
  for(const t of [back,edge]){
    rib(start-.17,end+.17,h-.22,h+.34,t-.102,t+.102,ivory,ivory,steel);
    surface(end+.17,start-.17,h-.22,h+.34,t-.105,ivory);
  }
  const n=max(1,round((end-start)/1.28));
  // Over the taller three-sided blocks the centre of the grille
  // projects beyond the glazing. The open tips show from street level.
  const overhang=k.site.wing==='a'||k.site.wing==='b';
  const first=Math.ceil(n*.264),last=n-first;
  const at=i=>start+(end-start)*i/n;
  if(overhang){
    const l=at(first)-.19,r=at(last)+.19;
    rib(l,r,h+.021,h+.34,.173,.37,ivory,ivory,steel);
    surface(r,l,h+.021,h+.34,.173,trim);
  }
  for(let i=0;i<=n;i++){
    const u=at(i),extended=overhang&&i>=first&&i<=last;
    const to=extended?.24:edge;
    cap(u-.087,u+.087,h+.305,back,to,ivory);
    k.detail(()=>{
      w.end(u-.087,h+.024,h+.305,back,to,steel);
      w.end(u+.087,h+.024,h+.305,to,back,ivory);
      if(extended)cap(u-.087,u+.087,h+.024,to,edge,ivory);
    });
  }
  k.detail(()=>{
    for(const depth of [-4.31,-3.24,-2.18])
      cap(start,end,h+.237,depth-.068,depth+.068,ivory);
  });
  k.volume(outline,h,h+.34);
}

// Two inlets, metal sides and a shallow slatted screen on top. Model
// the individual bars only at the closer of the two mesh ranges.
export function fans(k,x,z,w,d,y,height){
  const h=y+height;
  const [a,b,c,e]=[x-w/2,x+w/2,z-d/2,z+d/2];
  k.block(a,b,c,e,y,h,steel,trim);
  for(const t of [-1,1]){
    const u=x+t*w*.246,r=min(w*.198,d*.393);
    k.roof(k.circle(u,z,r,12),h+.023,shade);
    k.detail(()=>{
      for(let j=-3;j<=3;j++){
        const q=u+j*r*.252,span=Math.sqrt(r*r-(q-u)**2);
        k.roof(k.rect(q-.036,q+.036,z-span,z+span),h+.063,ivory);
      }
    });
  }
  k.detail(()=>{
    for(const f of k.sides(k.rect(a,b,c,e)))
      f.surface(.12,f.length-.12,y+.14,h-.12,.037,k.uv('vent'));
  });
}

// The air photos show two differently turned markings inside the round
// rings on A and B. Keep the walkable extents square and change only the
// angle of the painted H. The two shorter towers use the same bearing.
function landingPad(k,x,z,w,h,wing){
  const half=w/2,r=w*.315,paint=0xf4f2df;
  const l=x-half,b=x+half,a=z-half,e=z+half;
  k.block(x-w*.32,x+w*.32,z-w*.32,z+w*.32,h-1.76,h-.47,steel,shade);
  for(const i of [-1,1])for(const j of [-1,1]){
    const u=x+i*(half-1.1),v=z+j*(half-1.1);
    k.block(u-.176,u+.176,v-.176,v+.176,h-1.76,h-.49,trim);
  }
  k.block(l,b,a,e,h-.5,h-.024,ivory,0x4b885d);
  k.face([[l,h-.5,a],[b,h-.5,a],[b,h-.5,e],[l,h-.5,e]],shade);
  const outer=k.circle(x,z,r,36),inner=k.circle(x,z,r-.264,36);
  for(const [i,p] of outer.entries()){
    const j=(i+1)%outer.length;
    k.face([p,inner[i],inner[j],outer[j]].map(([u,v])=>[u,h,v]),paint);
  }
  const angle=(wing==='a'?-27:wing==='b'?27:0)*PI/180;
  const mark=(a,b,c,d)=>k.roof(k.rect(a,b,c,d).map(([u,v])=>
    [x+u*cos(angle)-v*sin(angle),z+u*sin(angle)+v*cos(angle)]),h,paint);
  for(const s of [-1,1])mark(-r*.54,r*.54,s*r*.39-.195,s*r*.39+.195);
  mark(-.184,.184,-r*.39+.195,r*.39-.195);
  return [l,b,a,e];
}

export function crown(k,faces,roof){
  const {landing:[x,z],h,wing}=k.site;
  const triangle=wing==='a'||wing==='b';
  for(const w of faces){
    k.edge(w,0,w.length,roof,.69);
    if(w.length>22){
      const inset=triangle?4.45:3.81;
      screen(k,w,inset,w.length-inset,roof);
    }
  }
  const w=triangle?12.41:13.54;
  const core=[x-4.62,x+4.62,z-4.98,z+4.98];
  k.shed(core,roof,h-1.76);
  k.proxy(core,roof,h-1.76,0xe4e1d4,0);
  const [l,r,a,b]=landingPad(k,x,z,w,h,wing);
  k.volume(k.rect(x-w*.32,x+w*.32,z-w*.32,z+w*.32),h-1.76,h-.47);
  k.volume(k.rect(l,r,a,b),h-.5,h,0);
  k.proxy([l,r,a,b],h-1.76,h,0x6e987b,0);
  if(!triangle){
    for(const a of [x-8.52,x-3.1,x+2.33]){
      const t=z-9.26;
      fans(k,a,t,4.71,3.66,roof,1.72);
      k.volume(k.rect(a-2.36,a+2.36,t-1.83,t+1.83),roof,roof+1.79);
    }
  }
}
