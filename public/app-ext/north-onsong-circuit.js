// The miniature roads fit the unoccupied ground inside w1183790040.
// The four small buildings to the south and the street outside stay put.
export const axis=2.69,line=-2.53,west=-20.64,east=-12.47,radius=5.04;
export const chalk=0xfff8de,amber=0xffc62a,pitch=0x54585b,paving=0xbebaaa;
const {cos,sin,PI}=Math;
const curb=0xede3d4;

export function roadKit(k,floor){
  const pt=([x,z],h)=>[x,h+floor(x,z),z];
  function slab(a,b,c,d,h,col){
    const turn=(b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
    if(turn>0)k.face(pt(a,h),pt(d,h),pt(c,h),pt(b,h),col);
    else k.face(pt(a,h),pt(b,h),pt(c,h),pt(d,h),col);
  }
  const rect=(u,v,w,d,h,col)=>slab([u-w/2,v-d/2],[u-w/2,v+d/2],[u+w/2,v+d/2],[u+w/2,v-d/2],h,col);
  function road(u,v,x,z,half=1.82,offset=.038,cuts=[],parking=false){
    const len=Math.hypot(x-u,z-v),d=(x-u)/len,f=(z-v)/len;
    const p=(l,t)=>[u+d*l-f*t,v+f*l+d*t];
    const strip=(a,b,l,r,h,col)=>slab(p(a,l),p(a,r),p(b,r),p(b,l),h,col);
    const n=Math.ceil(len/3.2);
    for(let i=0;i<n;i++){
      const a=i*len/n,b=(i+1)*len/n;
      strip(a,b,-half,half,offset,pitch);
      for(const s of [-1,1]){
        const edge=(l,r)=>{
          if(l>=r)return;
          strip(l,r,s*half,s*(half+.49),offset,paving);
          strip(l,r,s*(half-.132),s*(half-.063),offset+.013,curb);
        };
        if(parking&&s===1){
          edge(a,Math.min(b,16.543-u));
          edge(Math.max(a,25.596-u),b);
        }else edge(a,b);
        let l=a;
        for(const stop of cuts){
          const r=Math.min(b,stop-.944);
          if(l<r)strip(l,r,s*.031,s*.073,offset+.013,amber);
          l=Math.max(l,stop+.944);
        }
        if(l<b)strip(l,b,s*.031,s*.073,offset+.013,amber);
      }
    }
  }
  function ring(x,z,r,R,h,col,from=0,to=PI*2,n=28){
    const point=(i,a)=>[x+cos(from+(to-from)*i/n)*a,z+sin(from+(to-from)*i/n)*a];
    for(let i=0;i<n;i++)slab(point(i,r),point(i+1,r),point(i+1,R),point(i,R),h,col);
  }
  return {...k,floor,slab,rect,road,ring};
}

export const lane=.677,bend=radius-lane;
export const run=east-west,turn=PI*bend,lap=(run+turn)*2;
export function position(s){
  s=(s+lap)%lap;
  if(s<run)return [west+s,line+lane,0];
  s-=run;
  if(s<turn){
    const a=s/bend;
    return [east+bend*sin(a),line+lane+bend*(1-cos(a)),a];
  }
  s-=turn;
  if(s<run)return [east-s,line+radius*2-lane,PI];
  const a=PI+(s-run)/bend;
  return [west+bend*sin(a),line+lane+bend*(1-cos(a)),a];
}

export function roads(k){
  const {road,ring,rect}=k;
  road(axis,-41.93,axis,line-4.34,2.04,.038,[13.33,29.63]);
  road(axis+4.4,line,27.92,line,1.82,.038,[12.82-axis-4.4],true);
  // A straight taper leads from the oval to the practice circle.
  road(east,line,axis-4.39,line,1.39,.02,[-.2]);
  road(west,line,east,line,1.39);
  road(east,line+2*radius,west,line+2*radius,1.39,.038,[3.8]);
  for(const end of [0,1]){
    const x=end?west:east,z=line+radius,a=(end-.5)*PI;
    ring(x,z,radius-1.39,radius+1.39,.038,pitch,a,a+PI,18);
    for(const s of [-1,1]){
      ring(x,z,radius+s*1.39,radius+s*1.88,.038,paving,a,a+PI,18);
      ring(x,z,radius+s*1.246,radius+s*1.317,.052,chalk,a,a+PI,18);
      ring(x,z,radius+s*.031,radius+s*.073,.052,amber,a,a+PI,18);
    }
  }
  ring(axis,line,2.14,5.43,.067,pitch,0,2*PI,36);
  ring(axis,line,2.32,2.4,.081,amber);
  for(let i=0;i<12;i++){
    const a=i*PI/6;
    if(i!==0&&i!==6&&i!==9)ring(axis,line,5.26,5.36,.081,chalk,a-.184,a+.184,3);
  }
  // Parking practice at the eastern end.
  for(let i=0;i<4;i++){
    const x=17.67+2.27*i;
    rect(x,1.825,2.272,5.106,.039,0x707579);
    rect(x-1.076,1.825,.067,5.106,.055,chalk);
    rect(x,4.331,2.269,.092,.055,chalk);
  }
  // Four zebra crossings. Keep the stop bars short of the stripes.
  for(const [x,z] of [[axis,-28.6],[axis,-12.3]]){
    for(let i=-4;i<=4;i++)rect(x+i*.417,z,.222,1.313,.061,chalk);
    rect(x-.972,z-1.254,1.678,.124,.062,chalk);
    rect(x+.972,z+1.254,1.678,.124,.062,chalk);
  }
  for(let i=-3;i<=3;i++)rect(12.82,line+i*.469,1.412,.246,.062,chalk);
  rect(11.57,line+.88,.118,1.489,.062,chalk);
  for(let i=-3;i<=3;i++)rect(east-3.8,line+radius*2+i*.371,.832,.18,.062,chalk);
  rect(east-2.9,line+radius*2-.66,.126,1.112,.062,chalk);
}
