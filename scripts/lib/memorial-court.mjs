// Shared stone stairs, railings and entrance elevations for the two
// hillside memorials in Nam-gu, Busan. All coordinates are in metres.
import {addPolyFrustum,addStrut} from './heritage-park-kit.mjs';
import {letters,prism,toWorld} from './modern-kit.mjs';

export const memorialPalette={
  zinc:0x495962,coal:0x1e2c32,lead:0x343b43,black:0x14191e,brass:0xb59963,
  granite:0xc2bdb3,ash:0xa59f96,chalk:0xe0dfda,ivory:0xf4f2eb,fog:0xd3d2cb,
  pewter:0x7f8e95,steel:0x70818a,silver:0xc2cdd0,leaf:0x5c733f,ink:0x29353b,
  basalt:0x55535a,slate:0x696668,wood:0x895f41
};

// Keep each site's wall and walking records local to its builder.
export function memorialCourt({b,lit,glass},ry,skirt){
  const coll=[],plat=[];
  const {brass,granite,ash,chalk,fog,pewter,silver,ink,basalt}=memorialPalette;
  const projected=pts=>pts.map(p=>toWorld(...p,ry).map(n=>+n.toFixed(4)));
  const beam=(a,d,w,c)=>addStrut(b,a,d,w,c);
  const pole=(u,v,y,h,r,R,c,n=10)=>addPolyFrustum(b,{cx:u,cz:v,r0:r,r1:R,y0:y,y1:h,sides:n,hex:c});
  const face=(P,c)=>b.pushQuad(0,...P,c);
  const wall=(pts,h,low=skirt)=>coll.push({pts,h,...(low>skirt?{low}:{})});
  const solid=(pts,y,h,c,roofHex=c)=>{
    prism(b,pts,y,h,c,{bottom:y>skirt,roofHex});
    wall(pts,h,y);
  };
  const sign={pushQuad:(_,a,d,e,f)=>lit([a,d,e,f],'white')};
  // Each elevation has a different axis. A positive depth is towards
  // the observer. Keep the same frame for glazing, lettering and joints.
  function elevation([x,z],[X,Z]){
    const L=Math.hypot(X-x,Z-z),c=(X-x)/L,s=(Z-z)/L;
    const P=(u,y,d=0)=>[x+u*c-d*s,y,z+u*s+d*c];
    const point=(u,d=0)=>[x+u*c-d*s,z+u*s+d*c];
    const Q=(l,r,y,h,d=0)=>[P(l,y,d),P(r,y,d),P(r,h,d),P(l,h,d)];
    const tile=(l,r,y,h,d,k)=>face(Q(l,r,y,h,d),k);
    const plan=(l,r,a,d)=>[point(l,a),point(r,a),point(r,d),point(l,d)];
    function block(l,r,y,h,a,d,col){
      prism(b,plan(l,r,a,d),y,h,col,{bottom:true});
    }
    function word(text,u,y,d,h,hex,track=.14,w=.104,light=false){
      const [x,z]=point(u,d);
      letters(light?sign:b,text,{x,y,z,h,dir:[c,s],weight:w,track,depth:.017,hex});
    }
    function screen(l,r,y,h,d,n,j=1,first=0,spacer=0){
      glass(Q(l,r,y,h,d),n,j,first,spacer);
      for(let i=0;i<=n;i++){
        const t=l+i*(r-l)/n;
        tile(t-.036,t+.036,y,h,d+.022,silver);
      }
      for(let i=0;i<=j;i++){
        const t=y+(h-y)*i/j;
        tile(l-.032,r+.032,t-.061,t+.061,d+.04,pewter);
      }
    }
    return {L,P,Q,point,tile,block,plan,word,screen};
  }

  // Walking planes use world offsets even where the surrounding walls
  // follow the yaw of the model. Match the grade at all four corners.
  function surface(f,l,r,a,d,y,du=0,dv=0){
    const [x,z]=f.point(l,a),[x1,z1]=f.point(l+1,a);
    const c=x1-x,s=z1-z;
    const u=c*du-s*dv,v=s*du+c*dv;
    const [dx,dz]=toWorld(u,v,ry);
    plat.push({pts:projected(f.plan(l,r,a,d)),slope:[y-u*x-v*z,dz,0,dx]});
  }
  function paving(f,l,r,a,d,y,colour,du=0,dv=0){
    const h=(t,v)=>y+(t-l)*du+(v-a)*dv;
    const P=(u,v)=>f.P(u,h(u,v),v);
    face([P(l,d),P(r,d),P(r,a),P(l,a)],colour);
    const plan=f.plan(l,r,a,d);
    const [x,z]=f.point(l,a),[X,Z]=f.point(l+1,a);
    prism(b,plan,skirt,(u,v)=>h(l+(u-x)*(X-x)+(v-z)*(Z-z),a+(v-z)*(X-x)-(u-x)*(Z-z)),ash);
    surface(f,l,r,a,d,y,du,dv);
  }
  const court=elevation([0,0],[1,0]),along=elevation([0,0],[0,-1]);

  // Sloping stone cheek with a flat coping. The rail and its collision
  // polygon use the same ends as the run, including the short landings.
  const cheek=.204;
  function rail(f,l,r,v,a,d,{foot=0,wallBase=false,pickets=3,step=1.78,colour=ink}={}){
    const H=u=>a+(u-l)*(d-a)/(r-l);
    const {P,point,plan}=f,t=wallBase?cheek:.092;
    const n=Math.ceil((r-l)/step);
    if(foot>0){
      // A continuous cheek runs past both landings. Only the ends
      // of the entire stair need caps, added with the treads below.
      if(wallBase){
        face([P(l,skirt,v+t),P(r,skirt,v+t),P(r,d+foot,v+t),P(l,a+foot,v+t)],basalt);
        face([P(r,skirt,v-t),P(l,skirt,v-t),P(l,a+foot,v-t),P(r,d+foot,v-t)],basalt);
      }else{
        const q=plan(l,r,v-t,v+t),[x,z]=point(l),[X,Z]=point(l+1);
        prism(b,q,Math.min(a,d)-.16,(u,v)=>H(l+(u-x)*(X-x)+(v-z)*(Z-z))+foot,ash);
      }
      face([P(l,a+foot,v+t),P(r,d+foot,v+t),P(r,d+foot,v-t),P(l,a+foot,v-t)],granite);
    }
    for(let i=0;i<n;i++){
      const u=l+(r-l)*(i+.5)/n,y=H(u);
      beam(P(u,y+foot-.027,v),P(u,y+1.12,v),.044,colour);
    }
    for(let j=0;j<pickets;j++){
      const h=foot+.17+(1.123-foot-.17)*j/(pickets-1);
      beam(P(l,a+h,v),P(r,d+h,v),j===pickets-1?.041:.016,j===pickets-1?silver:colour);
    }
    wall(plan(l,r,v-t,v+t),Math.max(a,d)+1.16,wallBase?skirt:Math.min(a,d)-.14);
  }
  function stair(l,r,v,V,y,Y,flights,steps,landing){
    const depth=(v-V-landing*(flights-1))/flights;
    const pitch=depth/steps,rise=(Y-y)/(flights*steps);
    const {P}=court;
    const capHeight=.286;
    for(const t of [l,r]){
      court.tile(t-cheek,t+cheek,skirt,y+capHeight,v,basalt);
      // The upper landing spans the complete width of the cheek.
      court.tile(t+cheek,t-cheek,Y,Y+capHeight,V,basalt);
    }
    const cheeks=(a,d,y,h)=>{
      for(const t of [l,r]){
        rail(along,-a,-d,t,y,h,{foot:capHeight,wallBase:true});
      }
    };
    for(let i=0;i<flights;i++){
      const a=v-i*(depth+landing),d=a-depth,h=y+steps*rise*i,H=h+steps*rise;
      // Render individual risers. Movement follows the line through
      // tread centres so a short frame step cannot miss a tread on descent.
      surface(court,l,r,d,a,H,0,-rise/pitch);
      for(let j=0;j<steps;j++){
        const u=a-j*pitch,k=h+(j+.5)*rise,p=j===0?h:k-rise;
        face([P(l+cheek,p,u),P(r-cheek,p,u),P(r-cheek,k,u),P(l+cheek,k,u)],j%3?pewter:ash);
        face([P(l+cheek,k,u),P(r-cheek,k,u),P(r-cheek,k,u-pitch),P(l+cheek,k,u-pitch)],j%4?granite:fog);
        court.tile(l+cheek,r-cheek,k-.041,k,u+.009,j===0||j===steps-1?brass:chalk);
      }
      court.tile(l+cheek,r-cheek,H-rise*.5,H,d+.007,ash);
      cheeks(a,d,h,H);
      if(i===flights-1)continue;
      paving(court,l,r,d-landing,d,H,granite);
      cheeks(d,d-landing,H,H);
      for(const u of [l+.21,r-.95]){
        const v=d-landing/2;
        face([P(u,H+.012,v+.16),P(u+.74,H+.012,v+.16),P(u+.74,H+.012,v-.16),P(u,H+.012,v-.16)],brass);
      }
    }
  }
  return {coll,plat,projected,face,beam,pole,wall,solid,elevation,court,along,surface,paving,rail,stair};
}
