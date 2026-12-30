// Stone, aluminium, light behind glazing and reflections for Seoul Maru.
// Measurements and colours are estimates. One small day and night atlas.
import { displayAtlas } from './myeong-retail.mjs';
import { signStrips } from './sign-strokes.mjs';

const noise = (i,j) => {
  const n = Math.imul(i+179,11939) ^ Math.imul(j-13,917405);
  return ((Math.imul(n ^ (n>>>15),1471631) >>> 7) & 255) / 255;
};
const rgb = (c,f) => c.map(v => Math.max(0,Math.min(255,Math.round(v*f))));
const plain = {
  chalk:[222,219,206], white:[236,235,226], joint:[120,124,120], grey:[170,169,162], dark:[55,61,58],
  metal:[109,118,116], chrome:[176,188,183], bronze:[108,92,69], ink:[50,51,47],
  post:[71,80,77], stone:[193,190,180],
  ivory:[208,202,185], black:[26,33,32], mesh:[100,109,103], wood:[154,117,84],
  ochre:[144,104,70], teal:[76,111,116], milky:[149,172,171], frost:[114,137,137],
  light:[247,231,195], line:[220,213,195], led:[226,237,230], pearl:[226,222,200],
};
const glowing = {light:[255,214,147], line:[130,103,74], led:[205,229,226], pearl:[64,54,43]};

export function maruAtlas() {
  const sheet=displayAtlas(256,256), {cell,uv}=sheet;
  const texture=(name,x,y,w,h,base,fn,lamp=()=>[0,0,0])=>
    cell(name,x,y,w,h,(u,v,i,j)=>[rgb(base,fn(u,v,i,j)),lamp(u,v,i,j)]);
  for (const [k,[name,c]] of Object.entries(plain).entries())
    cell(name,8*(k%32),0,8,8,()=>[c,glowing[name]||[0,0,0]]);

  // The deck is laid in a stretcher bond, with a finer aggregate and pale
  // patches on individual stones. The geometry repeats the tile in metres.
  texture('paving',0,8,128,96,[213,209,196],(u,v,i,j)=>{
    const row=Math.floor(v*8), x=u*6+.5*(row%2);
    const cut=Math.abs(x-Math.round(x))<.029 || Math.abs(v*8-Math.round(v*8))<.039;
    return (cut?.775:.926+.112*noise(Math.floor(x),row)) + .065*(noise(i,j)-.5)
      + .032*(noise(i>>2,j>>2)-.5);
  },()=>[5,5,4]);
  texture('granite',128,8,64,96,[197,194,182],(u,v,i,j)=>{
    const band=Math.max(0,(v-.7)/.3);
    return .955+noise(i,j)*.115+.03*noise(i>>1,j>>3)-band*(.075+.145*noise(i>>1,7));
  },()=>[5,4,3]);
  texture('treads',192,8,64,96,[183,181,170],(u,v,i,j)=>
    .925+.115*noise(i,j)+.02*noise(i>>2,j>>2)+.05*(1-v),()=>[8,7,5]);

  // Sparse dry grass interspersed with soil. The actual planting and the
  // exhibitions change. Leave the walk over the roof unobstructed.
  texture('turf',0,104,96,96,[151,148,97],(u,v,i,j)=>
    .66+.36*noise(i,j)+.16*noise(i>>2,j>>1)+.15*noise(i>>3,j>>3),()=>[3,4,2]);
  for (let n=0;n<3;n++) {
    const color=[[53,76,82],[68,91,91],[40,56,62]][n];
    texture('pane'+n,96+52*n,104,52,96,color,(u,v,i,j)=>{
      const ridge=.41+.22*noise((i>>2)+n,4), sky=v<ridge;
      const shade=sky?1.27:.77+noise(i>>1,8)*.17;
      return shade*(.65+v*.24+.12*noise(i,15))+.15*(u<.045||u>.92)+.08*noise(i,j);
    },(u,v,i,j)=>{
      const lamp=v>.15&&v<.185&&u>.18&&u<.76;
      if (lamp) return n===2?[74,77,67]:[235,192,128];
      const cabinet=(v>.53&&v<.56)||(v>.71&&v<.74);
      const f=(cabinet?.37:.5+noise(i>>4,n)*.25)*(.82+.14*noise(i>>2,j>>4))*(1-.37*v);
      return rgb([[115,91,58],[168,130,87],[36,47,48]][n],f);
    });
  }
  texture('aluminium',0,200,88,56,[172,174,165],(u,v,i,j)=>
    .87+.18*v+.06*noise(i>>3,j),()=>[6,6,5]);
  texture('soffit',88,200,88,56,[199,192,174],(u,v,i,j)=>
    .87+.13*noise(i>>3,j>>3)+.05*noise(i,j),(u,v)=>rgb([56,45,32],.27+.73*Math.exp(-8*((u-.5)**2+(v-.5)**2))));
  texture('fascia',176,200,80,56,[222,219,206],(u,v,i,j)=>
    1-.016*v-.012*noise(i,j),(u,v)=>rgb([100,87,68],(.48+.52*v)*Math.exp(-30*(u-.37)**2)));
  const samples=new Map();
  const paint=c=>{
    if(typeof c!=='string')return c;
    // A constant swatch needs one sample, even at sharp corners. Keep full
    // coordinates on every patterned tile, including the day/night windows.
    if(!samples.has(c))samples.set(c,Object.hasOwn(plain,c)?uv(c,.5,.5,.5,.5):uv(c));
    return samples.get(c);
  };
  return {paint,png:sheet.png};
}

// Hand-drawn strokes for the civic building name. No ad copy or logotypes.
// Each digit in a pair is a coordinate on a 16 by 16 grid.
const glyphs={
  서:'51 19/52 89/e1 ed/96 e6',울:'51 a1 c3 a5 55 33 51/07 e7/77 79/29 c9 cb 2b 2e ce',
  도:'c1 31 38 c8/78 7d/0d ed',시:'51 1a/54 9a/d1 dd',
  건:'11 81 87/85 d5/d0 d9/3a 3e de',축:'51 91/13 d3/73 17/73 d7/09 e9/79 7b/2b cb ce',
  전:'11 91/51 18/53 98/95 d5/d0 d9/3a 3e de',관:'11 81 86/48 44/08 98/c1 c9/c5 f5/3a 3d de',
  S:'91 21 13 16 87 9a 8d 1d',E:'91 11 1d 9d/17 87',O:'31 71 93 9b 7d 3d 1b 13 31',
  U:'11 1b 3d 7d 9b 91',L:'11 1d 9d',H:'11 1d/91 9d/17 97',A:'1d 51 9d/39 79',
  F:'91 11 1d/17 87',R:'1d 11 71 93 95 77 17/57 9d',B:'11 71 93 95 77 17 1d 7d 9b 99 77/11 17',
  N:'1d 11 9d 91',I:'51 5d',M:'1d 11 58 91 9d',C:'91 31 13 1b 3d 9d',T:'11 91/51 5d',
  '&':'ad 24 32 62 74 17 1b 3d 6d a8',
};

export function inscription(draw,mid,y) {
  const word='서울도시건축전시관  SEOUL HALL OF URBANISM & ARCHITECTURE';
  const advance=c=>c===' '?.146:c.charCodeAt(0)>255?.302:c==='I'?.119:.214;
  let x=mid-Array.from(word).reduce((s,c)=>s+advance(c),0)/2;
  for(const c of word) {
    const step=advance(c);
    if(c!==' ') {
      const ko=c.charCodeAt(0)>255, scale=ko?.017:.015;
      const point=([u,v])=>[x+step/2+(u-(ko?7:5))*scale,y+(v+7)*scale];
      for(const part of glyphs[c].split('/'))
        for(const strip of signStrips(part,ko?.54:.57))draw(strip.map(point));
    }
    x+=step;
  }
}
