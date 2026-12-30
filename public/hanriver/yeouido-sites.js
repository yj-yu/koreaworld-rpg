// Original meshes, in metres. See scripts/bake-yeouido-plaza.mjs for map anchors.
const tau=2*Math.PI,steel=0x889ca5,navy=0x203442,cream=0xf4f1e6,wood=0xa0683e,orange=0xe88831;
const {sin,cos}=Math;

function locationFrame({x,z,yaw,x0,z0,grid}){
  const c=cos(yaw),s=sin(yaw);
  function absolute(u,y,v){return [x+c*u+s*v,y,z-s*u+c*v];}
  function height(u,v){
    const [X,,Z]=absolute(u,0,v);
    const a=(X-x0)/10,b=(Z-z0)/10,i=Math.floor(a),j=Math.floor(b),r=a-i,t=b-j;
    const A=grid[j][i],B=grid[j][i+1],C=grid[j+1][i],D=grid[j+1][i+1];
    return r+t<=1?A+r*(B-A)+t*(C-A):D+(1-r)*(C-D)+(1-t)*(B-D);
  }
  return {height,absolute,ground:(u,y,v)=>absolute(u,height(u,v)+y,v)};
}

export function* buildSites(T,scene,sites,{batch,block,tube,bicycle,wheel,shapes}){
  const meshes=[];
  for(const site of sites){
    yield;
    const {id,x,z,yaw}=site,{height,absolute,ground}=locationFrame(site);
    const bikeRows=[];
    const mesh=batch(T,scene,'site-'+id,g=>{
      const {oval}=shapes(g);
      const rod=(a,b,r,col=steel,n=8)=>tube(g,a,b,r,r,col,[0,0],n);
      const box=(x,y,z,w,h,d,col,p=ground)=>block(g,x,y,z,w,h,d,col,p);
      function patch(x,z,w,d,col,h=.047,step=1.35){
        const m=Math.ceil(w/step),n=Math.ceil(d/step);
        const p=(i,j)=>ground(x-w/2+i*w/m,h,z-d/2+j*d/n);
        for(let i=0;i<m;i++)for(let j=0;j<n;j++)g.face([p(i,j),p(i+1,j),p(i+1,j+1),p(i,j+1)],col);
      }
      function ring(x,z,rx,rz,width,col,h=.092){
        const at=(i,d)=>ground(x+(rx+d)*sin(i*tau/96),h,z+(rz+d)*cos(i*tau/96));
        for(let i=0;i<96;i++)g.face([at(i,0),at(i+1,0),at(i+1,width),at(i,width)],col);
      }
      function rail(p,x,z,X,Z,n,h=1.05){
        const at=(i,y)=>p(x+(X-x)*i/n,y,z+(Z-z)*i/n);
        for(let i=0;i<=n;i++){
          rod(at(i,0),at(i,h),.038);
          if(i)for(const y of [.39,.7,h])rod(at(i-1,y),at(i,y),y===h?.044:.019);
        }
      }
      if(id==='stage'){
        // Seoul Hangang HQ /www/contents/801.do and the stage operator's concert photos.
        // Centre the shell ~6 m riverward of the POI, on the mapped roof.
        const p=(u,y,v)=>absolute(u,4.94+y,v-6);
        box(0,-.94,-1,27.6,1.63,18,0x344451,p);
        box(0,-.12,-1,27.9,.25,18.25,0xaaa492,p);
        for(let i=-23;i<=23;i++)box(i*.58,.018,1,.569,.039,13.4,i%3?0x896044:0x92694d,p);
        // Ellipsoidal shell, curved radial seams and a rolled silver lip.
        const shell=(i,j,r=1)=>{
          const a=i*Math.PI/48,b=j*Math.PI/30;
          return p(11.75*r*cos(a)*cos(b),.41+11.2*r*sin(a)*cos(b),2.3-11.8*r*sin(b));
        };
        for(let i=0;i<48;i++){
          for(let j=0;j<15;j++){
            const color=j===0?0xf4f7f5:(i+j)%2?0xb5c7d1:0xc3d1d7;
            g.face([shell(i,j),shell(i+1,j),shell(i+1,j+1),shell(i,j+1)],color);
            if(i%4===0)rod(shell(i,j,1.005),shell(i,j+1,1.005),.043,0x758b98);
          }
          for(const [j,r,w,c] of [[0,1,.25,cream],[0,.952,.22,steel],[.4,.915,.103,navy],[1,.905,.092,navy]])
            rod(shell(i,j,r),shell(i+1,j,r),w,c);
          rod(shell(i,.4,.915),shell(i+1,1,.905),.037,steel);
          if(i%3===1){
            const q=shell(i,.48,.889);
            rod(q,[q[0],q[1]-.34,q[2]],.16,navy);
            oval([q[0],q[1]-.33,q[2]],.154,.062,.154,i%2?0xffd884:0x74c9fa);
          }
        }
        box(0,3.2,-4.82,14.5,6.43,.38,0x142330,p);
        for(let i=-16;i<=16;i++){
          const h=1.7+1.1*cos(i*.37)+.63*sin(i*.85);
          box(i*.408,2+h/2,-4.607,.355,h,.025,i%3?0x2d7391:0x4886a9,p);
        }
        for(const s of [-1,1]){
          rail(p,13.65,7.8,13.65,-9,10);
          for(let j=0;j<6;j++){
            box(9*s,5.9-j*.395,1.38,.88,.378,.62,0x111a22,p);
            box(9*s,5.9-j*.395,1.708,.79,.279,.041,0x2d3339,p);
          }
          for(let j=0;j<3;j++){
            box(s*(2+j*3.2),.24,4.61,1.28,.48,.74,navy,p);
            box(s*(2+j*3.2),.25,4.995,1.12,.319,.029,0x101923,p);
          }
          for(let j=0;j<9;j++)box(11.43*s,-.01+j*.335,7.6+j*.89,3.1,.55,.95,0x999da1,p);
          for(const u of [4.6,7.3]){
            rod(p(s*u,.01,2.3),p(s*u,1.34,2.3),.028,navy);
            rod(p(s*u,1.34,2.3),p(s*u-.31,1.49,2.3),.033,steel);
            oval(p(s*u-.31,1.49,2.3),.068,.063,.065,navy);
            for(let i=0;i<3;i++)rod(p(s*u,.22,2.3),p(s*u+.36*cos(i*tau/3),.04,2.3+.36*sin(i*tau/3)),.024,navy);
          }
          for(const x of [10.03,12.86]){
            const slope=(a,b,c)=>p(a,.25+(c-7.6)*.376+b,c);
            rail(slope,x*s,7.6,x*s,14.72,5);
          }
        }
        for(let j=0;j<8;j++){
          const y=5.25+j*.52;
          for(let i=-10;i<=10;i++){
            const v=3.65+j*1.75-.012*i*i;
            box(i*2,y-2.86,v,2,5.71,1.8,j%2?0xbdb8ad:0xc9c4b9,absolute);
            if(j===7){
              const ramp=(u,t)=>absolute(u,y*(1-t)+(height(u,v+5)+.08)*t,v+.9+t*4.1);
              g.face([ramp(i*2-1,0),ramp(i*2+1,0),ramp(i*2+1,1),ramp(i*2-1,1)],0xb3ada2);
            }
            box(i*2,y,v-.783,1.995,.045,.16,0xe1ddd2,absolute);
          }
        }
      }else if(id==='roll'){
        // Yeoui Roll Park, Seoul Media Hub 2010968 and 2010969.
        patch(0,0,39,21,0xc6bcb0,.086,.85);
        for(let k=0;k<4;k++){
          ring(0,0,12+k*1.45,3.15+k*1.45,1.46,k%2?0x974f40:0xab6251,.124);
          ring(0,0,12+k*1.45,3.15+k*1.45,.092,cream,.146);
        }
        ring(0,0,17.8,8.95,.115,cream,.145);
        for(let i=-2;i<=2;i++){
          ring(i*3.75,0,1.12,1.12,.33,0x8563ab,.124);
          ring(i*3.75,0,.8,.8,.29,0xf5ce52,.124);
        }
        for(const s of [-1,1]){
          for(let k=-4;k<5;k++){
            const x=k*3.53,z=9.71*s;
            for(const y of [.5,.71])rod(ground(x-1.7,y,z),ground(x+1.7,y,z),.112,0x7353a4,12);
            for(const u of [-1.34,1.34])rod(ground(x+u,0,z),ground(x+u,.73,z),.104,0x7353a4);
          }
        }
        for(let k=0;k<4;k++){
          const z=3.25+k*1.45;
          patch(-2,z+.59,.14,1.32,cream,.159);
          // Seven-segment lane numbers on the starting grid.
          const bars=[[-.26,-.19,0,.47],[-.26,.19,0,.47],[.26,-.19,0,.47],[.26,.19,0,.47],
            [0,-.44,.57,0],[0,0,.57,0],[0,.44,.57,0]];
          for(const j of [[2,3],[4,2,5,1,6],[4,2,5,3,6],[0,5,2,3]][k]){
            const [x,d,w,h]=bars[j];
            patch(-3.14+x,z+.59+d,w||.116,h||.102,cream,.166);
          }
          g.face([ground(1,.162,z+.24),ground(1,.162,z+.98),ground(2.26,.162,z+.61)],cream);
        }
      }else if(id==='play'){
        // Timber and rope playground east of Yeouinaru, inside way 487936939.
        patch(0,0,30,31,0xd7bd8a,.086,.75);
        for(const s of [-1,1]){
          for(let i=-14;i<=14;i++){
            box(i,.124,s*15.42,.99,.21,.18,wood);
            box(s*14.94,.124,i,.18,.21,.99,wood);
          }
        }
        const post=(x,z,h,r=.119)=>rod(ground(x,-.18,z),ground(x,h,z),r,wood,10);
        for(const x of [-6,6]){
          for(const u of [-1.46,1.46])for(const v of [-1.46,1.46])post(x+u,v,4.68);
          const top=height(x,0)+2.15;
          for(let i=-7;i<=7;i++)box(x+i*.2,top,0,.192,.18,3.2,0xb7844f,absolute);
          for(const s of [-1,1]){
            const peak=absolute(x,top+3.1,0);
            const corner=(a,b)=>absolute(x+a*1.88,top+1.925,b*1.88);
            g.face([peak,corner(s,-1),corner(s,1)],0x586a50);
            g.face([peak,corner(-1,s),corner(1,s)],0x73835d);
            for(let j=0;j<10;j++)box(x+s*1.47,top+.61,-1.3+j*.29,.112,1.2,.116,wood,absolute);
            box(x+s*1.47,top+1.21,0,.166,.152,3.16,wood,absolute);
          }
          for(let j=0;j<8;j++){
            box(x,top-.256*j,-1.69-j*.34,1.15,.133,.344,wood,absolute);
            for(const s of [-1,1])rod(absolute(x+s*.56,top-.256*j,-1.69-j*.34),absolute(x+s*.56,top+.86-.256*j,-1.69-j*.34),.046,steel);
          }
          const slide=(u,t)=>absolute(x+u,top+.15-(top-height(x,6.5)-.22)*(.5-.5*cos(Math.PI*t)),1.42+t*5.29);
          for(let i=0;i<18;i++){
            const a=i/18,b=(i+1)/18;
            g.face([slide(-.52,a),slide(.52,a),slide(.52,b),slide(-.52,b)],steel);
            for(const s of [-1,1])rod(slide(s*.54,a),slide(s*.54,b),.129,orange);
          }
        }
        const bridge=(s,i,h)=>absolute(-4.6+i*.46,height(-6,0)+(height(6,0)-height(-6,0))*i/20+2.16-.61*sin(i*Math.PI/20)+h,s*.73);
        for(let i=0;i<20;i++){
          g.face([bridge(-1,i,0),bridge(1,i,0),bridge(1,i+.93,0),bridge(-1,i+.93,0)],wood);
          for(const s of [-1,1]){
            rod(bridge(s,i,0),bridge(s,i,1),.029,navy);
            rod(bridge(s,i,1),bridge(s,i+1,1),.044,navy);
          }
        }
        // Timber climbing frame with knotted ropes and a low balance beam.
        for(let k=0;k<7;k++){
          const u=-11+k*.81;
          post(u,9,.34+.13*(k%3),.208);
          oval(ground(u,.34+.13*(k%3),9),.21,.036,.21,0xc8975c);
        }
        for(const x of [6,11]){
          for(const s of [-1,1])rod(ground(x,0,9.5+s*1.55),ground(x,2.48,9.5),.113,wood);
        }
        rod(ground(6,2.48,9.5),ground(11,2.48,9.5),.119,wood);
        for(let i=0;i<=10;i++){
          const x=6+i*.5;
          const step=j=>absolute(x,(1-i/10)*height(6,9.5)+i/10*height(11,9.5)+2.48-j*.39,9.5+j*.244);
          rod(step(0),step(6),.029,0x505358);
          if(i<10)for(let j=1;j<=6;j++){
            const a=step(j);
            rod(a,absolute(x+.5,a[1]+(height(11,9.5)-height(6,9.5))/10,9.5+j*.244),.027,0x505358);
            oval(a,.063,.063,.063,orange);
          }
        }
        for(const x of [-11,11]){
          for(const s of [-1,1])rod(ground(x,0,-9+s*1.74),ground(x,3.53,-9),.163,wood);
          post(x,-9,3.7);
        }
        const rope=t=>absolute(22*t-11,height(-11,-9)*(1-t)+height(11,-9)*t+3.33-.44*sin(t*Math.PI),-9);
        for(let i=0;i<32;i++)rod(rope(i/32),rope((i+1)/32),.027,navy);
        const q=rope(.28);
        rod(q,[q[0],q[1]-2.02,q[2]],.036,navy);
        oval([q[0],q[1]-2.02,q[2]],.344,.09,.344,orange,[0,0],14);
      }else if(id==='plaza'){
        // Keep the event plaza open. The centre point is mapped, the paving limits are approximate.
        patch(0,0,42,50,0xc1bcb0,.058,.85);
        for(let i=-10;i<=10;i++)patch(i*2,0,i%4?.043:.19,50,0x938e84,.078,.63);
        for(let i=-12;i<=12;i++)patch(0,i*2,42,i%4?.042:.19,0x938e84,.082,.63);
        for(const s of [-1,1])for(let j=-2;j<=2;j++){
          const u=19.3*s,v=9*j;
          box(u,.31,v,1.65,.53,5.4,0x878584);
          for(let k=-3;k<=3;k++)box(u+.22*k,.607,v,.211,.091,5.42,k%2?wood:0xc18d60);
          const b=v+3.7;
          rod(ground(u,0,b),ground(u,5.87,b),.086,navy);
          for(const a of [-1,1]){
            rod(ground(u,5.19,b),ground(u+.87*a,5.94,b),.049,steel);
            box(u+.87*a,5.93,b,1.08,.144,.426,navy);
            box(u+.87*a,5.839,b,.96,.061,.352,cream);
          }
        }
        for(const s of [-1,1])for(let k=-5;k<=5;k++){
          const x=3.46*k,v=23.8*s;
          rod(ground(x,0,v),ground(x,.78,v),.095,navy);
          rod(ground(x,.59,v),ground(x,.695,v),.097,cream);
        }
      }else{
        // The ticket counter sits beyond the pedestrian path, towards the steps.
        const ticket=id==='ticket',wide=id==='mapo';
        const width=ticket?6.6:wide?20:12;
        const z=ticket?-3.75:0;
        const base=Math.max(...[-1,1].flatMap(s=>[-1,1].map(t=>height(s*width/2,z+t*2))))+.088;
        const p=(u,h,v)=>absolute(u,h+base,z+v);
        const trim=ticket?0xbd3639:0x136876;
        const apron=(u,h,v)=>{
          const t=(v-2.1)/2.2;
          return absolute(u,h+base+.04+t*(height(u,z+4.3)-base+.02),z+v);
        };
        for(let i=0;i<12;i++){
          const u=width*(i/12-.5),v=u+width/12;
          g.face([apron(u,0,2.1),apron(v,0,2.1),apron(v,0,4.3),apron(u,0,4.3)],i%2?0xaba89f:0xb8b6b1);
        }
        for(const s of [-1,1])rail(apron,s*width/2,2.1,s*width/2,4.3,2);
        box(0,-1.06,0,width,2.09,4.2,0x787671,p);
        for(let j=0;j<16;j++)box(0,0,-1.97+j*.26,width,.064,.251,0xaf9173,p);
        const booth=ticket?5.9:3.35,mid=ticket?0:-width/2+2;
        box(mid,1.35,-.47,booth,2.65,2.67,cream,p);
        box(mid,1.74,.89,booth-.26,1.26,.073,0x263d4b,p);
        for(let i=0;i<3;i++){
          const x=mid+booth*(i-1)*.312;
          box(x,1.83,.944,booth*.287,1.06,.035,0x4e6875,p);
          box(x,1.76,.968,.25,.26,.033,cream,p);
          box(x,1.165,1.011,.47,.137,.21,navy,p);
          box(x,1.24,1.014,.42,.03,.171,steel,p);
        }
        box(mid,1.057,1,booth+.19,.111,.56,wood,p);
        box(mid,.54,.877,booth,.97,.042,trim,p);
        const n=ticket?3:wide?6:4;
        for(let i=0;i<=n;i++)for(const v of [-1.95,1.93]){
          const u=width*(i/n-.5);
          rod(p(u,0,v),p(u,3.06,v),.063,steel);
          rod(p(u,2.51,v),p(u,3.15,v*.7),.039,steel);
        }
        const roof=(x,j)=>p(x,2.95+.61*sin(j*Math.PI/14),-2.23+j*.326);
        for(let i=0;i<n*6;i++){
          const x=width*(i/(n*6)-.5),X=x+width/(n*6);
          for(let j=0;j<14;j++)
            g.face([roof(x,j),roof(X,j),roof(X,j+1),roof(x,j+1)],i%2?cream:ticket?trim:0x6ba7ad);
          if(i%6===0)for(let j=0;j<14;j++)rod(roof(x,j),roof(x,j+1),.033,steel);
        }
        box(0,2.736,2.23,width+.16,.585,.16,trim,p);
        box(0,2.445,2.255,width+.166,.051,.179,cream,p);
        const labels=ticket?['이랜드크루즈  매표소','CRUISE   /   TICKETS']:
          ['자전거 대여점   '+({mapo:'마포대교',naru:'여의나루',wonhyo:'원효대교'})[id],'BICYCLE RENTAL'];
        const canvas=globalThis.document?.createElement?.('canvas');
        const ctx=canvas?.getContext?.('2d');
        if(ctx){
          canvas.width=1536;canvas.height=128;
          ctx.fillStyle=ticket?'#bd3639':'#136876';
          ctx.fillRect(0,0,1536,128);
          ctx.textAlign='center';ctx.fillStyle='#ffffff';ctx.font='bold 82px sans-serif';
          ctx.fillText(labels[0],551,94);
          ctx.font='bold 42px sans-serif';ctx.fillText(labels[1],1280,81);
          const map=new T.CanvasTexture(canvas);
          map.colorSpace=T.SRGBColorSpace;
          const w=ticket?3.18:3.85;
          const sign=batch(T,scene,id+'-label',f=>f.face([p(-w,2.474,2.318),p(w,2.474,2.318),
            p(w,3.015,2.318),p(-w,3.015,2.318)],0xffffff,[[0,0],[1,0],[1,1],[0,1]]));
          sign.material.map=map;
          add(sign,128);
        }
        if(ticket){
          for(let k=-2;k<=2;k++){
            const x=k*1.36;
            for(const v of [1.53,2.32]){
              rod(p(x,0,v),p(x,.89,v),.038,steel);
              rod(p(x,.016,v),p(x,.066,v),.146,navy);
            }
            rod(p(x,.76,1.53),p(x,.76,2.32),.026,trim);
          }
        }else{
          for(let u=-width/2+4.52;u<width/2-.36;u+=.76)bikeRows.push(p(u,.044,.043));
          for(const v of [-.77,.77])box(1.99,.128,v,width-4.22,.11,.098,steel,p);
        }
      }
    });
    function add(m,radius){
      Object.assign(m.userData,{x,z,radius,osm:site.osm});
      meshes.push(m);
    }
    add(mesh,id==='stage'?620:305);
    if(bikeRows.length){
      const frame=batch(T,scene,id+'-rentals',g=>bicycle(g,0xe49836),bikeRows.length);
      const tires=batch(T,scene,id+'-tires',wheel,bikeRows.length*2);
      bikeRows.forEach(([X,Y,Z],i)=>{
        const a=yaw+.14,m=new T.Matrix4().makeRotationY(a).setPosition(X,Y,Z);
        frame.setMatrixAt(i,m);
        for(const [j,d] of [-.47,.61].entries())
          tires.setMatrixAt(2*i+j,m.setPosition(X+d*sin(a),Y+.344,Z+d*cos(a)));
      });
      add(frame,107);add(tires,107);
    }
  }
  return meshes;
}
