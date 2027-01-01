// Longitudinal station x increases from the west bank. A small dogleg in
// each mapped axis is visible at the kerb. The road worker lays both paths.
import { spans, roadway, footway } from '../../public/app-ext/north-spans.js';
import { tint, mix } from './model-kit.mjs';

const sides=[-1,1];
const ash=0x737f87, steel=0x87929a, bright=0xbec8ca, dark=0x49545f, black=0x363d43;
const ivory=0xebe3cc, dry=0xc4b297, wet=0x6a645a, stone=0xb8ac99;
const gold=10, scarlet=11, cobalt=12, white=13;
function bridge(m) {
  const q=spans[m.site.key], wide=q===spans.okryuSpan;
  const {span:L,edge}=q, z=wide?1.968:-1.377, joint=wide?-54.033:-69.148;
  const axis=x=>z*(x<joint?(x+L)/(joint+L):(L-x)/(L-joint));
  const deck=x=>roadway(q,x)-m.site.y;
  const p=(x,h,v)=>[x,deck(x)+h,axis(x)+v];
  const curb=(x,s)=>footway(q,x,s)-roadway(q,x);
  // Sloping strips follow the same centre line as the two end faces.
  function strip(a,b,v,w,h,k,color,tex=0,end=k) {
    m.face(p(a,h,v),p(b,h,v),p(b,end,w),p(a,k,w),color,tex);
  }
  function path(a,b,s,h,v){
    const z=s*v;
    return [p(a,curb(a,s)+h,z),p(b,curb(b,s)+h,z)];
  }
  function skin(a,b,s,v,h,k,tint,tex=0){
    const [i,j]=path(a,b,s,h,v),[r,t]=path(a,b,s,k,v);
    m.face(i,j,t,r,tint,tex);
  }
  // The basements are buried in the river bed. Clipped corners become
  // rounded cutwaters in the near model.
  function pier(x){
    const B=wide?11.71:4.28, a=wide?1.89:1.67;
    const top=deck(x)-(wide?4.53:1.86),bottom=-m.site.y+.14, n=m.near?8:2;
    function band(r,t,y,h,c,tex=0) {
      const point=(s,i,w,H)=>{
        const u=Math.PI*i/n;
        return [x+s*w*Math.cos(u),H,axis(x)+s*(B+w*Math.sin(u))];
      };
      for(const s of sides)for(let i=-1;i<n;i++){
        const end=(j,w,H)=>j<0?point(-s,n,w,H):point(s,j,w,H);
        const l=end(i,r,y),u=end(i+1,r,y),v=end(i+1,t,h),w=end(i,t,h);
        const cols=tex&&i<0?Math.ceil(B*.61):1;
        for(let j=0;j<cols;j++){
          const a=j/cols,b=(j+1)/cols;
          m.face(mix(l,u,a),mix(l,u,b),mix(w,v,b),mix(w,v,a),
            tint(c,1-.043*(i%3)),tex);
        }
      }
    }
    // At the east bank the path turns under the south side of
    // the last support. Its opening and stonework are estimates.
    const gateway=!wide && x>220;
    if(gateway) {
      const z=axis(x),soffit=top-.54;
      for(const [left,right] of [[z-5.81,.77],[4.16,z+5.81]]){
        const mid=(left+right)*.5, width=right-left;
        m.box(x,mid,a*2,width,bottom,soffit+.03,stone,m.near?7:0,3.6,4.2);
        m.rect(x,mid,a*2,width,soffit);
        if(m.near) {
          m.box(x,mid,a*2+.16,width+.14,soffit-.32,soffit-.16,ash);
          m.box(x,mid,a*2+.33,width+.29,soffit-.16,soffit+.01,dry);
        }
      }
      m.box(x,z,a*2+.28,11.84,soffit,top+.08,stone);
      m.face([x-1.81,soffit,z-5.92],[x+1.81,soffit,z-5.92],
        [x+1.81,soffit,z+5.92],[x-1.81,soffit,z+5.92],tint(stone,.61));
    }else band(a+.26,a,bottom,top,wide?dry:stone,m.near?7:0);
    band(a+.13,a+.34,top,top+.42,ivory);
    m.box(x,axis(x),2*a+.78,B*2+1.33,top+.39,top+.56,stone);
    if(!m.near)return;
    if(!gateway)band(a+.57,a+.46,bottom-.16,bottom+1.61,wet,7);
    if(!gateway)band(a+.46,a+.233,bottom+1.61,bottom+1.81,stone);
    if(!gateway)band(a+.156,a+.158,top-.34,top-.18,tint(stone,.72));
    for(const s of sides){
      const v=B+a+.16;
      if(!gateway)m.rect(x,axis(x)+s*(B+.42),2*a,a*2,top+.48);
      for(const r of sides){
        const u=x+.66*r;
        m.box(u,axis(x)+s*(v-.42),.64,.83,top+.49,top+.79,dark);
      }
    }
    m.rect(x,axis(x),2*a,B*2,top+.52,gateway?top-.54:undefined);
  }
  // Continuous inner gutter, sloped fascia, cable trays, cap and infill.
  // A foot traveller can see the water through the uprights.
  function rail(a,b,s,major) {
    const v=edge-.116,d=b-a;
    const [i,j]=path(a,b,s,-.015,edge),[k,l]=path(a,b,s,-.58,edge);
    m.face(k,l,j,i,wide?dry:dark,m.near?8:0);
    skin(a,b,s,v,1.055,1.18,wide?ivory:steel);
    if(!m.near)return;
    m.face(k,l,p(b,-.77,s*(edge-(wide?4.51:2.61))),p(a,-.77,s*(edge-(wide?4.51:2.61))),black);
    const x=(a+b)/2, y=deck(x)+curb(x,s);
    m.rect(x,axis(x)+v*s,d+.037,.188,y+1.174,y-.424);
    skin(a,b,s,edge+.023,-.121,.019,wide?ivory:ash);
    skin(a,b,s,v-.126,.019,.118,wide?stone:dark);
    const [e,f]=path(a,b,s,.119,v-.126),[g,h]=path(a,b,s,.119,edge);
    m.face(e,f,h,g,wide?ivory:steel);
    m.beam(...path(a,b,s,1.121,v-.036),.113,wide?ivory:ash);
    m.beam(...path(a,b,s,.915,v),.052,wide?dry:dark);
    m.beam(...path(a,b,s,.214,v),.072,wide?ivory:dark);
    if(!wide)m.beam(...path(a,b,s,-.628,edge+.12),.093,0x544345);
    if(wide)for(const r of [.438,.654])
      m.beam(...path(a,b,s,r,v),.043,bright);
    const n=wide?3:2;
    for(let j=0;j<n;j++){
      const r=a+d*j/n, w=wide?.25:.109;
      const solid=!j&&major;
      const post=solid?w*1.46:w,V=axis(r)+s*v,H=deck(r)+curb(r,s);
      m.box(r,V,post,post+.039,H+.079,H+1.202,wide?dry:ash,0,0,0,wide?ivory:bright);
      if(solid)m.box(r,V,post+.12,post+.095,H+1.16,H+1.264,wide?ivory:steel);
      if(wide)continue;
      for(let t=1;t<12;t++){
        const u=r+t*d/n/12,h=deck(u)+curb(u,s),o=axis(u)+s*v;
        const w=.025;
        m.face([u-w,h+.173,o],[u+w,h+.173,o],[u+w,h+1.072,o],[u-w,h+1.072,o],dark);
      }
    }
  }
  return {p,deck,axis,curb,L,edge,strip,pier,rail,skin};
}

// Ten through trusses. Eight panels between bearings, two counters at
// midspan. End posts slope inward to the first overhead cross frame.
export function taedongSpan(m){
  const {p,deck,axis,L,strip,pier,rail}=bridge(m);
  const gap=.86, bays=10, pitch=2*L/bays;
  const heights=[.42,6.43,7.83,8.67,8.95,8.67,7.83,6.43,.42];
  // Flat webs retain the full silhouette at distance. Up close the
  // girders have flanges, weathered edges, splice plates and rivet heads.
  function member(a,b,w,depth,s,c,lights=false) {
    const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy);
    function v(q,k,d){return [q[0]-dy*k/l,q[1]+dx*k/l,q[2]+s*d];}
    function face(i,j,u,o,color,tex=0){
      m.face(v(a,i,j),v(b,i,j),v(b,u,o),v(a,u,o),color,tex);
    }
    const h=w*.5,d=depth*.5;
    face(-h,d,h,d,c,m.near?9:0);
    if(lights){
      // A broad, continuous wash on the upper steel keeps the thin row
      // of lamps visible across the water. The two sloping ends stay dark.
      if(Math.abs(dy)<2.1){
        face(h-.282,d+.049,h+.034,d+.049,0xe1dfd5,gold);
        face(h+.032,-d-.046,h+.032,d+.046,0xe6e6dc,gold);
        if(m.near)face(h-.123,-d-.03,h+.03,-d-.03,0xe6e4dc,gold);
      }
    }
    if(!m.near)return;
    face(-h,-d,h,-d,tint(c,.89),9);
    face(h,-d-.05,h,d+.05,bright);
    face(-h,-d-.05,-h,d+.05,tint(c,.57));
    if(depth>.31)for(const t of sides)face(h*t,d+.044,(h-.048)*t,d+.044,t>0?bright:ash);
  }
  function joint(x,h,v,s,n) {
    const a=n?.51:.42,u=n?.321:.264;
    for(const t of sides){
      const z=v+.238*t,w=[x-a,x-.44*a,x+.58*a,x+a];
      m.face(p(w[0],h-u,z),p(w[3],h-u,z),p(w[2],h+u,z),p(w[1],h+u,z),0xc2c7c7,9);
      if(t===s)m.face(p(w[0],h-u,z+t*.026),p(w[3],h-u,z+t*.026),
        p(w[3],h-u+.066,z+t*.026),p(w[0],h-u+.066,z+t*.026),dark);
    }
  }
  for(let j=1;j<bays;j++)pier(pitch*j-L);
  for(let j=0;j<bays;j++){
    const start=pitch*j-L, x=i=>start+gap+i*(pitch-gap*2)/8;
    const low=(i,z)=>p(x(i),.234,z), top=(i,z)=>p(x(i),heights[i],z);
    for(const s of sides){
      const v=3.961*s;
      for(let i=0;i<8;i++){
        const a=start+i*pitch/8,b=start+(i+1)*pitch/8;
        rail(a,b,s,i%4===0);
        member(top(i,v),top(i+1,v),.438,.422,s,steel,true);
        if(i>0&&i<7) {
          if(i<=4)member(top(i,v-.042*s),low(i+1,v-.042*s),.222,.196,s,ash);
          if(i>=3)member(top(i+1,v+.071*s),low(i,v+.071*s),.222,.184,s,steel);
        }
        if(i>0)member(top(i,v),low(i,v),.252,.284,s,steel);
        if(m.near) {
          joint(x(i),heights[i],v,s,i===0);
          if(i)joint(x(i),.414,v,s,true);
          // Flared metal shoes are clear of the 2 m outside footway.
          m.box(x(i),axis(x(i))+v,.63,.627,.033+deck(x(i)),.346+deck(x(i)),dark);
          m.beam(p(x(i),-.863,v),p(x(i),-.62,5.88*s),.201,black);
        }
      }
      strip(start,start+pitch,v,v,-1.394,.228,dark,m.near?9:0);
      strip(start,start+pitch,v+s*.139,v+s*.139,-.335,.462,ash);
      strip(start,start+pitch,6.116*s,6.116*s,-.41,-.147,0xabaeb1,j%2===0?scarlet:cobalt);
      if(m.near){
        const u=x(4),v=axis(u)+5.998*s,h=deck(u);
        m.box(u,v,.137,.137,h+1.216,h+1.384,ash);
        m.box(u,v,.065,.065,h+1.184,h+2.542,ash);
        for(const sign of sides)m.face([u-.121,h+2.341,v+.087*sign],[u+.121,h+2.341,v+.087*sign],
          [u+.121,h+2.67,v+.087*sign],[u-.121,h+2.67,v+.087*sign],ivory,white);
      }
      if(m.near){
        joint(x(8),heights[8],v,s,true);
        for(const c of [-1,1]){
          strip(start,start+pitch,v+c*.159,v+c*.159,.049,.517,steel,9);
          strip(start,start+pitch,v-.214,v+.214,c>0?.515:-1.394,c>0?.515:-1.394,c>0?bright:black);
        }
        // Leave passing room at either end and a gap between trusses.
        const mid=start+pitch*.5;
        for(const x of [mid-pitch*.25,mid+pitch*.25])
          m.rect(x,axis(x)+v,pitch*.5-.01,.383,deck(x)+5.6,deck(x)-.11);
      }
    }
    for(let i=1;i<=7;i++){
      const a=top(i,-3.963),b=top(i,3.963);
      m.face(a,b,[b[0],b[1]-.22,b[2]],[a[0],a[1]-.22,a[2]],ash);
      if(!m.near)continue;
      m.beam(a,b,.214,steel);
      if(i<7)for(const s of sides)m.beam(top(i,-3.824*s),top(i+1,3.824*s),.111,ash);
      if(i===1||i===7){
        m.beam(p(x(i),5.752,-3.884),p(x(i),5.752,3.884),.161,dark);
        for(const s of sides)m.beam(p(x(i),4.624,s*3.934),p(x(i),5.817,s*2.726),.101,steel);
        for(let n=0;n<14;n++){
          const z=k=>7.758*(k/14-.5),h=k=>k%2?5.794:6.422;
          m.beam(p(x(i),h(n),z(n)),p(x(i),h(n+1),z(n+1)),.082,ash);
        }
      }
      if(i%2===0){
        const k=x(i),h=deck(k)+heights[i]-.133,v=axis(k);
        m.box(k,v,.419,1.42,h-.182,h,black);
        m.face(p(k,heights[i]-.345,-.605),p(k+.352,heights[i]-.345,-.605),
          p(k+.352,heights[i]-.345,.605),p(k,heights[i]-.345,.605),ivory,white);
      }
    }
  }
}

// The low concrete crossing has a different rhythm. The haunches deepen
// at the piers, with a short approach from either bank. Each curved double
// lamp also supports a contact-wire arm on the road side.
export function okryuSpan(m) {
  const {p,deck,axis,L,edge,pier,rail,strip}=bridge(m);
  // Keep the two bank roads and paths clear of the bearing blocks.
  const bearings=Array.from({length:10},(_,i)=>-308.24+i*(308.24+295.6)/9);
  const shade=0x878379;
  const pole=10.612;
  function beam(a,b,w,c){m.beam(a,b,w,c);}
  function lamp(x,s){
    const v=s*pole;
    const A=(h,d=0)=>p(x,h,v-s*d);
    if(!m.near) {
      const a=A(.111),b=A(9.248),u=A(9.88,3.74);
      const shift=([x,h,z])=>[x+.152,h,z+.116*s];
      m.face(a,b,shift(b),shift(a),ash);
      m.face(b,u,shift(u),shift(b),dark);
      return;
    }
    const base=deck(x),w=axis(x)+v;
    m.ring(x,w,.265,.265,base+.088,.21,.21,base+.66,steel,7);
    m.ring(x,w,.129,.129,base+.58,.07,.07,base+9.865,bright,6);
    m.rect(x,w,.416,.396,base+9.82,base+.044);
    function arc(path,d,c){
      for(let i=1;i<path.length;i++)beam(A(...path[i-1]),A(...path[i]),d,c);
    }
    for(const j of [0,1]){
      const h=7.055+.762*j,t=8.87+j*.762,dist=2.288+j*.963;
      arc([[h,0],[h+.344,-.412],[h+.775,-.464],[h+1.039,-.351],[h+1.307,0],[t,dist]],.071,steel);
      const b=A(t,dist);
      m.ring(b[0],b[2],.167,.475,b[1],.088,.308,b[1]+.138,ash,6);
      m.face(A(t-.031,dist-.423),[x+.141,b[1]-.031,b[2]],
        A(t-.031,dist+.423),[x-.141,b[1]-.031,b[2]],0xfff8dd,white);
    }
    // A smaller hanging fixture lights the footway.
    arc([[2.536,0],[2.794,.242],[3.177,.266],[3.494,.039],[3.473,-1.033],[3.251,-1.033]],.068,ash);
    const z=w+s*1.033;
    m.ring(x,z,.19,.19,base+3.106,.053,.053,base+3.247,steel,6);
    m.ring(x,z,.082,.082,base+2.932,.145,.145,base+3.105,ivory,6);
    beam(A(6.183),A(6.183,5.151),.084,dark);
    beam(A(8.157),A(6.218,4.521),.046,ash);
    for(const d of [3.801,4.488]){
      const point=A(6.083,d);
      m.disc(x,point[2],.128,point[1]-.136,point[1]+.105,black,6);
      beam(A(6.081,d),A(5.823,d),.062,black);
    }
  }
  for(const x of bearings)pier(x);
  for(const s of sides) {
    const v=(edge-.72)*s;
    const stations=[-L];
    for(const [i,x]of bearings.entries()){
      if(i)stations.push((x+bearings[i-1])*.5);
      stations.push(x);
    }
    stations.push(L);
    for(let i=0;i<stations.length-1;i++){
      const a=stations[i],b=stations[i+1];
      lamp(a,s);
      if(m.near){
        for(const d of [3.801,4.488]){
          const z=s*(pole-d),u=(a+b)*.5;
          beam(p(a,5.844,z),p(u,5.722,z),.035,dark);
          beam(p(u,5.722,z),p(b,5.844,z),.035,dark);
        }
      }
      const foot=i%2?a:b;
      const n=m.near?Math.ceil((b-a)/6.5):4;
      const soffit=x=>-1.426-2.629*(1-Math.abs(x-foot)/(b-a))**2;
      for(let j=0;j<n;j++){
        const x=a+(b-a)*j/n,r=a+(b-a)*(j+1)/n;
        const lo=soffit(x),hi=soffit(r);
        rail(x,r,s,j===0);
        strip(x,r,v,v,-.51,lo,dry,m.near?8:0,hi);
        const u=v-2.317*s;
        m.face(p(x,lo,v),p(r,hi,v),p(r,hi,u),p(x,lo,u),shade);
        if(!m.near)continue;
        m.face(p(x,lo,u),p(r,hi,u),p(r,-.586,u),p(x,-.586,u),stone,8);
        m.face(p(x,lo,v+.035*s),p(r,hi,v+.035*s),
          p(r,hi+.213,v+.035*s),p(x,lo+.213,v+.035*s),shade);
        m.face(p(x,lo,u-.024*s),p(x,-.631,u-.024*s),p(x,-.631,v),p(x,lo,v),shade);
        const dx=.054;
        m.face(p(x,lo,v+.03*s),p(x+dx,lo,v+.03*s),
          p(x+dx,-.54,v+.03*s),p(x,-.54,v+.03*s),shade);
      }
    }
    lamp(L,s);
  }
}
