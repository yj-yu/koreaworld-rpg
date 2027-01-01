// Whitewash, form marks and a service patch. No external texture.
export function paint(T){
  const n=192,a=new Uint8Array(n*n*4).fill(255);
  let state=1897;
  function random(){
    state=(Math.imul(state,1664525)+1013904223)>>>0;
    return state/4294967296;
  }
  const put=(u,v,d,w=0)=>{
    const p=((n-1-v)*n+u)*4;
    a[p]=Math.max(0,Math.min(255,d+w));
    a[p+1]=Math.max(0,Math.min(255,d));
    a[p+2]=Math.max(0,Math.min(255,d-w*1.6));
  };
  for(let u=0;u<170;u++){
    const seam=u%14,drip=9*random();
    const edge=59+1.3*Math.cos(.13*u)+2*random();
    for(let v=0;v<n;v++){
      const fleck=random(),pale=v>edge||v>edge-4&&fleck<.04;
      const dust=Math.max(0,v-162)*1.3;
      let t=pale?231:186;
      if(!pale&&v<58)t-=v%12===1?9:v%12===2?-8:0;
      if(pale&&fleck<.007)t-=68;
      if(seam===1)t+=10;
      if(seam===13)t-=8;
      put(u,v,t+(random()-.5)*(pale?31:22)-drip*(1-v/n)-dust,3+dust*.16);
    }
  }
  for(let i=0;i<590;i++){
    const u=random()*167|0,v=random()*188|0;
    const dark=v>64?165:130;
    put(u,v,dark,9);if(i%4===1)put(u+1,v,dark+29,5);
    put(u,v+1,dark+53,5);
  }
  const map=new T.DataTexture(a,n,n);
  map.colorSpace=T.SRGBColorSpace;
  map.minFilter=T.LinearMipmapLinearFilter;map.magFilter=T.LinearFilter;
  map.generateMipmaps=true;map.needsUpdate=true;
  const strip=new Uint8Array(64);
  strip.set([255,245,208,255],60);
  const pane=new T.DataTexture(strip,16,1);
  pane.needsUpdate=true;
  return new T.MeshLambertMaterial({map,vertexColors:true,side:T.DoubleSide,
    emissive:0xffedbc,emissiveMap:pane,emissiveIntensity:0});
}
