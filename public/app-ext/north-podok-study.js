// Podok Hermitage, Manphok valley. +Z faces the gorge, +Y is up.
// One metre per unit. The shrine floor is the local datum. A cropped
// section of the mountain makes room to inspect the rock on all sides.
export function build(T) {
  const {PI, sin, cos, hypot, abs, min, max, floor} = Math;
  const tau=PI*2,both=[-1,1],half=1.675,inside=.85;
  const bearing=-.704,foot=bearing-7.30,axis=-half,ledge=5.188,divide=-1.155;
  const dim=(v,a=0,b=1)=>max(a,min(b,v));
  const lerp=(a,b,t)=>a+(b-a)*t;
  const root = new T.Group(), regions = {};
  const plus = (a,b) => [a[0]+b[0],a[1]+b[1],a[2]+b[2]];
  const minus = (a,b) => [a[0]-b[0],a[1]-b[1],a[2]-b[2]];
  const scale = (a,k) => [a[0]*k,a[1]*k,a[2]*k];
  const unit = a => scale(a,1/hypot(...a));
  const cross = ([a,b,c],[x,y,z]) => [b*z-c*y,c*x-a*z,a*y-b*x];
  const mix = (a,b,t) => a.map((v,j)=>v+(b[j]-v)*t);
  const curve = (a,b,c,t) => mix(mix(a,b,t),mix(b,c,t),t);
  const seq = (n,f) => Array.from({length:n},(_,i)=>f(i));
  const arc = (a,b,c,n=7) => seq(n+1,i=>curve(a,b,c,i/n));
  let seed = 1675;
  const rand = () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

  // All motifs are drawn here. A strip for each timber keeps the pigments
  // continuous around the ends of the painted arms.
  function palette(){
    const cloth=document.createElement('canvas');
    const size=2048;
    cloth.width=cloth.height=size;
    const g=cloth.getContext('2d');
    const black='#191f19',dark='#122f29',deep='#174639',pine='#2a6956',mist='#78a482';
    const lime='#aac699',ivory='#f3d9a1',blue='#42717d',indigo='#28465d',rose='#b55838';
    const gold='#dda553',saffron='#cd7437',egg='#f6e5bd',fern='#599177',brown='#643c2b';
    const fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h)};
    function at(x,y,u,v,draw,angle=0){
      g.save();
      g.translate(x,y);g.rotate(angle);g.scale(u,v);
      draw();
      g.restore();
    }
    function path(d,c,stroke,w=2){
      const p=new Path2D(d);
      if(c){g.fillStyle=c;g.fill(p)}
      if(stroke){g.strokeStyle=stroke;g.lineWidth=w;g.stroke(p)}
    }
    const line=(d,c,w)=>path(d,null,c,w);
    const oval=(x,y,w,h,c,st,b=2)=>{
      g.beginPath();g.ellipse(x,y,w,h,0,0,tau);
      if(c){g.fillStyle=c;g.fill()}
      if(st){g.lineWidth=b;g.strokeStyle=st;g.stroke()}
    };
    const ring=(x,y,r,c,s,b)=>oval(x,y,r,r,c,s,b);
    const mirror=fn=>{for(const s of both)at(0,0,s,1,fn)};
    function patch(name,x,y,n,base,draw,rows=1){
      const w=256*n,h=256*rows,u=256*x,v=256*y;
      regions[name]=[(u+3)/size,1-(v+h-3)/size,(w-6)/size,(h-6)/size];
      g.save();g.translate(u,v);
      g.beginPath();g.rect(0,0,w,h);g.clip();
      fill(0,0,w,h,base);
      if(draw)draw(w,h);
      g.restore();
    }
    g.lineCap='round';g.lineJoin='round';
    function fibres(w,density=1){
      for(let i=0;i<w*.42*density;i++){
        const x=rand()*1.2*w-.47*w,y=rand()*256,n=w*(.089+.82*rand());
        const k=(rand()-.5)*13;
        g.beginPath();g.moveTo(x,y);
        g.bezierCurveTo(x+.22*n,y-2*k,x+.589*n,y+k,x+n,y+.122*k);
        g.lineWidth=.33+2.16*rand();g.strokeStyle=rand()<.53?'#25140936':'#f0b47129';
        g.stroke();
      }
      for(let i=0;i<density*4;i++){
        const x=rand()*w,y=rand()*225,n=rand()*16+7;
        for(let k=1;k<8;k++)oval(x,y,n*k*.64,k*1.57,null,'#210d0827',1.43);
        oval(x,y,n*.8,3.8,'#210d0836');
      }
    }
    const specks=(w,n,shadow='#21190d50',light='#ffdfac45')=>{
      for(let i=0;i<n;i++)fill(rand()*w,rand()*256,.53+4*rand(),.51+3*rand(),i%3?shadow:light);
    };
    // Joined spirals appear on both the underside of the arm and the
    // end of the little cap block. The double line survives at a distance.
    function curl(x,y,h,s=1,r=0,col=lime){
      at(x,y,s*h,h,()=>{
        const a='M-62 26C-29 39-19-21 12-21C45-21 42 24 16 25C-7 27-11-6 12-8C25-9 28 13 16 12C8 11 7 6 12 4';
        line(a,dark,12);line(a,col,4);
      },r);
    }
    function flower(x,y,r,n=8,c=gold,p=lime){
      at(x,y,r/100,r/100,()=>{
        for(let i=0;i<n;i++)at(0,0,1,1,()=>{
          path('M0 -8Q-46 -60-15 -78L0 -96L15 -78Q44 -62 0 -8Z',p,dark,5);
          path('M0 -19Q-25 -48 0 -78Q25 -48 0 -19Z',i%2?pine:blue,ivory,2.3);
          line('M0 -34L0 -59',lime,3.7);
        },tau*i/n);
        ring(0,0,32,ivory,dark,4);ring(0,0,24,c,dark,3);
        for(let j=0;j<8;j++)ring(15*sin(j*PI/4),15*cos(j*PI/4),2.3,ivory);
        ring(0,0,7,rose);
      });
    }
    function lotus(x,y,scale=1){
      at(x,y,scale,scale,()=>{
        mirror(()=>{
          path('M0 13Q24 -37 79 -55Q83 -6 21 20Z',blue,dark,5);
          path('M5 16Q59 -9 94 -3Q103 8 77 18Q45 37 5 26Z',fern,dark,4);
          path('M9 20Q67 15 74 40Q56 60 0 32Z',lime,dark,4.5);
          line('M77 -1Q45 5 18 17M70 -45L18 11M20 29Q50 24 64 42',ivory,3.7);
          path('M0 10Q7 -72 43 -76Q62 -27 0 10Z',rose,dark,4.2);
          line('M7 -3L40 -67',ivory,3.4);
        });
        path('M0 1Q-40 -26 0 -92Q40 -26 0 1Z',saffron,dark,4.5);
        path('M0 -9Q-20 -36 0 -65Q20 -36 0 -9Z',gold,egg,3);
        oval(0,14,36,13,gold,dark,3.8);
        for(let j=-2;j<=2;j++)ring(11*j,14,3.8,deep);
      });
    }
    patch('cedar',0,0,2,'#9a795d',w=>fibres(w,2));
    patch('red',2,0,2,'#8c4038',w=>{fibres(w,1.8);specks(w,362)});
    patch('green',4,0,2,'#416557',w=>fibres(w,1.5));
    patch('cut',6,0,1,'#c59058',w=>{
      for(let j=0;j<50;j++){
        const r=j*4+rand()*1.2+.5;
        oval(118,136,r,r*1.02,null,j%4?'#71381388':'#5c2e22ae',.6+rand());
      }
      ring(117,136,6,brown);
      line('M253 88L199 111L186 111L161 121M54 243L68 218L75 202M16 99L56 115',brown,2);
      specks(w,721);
    });
    patch('chalk',7,0,1,'#d5c6a6',w=>specks(w,3000));
    // Small flecks of mica sit in a much broader pattern of weathering.
    // Narrow patches of carbonate break up the old copper and the ridge tiles.
    function grain(key,x,y,n,m,rgb,wire=0,wear=1){
      patch(key,x,y,n,'#000',(w,h)=>{
        const im=g.createImageData(w,h),data=im.data,noise=new Float32Array(w*h);
        for(let step=128;step>=2;step/=4){
          const scale=step>=32?35:24,count=w/step+1;
          const field=Float32Array.from({length:count*(h/step+1)},()=>scale*(rand()-.5));
          let i=0;
          for(let j=0;j<h;j++){
            const offset=floor(j/step)*count,t=j%step/step;
            for(let k=0;k<w;k+=step){
              const a=offset+k/step,lo=lerp(field[a],field[a+count],t),hi=lerp(field[a+1],field[a+1+count],t);
              for(let u=0;u<step;u++)noise[i++]+=lo+(hi-lo)*(u/step);
            }
          }
        }
        for(let j=0;j<h;j++)for(let k=0;k<w;k++){
          const a=j*w+k,s=noise[a],f=wear*(s+(rand()-.42)*53+(rand()<.057?-42:0));
          const oxide=wire?dim((s-9)/23)*wire:0;
          data[a*4]=rgb[0]+f-oxide*64;
          data[a*4+1]=rgb[1]+.97*f-oxide*10;
          data[a*4+2]=rgb[2]+.91*f-oxide*3;
          data[a*4+3]=255;
        }
        g.putImageData(im,x*256,y*256);
        if(wire)return;
        for(let j=0;j<11*n;j++){
          let u=rand()*w,v=rand()*h;
          const b=(rand()-.66)*.38,d=rand()*.31*w+35;
          g.beginPath();g.moveTo(u,v);
          for(let k=0;k<d;k+=7){
            u+=7+(rand()-.45)*11;v+=b*10+rand()*9-4.5;g.lineTo(u,v);
          }
          g.strokeStyle=j%4?'#3d211731':'#fff9db66';
          g.lineWidth=rand()*3+.45;g.stroke();
        }
      },m);
    }
    grain('spar',0,1,4,2,[198,166,133]);
    grain('ash',4,1,2,2,[160,127,102]);
    grain('dark',6,1,2,2,[99,81,68]);
    grain('slate',0,3,1,1,[102,99,95],0,.61);
    grain('tile',1,3,1,1,[122,115,106],0,.64);
    grain('stone',2,3,1,1,[178,167,148],0,.95);
    patch('maple',3,3,1,'#f7efd9',w=>{
      for(let j=0;j<109;j++)at(w*rand(),256*rand(),1,1,()=>{
        path('M-16 -11L-5 -7L0 -23L7 -8L19 -12L12 -1L19 7L2 8L0 16L-1 6L-19 4L-12 -2Z',j%3?'#7b4e2c76':'#ffffff9a');
      },rand()*tau);
      specks(w,2421);
    });
    grain('patina',4,3,2,1,[117,120,114],1,.68);
    grain('iron',6,3,1,1,[72,72,71],.24,.48);
    grain('bronze',7,3,1,1,[125,106,74],1,.72);
    const plum=(x,y,r,c=rose)=>{
      for(let k=0;k<5;k++)at(x,y,r,r,()=>{
        oval(0,-.46,.39,.51,c,egg,.066);
      },tau*k/5);
      ring(x,y,r*.32,gold,brown,r*.074);
    };
    const deepRed='#b13c26',wine='#853629',night='#383163';
    function lozenge(x,y,k=1){
      at(x,y,k,k,()=>{
        path('M0 -56L54 0L0 56L-54 0Z',pine,egg,2.3);
        for(let i=0;i<4;i++)at(0,0,1,1,()=>{
          path('M-19 -18L-12 -22Q-2 -17 0 -40Q9 -21 19 -18L2 0Z',indigo,ivory,2);
          line('M-7 -16L0 -20L7 -16',mist,3);
        },i*PI/2);
        plum(0,0,21,deepRed);
      });
    }
    patch('diamonds',0,4,2,'#2e3838',w=>{
      for(let j=0;j<=6;j++)for(let k=0;k<=8;k++){
        const u=(k+.5*(j%2))*73,v=j*43;
        lozenge(u,v,.718);
      }
      for(const y of [4,249]){
        fill(0,y-4,w,10,night);fill(0,y,w,3,gold);
      }
      specks(w,2154);
    });
    patch('band',2,4,2,'#3e5042',w=>{
      for(let j=0;j<5;j++)for(let k=0;k<3;k++)lozenge(170+38*j,45+82*k,.727);
      for(const s of both)at(s===1?0:w,128,s,1,()=>{
        const zig='M145 -137Q134 -98 185 -72Q153 -57 175 -28L208 0L175 30Q156 55 185 75Q134 101 145 137';
        for(const [j,c]of [dark,egg,night,egg,gold,wine,saffron,ivory,night,egg,deepRed,mist,dark].entries()){
          at(-12*j,0,1,1,()=>line(zig,c,j===1||j===3?22:19));
        }
        for(let j=-2;j<3;j++)if(j)curl(2,j*50,.45,1,-PI/2);
        for(const s of both)at(3,0,1,s,()=>{
          path('M0 6Q40 -2 31 -33Q92 -15 88 18L50 54L28 19L0 42Z',pine,dark,4);
        },-PI/2);
        plum(0,0,41);
      });
      for(const y of [0,247]){fill(0,y,w,9,night);fill(0,y+3,w,3,ivory)}
      specks(w,3944);
    });
    patch('arm',4,4,2,'#a74b35',w=>{
      for(let j=0;j<12;j++){
        const a='M-11 172C115 170 68 18 275 105Q346 162 459 49Q488 29 525 30';
        at(0,j*14-47,1,1,()=>line(a,[dark,mist,ivory,indigo,wine,gold,pine,dark,fern,saffron,deepRed,ivory][j],20));
      }
      lotus(118,140,1.05);curl(388,83,.82,1,.04,egg);
      specks(w,3622);
    });
    patch('roundel',6,4,1,pine,w=>{
      ring(128,128,122,mist,dark,7);
      ring(128,128,110,deep,egg,3.1);
      for(let j=0;j<7;j++)at(128,128,1,1,()=>{
        path('M0 -110Q63 -110 35 -51L-27 -34Q-54 -88 0 -110Z',fern,dark,3);
        path('M0 -94Q44 -89 22 -61L-24 -50Q-37 -83 0 -94Z',pine,dark,2);
      },tau*j/7);
      plum(128,128,81,deepRed);specks(w,1844);
    });
    patch('rosette',7,4,1,'#837e70',w=>{
      ring(128,128,118,'#71675b','#aaa08b',9);
      ring(128,128,99,'#696253','#534d42',6);
      for(let i=0;i<8;i++)at(128,128,1,1,()=>{
        oval(0,-61,19,34,'#958d7e','#51473a',3);
        line('M-10 -46Q-19 -64 -2 -82','#c9bd9f',4);
      },i*PI/4);
      ring(128,128,29,'#878172','#4f4c42',5);
      specks(w,2851);
    });
    // White brush strokes on a horizontal name board. Read right to left.
    patch('sign',0,5,3,'#201e21',w=>{
      fibres(w,.32);
      const brush=(x,strokes)=>{
        at(x,32,1.02,.98,()=>{
          for(const [j,d]of strokes.entries()){
            line(d,'#bbb098',j%3?10.4:13);
            line(d,'#f6efdc',j%3?8.3:9.4);
            at(2,1,1,1,()=>line(d,'#fffce599',1));
          }
        });
      };
      brush(45,[
        'M110 7Q127 12 126 24','M36 39Q100 38 191 23','M31 35Q40 115 3 167',
        'M53 77Q91 68 179 58','M120 40Q96 96 36 131','M126 66Q164 94 207 95',
        'M68 117Q71 138 72 163','M76 116L168 106Q172 116 161 150','M83 136L153 126',
        'M74 158L161 147','M119 89Q110 156 118 179Q129 199 196 181L197 164'
      ]);
      brush(275,[
        'M52 17Q31 48 7 57','M48 65Q32 95 2 116','M31 100Q36 122 27 183',
        'M74 43Q128 36 177 30','M128 11L118 62','M70 74L76 107',
        'M74 72L183 58L176 92L76 105','M107 76L103 100M148 68L142 94',
        'M53 127Q119 116 194 109','M76 143L58 178',
        'M99 143Q91 188 168 178L168 164','M119 132L135 149','M171 138L199 159'
      ]);
      brush(514,[
        'M58 16Q78 26 82 40','M144 9Q135 29 116 40',
        'M27 54Q78 50 178 41','M82 55L80 102','M129 46L124 97',
        'M43 73L60 92','M172 58L150 84','M9 113Q115 95 199 91',
        'M49 126L59 191','M55 125Q110 121 164 115Q166 136 154 183',
        'M62 156L152 145','M57 187Q98 179 155 179'
      ]);
      specks(w,3131,'#2d19155a','#fce4aa22');
    });
    patch('ceiling',3,5,2,'#f9b742',w=>{
      fibres(w,.59);
      at(256,128,1.51,1,()=>{
        for(const s of both)at(0,0,s,1,()=>{
          for(const d of both)at(0,0,1,d,()=>{
            path('M67 8C128 -7 91 70 124 75C151 77 142 25 126 42C141 41 141 68 123 61C112 50 127 12 87 3Z',night,brown,2);
            path('M78 12Q115 13 127 9C152 6 149 46 130 38C119 25 139 23 131 30C143 25 137 17 122 22Q91 35 78 12Z',deepRed,ivory,1.8);
          });
        });
        for(const d of [.5,0])for(let j=0;j<12;j++)at(0,0,1,1,()=>{
          path('M-2 -29Q-41 -72 0 -109Q41 -72 2 -29Z',d?'#44442c':'#f65b2a',egg,2.6);
          if(!d)path('M0 -56Q-15 -72 0 -94Q16 -72 0 -56Z','#a7361d');
        },tau*(j+d)/12);
        for(let j=0;j<6;j++)at(0,0,1,1,()=>{
          path('M0 1Q-57 -46 0 -54Q57 -46 0 1Z',night,'#e6d3a2',1.2);
        },tau*j/6);
        ring(0,0,16,gold,brown,2);
      });
      for(const k of [5,11]){g.strokeStyle=k===5?night:wine;g.lineWidth=6;g.strokeRect(k,k,w-k*2,256-2*k)}
      specks(w,2382);
    });
    patch('salmon',5,5,1,'#d96550',w=>{
      for(const j of [12,53,198,224])fill(0,j,w,7,'#ec9680');
      fibres(w,1.2);specks(w,1596);
    });
    patch('jade',6,5,1,'#739782',w=>{fibres(w,2);specks(w,1855)});
    patch('flower',7,5,1,'#77866a',w=>{flower(128,128,129,8,ivory);specks(w,1161)});
    patch('boards',0,6,2,'#8297ac',w=>{
      fibres(w,2);
      for(let j=0;j<300;j++){
        const u=rand()*w,v=rand()*255;
        const d=rand()*17+.3;
        oval(u,v,d*1.66,d*.35,j%3?'#56432f39':'#bcbab380');
      }
      for(let j=0;j<40;j++){
        const u=rand()*w,v=rand()*255;
        for(let q=0;q<12;q++)fill(u+rand()*21,v+rand()*11,rand()*7,rand()*5,'#82513972');
      }
      specks(w,3733);
    });
    patch('old',2,6,2,'#877866',w=>{fibres(w,2.6);specks(w,1638)});
    patch('oak',4,6,2,'#574237',w=>{fibres(w,2.7);specks(w,1606)});
    grain('gravel',6,6,2,1,[163,134,104]);
    grain('bark',0,7,1,1,[76,58,48]);
    patch('needles',1,7,1,'#69773d',w=>{
      for(let j=0;j<996;j++){
        const u=rand()*w,v=rand()*256;
        line('M'+u+' '+v+'l'+(rand()*66-33)+' '+(rand()*62-31),j%3?'#1f422988':'#c0b5506a',2.3);
      }
    });
    grain('lichen',2,7,2,1,[137,126,95]);
    grain('pale',4,7,2,1,[221,192,164]);
    grain('brown',6,7,1,1,[91,59,36],0,.5);
    patch('none',7,7,1,'#fff');
    const tex=new T.CanvasTexture(cloth);
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;
    return tex;
  }

  // Batch by removable part, so opening the section does not rebuild a mesh.
  const material = new T.MeshStandardMaterial({
    map:palette(),vertexColors:true,side:T.DoubleSide,roughness:.91,metalness:0
  });
  const copper=new T.MeshStandardMaterial({
    map:material.map,vertexColors:true,side:T.DoubleSide,roughness:.665,metalness:.217
  });
  const parts = new Map(), codes = new Map();
  let group;
  function part(key) {
    if(!parts.has(key))parts.set(key,{name:key,points:[],colors:[],uv:[],indices:[]});
    group=parts.get(key);
  }
  const base = [0,0,0], axisX = [1,0,0], axisY = [0,1,0], axisZ = [0,0,1];
  let O=base, X=axisX, Y=axisY, Z=axisZ;
  const transform = ([x,y,z]) => [
    X[0]*x+Y[0]*y+Z[0]*z,
    X[1]*x+Y[1]*y+Z[1]*z,
    X[2]*x+Y[2]*y+Z[2]*z
  ];
  const point = p => plus(O,transform(p));
  function axes(origin,x,y,z,draw){
    const o=O,i=X,j=Y,k=Z;
    const u=transform(x),v=transform(y),w=transform(z);
    O=point(origin);X=u;Y=v;Z=w;
    draw();
    O=o;X=i;Y=j;Z=k;
  }
  function turn(x,z,angle,draw) {
    const c=cos(angle),s=sin(angle);
    axes([x,0,z],[c,0,s],axisY,[-s,0,c],draw);
  }
  function along(a,b,draw) {
    const i=unit(minus(b,a)),k=unit(cross(i,abs(i[1])>.996?axisZ:axisY));
    axes(a,i,cross(k,i),k,()=>draw(hypot(...minus(b,a))));
  }
  function ink(color,factor=1) {
    if(!codes.has(color)){
      const c=new T.Color(color);
      codes.set(color,c.toArray());
    }
    const [r,g,b]=codes.get(color);
    return [r*factor,g*factor,b*factor];
  }
  const white=0xffffff;
  function finish(code,amount=1) {
    if(typeof code==='string')return {rect:regions[code],color:ink(white,amount)};
    if(typeof code==='number')return {rect:regions.none,color:ink(code,amount)};
    return {rect:code.rect,color:scale(code.color,amount)};
  }
  const A=[0,0],B=[1,0],C=[1,1],D=[0,1];
  function vertex(p,uv,mat) {
    const [u,v,w,h]=mat.rect;
    const [x,y,z]=p, rgb=mat.color;
    group.points.push(
      O[0]+X[0]*x+Y[0]*y+Z[0]*z,
      O[1]+X[1]*x+Y[1]*y+Z[1]*z,
      O[2]+X[2]*x+Y[2]*y+Z[2]*z
    );
    group.colors.push(rgb[0],rgb[1],rgb[2]);
    group.uv.push(u+w*uv[0],v+h*uv[1]);
  }
  function tri(a,b,c,t,uv=[A,B,C]){
    const q=finish(t),j=group.points.length/3;
    vertex(a,uv[0],q);vertex(b,uv[1],q);vertex(c,uv[2],q);
    group.indices.push(j,j+1,j+2);
  }
  function face(a,b,c,d,t,uv=[A,B,C,D]){
    const q=finish(t),j=group.points.length/3;
    vertex(a,uv[0],q);vertex(b,uv[1],q);vertex(c,uv[2],q);vertex(d,uv[3],q);
    group.indices.push(j,j+1,j+2,j+2,j+3,j);
  }
  // Ear clipping preserves re-entrant corners where one arm passes through another.
  const area = (a,b,c) => (b[0]-a[0])*(c[1]-a[1])-(b[1]-a[1])*(c[0]-a[0]);
  function ears(loop) {
    let i=0;
    const order=seq(loop.length,j=>j),res=[];
    if(loop.reduce((v,p,k)=>v+area(A,p,loop[(k+1)%loop.length]),0)<0)order.reverse();
    while(order.length>3) {
      const n=order.length;
      if(i>=n)throw Error('Invalid timber outline');
      const a=order[(i+n-1)%n],b=order[i],c=order[(i+1)%n];
      const u=loop[a],v=loop[b],w=loop[c];
      if(area(u,v,w)>1e-10&&!order.some(k=>k!==a&&k!==b&&k!==c&&
        area(u,v,loop[k])>=-1e-10&&area(v,w,loop[k])>=-1e-10&&area(w,u,loop[k])>=-1e-10)) {
        res.push([a,b,c]);order.splice(i,1);i=0;
      } else i++;
    }
    return [...res,order];
  }
  function boundsUV(loop) {
    const x=loop.map(v=>v[0]),y=loop.map(v=>v[1]);
    const u=min(...x),v=min(...y),w=max(...x)-u,h=max(...y)-v;
    return loop.map(([a,b])=>[(a-u)/w,(b-v)/h]);
  }
  function close(loop,p,t,indices=ears(loop)) {
    const uv=boundsUV(loop),q=finish(t),base=group.points.length/3;
    for(let i=0;i<loop.length;i++)vertex(p(i),uv[i],q);
    for(const [a,b,c] of indices)group.indices.push(base+a,base+b,base+c);
  }
  // Extrude a face-on XY outline. Its two faces and its exposed edges
  // keep different painted finishes, including narrow returns.
  function blade(loop,z,d,skin,edge=skin,back=skin) {
    const pts=ears(loop);
    const p=(j,s)=>[loop[j][0],loop[j][1],z+s*d/2];
    for(const s of both)close(loop,j=>p(j,s),s===1?skin:back,pts);
    for(let j=0;j<loop.length;j++) {
      const k=(j+1)%loop.length;
      const surface=typeof edge==='function'?edge(j,k):edge;
      face(p(j,-1),p(k,-1),p(k,1),p(j,1),finish(surface,.88));
    }
  }
  // The section coordinates are transverse offset and rise. A run has
  // actual end grain on each cut. The texture wraps across rounded arrises.
  function mill(section,runs,skin,ends='cut',trim,repeat=false) {
    const rim=section.length;
    const p=(i,j)=>{
      const [x,y=0,z=0,d=1,h=1]=runs[i],[u,v]=section[j];
      return [x,y+v*h,z+u*d];
    };
    const cap=ears(section);
    for(const i of [0,runs.length-1])close(section,j=>p(i,j),ends,cap);
    const rise=section.map(q=>q[1]),low=min(...rise),height=max(...rise)-low;
    const length=runs.at(-1)[0]-runs[0][0];
    const uv=(i,j,k)=>[repeat?k:(runs[i][0]-runs[0][0])/length,(section[j][1]-low)/height];
    for(let j=0;j<rim;j++){
      const k=(j+1)%rim;
      const [u,h]=section[j],[v,t]=section[k];
      const flat=abs(h-t)<1e-7;
      const shade=flat?.77:abs((h-t)/(v-u))<1.3?.85:1;
      const mat=trim?trim(j,shade):finish(skin,shade);
      for(let i=1;i<runs.length;i++){
        const y=i-1;
        face(p(y,j),p(i,j),p(i,k),p(y,k),mat,flat?[A,B,C,D]:[uv(y,j,0),uv(i,j,1),uv(i,k,1),uv(y,k,0)]);
      }
    }
  }
  function rectangle(w,h,b) {
    const x=w/2,y=h/2;
    if(!b)return [[-x,-y],[x,-y],[x,y],[-x,y]];
    const d=min(b,x*.68,y*.68);
    return [[-x+d,-y],[x-d,-y],[x,-y+d],[x,y-d],[x-d,y],[-x+d,y],[-x,y-d],[-x,-y+d]];
  }
  function bar(a,b,w,h,skin,bevel=0,ends=skin) {
    along(a,b,n=>mill(rectangle(w,h,bevel),[[0],[n]],skin,ends));
  }
  function rail(x0,x1,y,z,d,h,t,b=.005,ends='cut',n=1) {
    const runs=n===1?[[x0,y,z],[x1,y,z]]:seq(n+1,k=>[x0+(x1-x0)*k/n,y,z]);
    mill(rectangle(d,h,b),runs,t,ends,null,n>1);
  }
  function slat(x,y,b,z,w,d,skin,bevel=.006,en='cut') {
    bar([x,y,z],[x,b,z],w,d,skin,bevel,en);
  }
  function lathe(x,z,rings,skin,n=18,ends='cut',grain) {
    const p=(j,i)=>[x+rings[i][1]*cos(tau*j/n),rings[i][0],z+rings[i][1]*sin(tau*j/n)];
    const h=rings.at(-1)[0]-rings[0][0];
    const st=(j,i)=>{
      const t=grain?dim((rings[i][0]-grain[0])/grain[1]):(rings[i][0]-rings[0][0])/h;
      return [t,j/n];
    };
    const base=group.points.length/3,t=finish(skin),tip=finish(ends);
    // Shared rings keep the columns smooth at a grazing angle.
    for(let i=0;i<rings.length;i++)for(let j=0;j<=n;j++){
      vertex(p(j,i),st(j,i),t);
      if(!i||!j)continue;
      const v=base+i*(n+1)+j;
      group.indices.push(v-n-2,v-1,v,v,v-n-1,v-n-2);
    }
    for(const i of [0,rings.length-1]){
      const k=group.points.length/3;
      vertex([x,rings[i][0],z],[.5,.5],tip);
      for(let j=0;j<n;j++){
        vertex(p(j,i),[.5+.492*cos(tau*j/n),.5+.492*sin(tau*j/n)],tip);
        group.indices.push(k,k+j+1,k+(j+1)%n+1);
      }
    }
  }
  function round(a,b,r,t,n=12,en='cut',r2=r) {
    const j=unit(minus(b,a)),k=unit(cross(abs(j[1])<.998?axisY:axisZ,j));
    axes(a,cross(j,k),j,k,()=>lathe(0,0,[[0,r],[hypot(...minus(b,a)),r2]],t,n,en));
  }
  function commit(){
    for(const [name,{points,colors,uv,indices}] of parts){
      if(!points.length)continue;
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
      const tex=new Uint16Array(uv.length),tone=new Uint8Array(colors.length);
      for(let i=0;i<tex.length;i++)tex[i]=Math.round(65535*uv[i]);
      for(let i=0;i<tone.length;i+=3){
        const a=255;
        for(let j=0;j<3;j++)tone[i+j]=min(255,Math.round(a*colors[i+j]));
      }
      geo.setAttribute('uv',new T.BufferAttribute(tex,2,true));
      geo.setAttribute('color',new T.BufferAttribute(tone,3,true));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,name.startsWith('sheet')?copper:material);
      mesh.name=name;
      root.add(mesh);
      parts.delete(name);
    }
    parts.clear();
  }

  // Thin bands and bent wood follow a common profile. Curves are sampled
  // at the same stations on the inside and outside of each member.
  function ribbon(path,z,width,depth,t,edges=t,tip=t) {
    const frames=path.map(([x,y],j)=>{
      const [u,v]=path[max(0,j-1)],[a,b]=path[min(path.length-1,j+1)];
      const r=(typeof width==='function'?width(j/(path.length-1)):width)/hypot(a-u,b-v)/2;
      return [[x+(v-b)*r,y+(a-u)*r],[x-(v-b)*r,y-(a-u)*r]];
    });
    const n=path.length-1;
    const p=(i,j,s)=>[...frames[i][j],z+s*depth/2];
    if(depth<=.008){
      // Fine lines are pigment on wood. A thin strip is enough.
      for(let i=0;i<n;i++)face(p(i,1,0),p(i+1,1,0),p(i+1,0,0),p(i,0,0),t);
      return;
    }
    for(let i=0;i<n;i++) {
      for(const s of both){
        const u=i/n,v=(i+1)/n;
        face(p(i,1,s),p(i+1,1,s),p(i+1,0,s),p(i,0,s),t,[[u,0],[v,0],[v,1],[u,1]]);
      }
      for(let j=0;j<=1;j++)face(p(i,j,-1),p(i+1,j,-1),p(i+1,j,1),p(i,j,1),edges);
    }
    for(const k of [0,n])face(p(k,1,-1),p(k,0,-1),p(k,0,1),p(k,1,1),tip);
  }
  const plane=(x,z,w,b,h,t)=>{
    face([x-w/2,b,z],[x+w/2,b,z],[x+w/2,b+h,z],[x-w/2,b+h,z],t);
  };
  // A split edge follows a broad inclined joint. Its upper and lower
  // contours drift sideways and taper, exposing angular facets to light.
  const floorCut=p=>[p[0],p[1]<-10.29?-10.29+(p[1]+10.29)*.018:p[1],p[2]];
  const abut=x=>x< -2.411?x:-2.411+.221*(1-1/(1+(x+2.411)/.221));
  function boulder(x,y,z,w,h,d,slant,t,q){
    const n=8,m=drift(.663);
    const p=seq(n,i=>{
      const a=(i+.5+drift(.278))*tau/n+m;
      return [w*cos(a)*(.811+.282*rand()),d*sin(a)*(.81+.267*rand())];
    });
    const layers=[[1.02,-h,.173],[1,-h*.279,.111],[.864,0,.145]].map(([k,a,r])=>p.map(([u,v])=>{
      const e=x+k*u+drift(w*r)-.224*a,l=z+k*v+drift(r*d)+a*.146;
      let level=y+a+slant*(e-x)+q*(l-z)+drift(.154*h);
      if(x>4&&e<4.457&&l>-.933&&level>-.131)level=-.131+(level+.131)*.018;
      const adjacent=x< -2.334&&l<-.629&&level>-.526;
      const side=x>2.334&&x<3.291&&e>3.289?3.289+.129*(1-1/(1+(e-3.289)/.152)):e;
      const edge=x>2.331&&x<3.289&&l>-.923?-.923+.191*(1-1/(1+(l+.923)/.18)):l;
      return floorCut([adjacent?abut(e):side,level,edge]);
    }));
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      for(let k=0;k<2;k++){
        const a=layers[k],b=layers[k+1];
        face(a[i],a[j],b[j],b[i],finish(t,.687+.311*rand()));
      }
      tri(layers[0][j],layers[0][i],floorCut([x,y-h,z]),finish('dark',.62));
      tri(layers[2][i],layers[2][j],[x+.166*w,y+.027,z],finish(t,.881));
    }
  }
  // Follow the two triangles of a rock face. Thin mineral veins are
  // placed on the surface itself rather than on a rectangular decal.
  function facet(a,b,c,d,skin,k){
    const shade=finish(skin),start=group.points.length/3;
    vertex(a,A,finish(shade,.735+.122*sin(k)));
    vertex(b,B,finish(shade,.776));
    vertex(c,C,shade);vertex(d,D,finish(shade,.96));
    group.indices.push(start,start+1,start+2,start+2,start+3,start);
    if(k%3===1)return;
    const mark=(u,v)=>{
      const p=v<u?plus(plus(scale(a,1-u),scale(b,u-v)),scale(c,v)):
        plus(plus(scale(a,1-v),scale(c,u)),scale(d,v-u));
      return plus(p,[0,0,.0037]);
    };
    for(let i=0;i<2;i++){
      const origin=.39+.235*sin(k*18.8+i*3.477),slope=.33*cos(k*4.83+i*9);
      let l,r;
      for(let j=0;j<=10;j++){
        const t=j/10,u=.019+.944*t;
        const v=dim(origin+t*slope+.027*sin(j*3.385+k)+.059*sin(j*1.131-i*k),.019,.964);
        const q=mark(u,v),m=mark(u,v+.003+.017*sin(t*PI)**2);
        if(j)face(l,q,m,r,i?0xbb9977:0x815f48);
        if(j===4&&!i)tri(q,mark(u+.136,dim(v-.116,.005,.966)),m,0x87664d);
        l=q;r=m;
      }
    }
  }
  const drift=r=>(rand()-.5)*r;
  // A bed split roughly parallel to the inclined joints. The broken
  // arrises have small chips, while seats and treads have level crowns.
  function slab(x,y,z,w,h,d,s,t,q=0,chip=.12) {
    const a=w/2,b=d/2,k=min(w,d,h*2)*chip;
    const broken=w>1.31&&h>.376&&z> -1.145&&y<1.712&&y> -7.773;
    const id=floor(abs(x*381+y*95+z)*100);
    const ring=[[-a+k,b],[a-k,b],[a,b-k],[a,-b+k],[a-k,-b],[-a+k,-b],[-a,-b+k],[-a,b-k]];
    const at=(u,v,dy,j)=>{
      if(broken){
        u+=h*(.193*dy/h+.07*cos(u*4.08+id));
        v+=.171*sin(v*3.88+id+u*1.391)+.229*dy;
        dy+=min(.224,h*.226)*cos(id+u*4.553+v*1.6);
      }
      let level=y+dy+u*s+v*q+drift(k*(j===2?0:.43));
      if(broken&&x>1.51&&x+u<4.431&&level>-.147&&z+v>-.876)level=-.147+(level+.147)*.08;
      const adjacent=x< -2.332&&z+v<-.625&&level>-.519;
      const contact=broken&&level<-.378&&level>foot&&abs(abs(x+u)-half)<.573;
      return [adjacent?abut(x+u):x+u,level,contact?min(z+v,-.335):z+v];
    };
    const rim=ring.map(([u,v])=>{
      const a=u+drift(k*.48),b=v+drift(k*.5),f=.91+.08*rand();
      return [at(u*f,v*f,-h,0),at(a,b,-min(h*.31,k*.54),1),at(a*.978,b*.969,0,2)];
    });
    for(let i=0;i<8;i++){
      const p=rim[i],r=rim[(i+1)%8];
      const surface=finish(t,.838+.132*rand());
      if(broken&&i===0)facet(p[0],r[0],r[1],p[1],surface,id);
      else face(p[0],r[0],r[1],p[1],surface);
      face(p[1],r[1],r[2],p[2],finish(t,.78+.22*rand()));
    }
    close(ring,i=>rim[i][0],finish(t,.64));
    close(ring,i=>rim[i][2],t);
  }
  function crag(){
    part('mountain');
    const xs=[-6.17,-5.92,-5.33,-4.56,-3.78,-2.95,-2.21,-1.982,-1.39,-.68,.17,.86,1.23,1.992,2.73,3.37,4.27,4.97,5.58,5.903];
    // Each line gives level at x=0, dip, relief and granite family.
    const ribs=[
      [-10.28,0,0,'dark'],[-9.58,.04,.244,'ash'],[-8.506,.19,.35,'spar'],
      [-7.363,.391,.22,'dark'],[-7.294,.392,-.244,'ash'],[-6.879,.413,-.25,'dark'],
      [-6.788,.414,-.526,'ash'],[-6.188,.415,-.417,'dark'],[-6.097,.414,-.711,'spar'],
      [-4.654,.408,-.592,'ash'],[-4.543,.404,-.912,'spar'],[-3.555,.369,-.715,'dark'],
      [-3.432,.366,-1.107,'ash'],[-2.287,.242,-.978,'dark'],[-2.142,.242,-1.249,'spar'],
      [-1.144,.134,-1.135,'ash'],[-.218,.005,-1.254,'spar'],[-.078,0,-1.27,'dark']
    ];
    const rim=ribs.map(([h,k,d],j)=>xs.map((u,i)=>{
      const x=u+drift(.095),mid=dim((abs(u)-1.95)/1.84);
      const y=h+k*x+(j&&j!==17?drift(.048)+.046*sin(x*2.3+.56*j):0);
      let z=d+mid*.59+drift(.216)-dim((abs(x)-4.68)/1.49)*2.4;
      if(j===17||j===16)z=-.904+mid*.72+drift(.075)-dim((abs(x)-4.68)/1.52)*2.3;
      if(abs(u+half)<.904&&y>foot-.562)z=min(z,-.296);
      if(abs(u-half)<.72&&y> -2.388)z=min(z,-.433);
      return [x,y,z];
    }));
    // The mountain is sliced behind the landing. Return the horizontal
    // beds around both edges of the slice, leaving no open back or base.
    const depth=[0,.35,.689,1];
    const section=(j,i,k)=>{
      const [x,y,z]=rim[j][i],a=depth[k];
      return [x*(1-a*.045)+.091*sin(14*a),y,lerp(z,-7.47,a)];
    };
    for(let j=1;j<rim.length;j++){
      const t=ribs[j-1][3];
      for(let i=1;i<xs.length;i++){
        const a=rim[j-1][i-1],b=rim[j-1][i],c=rim[j][i],d=rim[j][i-1];
        const f=t==='dark'?.44:.81+.19*rand(),skin=finish(t,f);
        const u=(i-1)%3/3;
        if(b[0]-a[0]>.476&&c[1]-b[1]>.437&&j<16)facet(a,b,c,d,skin,i*27+j);
        else face(a,b,c,d,skin,[[u,0],[u+1/3,0],[u+1/3,1],[u,1]]);
        face(section(j-1,i-1,3),section(j-1,i,3),section(j,i,3),section(j,i-1,3),finish(t,.53));
        if(j===1||j===rim.length-1){
          const k=j===1?0:j;
          for(let q=0;q<3;q++)face(section(k,i-1,q),section(k,i,q),section(k,i,q+1),section(k,i-1,q+1),finish('ash',.73));
        }
      }
      for(const i of [0,xs.length-1])for(let q=0;q<3;q++){
        face(section(j-1,i,q),section(j-1,i,q+1),section(j,i,q+1),section(j,i,q),finish(t,.68+.24*rand()));
      }
    }
    part('cut');
    const cutLines=rim.map(row=>{
      const k=row.findIndex(p=>p[0]>divide);
      return mix(row[k-1],row[k],(divide-row[k-1][0])/(row[k][0]-row[k-1][0]));
    });
    for(let j=1;j<cutLines.length;j++){
      const [a,b]=[cutLines[j-1],cutLines[j]];
      const t=ribs[j-1][3];
      face(a,b,[b[0],b[1],-7.469],[a[0],a[1],-7.469],finish(t,.86));
    }
    part('mountain');
    // Broken slabs jut into the gorge. A low shelf receives the post.
    for(const row of [
      [-2.96,-8.686,-.11,4.64,.66,1.71,.445,'spar',.045],
      [-1.69,-8.107,-.143,1.134,.793,1.15,.182,'pale',-.052],
      [-1.662,foot,-.03,.59,.244,.658,0,'stone'],
      [-3.725,-7.784,-.408,3.74,.37,1.495,.395,'ash'],
      [-4.343,-6.623,-.678,2.872,1.035,2.011,.386,'spar'],
      [-3.49,-5.447,-.876,2.41,.639,1.746,.346,'spar'],
      [-3.884,-4.267,-.689,2.967,1.11,1.631,.381,'ash',-.12],
      [-2.756,-3.509,-.968,1.627,1.235,1.414,.468,'spar',-.09],
      [-.305,-3.126,-.895,2.593,1.346,.938,.364,'spar',-.09],
      [-.785,-1.717,-1.022,2.889,.982,1.023,.472,'ash',-.031],
      [-2.882,-.806,-.677,2.047,1.386,1.376,.465,'pale',-.17],
      [-2.847,-.04,-.721,1.688,.98,1.394,.544,'spar',-.09],
      [-2.73,.815,-.751,1.436,.722,1.112,.639,'pale',-.14],
      [-2.542,1.54,-.916,1.275,.619,1.316,.527,'pale',-.071],
      [1.538,-2.715,-.306,2.397,1.231,1.416,.43,'spar'],
      [1.728,-2.228,-.096,1.055,.867,1.088,.26,'ash'],
      [half,-2.109,-.13,.723,.283,.864,0,'stone'],
      [3.367,-1.023,-.391,2.484,1.761,1.906,.415,'pale',-.096],
      [2.986,-.289,-.46,2.247,1.35,1.599,.214,'spar',-.126],
      [2.91,-.081,-.531,2.378,.582,1.255,.003,'ash'],
      [4.721,-2.39,-.57,2.202,1.259,1.615,.367,'ash'],
      [3.536,-5.116,-.665,3.719,1.197,1.869,.437,'spar',-.114],
      [3.632,-6.514,-.471,4.344,1.477,2.338,.41,'ash',-.091],
      [1.448,-7.541,-.41,4.142,.472,2.441,.44,'spar']
    ])slab(...row);
    for(const s of both){
      for(let i=0;i<7;i++){
        const u=5.049+drift(.792),j=-8.973+i*1.474;
        boulder(s*u,j+drift(.533),-2.323,1.575+drift(.572),2.451,1.849+drift(.811),.446+drift(.173),i%3?'ash':'spar',-.236);
      }
      for(let i=0;i<6;i++){
        const j=-9.126+i*1.867;
        boulder(s*(5.065+drift(.398)),j+drift(.521),-5.073,1.471,2.943,2.47,.438+drift(.082),i%2?'spar':'ash',-.163);
      }
    }
    for(let k=0;k<5;k++){
      boulder(5.612,1.088+k*.767,-4.52+drift(.687),.914,1.786,1.972,.21+drift(.239),k%2?'ash':'spar',-.167);
    }
    for(let i=0;i<4;i++)boulder(5.244,.639+i*.763,-1.433-i*.43,1.018,1.923,1.085,.537,'spar',-.385);
    for(let i=0;i<3;i++)boulder(-4.171+.383*i,1.038+i*.541,-2.752-i*.342,.933,1.638,1.953,.554,'ash',-.249);
    for(let j=0;j<28;j++){
      const x=drift(7.944),y=-5.53+.408*x;
      slab(x+drift(.045),y+drift(.12),-.766+drift(.211),.47+rand()*1.05,.04+rand()*.112,.721,.403+drift(.061),j%3?'dark':'spar',-.19);
    }
  }
  seed=2306407559;
  crag();

  // A section through the natural passage. The estimated bore bends left
  // as in the early plan. The exposed cut is closed above and below it.
  const strata=[
    // depth, left wall, right wall, floor, soffit, upper slope
    [.85,-1.656,-.189,.013,1.952,2.244],
    [1.02,-1.706,-.203,.005,2.003,2.499],
    [1.39,-1.813,-.34,.017,1.975,3.097],
    [1.831,-1.936,-.429,.008,1.911,3.628],
    [2.339,-1.966,-.511,.045,1.884,4.175],
    [2.877,-2.031,-.619,.02,1.834,4.607],
    [3.373,-2.021,-.65,.062,1.811,4.77],
    [3.94,-2.101,-.719,.078,1.796,5.104],
    [4.332,-2.012,-.86,.104,1.728,5.15],
    [4.943,-2.007,-.882,.138,1.655,5.169],
    [5.337,-1.898,-.874,.176,1.544,5.151],
    [5.85,-1.957,-.918,.215,1.531,5.15],
    [7.335,-1.86,-.841,.213,1.462,5.142]
  ];
  function vault(s){
    const east=s>0;
    seed=east?3634854195:861378134;
    part(east?'bankEast':'bankWest');
    const rows=strata.map(([d,left,right,y,h,top],i)=>{
      const a=east?right:left,z=-d,outer=east?3.439+drift(.12):-4.478+drift(.283);
      const f=(k,v,r=0)=>[lerp(divide,a,k),v,z+drift(i?r:0)];
      const edge=top-(east?.377:.512)*dim((5.16-d)/2);
      const tip=east?outer:-2.664+.361*sin(d);
      const out=[
        [divide,-.214,z],[lerp(divide,outer,.505),-.227,z],[outer,-.225,z],
        [lerp(outer,tip,.42)+drift(.16),edge*.39,z],[tip+drift(.113),edge,z],[lerp(divide,tip,.492),top+drift(.068),z],[divide,top,z]
      ];
      const hollow=[
        f(0,y),f(.793,y+.039+drift(.063),.198),f(.989+.096*sin(i*.65),.197+y+drift(.157),.172),
        f(.956+drift(.142),.819+.155*cos(d*1.75+s)+drift(.145),.213),
        f(.878+.119*sin(d*2.5+s),lerp(y,h,east?.86:.792)+drift(.149),.165),
        f(.539+.105*cos(i),h+(east?.014:-.164)+drift(.091),.193),f(0,h)
      ];
      return {out,hollow};
    });
    const end=(a,b,j,t)=>face(a[j],a[j+1],b[j+1],b[j],t);
    const joint=(r,j,k)=>{
      const p=rows[r].hollow,z=-p[0][2];
      const v=.439+.172*sin(2.272*z+s*j*.565)+.077*cos(z*3.559-j);
      const rise=r?dim((5.85-z)*1.51):0;
      const inset=rise*(.027+.022*sin(1.33*z+s))*(k?.14:1.3);
      return plus(mix(p[j],p[j+1],v+k*(.015+.027*abs(cos(z)))),[-s*inset,0,0]);
    };
    for(let i=1;i<rows.length;i++){
      const {out:a,hollow:b}=rows[i-1],{out:c,hollow:d}=rows[i];
      for(let j=0;j<6;j++){
        end(a,c,j,finish(j<2?'dark':j===4?'ash':i%3?'spar':'ash',.66+.24*rand()));
        if(i<rows.length-1){
          const stone=j===0?'gravel':j===5?'ash':(east&&j===3?'pale':'spar');
          const shade=dim((1.159-i*.102)*(j===1?.72:.96),.081,1);
          if(j===2||j===4){
            const u=joint(i-1,j,0),v=joint(i,j,0),r=joint(i-1,j,1),q=joint(i,j,1);
            face(b[j],u,v,d[j],finish(j===4?'spar':'ash',shade*.902));
            face(u,r,q,v,finish('dark',shade*.53));
            face(r,b[j+1],d[j+1],q,finish(stone,shade));
          }else end(b,d,j,finish(stone,shade));
        }
        if(i===1||i===rows.length-1){
          end(i===1?a:c,i===1?b:d,j,finish(i===1?'ash':'dark',.82));
        }
      }
      for(const j of [0,6]){
        const shift=p=>plus(p,[s*.001,0,0]);
        face(shift(a[j]),shift(c[j]),shift(d[j]),shift(b[j]),finish('ash',.69));
      }
      if(i===rows.length-1){
        for(const p of [b,d]){
          const loop=p.map(([x,y])=>[x,y]);
          close(loop,k=>p[k],finish('dark',p===b?.21:.82));
        }
        face(b[0],b[6],d[6],d[0],finish('ash',.695));
      }
    }
    // A low shelf and angular fragments narrow the inner recess.
    for(let j=0;j<14;j++){
      const [d,l,r,y]=strata[1+floor(rand()*10)];
      const u=(east?r:l)-s*(.083+rand()*.169);
      boulder(u,y+.023+rand()*.066,-d-drift(.193),.092+rand()*.085,.125,.126+rand()*.126,
        drift(.456),finish('ash',dim(1.18-d*.187,.162)),.093);
    }
    // A single small ledge across the back. The overhanging blocks
    // continue into the wall and roof, including in the lateral cut.
    const x=east?-.912:-1.644;
    for(let j=0;j<4;j++){
      const y=.182+j*.103,d=-4.339-j*.347;
      boulder(x,y,d,east?.417:.702,.342,.491,-.041,finish(j%2?'ash':'spar',.376),.08);
    }
    if(!east){
      boulder(-1.827,1.954,-4.789,.554,.778,.523,.304,finish('ash',.474),-.228);
      boulder(-1.738,1.824,-5.298,.537,.661,.498,-.272,finish('spar',.242),.159);
    }else{
      boulder(-.831,1.863,-4.448,.306,.699,.458,.31,finish('ash',.281),.092);
    }
  }
  both.forEach(vault);
  // The geology, decoration, trees and joint profiles use separate
  // streams so adding a painted line cannot move a rock under a post.
  seed=1493169988;
  part('bankWest');
  for(let i=0;i<4;i++){
    boulder(-3.518+.375*i,.85+i*.962,-2.31-i*.511,1.353,1.975,1.48,.533+drift(.107),i%2?'spar':'ash',-.212);
  }
  for(let i=0;i<4;i++)boulder(-3.524+.262*i,1.47+i*1.019,-5.43-i*.287,1.511,1.896,1.315,.595,'ash',-.161);
  part('bankEast');
  for(let i=0;i<5;i++)boulder(2.903-i*.091,1.012+i*.801,-1.754-i*.48,.617+i*.064,1.487,1.384,.326,i%2?'spar':'ash',-.318);
  for(let i=0;i<9;i++){
    const d=-3.826-i*.219;
    slab(2.492,4.248+i*.112,d,1.208,.222,.44,.052,i%3?'spar':'ash',-.046,.135);
  }

  // Rolled copper on the long timber. A sector of five sleeves can be
  // hidden to show the core and the returned edges of the sheathing.
  function mast(){
    part('core');
    const n=24,N=19,L=bearing-foot,k=L/N;
    lathe(axis,0,[[foot,.119],[foot+.155,.124],[foot+9*k,.123],[foot+11*k,.122],[bearing-.206,.123],[bearing,.12]],
      'cedar',n,'cut',[foot+8.98*k,k*2.04]);
    for(let j=0;j<N;j++){
      const a=foot+j*k,b=foot+(j+1)*k;
      const r=.139+drift(.0026),p=.1245;
      const rings=[[a,p],[a,r-.005],[a+.004,r],[a+.017,r],[a+.022,r-.003],[b-.004,r-.003],[b,p]];
      const mat=finish('patina',.794+.201*rand());
      const reveal=j>=9&&j<11;
      for(let w=0;w<(reveal?3:2);w++){
        part(w===2?'sheetLeaves':w&&reveal?'sheetWindow':'sheetPost');
        const start=w?-4:4,count=w?8:16;
        const point=(t,h)=>{
          const v=(start+t)*tau/n,[y,d]=rings[h];
          if(w===2){
            const f=j===9?1:-1,angle=v+(f>0?-.513:2.513);
            const a=y-(foot+(j+.5)*k),c=f*.229;
            return [axis+f*.477+d*sin(angle),y-a+a*cos(c)-d*cos(angle)*sin(c),.173+a*sin(c)+d*cos(angle)*cos(c)];
          }
          return [axis+d*sin(v),y,d*cos(v)];
        };
        for(let h=0;h<rings.length;h++){
          const f=(h+1)%rings.length;
          const skin=h===4?mat:h===2?finish(mat,.66):h===6?'bronze':h===0||h===5?finish('bronze',.672):finish('patina',.583);
          const v=h===4?0:1,u=1-v;
          for(let i=0;i<count;i++){
            const m=i/count,l=(i+1)/count;
            face(point(i,h),point(i+1,h),point(i+1,f),point(i,f),skin,[[m,v],[l,v],[l,u],[m,u]]);
          }
        }
        if(w!==1&&reveal)for(const t of [0,count]){
          close(rings,j=>point(t,j),'bronze');
        }
      }
    }
    part('frame');
    for(const s of both){
      const x=s*half;
      // Timber sleepers on the supports and transverse joists below the boards.
      bar([x,bearing+.0725,-1.08],[x,bearing+.0725,.366],.271,.145,'oak',.016,'cut');
      rail(x-.205,x+.205,bearing+.157,.006,.387,.059,'old',.008);
      bar([x,-.386,-1.114],[x,-.386,.661],.277,.273,'cedar',.015);
      round([x,-.593,-1.025],[x,-.593,.427],.061,finish('oak',.76),12,'cut');
      for(const q of both) {
        bar([x+q*.131,-.577,.135],[x+q*.131,-.363,.135],.039,.015,'iron');
        round([x+q*.118,-.415,.135],[x+q*.158,-.415,.135],.026,'iron',8,'iron');
      }
    }
    // The second support is a short rectangular stone post.
    slat(half,-2.109,bearing,0,.259,.285,'stone',.018,'ash');
    for(const [y,w,h]of [[-2.071,.314,.076],[-.751,.298,.094]]){
      rail(half-w/2,half+w/2,y,0,w,h,'ash',.009,'stone');
    }
    rail(-2.24,2.24,-.29,.408,.181,.179,'oak',.012);
    rail(-2.15,2.15,-.322,-.768,.165,.249,'old',.013);
    rail(-2.364,2.364,-.227,.709,.151,.203,'red',.012);
    for(let j=0;j<12;j++){
      const x=(j-5.5)*.387;
      bar([x,-.157,-.887],[x,-.157,.744],.134,.153,'old',.012,'cut');
    }
    for(let j=0;j<10;j++){
      const z=-.826+j*.163;
      rail(-2.28,2.28,-.053,z,.161,.106,finish('old',.82+.168*rand()),.003,'cut');
      if(j<6)continue;
      for(let q=0;q<4;q++){
        const x=(q-1.5)*1.16;
        lathe(x,z,[[-.118,.012],[-.101,.011]],'iron',7,'iron');
      }
    }
    // A narrow iron strip returns under the floor toward the rock.
    bar([-.16,-.259,-.93],[-.16,-.251,.663],.051,.018,'iron');
    bar([-.16,-.258,.661],[-.16,-.161,.793],.049,.013,'iron');
    rail(-2.251,2.251,-.372,.37,.216,.045,'old',.006);
  }
  mast();

  // Open centre links, alternately turned a quarter turn about the
  // hanging curve. This keeps the chain legible even in the low view.
  function chain(a,b,sag,pitch=.104,r=.009,t='iron',seg=10,n=5){
    const count=max(2,Math.round(hypot(...minus(a,b))/pitch));
    const path=u=>plus(mix(a,b,u),[0,-4*sag*u*(1-u),0]);
    for(let j=0;j<count;j++){
      const p=path(j/count),q=path((j+1)/count),v=unit(minus(q,p));
      const x=unit(cross(v,abs(v[2])<.927?axisZ:axisY)),z=unit(cross(x,v)),o=mix(p,q,.5);
      const w=j%2?z:x,f=j%2?x:z,r1=hypot(...minus(q,p))*.5+r*1.47,r2=r*2.78;
      const skin=finish(t,.74+.24*rand()),offset=group.points.length/3;
      for(let k=0;k<seg;k++){
        const u=k*tau/seg;
        const b=plus(o,plus(scale(v,cos(u)*r1),scale(w,sin(u)*r2)));
        const c=unit(plus(scale(v,r2*cos(u)),scale(w,r1*sin(u))));
        for(let h=0;h<n;h++){
          const d=h*tau/n;
          const a=plus(b,plus(scale(c,r*cos(d)),scale(f,r*sin(d))));
          vertex(a,[k/seg,h/n],skin);
          const key=(m,i)=>offset+(m%seg)*n+i%n;
          group.indices.push(key(k,h),key(k+1,h),key(k+1,h+1),key(k+1,h+1),key(k,h+1),key(k,h));
        }
      }
    }
  }
  function ties(){
    part('chains');
    const centre=[.094,.328,.197];
    for(const s of both){
      const a=[s*half,.371,.143],b=[s*half,.976,.142],c=s<0?[-3.71,.884,-.346]:[3.191,.824,-.639];
      for(const p of [a,b]){
        round([p[0],p[1],.086],p,.029,'iron',8,'iron');
        lathe(p[0],0,[[p[1]-.019,.115],[p[1]+.018,.115]],'iron',18,'iron');
      }
      chain(a,centre,.039,.094,.0098);
      chain(b,centre,.087,.089,.0072);
      chain(a,c,.085,.111,.011);
      round(plus(c,[0,0,.03]),plus(c,[0,0,-.61]),.025,'iron',9,'iron');
    }
    chain([.094,.113,.242],[.094,1.605,.123],0,.093,.0081);
    chain([-.18,-.37,.54],[-.22,-.523,-.994],.067,.096,.0092);
    chain([-.143,-.418,.324],[-1.631,-.517,-.636],.118,.103,.0092);
    for(const [x,y,z]of [[-.22,-.523,-.994],[-1.631,-.517,-.636]]){
      round([x,y,z+.016],[x,y,-1.546],.021,'iron',9,'iron');
      round([x,y,z+.012],[x,-.368,z-.061],.016,'iron',8,'iron');
    }
    round([-.223,-.518,-.787],[-.223,-.518,-1.172],.064,'iron',11,'iron');
    round([-.223,-.518,-.728],[-.223,-.518,-.841],.037,'bronze',10,'iron');
    bar([-.202,-.513,-.711],[-.223,-.349,-.688],.054,.031,'iron',.004);
    round([-.18,-.39,.54],[-.18,-.147,.54],.021,'iron',8,'iron');
    round([-.143,-.43,.324],[-.143,-.275,.324],.023,'iron',8,'iron');
    part('bankWest');
    const hand=[[-1.663,.654,-.874],[-1.75,.697,-1.498],[-1.933,.729,-2.347],[-1.968,.713,-3.178],[-2.054,.718,-3.806]];
    for(let j=1;j<hand.length;j++){
      chain(hand[j-1],hand[j],.038,.097,.0095,'iron',8);
      round(hand[j],plus(hand[j],[-.141,0,0]),.024,'iron',8,'iron');
    }
  }
  ties();
  function trail(){
    part('path');
    const left=3.351,right=4.329,front=-.861,run=.218,steps=23,rise=ledge/steps;
    const x=(left+right)/2;
    // A turning at the side door, then steep risers cut into the ledge.
    for(let k=0;k<4;k++){
      slab(2.044+k*.681,-.004+drift(.01),-.463,.721,.343,1.183,.003,k%2?'stone':'ash',.019,.106);
    }
    for(let i=0;i<steps;i++){
      const z=front-i*run-run*.5,y=(i+1)*rise;
      slab(x+drift(.04),y-.055,z,1.155,.604+i*.227,.382,drift(.012),'ash',-.039);
      slab(x+drift(.014),y,z,1.119,.178,.282,drift(.021),i%4?'stone':'spar',-.044,.143);
    }
    slab(3.892,ledge-.013,-6.589,2.18,1.31,1.716,0,'gravel');
    slab(5.018,ledge+.009,-4.942,1.511,2.1,4.456,0,'gravel');
    slab(2.188,ledge+.004,-6.565,1.948,.51,1.617,0,'gravel');
    slab(.338,ledge-.006,-6.598,1.968,.579,1.65,0,'gravel');
    for(let i=0;i<6;i++){
      const d=-1.395-i*.797;
      slab(4.966,min(2.986,1.67+i*.777)+drift(.15),d-.326,1.285,3.246,1.112,.099,i%2?'ash':'spar',-.083,.192);
      if(i>0)slab(4.957,ledge-(i===1?.854:.131)+drift(.016),d-.598,.963,2.029,1.024,-.012,'ash',-.284,.169);
    }
    for(let i=0;i<7;i++){
      const u=4.432+drift(.047),z=-2.697-i*.436;
      slab(u,ledge+.031+drift(.018),z,.263,.223,.453,.106,'stone',.021,.094);
    }
    // Short, uneven courses below the shoulder of the landing.
    seed=228;
    for(let j=0;j<8;j++){
      const x=4.813+drift(.061),y=3.262+.236*j,z=-1.847-j*.102;
      slab(x,y,z,.731+drift(.043),.282,.868+drift(.113),.036,j%3?'spar':'lichen',-.025,.146);
      for(let k=0;k<2;k++){
        const d=z-.708-.602*k;
        slab(4.448,y+.012,d,.303,.257,.612+drift(.077),.032,(k+j)%4?'stone':'ash',-.044,.163);
      }
    }
    boulder(5.171,3.394,-2.051,.817,1.682,.583,.463,'spar',-.234);
    // A stone seat and irons are visible from the upper landing.
    for(const [x,z,angle]of [[5.193,-3.802,PI/2],[1.902,-6.87,0]]){
      turn(x,z,angle,()=>{
        for(const s of both)slab(.466*s,ledge+.344,0,.162,.368,.334,0,'stone');
        slab(0,ledge+.459,0,1.428,.128,.381,0,'stone',.004,.059);
      });
    }
    const rim=[[4.417,ledge,-2.555],[4.415,ledge,-3.362],[4.414,ledge,-4.138],[4.408,ledge,-4.962],[4.402,ledge,-5.484]];
    const down=[[4.161,0,-.144],...seq(6,i=>[4.16,(i*4+1)*rise,front-(i*4+.46)*run])];
    for(const [j,line]of [rim,down].entries()){
      const h=j?.664:.779;
      for(let i=0;i<line.length;i++){
        const p=line[i],a=plus(p,[0,h,0]);
        lathe(p[0],p[2],[[p[1]-.135,.035],[p[1]+.064,.033],[p[1]+.092,.022],[a[1]-.026,.022],
          [a[1]-.009,.033],[a[1]+.012,.039],[a[1]+.035,.021]],'iron',9,'iron');
        if(i){
          const b=plus(line[i-1],[0,h,0]);
          if(j)round(a,b,.021,'iron',9,'iron');
          else for(const q of [[0,-.044,0],[0,-.341,0]])chain(plus(a,q),plus(b,q),.066,.09,.0079,'iron',8,4);
        }
      }
    }
    // Rock sockets for both ties.
    part('bankWest');
    slab(-3.863,1.326,-1.047,1.239,1.976,1.288,.372,'spar',-.192,.179);
    part('bankEast');
    slab(3.164,1.019,-1.074,.517,1.26,.676,.081,'ash',-.18,.098);
  }
  trail();
  const door=-.468;
  const redTone=finish('red',.907);
  function lattice(x,z,w,b,h){
    const t=finish('jade',.89),a=x-w/2,c=x+w/2;
    const u=b+h;
    rail(a,c,b+h/2,z-.018,.024,h,'chalk',.003,'old');
    const n=max(7,Math.round(w/.054));
    for(const s of both){
      for(let j=0;j<=n;j++){
        const q=lerp(a,c,j/n),side=!j||j===n;
        slat(q,b,u,z+.016*s-.017,side?.036:.015,side?.036:.014,j%3?t:finish(t,.799),.002,'oak');
      }
      for(const j of [0,.079,.123,.172,.481,.518,.821,.869,.913,1]){
        const e=j===0||j===1;
        rail(a-.015,c+.015,b+j*h,z+.021*s-.016,e?.037:.018,e?.036:.0125,t,.002,'old');
      }
    }
    for(const j of [.132,.494,.862]){
      rail(c-.068,c+.037,b+j*h,z+.033,.013,.021,'iron',.003,'iron');
      for(const u of [.014,.051]){
        round([c-u,b+j*h,z+.036],[c-u,b+j*h,z+.045],.005,'bronze',7,'bronze');
      }
    }
    const loop=seq(21,j=>[a+.062+.041*cos(j*tau/20),b+h*.487+.043*sin(j*tau/20)]);
    ribbon(loop,z+.038,.013,.014,'bronze');
    round([a+.062,b+h*.487+.039,z+.022],[a+.062,b+h*.487+.039,z+.055],.012,'bronze',9,'iron');
  }
  function panels(){
    part('posts');
    for(const s of both){
      const x=s*half;
      lathe(x,0,[[0,.117],[.34,.111],[1.234,.109],[1.583,.113]],redTone,24);
      lathe(x,0,[[1.177,.109],[1.189,.112],[1.571,.114]],'band',24);
      for(const j of [1.162,1.208,1.513]){
        lathe(x,0,[[j,.114],[j+.012,.114]],j===1.208?0xf1d595:0x3b3c31,18,'red');
      }
      slat(x,.004,1.71,-inside,.162,.139,redTone);
    }
    part('facade');
    rail(-1.649,1.649,.095,.016,.153,.19,'red',.008);
    rail(-1.636,1.636,.207,.011,.113,.036,'salmon');
    rail(-1.676,1.676,1.478,.004,.151,.272,'diamonds',.004,'red',6);
    rail(-1.648,1.648,1.333,.025,.135,.043,'salmon');
    rail(-1.712,1.712,1.623,0,.166,.059,'green');
    for(const [a,b,n]of [[-1.598,door-.356,4],[door+.356,1.598,11]]){
      const w=(b-a)/n;
      for(let i=0;i<n;i++){
        const q=a+(i+.5)*w;
        slat(q,.194,1.336,-.005+drift(.011),w-.001,.051,finish('boards',.791+rand()*.206),.003,'old');
        for(const y of [.247,1.294])round([q,y,.017],[q,y,.026],.007,'iron',7,'iron');
      }
    }
    for(const side of both){
      const q=door+side*.338;
      slat(q,.178,1.34,.021,.09,.139,redTone);
      turn(side*half,-inside/2,-side*PI/2,()=>{
        rail(-.395,.408,.084,.005,.177,.168,'red');
        rail(-.394,.408,1.482,0,.153,.383,'band',.005,'red');
        rail(-.394,.408,1.282,.011,.157,.055,'salmon');
        for(const s of both)slat(s*.311,.14,1.364,.013,.052,.113,'red');
        part(side===1?'sideDoor':'facade');
        lattice(0,.034,.529,.188,1.058);
        part('facade');
      });
    }
    part('frontDoor');
    lattice(door,.051,.544,.224,1.075);
    part('facade');
    // The board hangs in front of the painted lintel, clear of the chain.
    rail(door-.393,door+.393,1.477,.122,.091,.379,'oak',.009,'oak');
    plane(door,.1687,.756,1.302,.35,'sign');
    for(const s of both){
      rail(door-.399,door+.399,1.477+s*.181,.162,.028,.022,0x472b25);
      slat(door+s*.387,1.298,1.665,.16,.022,.031,0x472b25);
      const x=door+s*.266;
      bar([x,1.605,.099],[x,1.767,.121],.026,.022,'iron');
    }
    // The wall returns up to the cave mouth. There is an actual opening
    // between the posts at the back of the wooden bay.
    part('posts');
    rail(-.154,1.654,.16,-.762,.145,.127,redTone);
    for(let j=0;j<9;j++){
      const x=-.065+j*.191;
      slat(x,.168,1.566,-.792,.19,.044,'old',.002,'cut');
    }
    slat(-.213,.004,1.882,-.754,.127,.161,'red');
    rail(-1.683,1.684,1.698,-.759,.162,.262,'diamonds',.005,'red',6);
    rail(-1.635,1.637,1.542,-.748,.142,.066,'jade');
    rail(-1.635,1.637,1.838,-.741,.159,.061,'band',.003,'green',4);
    for(const s of both){
      turn(s*half,-.425,-s*PI/2,()=>{
        rail(-.398,.428,1.67,-.025,.164,.089,'green',.007);
        rail(-.426,.419,1.785,-.031,.153,.162,'diamonds',.004,'green',2);
      });
    }
    // The ceiling is painted on its lower face. Its ribs, edge beads
    // and floral bosses have depth when seen lengthwise from the doorway.
    part('ceiling');
    const w=.644;
    for(let i=-2;i<=2;i++){
      const x=i*w,r=w/2;
      rail(x-r,x+r,1.968,-.423,.759,.071,'old');
      face([x-r,1.931,-.792],[x+r,1.931,-.792],[x+r,1.931,-.061],[x-r,1.931,-.061],'ceiling');
      for(const j of both){
        bar([x+j*(r-.056),1.919,-.799],[x+j*(r-.056),1.919,-.052],.033,.033,0x32263b,.003);
      }
    }
    for(let i=0;i<=5;i++){
      const x=(i-2.5)*w;
      bar([x,1.91,-.865],[x,1.91,.006],.091,.074,'salmon',.005);
      for(const z of [-.757,-.086]){
        lathe(x,z,[[1.848,.055],[1.854,.074],[1.867,.078],[1.877,.064]],'green',14,'roundel');
      }
    }
    for(const z of [-.755,-.084]){
      rail(-1.665,1.667,1.91,z,.107,.078,'salmon',.007,'cut',5);
      rail(-1.673,1.67,1.914,z<-.4?z+.069:z-.069,.038,.036,0x382237);
    }
  }
  panels();
  function shoulders(){
    part('brackets');
    // A carved projecting arm under each end of the painted eave beam.
    const lobes=[
      [-.089,1.297],[.087,1.272],[.128,1.312],[.199,1.329],[.264,1.298],
      [.292,1.321],[.306,1.355],[.348,1.347],[.394,1.364],[.419,1.403],
      [.413,1.447],[.381,1.466],[.39,1.497],[.361,1.528],[.315,1.542],
      [.244,1.53],[.193,1.55],[.178,1.578],[.107,1.608],[.089,1.677],
      [-.092,1.673]
    ];
    const cap=[
      [-.189,1.611],[.156,1.611],[.198,1.656],[.261,1.651],[.287,1.712],
      [.323,1.75],[.402,1.76],[.402,1.838],[-.192,1.838]
    ];
    for(const s of both){
      const x=half*s;
      for(const angle of [PI/2,s>0?0:PI]){
        turn(x,.001,angle,()=>{
          blade(lobes,0,.118,'arm','red');
          blade(cap,0,.146,'band','green');
          bar([-.143,angle===PI/2?1.58:1.588,0],[.13,angle===PI/2?1.58:1.588,0],.248,.079,'diamonds',.014,'diamonds');
          for(const side of both){
            const p=side*.061;
            const a=arc([.084,1.282],[.135,1.398],[.252,1.391],7);
            a.push(...arc(a.at(-1),[.423,1.361],[.364,1.472]).slice(1));
            a.push(...arc(a.at(-1),[.309,1.534],[.298,1.448]).slice(1));
            ribbon(a,p,t=>.058-.027*t,.004,0xe1a747);
            ribbon(a,p+side*.0018,.018,.003,0x9c4226);
            const b=arc([.078,1.536],[.158,1.38],[.28,1.48]);
            ribbon(b,p+side*.0034,.029,.004,0x423239);
            ribbon(b,p+side*.0053,.009,.003,0xead4ae);
            round([.049,1.694,side*.066],[.049,1.694,side*.09],.067,'green',10,'roundel');
          }
          bar([.273,1.828,0],[.28,1.924,0],.178,.165,'green',.014,'roundel');
        });
      }
      turn(x,.012,s>0?.776:PI-.776,()=>{
        blade([[-.095,1.536],[.132,1.537],[.169,1.597],[.245,1.604],[.292,1.707],[.361,1.738],[.361,1.829],[-.095,1.829]],0,.119,'band','arm');
        round([.345,1.784,0],[.392,1.784,0],.067,'green',11,'roundel');
      });
      turn(x,-inside,-s*PI/2,()=>{
        rail(-.134,1.25,1.847,-.294,.118,.146,'band',.012,'roundel',2);
        round([-.21,1.966,-.362],[1.47,1.973,-.362],.072,'arm',10,'roundel');
      });
    }
    rail(-1.794,1.794,1.734,.019,.214,.163,'band',.009,'roundel',4);
    rail(-1.793,1.793,1.863,.044,.209,.092,'diamonds',.006,'green',5);
    for(let i=0;i<7;i++){
      const x=(i-3)*.464;
      turn(x,0,PI/2,()=>{
        blade([[-.089,1.765],[.121,1.772],[.154,1.823],[.292,1.858],[.342,1.944],[-.091,1.94]],0,.079,'arm','green');
        round([.302,1.891,0],[.354,1.891,0],.054,'green',11,'roundel');
      });
    }
    rail(-2.13,2.138,1.976,.312,.166,.131,'band',.007,'flower',5);
    round([-2.194,1.985,.182],[2.194,1.985,.182],.074,'green',12,'roundel');

    // Two ranks, the lower round in section and the flying rafters
    // above them square. The outer fan turns around the diagonal beam.
    part('rafters');
    const eye=(a,b,r)=>round(a,b,r,'arm',10,'roundel');
    const fan=(x,z)=>{
      const m=(abs(x)/3.059)**3.25;
      const u=dim((abs(z)-.19)/.763);
      return [x,1.937+.18*max(m,u*.41)+.046*u,z];
    };
    for(let j=-12;j<=12;j++){
      const t=j/12,a=t*2.006,b=t*(2.626+.191*abs(t)**3),c=t*2.974;
      const p=fan(b,.692+.106*t*t),q=fan(c,.964);
      eye([a,2.174,-.344],p,.058);
      bar([a,2.246,-.222],plus(q,[0,.048,0]),.062,.068,'band',.004,'roundel');
    }
    for(const s of both){
      bar([s*1.538,2.039,-.323],[s*3.046,2.242,.975],.171,.163,'band',.009,'flower');
      for(let j=-4;j<=4;j++){
        const z=j*.214-.259;
        const p=fan(s*2.788,z),q=fan(s*3.018,z*1.122);
        eye([s*1.916,2.225,-.304+(z+.295)*.612],p,.059);
        bar([s*1.901,2.365,z*.734],plus(q,[0,.076,0]),.061,.064,'band',.003,'roundel');
      }
      for(let j=0;j<10;j++){
        const z=-.92-j*.248;
        const lift=.092*(abs(z+2.054)/1.347)**3;
        eye([s*1.679,4.142+lift,z],[s*2.815,3.877+lift,z],.058);
      }
      for(let j=0;j<10;j++){
        const z=(j-4.5)*.341;
        round([.837+s*.745,5.717,-4.139+z*.361],[.837+s*2.086,5.375+.124*(abs(z)/1.812)**4,-4.139+z],.055,'old',10,'roundel');
      }
    }
  }
  shoulders();
  // A tiled plane, from a straight or lifted eave to a short ridge.
  // Each pan dips between the cover tiles. Courses run parallel and
  // are clipped separately at a hip so their gauge stays constant.
  function pitch(w,top,n,rows,spot,fascia='old',thin=1,seal=true){
    const limit=x=>top>=w?1:dim((w-abs(x))/(w-top));
    const panel=(u,v,t,h,g,r,s,k,finish)=>{
      const a=min(limit(u),t),b=min(limit(v),t),c=min(limit(v),h),d=min(limit(u),h);
      const p=spot(u,a,g),q=spot(v,b,r),f=spot(v,c,s),j=spot(u,d,k);
      const ca=d-a>1e-7,cb=c-b>1e-7;
      if(ca&&cb)face(p,q,f,j,finish);
      else if(ca)tri(p,q,j,finish,[A,B,D]);
      else if(cb)tri(p,q,f,finish);
    };
    const marks=[[0,.063],[.107,.051],[.169,.002],[.244,-.018],[.5,-.043],[.756,-.018],[.831,.002],[.893,.051],[1,.063]];
    const gutter=-.123*thin,soffit=-.151*thin;
    for(let i=0;i<n;i++){
      const a=w*(2*i/n-1),b=w*(2*(i+1)/n-1);
      const mat=finish('tile',.748+.238*rand());
      for(let k=1;k<marks.length;k++){
        const [u,g0]=marks[k-1],[v,r0]=marks[k];
        const x=lerp(a,b,u),y=lerp(a,b,v),g=g0*thin,r=r0*thin;
        const tile=u<.169||u>=.831?'slate':mat;
        for(let j=0;j<rows;j++){
          const t=j/rows,f=(j+1)/rows;
          const skin=finish(tile,.757+.24*rand());
          // Laps are a little proud on their lower edge.
          panel(x,y,t,f,g,r,r-.017*thin,g-.017*thin,skin);
          if(j>0&&limit(x)>=t-1e-8&&limit(y)>=t-1e-8){
            face(spot(x,t,g-.017*thin),spot(y,t,r-.017*thin),spot(y,t,r),spot(x,t,g),finish('slate',.53));
          }
        }
        face(spot(x,0,g-.023*thin),spot(y,0,r-.023*thin),spot(y,0,r),spot(x,0,g),u<.169||u>=.831?'tile':'stone');
        face(spot(x,0,g-.073*thin),spot(y,0,r-.073*thin),spot(y,0,r-.023*thin),spot(x,0,g-.023*thin),finish('dark',.731));
        face(spot(x,0,gutter),spot(y,0,gutter),spot(y,0,r-.073*thin),spot(x,0,g-.073*thin),finish('slate',.85));
      }
      for(let j=0;j<rows;j++){
        const t=j/rows,f=(j+1)/rows;
        panel(a,b,t,f,soffit,soffit,soffit,soffit,finish(fascia,.72));
      }
      face(spot(a,0,soffit),spot(b,0,soffit),spot(b,0,gutter),spot(a,0,gutter),fascia);
      const u=limit(a),v=limit(b);
      if(seal||min(u,v)===1)face(spot(a,u,soffit),spot(b,v,soffit),spot(b,v,.011),spot(a,u,.011),finish('slate',.78));
    }
    if(top===w)for(const x of [-w,w]){
      for(let j=0;j<rows;j++){
        const u=j/rows,v=(j+1)/rows;
        face(spot(x,u,soffit),spot(x,v,soffit),spot(x,v,.056*thin),spot(x,u,.056*thin),fascia);
      }
    }
  }
  // Clay ridge caps follow a curved bedding and project beyond the
  // verges. The gaps between individual tiles register from above.
  function crest(fn,n,r,wood='old'){
    for(let j=0;j<n;j++){
      const a=fn(j/n),b=fn((j+1)/n);
      bar(plus(a,[0,-r*.692,0]),plus(b,[0,-r*.692,0]),r*1.628,r*1.248,'slate');
      round(a,mix(a,b,1.017),r,finish('slate',.71+.282*rand()),9,'tile',.913*r);
      if(!j)round(mix(a,b,-.126),mix(a,b,.027),r*1.047,'tile',12,wood);
    }
  }
  function skirt(){
    part('drip');
    const r=2.396;
    const deck=(x,t,h=0)=>[x,-.041+.219*t+.125*(abs(x)/r)**4+h,.903-.827*t];
    pitch(r,r,16,3,deck,'red',.822);
    for(const s of both){
      const x=r*s;
      crest(t=>deck(x,t,.059),3,.072,'rosette');
    }
    for(let i=0;i<=16;i++){
      const x=r*(i/8-1)*.938;
      bar(deck(x,0,-.141),deck(x,1,-.195),.085,.074,'oak',.004,'cut');
    }
    rail(-2.209,2.209,-.051,.421,.154,.173,'old',.009);
  }
  skirt();

  // Low hip roof with a small gable set into the eaves.
  const bow=t=>.504*t+.496*t*t;
  function hip(key,cx,cz,a,b,u,v,y,h,lift,n,m,r,material){
    part(key);
    const surface=(x,z,t,e=0)=>{
      const q=lift*max(abs(x)/a,abs(z)/b)**3.2;
      return [cx+x,y+h*bow(t)+q*(1-t)+e,cz+z];
    };
    for(const s of both){
      const edge=(x,t,e)=>surface(x,s*lerp(b,v,t),t,e);
      const side=(z,t,e)=>surface(s*lerp(a,u,t),z,t,e);
      pitch(a,u,n,r,edge,material);
      pitch(b,v,m,r,side,material,1,false);
      for(const k of both)crest(t=>surface(s*lerp(a+.047,u,t),k*lerp(b+.056,v,t),t,.069+.059*(1-t)**6),r+1,.092,'tile');
    }
    for(const s of both){
      rail(cx-u-.012,cx+u+.012,y+h-.12,cz+s*v*.656,.138,.127,'old');
    }
  }
  hip('hip',0,-.194,3.071,1.226,1.978,.378,2.199,.413,.171,22,8,3,'band');

  function gable(key,y0,front,rear,w,eave,rise,lift,n,rows,base,scale=1){
    part(key);
    const depth=(front-rear)/2,z=(front+rear)/2;
    const wall=base,fw=front-.258,q=fw-.046,j=rear+.144;
    const level=x=>eave+rise*bow(dim(1-abs(x)/w));
    const y=x=>level(x)-.194;
    const count=Math.round(2*wall/.186);
    for(let i=0;i<count;i++){
      const l=lerp(-wall,wall,i/count),r=lerp(-wall,wall,(i+1)/count);
      const a=l+.001,b=r-.001;
      blade([[a,y0],[b,y0],[b,y(b)],[a,y(a)]],q,.098,finish('red',.648+.316*rand()),'oak','oak');
      if(i)slat(a,y0+.012,y(a)-.004,q+.057,.027,.027,finish('red',.613),.004);
    }
    rail(-wall-.045,wall+.045,y0+.038,fw,.14,.094,'red',.004,'oak');
    for(const s of both){
      const x=s*wall;
      const f=(u,t,d=0)=>[s*w*(1-t),eave+rise*bow(t)+lift*(abs(u)/depth)**3+d,z+u];
      pitch(depth,depth,n,rows,f,'old',scale);
      const height=y(x)-y0;
      if(height>.032){
        turn(x,(q+j)/2,-s*PI/2,()=>{
          const n=max(2,Math.ceil((q-j)/.198));
          for(let i=0;i<n;i++){
            const a=(q-j)*(i/n-.5),b=(q-j)*((i+1)/n-.5)-.002;
            slat((a+b)/2,y0,y(x)+.049,0,b-a,.089,finish('red',.744+.234*rand()),.003);
          }
          rail((j-q)/2,(q-j)/2,y0+.052,0,.119,.124,'old');
          rail((j-q)/2,(q-j)/2,y(x)+.024,0,.137,.111,'oak');
        });
      }
      for(const k of both){
        const lip=depth*k;
        const line=t=>f(lip,t,.039+.038*(1-t)**5);
        crest(line,rows+1,.086*scale,'tile');
        for(let i=0;i<rows;i++){
          const r=i/rows,m=(i+1)/rows;
          bar(f(lip-.055*k+s*.0022,r,-.163),f(lip-.055*k+s*.0022,m,-.163),.137,.123*scale,'old',.006,'cut');
          bar(f(lip-.208*k+s*.002,r,-.185),f(lip-.208*k+s*.002,m,-.185),.126,.149*scale,'red');
        }
      }
      round([s*w*.972,eave-.132,front-.039],[s*w*.972,eave-.132,rear+.151],.069,'old',9,'cut');
    }
    crest(t=>[0,eave+rise+.074+lift*abs(1-2*t)**3,z+(depth+.073)*(1-2*t)],n,.116*scale,'tile');
  }
  gable('lower',2.424,.409,-1.263,2.09,2.647,.996,.045,6,6,1.849,.921);
  gable('upper',2.477,-.707,-3.401,2.801,4.078,1.192,.092,9,9,1.827);

  const crownX=.837,crownZ=-4.139;
  hip('cap',crownX,crownZ,2.086,1.812,.369,.313,5.533,.725,.152,13,12,6,'old');
  // A low, weathered stone is visible today at the upper roof.
  function fragment(){
    part('cap');
    const x=crownX,z=crownZ;
    for(const [w,y,h,t]of [[.903,6.296,.182,'stone'],[.771,6.406,.118,'slate'],[.553,6.531,.127,'ash']]){
      slab(x,y,z,w,h,w*.914,0,t,.003,.175);
    }
    const rim=[];
    for(let j=0;j<4;j++)for(let i=0;i<6;i++){
      const u=(i-3)/3,a=j*PI*.5;
      const r=.33-.026*u*u;
      rim.push([x+r*(u*cos(a)+sin(a)),6.619+.072*u*u,z+r*(cos(a)-u*sin(a))]);
    }
    const c=[x,6.693,z];
    for(let i=0;i<rim.length;i++){
      const a=rim[i],b=rim[(i+1)%rim.length];
      const u=plus(a,[0,-.119,0]),v=plus(b,[0,-.119,0]);
      face(u,v,b,a,'slate');
      tri(c,a,b,'slate');
      tri([x,6.494,z],u,v,'slate');
    }
    for(let i=0;i<3;i++){
      rail(x-1.594,x+1.594,4.427+i*.197,z+1.414,.469,.206,finish('ash',.713+i*.112),.009,'ash');
    }
    for(const s of both){
      rail(x-1.717,x+1.717,5.198,z+s*1.457,.286,.608,'stone',.011,'ash');
      bar([x+s*1.708,5.252,z-1.566],[x+s*1.708,5.252,z+1.516],.271,.451,'stone',.008,'ash');
      for(let j=0;j<13;j++){
        const q=j/6-1;
        round([x+q*.754,5.697,z+s*.673],[x+q*1.961,5.356+.135*q**4,z+s*1.813],.056,'old',10,'roundel');
      }
    }
  }
  fragment();
  // Cropped autumn woodland. Pine crowns spread in uneven fans while
  // smaller leaves in the cracks catch the red and yellow of the gorge.
  function grove(){
    part('canopy');
    seed=39123;
    const ice=[0x416346,0x52764e,0x618145,0x426c47,0x677f52,0x78873d];
    const rust=[0x983c21,0xcd5b21,0xa33519,0xe27622,0xcd8d2e,0xb54422];
    const straw=[0xc08839,0xd6a142,0xb46b22,0xb2521c,0x9e8131,0xc1a048];
    const tint=(t,c,k)=>({rect:regions[t],color:ink(c,k)});
    const pick=items=>items[floor(rand()*items.length)];
    const hank=(a,b,w,d)=>{
      const v=unit(minus(b,a)),e=unit(cross(abs(v[1])>.982?axisX:axisY,v)),f=cross(v,e);
      const p=(u,r,j)=>plus(u,plus(scale(e,r*cos(j)),scale(f,r*sin(j))));
      for(let i=0;i<5;i++){
        const s=i*tau/5,t=s+tau/5;
        face(p(a,w,s),p(b,d,s),p(b,d,t),p(a,w,t),w<.011?'brown':'bark');
      }
    };
    function tuft(o,r,height,colors,n,pointed){
      const a=rand()*tau,t=pick(colors),x=.67+.44*rand(),z=.53+.397*rand();
      const top=plus(o,[drift(.42*r),height,drift(.34*r)]);
      const bottom=plus(o,[0,-height*.676,0]);
      const rim=seq(n,i=>{
        const d=a+tau*(i+drift(.377))/n,w=r*(rand()*.59+.699);
        return plus(o,[x*w*cos(d),drift(height*.912),z*w*sin(d)]);
      });
      for(let i=0;i<n;i++){
        const p=rim[i],q=rim[(i+1)%n];
        const m=mix(p,q,.33),tip=plus(m,[drift(.373*r),height*(.37+rand()*.472),drift(.352*r)]);
        const tone=rand()>.43?t:pick(colors);
        const surface=pointed?tint('needles',0xb4d8a7,.74+rand()*.25):tint('maple',tone,.998);
        tri(bottom,p,q,finish(tone,.467));
        tri(p,q,top,surface);
        tri(mix(top,p,.494),q,tip,pointed?finish(tone,.816):pick(colors));
        if(pointed){
          const v=minus(p,o),e=plus(o,scale(v,1.39));
          tri(plus(e,[0,height*.44,0]),mix(top,q,.544),mix(p,o,.236),pick(colors));
        }else{
          const a=mix(o,p,1.247),b=mix(o,q,1.174);
          tri(a,mix(top,p,.136),mix(o,q,.642),surface);
          tri(mix(tip,q,.278),b,mix(bottom,p,.43),finish(surface,.849));
        }
      }
    }
    function tree(x,y,z,h,k,colors,tilt,reach,rootDepth=.23){
      const pine=colors===ice;
      const startIndex=group.points.length;
      const r=.022*h,m=6;
      const trunk=seq(m+1,i=>{
        const q=i/m;
        return [x+q*tilt+drift(.038*h),y+q*h,z+q*reach+drift(.032*h)];
      });
      const root=trunk[0];
      hank(plus(root,[0,-rootDepth,-.012*rootDepth]),root,r*1.26,r*1.093);
      for(const s of both)hank(root,plus(root,[s*.153,-rootDepth*.788,-.164]),r*.859,r*.138);
      for(let i=0;i<m;i++)hank(trunk[i],trunk[i+1],r*(1.09-i/m),r*(1.033-(i+1)/m));
      const start=rand()*tau;
      for(let j=0;j<k;j++){
        const g=j/k,t=.214+.763*g,b=floor(t*m),angle=start+j*2.4+drift(.63);
        const p=mix(trunk[b],trunk[b+1],t*m-b);
        const L=(.281+.135*rand())*h*(1-.653*g);
        const q=plus(p,[cos(angle)*L*.517,L*(pine?.132:.37),sin(angle)*L*.517]);
        const f=r*(.43-.29*g);
        hank(p,q,f,f*.597);
        for(let j=-1;j<=1;j++){
          const a=angle+.721*j+drift(.23);
          const tip=plus(q,[cos(a)*L*.518,L*(.12+rand()*.264),sin(a)*L*.51]);
          hank(q,tip,f*.685,f*.135);
          const d=h*(.076+rand()*.041)*(1-.407*g);
          tuft(tip,d,d*(pine?.421:.76),colors,7,pine);
        }
      }
      tuft(trunk[m],.078*h,.041*h,colors,9,pine);
      if(x>4.51)for(let i=startIndex;i<group.points.length;i+=3){
        const p=group.points[i];
        if(p<4.915)group.points[i]=4.915-.561*(1-1/(1+(4.915-p)/.53));
      }
    }
    tree(-4.467,-.611,-2.413,5.474,13,ice,-.79,.181);
    tree(-5.038,-5.877,-.702,4.479,10,ice,-.599,.234,.97);
    tree(-4.54,-6.404,-.191,2.122,8,straw,.44,.095);
    tree(5.289,2.715,-4.898,4.76,12,ice,1.218,-.007,.39);
    tree(4.963,-1.389,-.516,4.643,12,rust,.314,.06,.784);
    tree(4.426,-4.756,-.091,3.652,10,straw,.765,.431);
    tree(4.938,-8.052,-.277,3.659,8,ice,.213,.335);
    for(const [x,y,z,L,leaf,d]of [
      [-3.774,.393,-.374,1.2,rust],[-2.994,1.508,-.677,.672,straw,.497],
      [-2.254,-7.554,.251,.942,ice],[3.647,-3.176,-.037,.908,rust],
      [2.544,-5.784,.078,1.078,ice,.591],[5.967,2.867,-1.812,1.029,straw,.761],
      [-4.318,2.085,-4.882,1.467,straw,1.418],[-3.228,2.838,-5.791,2.149,ice,.59],
      [-3.656,-2.086,-.557,.967,ice],[4.854,-6.136,.031,1.057,rust]
    ])tree(x,y,z,L,4,leaf,drift(.425),drift(.328),d);
  }
  grove();
  // Inferred internal timbers follow the roof pitches. They are
  // exposed only when the outer half of the cliff has been withdrawn.
  part('upper');
  for(const [z,y]of [[-1.221,3.664],[-2.612,4.372]]){
    rail(-1.588,1.588,y,z,.198,.181,'oak',.009,'cut');
    slat(-.098,y+.04,4.982,z,.189,.161,'cedar');
    rail(-.402,.402,4.953,z,.198,.157,'old');
  }
  bar([-.093,4.984,-3.064],[-.093,4.984,-.901],.146,.152,'old',.008);
  bar([-.098,3.783,-1.268],[-.098,4.867,-2.631],.126,.113,'cedar',.005);
  part('cap');
  bar([-.016,5.668,-4.951],[-.016,5.668,-3.447],.186,.152,'old',.014);
  bar([-.061,5.324,-2.721],[-.061,5.721,-3.587],.171,.138,'old',.014);
  bar([-.061,5.324,-5.578],[-.061,5.721,-4.669],.171,.138,'old',.014);
  for(const z of [-3.774,-4.497])rail(-.691,2.358,5.606,z,.148,.141,'old',.007);
  // Split the meshes once at assembly. The study can then reveal an
  // offset section through the cave and upper roof with no shader state,
  // clip planes or second copy of the temple.
  function divideBatch(names,key,line){
    part(key);const near=group;
    part(key+'Outer');const far=group;
    for(const name of names){
      const src=parts.get(name);
      parts.delete(name);
      const {points:p,indices:index,uv,colors:t}=src;
      const n=p.length/3;
      const ids=[new Int32Array(n),new Int32Array(n)];
      const id=(mesh,k)=>{
        for(let i=0;i<2;i++)mesh.uv.push(uv[2*k+i]);
        for(let i=0;i<3;i++){
          mesh.points.push(p[3*k+i]);mesh.colors.push(t[3*k+i]);
        }
        return mesh.points.length/3;
      };
      const project=(mesh,h,u,v)=>{
        const q=(line-p[3*u])/(p[3*v]-p[3*u]);
        if(q<1e-5)return get(mesh,h,u);
        if(q>.99999)return get(mesh,h,v);
        const k=mesh.points.length/3;
        for(let i=0;i<2;i++)mesh.uv.push(lerp(uv[2*u+i],uv[2*v+i],q));
        for(let i=0;i<3;i++){
          mesh.points.push(lerp(p[3*u+i],p[3*v+i],q));
          mesh.colors.push(lerp(t[3*u+i],t[3*v+i],q));
        }
        return k;
      };
      const get=(m,h,k)=>(ids[h][k] ||= id(m,k))-1;
      const right=i=>p[3*i]>line?1:0;
      for(let k=0;k<index.length;k+=3){
        const u=index[k],v=index[k+1],w=index[k+2],a=right(u);
        if(right(v)===a&&right(w)===a){
          const m=a?far:near;
          m.indices.push(get(m,a,u),get(m,a,v),get(m,a,w));
          continue;
        }
        const tri=[u,v,w,u];
        for(let side=0;side<2;side++){
          const m=side?far:near,list=[];
          for(let i=0;i<3;i++){
            const j=tri[i],l=tri[i+1];
            if(right(j)===side)list.push(get(m,side,j));
            if(right(j)!==right(l))list.push(project(m,side,j,l));
          }
          for(let i=2;i<list.length;i++){
            const u=list[0],v=list[i-1],w=list[i];
            if(u!==v&&v!==w&&w!==u)m.indices.push(u,v,w);
          }
        }
      }
    }
  }
  const upperCut=-.077;
  divideBatch(['mountain'],'rock',divide);
  divideBatch(['frame','brackets','chains','facade','posts','ceiling','frontDoor','sideDoor'],'bay',divide);
  divideBatch(['rafters','drip','hip','lower'],'eaves',divide);
  divideBatch(['upper','cap'],'roof',upperCut);
  // A thin ochre edge marks a cut. Its profile is local to this view.
  part('cut');
  turn(divide+.001,0,PI/2,()=>{
    rail(-.89,.742,-.053,0,.007,.105,'cut',0,'old',6);
    for(const [z,y,w,h]of [[-.762,-.322,.141,.235],[.411,-.298,.182,.167],[.707,-.227,.145,.194],
      [.015,.092,.142,.194],[.001,.774,.047,1.163],[.004,1.468,.146,.276],[.012,1.661,.144,.182],
      [.312,1.976,.156,.129],[-.409,1.964,.757,.069],[-.767,1.698,.148,.254]]){
      rail(z-w/2,z+w/2,y,0,.012,h,'cut',.003,'old');
    }
    ribbon([[.084,.145],[.908,-.084]],0,.133,.014,'stone');
    ribbon([[1.03,2.142],[.523,2.341],[.188,2.506]],0,.106,.015,'stone');
    ribbon([[.391,2.923],[-1.255,2.923]],0,.101,.015,'stone');
    rail(.093,.198,2.67,0,.011,.472,'cut',.002,'red');
    rail(-.179,.284,2.392,0,.012,.143,'cedar');
  });
  turn(upperCut+.002,0,PI/2,()=>{
    rail(-1.082,-.959,3.875,0,.019,2.709,'cut',.004,'oak');
    ribbon([[-.702,5.188],[-1.623,5.13],[-2.413,5.109],[-3.417,5.172]],0,.146,.016,'stone');
    ribbon([[-2.331,5.451],[-2.841,5.636],[-3.376,5.938],[-4.969,5.938],[-5.516,5.609],[-5.975,5.459]],0,.132,.024,'stone');
    rail(-2.819,-2.564,5.192,0,.036,.618,'ash');
    for(let i=0;i<3;i++)rail(-2.961,-2.498,4.427+i*.197,0,.022,.193,'ash',.005,'ash');
    rail(-5.737,-5.469,5.192,0,.036,.618,'ash');
    for(const [z,h]of [[-1.221,4.953],[-1.221,3.664],[-2.612,4.953],[-2.612,4.372],[-3.774,5.606],[-4.497,5.606]]){
      rail(z-.077,z+.077,h,0,.029,.151,'cut');
    }
  });
  commit();
  const view=(label,note,position,target,fov,mode='look',hide=[])=>({label,note,position,target,fov,mode,hide});
  const views=[
    view(['분설담 위 보덕암','Above Punsoldam'],
      ['너비 3.35m, 깊이 0.85m인 한 칸짜리 단층 암자입니다. 지붕 세 겹이 뒤로 물러나며 벼랑을 덮습니다.',
        'The single room measures 3.35 m across by 0.85 m deep. Three roofs step back over the cliff.'],
      [5.954,-1.406,24.147],[-.147,-1.596,-2.987],48.71,'orbit'),
    view(['계곡에서 올려다본 처마','Eaves from the gorge'],
      ['판벽 앞의 쇠사슬이 기둥과 바위를 잇습니다. 마루 끝에도 작은 기와 처마를 달았습니다.',
        'Chains link the posts to the cliff. A narrow row of tiles shelters the edge of the floor.'],
      [1.063,-2.211,11.469],[.064,1.092,-.309],42),
    view(['두 받침과 마루귀틀','Beneath the floor'],
      ['긴 구리기둥과 짧은 돌기둥이 서로 다른 높이의 암반에 서서 마루를 받칩니다. 하부 결구는 추정했습니다.',
        'A tall copper-clad post and a short stone prop bear on different ledges. The joints below the floor are inferred.'],
      [1.294,-3.124,3.884],[-.105,-.593,-.191],35),
    view(['구리기둥 속 나무','Inside the copper'],
      ['7.3m 기둥을 감싼 동판 열아홉 단 중 두 곳을 가상으로 잘라 펼쳤습니다. 목심과 이음새의 굵기는 추정했습니다.',
        'Two of the 19 copper bands on the 7.3 m post are shown in an exploded view. The core diameter and seams are estimated.'],
      [-2.258,-3.33,4.204],[axis,-4.145,0],17.13,'orbit',
      ['sheetWindow','bankEast','bankWest','canopy','path','bay','bayOuter','eaves','eavesOuter','roof','roofOuter','rock','rockOuter']),
    view(['현판과 익공','Name board and bracket'],
      ['오른쪽부터 보덕암이라 쓴 현판 옆에 꽃무늬를 입힌 익공이 처마를 받칩니다.',
        'Beside the name board, read from right to left, a painted bracket supports the eaves.'],
      [-3.713,.701,2.738],[-.954,1.163,-.118],35),
    view(['소라반자의 연꽃','Lotus ceiling'],
      ['붉은 반자틀이 천장을 나눕니다. 노란 바탕에 붉은 꽃잎과 짙은 남빛 꽃심을 그렸습니다.',
        'Red ribs divide the ceiling. A ring of red petals surrounds a deep indigo centre on each ochre panel.'],
      [1.348,.949,-.404],[.329,1.914,-.443],44),
    view(['보덕굴 안쪽','Inside Podok Cave'],
      ['마루 뒤로 천연동굴이 이어집니다. 약 5m 길이의 안쪽 굴곡은 사진과 옛 평면도로 추정했습니다.',
        'A natural grotto extends behind the room. Its roughly 5 m passage follows photographs and an early plan.'],
      [-.956,1.02,-.559],[-1.487,.826,-3.204],61),
    view(['세 지붕과 석재','Three roof forms'],
      ['아래부터 합각지붕, 박공지붕, 우진각지붕입니다. 꼭대기의 석재는 근래 사진에 남은 부분만 나타냈습니다.',
        'A hip-and-gable roof, a gable and a hipped roof rise in sequence. Only the stone visible in recent images crowns the top.'],
      [4.932,8.122,4.951],[-.208,3.682,-1.586],52,'orbit'),
    view(['벼랑과 암자의 단면','Cliff section'],
      ['굴과 윗지붕을 서로 다른 곳에서 잘라 보입니다. 암반 속과 지붕의 내부 짜임은 추정했습니다.',
        'Offset cuts reveal the cave and upper roofs. The rock profile and concealed framing are inferred.'],
      [10.58,2.031,-1.841],[-.782,2.232,-2.819],48,'orbit',['canopy','bankEast','path','rockOuter','bayOuter','eavesOuter','roofOuter'])
  ];
  for(const [i,v]of views.entries()){
    if(i!==3)v.hide.push('sheetLeaves');
    if(i!==8)v.hide.push('cut');
  }
  const caption=['금강산 만폭동의 보덕암과 자연굴을 함께 살펴봅니다. 절벽 일부와 돌계단은 사진에 맞춰 추정했습니다.',
    'Podok Hermitage and its natural cave in Manphok valley on Mount Kumgang. The cliff section and steps are estimated from photographs.'];
  return {root,views,caption};
}
