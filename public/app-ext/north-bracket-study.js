// Eungjin Hall, Songbul Temple. A two-bay study of the timber frame.
// Dimensions in metres. The open ends are cuts through the long building.
// A section is an interpretation of the photographs, including the hidden joints.
export function build(T) {
  const {PI, sin, cos, sqrt, hypot, abs, min, max, floor} = Math;
  const tau = PI * 2, both = [-1, 1], bay = 3.25, wall = 3.35, inner = 1.65;
  const stations = [-bay, 0, bay], end = 3.636;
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
  let seed = 1327;
  const rand = () => ((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);

  // All motifs are drawn here. A strip for each timber keeps the pigments
  // continuous as the camera passes a cut face or turns below the eaves.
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
    function patch(name,x,y,n,base,draw){
      const w=256*n,u=256*x,v=256*y;
      regions[name]=[(u+3)/size,1-(v+253)/size,(w-6)/size,250/size];
      g.save();g.translate(u,v);
      g.beginPath();g.rect(0,0,w,256);g.clip();
      fill(0,0,w,256,base);
      if(draw)draw(w);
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
    function braid(w,top,height,color=ivory) {
      at(0,top,1,height/40,()=>{
        fill(0,0,w,40,deep);
        for(let k=-1;k<=w/54;k++)at(54*k,0,1,1,()=>{
          line('M0 20L27 2L54 20L27 38Z M23 20L27 11L31 20L27 29Z',color,3);
          line('M8 20L16 15V25ZM47 20L39 15V25Z',fern,3);
        });
        fill(0,0,w,2,color);fill(0,38,w,2,color);
      });
    }
    function edge(w){
      for(const y of [3,244]){
        fill(0,y,w,9,dark);fill(0,y+3,w,3,ivory);
      }
    }
    function petalStrip(w,b){
      for(let i=0;i<w;i+=128)at(i,0,1,1,()=>{
        line('M0 105Q-42 148 0 195Q50 241 66 169Q76 213 128 190Q170 154 128 106',ivory,7);
        curl(64,163,.78,-1,.04,ivory);
        flower(60,79,56,7,b);
      });
    }
    patch('cedar',0,0,2,'#ad7351',w=>fibres(w,2));
    patch('red',2,0,2,'#973e32',w=>{fibres(w,1.8);specks(w,362)});
    patch('green',4,0,2,'#446958',w=>fibres(w,1.5));
    patch('cut',6,0,1,'#c59058',w=>{
      for(let j=0;j<50;j++){
        const r=j*4+rand()*1.2+.5;
        oval(118,136,r,r*1.02,null,j%4?'#71381388':'#5c2e22ae',.6+rand());
      }
      ring(117,136,6,brown);
      line('M253 88L199 111L186 111L161 121M54 243L68 218L75 202M16 99L56 115',brown,2);
      specks(w,721);
    });
    patch('granite',7,0,1,'#988b78',w=>{
      for(let i=0;i<433;i++)oval(w*rand(),256*rand(),15*rand(),9*rand(),i%3?'#4437281e':'#dccfa640');
      specks(w,5801,'#1c221c5e','#fff0cb77');
    });
    // End panels of the tie beams. The restrained blue-green field is
    // broken by narrow pale lines, lotus heads and warm centres.
    function morucho(w,field){
      for(const x of [0,w])at(x,128,x?-1:1,1,()=>{
        const shape='M-5 -135H303C364 -104 327 -52 420 0C327 52 364 104 303 135H-5Z';
        for(const [u,c] of [[0,black],[-10,ivory],[-19,field],[-24,black],[-32,fern],[-40,dark]])
          at(u,0,1,1,()=>path(shape,c));
        for(let i=0;i<3;i++){
          const u=80+82*i;
          curl(u-41,-77,.755,1,0,fern);curl(u+2,65,.728,1,.07,ivory);
        }
        flower(139,-21,77,7,rose,fern);
        flower(252,-14,84,8,gold,lime);
        for(const a of [25,46]){
          fill(a,-139,9,133*2,ivory);fill(a+3,-130,3,260,mist);
        }
        line('M79 -120V119 M314 -70Q324 -3 371 0Q325 9 315 72',ivory,6);
        path('M68 0L62 -69L86 -96L110 -67L99 0L110 67L86 96L62 69Z',pine,ivory,5);
      });
      edge(w);fibres(w,.41);specks(w,1033);
    }
    patch('tie',0,1,4,'#c5b18d',w=>{
      fibres(w);morucho(w,blue);
      for(let j=-1;j<=1;j++){
        ring(w/2+j*58,128,17,rose,brown,3);
        ring(w/2+j*58-3,124,6,gold);
      }
    });
    patch('longBeam',4,1,4,'#8fa290',w=>{fibres(w);morucho(w,rose)});
    patch('frieze',0,2,4,deep,w=>{
      for(let i=0;i<4;i++)at(128+256*i,127,1,1,()=>{
        path('M0 -111Q-43 -80 -107 -83Q-93 -33 -124 0Q-103 28 -107 83Q-43 80 0 111Q43 80 107 83Q97 32 124 0Q93 -33 107 -83Q43 -80 0 -111Z',i%2?pine:indigo,lime,6);
        lotus(0,15,.902);
        mirror(()=>curl(85,-72,.636,1,.31,ivory));
      });
      edge(w);fibres(w,.52);
    });
    patch('cloud',4,2,2,pine,w=>{
      for(let j=0;j<3;j++)at(177*j+73,105,1,1,()=>{
        curl(-12,-44,1.682,1,0,fern);
        curl(0,51,1.607,-1,0,lime);
        curl(66,-7,1.213,1,PI*.44,ivory);
      });
      fibres(w,.8);
    });
    patch('square',6,2,1,deep,()=>{
      for(const t of [10,24,76]){
        const c=t===24?mist:ivory;
        g.lineWidth=7;g.strokeStyle=c;g.strokeRect(t,t,256-t*2,256-t*2);
      }
      for(let j=0;j<4;j++)at(128,128,1,1,()=>{
        line('M0 -2L-84 -83H-52V-59M-81 -55V-81M0 -14L28 0L0 14',lime,8);
      },PI*j/2);
      ring(128,128,19,pine,ivory,4);
    });
    patch('braid',7,2,1,dark,w=>{
      for(let i=0;i<4;i++)braid(w,i*64,64,mist);
    });
    patch('arm',0,3,2,'#67917a',w=>{
      const d='M-10 101C72 176 177 176 208 115Q238 36 313 39C373 42 376 136 322 144C267 151 254 75 308 71C346 71 349 111 318 111C308 112 304 101 311 96';
      line(d,black,19);line(d,fern,6);
      curl(127,70,1.696,1,0,dark);
      curl(455,85,1.976,1,PI-.12,deep);
      curl(401,183,1.411,-1,0,black);
      line('M0 134 Q93 229 212 147T440 197',dark,10);
      line('M0 146 Q103 240 209 164T431 205',ivory,4);
      fibres(w,.69);specks(w,600);
    });
    patch('lotusStrip',2,3,2,deep,w=>petalStrip(w,gold));
    patch('leaf',4,3,1,pine,()=>{
      at(128,156,1.3,1.5,()=>lotus(0,0,.945));
    });
    patch('cap',5,3,1,'#224c3e',w=>{
      path('M8 12H248L219 212H37Z',pine,dark,9);
      line('M14 25H242L210 204H46Z M44 41L61 155H191L211 41',ivory,6);
      curl(78,88,1.016,-1);curl(177,88,1.016);
      line('M32 222H226',fern,11);fibres(w,.43);
    });
    patch('roundel',6,3,1,pine,()=>{
      ring(128,128,117,ivory,dark,7);
      flower(128,128,115,8,gold,lime);
    });
    patch('lotusEnd',7,3,1,deep,w=>{
      line('M0 16H256M0 241H256M17 0V256M239 0V256',ivory,9);
      flower(128,127,101,6,rose,fern);fibres(w,.34);
    });
    // The central projecting beam carries a fierce open mouth. The mane
    // and horns are built from paired brush strokes, rather than decals.
    function mask(){
      at(128,130,1,1,()=>{
        path('M0 -113C66 -96 117 -57 103 11Q132 65 105 105L0 124L-105 105Q-132 65 -103 11C-117 -57 -66 -96 0 -113Z',dark,ivory,6);
        mirror(()=>{
          for(let i=0;i<9;i++)line('M18 30Q'+(70+i*6)+' -11 '+(15+i*8)+' '+(-100+i*6),i%2?fern:black,2.5);
          path('M8 -28Q52 -51 57 -101Q84 -75 42 -23L22 -4Z',ivory,black,4);
          path('M0 -24L51 -57L42 -34Q76 -42 89 -15L52 -15L35 14L12 20Z',pine,black,4.5);
          path('M14 0Q41 -19 72 -19Q49 12 22 5Z',rose,black,4);
          oval(36,-4,8,7,black,ivory,2.4);
          line('M14 -14Q38 -31 63 -28',lime,4);
          path('M28 21Q68 5 76 28Q90 47 55 53L9 46L14 26Z',mist,black,5);
          curl(75,47,.86,1,.56,ivory);
          line('M5 41C53 34 100 58 102 16 M4 55Q82 45 89 94',ivory,4.5);
        });
        path('M0 -27Q14 -24 18 11L36 23L21 46L0 52L-21 46L-36 23L-18 11Q-14 -24 0 -27Z',saffron,black,4);
        for(let j=0;j<3;j++)line('M-13 '+(6-j*11)+'Q0 '+(18-j*11)+' 13 '+(6-j*11),gold,4);
        path('M-55 51Q0 47 55 51Q47 106 0 97Q-47 106 -55 51Z',black,egg,4);
        oval(0,84,23,7,rose);
        for(let j=-3;j<=3;j++){
          const x=j*12,y=abs(j);
          path('M'+(x-7)+' 51l7 '+(14+y*y*2)+'l7 '+(-14-y*y*2)+'Z',egg,black,1.8);
        }
        mirror(()=>{
          path('M6 32Q21 13 25 30L12 37Z',brown);
          line('M19 89Q50 80 57 111M7 94L21 109M37 84L43 99',ivory,4);
        });
      });
    }
    patch('mask',0,4,1,dark,w=>{mask();specks(w,616)});
    patch('ringed',1,4,1,'#295443',w=>{
      for(let j=0;j<3;j++){
        const x=128+105*(j-1);
        ring(x,129,47,deep,lime,6);curl(x-5,128,1,1,0,ivory);
      }
      for(const y of [23,52,192,220])fill(0,y,w,9,ivory);
    });
    patch('seated',2,4,1,'#d6be8d',w=>{
      const ink='#53291e';
      at(128,166,.774,.836,()=>{
        oval(0,-43,59,91,gold,egg,6);
        ring(0,-78,59,ivory,rose,6);ring(0,-78,48,gold,egg,3);
        path('M-59 31L-51 -19Q-37 -58 -17 -46H17Q43 -54 55 -14L66 27Q119 45 103 75L-98 75Q-116 47 -59 31Z',rose,ink,5);
        path('M-15 -46V-62H15V-41Q28 -39 32 -19Q0 10 -30 -17Z',egg,ink,3);
        path('M-44 -34L34 21L-30 28Q-61 3 -44 -34Z',pine,ink,4);
        line('M-34 -13L12 16M40 -27L18 3M-41 16Q0 66 61 18M-43 37Q4 72 43 35',gold,6);
        oval(0,-76,22,29,egg,ink,3);
        ring(0,-107,12,black);
        path('M-21 -72Q-34 -109 0 -106Q36 -109 21 -72Q8 -108 -21 -72',black,black,3);
        mirror(()=>{
          line('M5 -79L16 -80M7 -73L13 -73',ink,2.1);
          line('M51 -7Q55 19 36 28',ink,5);
          oval(10,28,14,6,egg,ink,2);
        });
        line('M-6 -61Q0 -56 6 -61',rose,2);
        for(let j=-3;j<=3;j++)oval(j*31,73,22,11,j%2?pine:fern,ink,3);
        line('M-111 87H111',gold,8);
      });
      specks(w,500);fibres(w,.22);
    });
    patch('palm',3,4,1,deep,w=>{
      flower(128,128,119,10,gold,fern);
      ring(128,128,46,dark,ivory,6);
      for(let j=0;j<10;j++)at(128,128,1,1,()=>fill(-4,-71,8,29,black),j*PI/5);
      ring(128,128,25,ivory);ring(128,128,14,deep);
      specks(w,487);
    });
    patch('fly',4,4,1,'#737c60',w=>{
      for(const r of [116,101])ring(128,128,r,null,dark,7);
      flower(128,128,93,6,saffron,lime);specks(w,711);
    });
    patch('recess',5,4,1,'#465644',w=>{
      fill(22,21,w-44,w-42,'#788373');
      fill(29,29,w-58,w-58,'#576050');fibres(w,1.2);
    });
    patch('tileEnd',6,4,1,'#756f62',w=>{
      for(const r of [113,96,32])ring(128,128,r,null,'#b2ad92',7);
      for(let j=0;j<12;j++)at(128,128,1,1,()=>{
        oval(0,-61,11,28,'#524f45','#9a9683',4);
        line('M-2 -40Q-13 -60 0 -81','#c4bfae',3);
      },tau*j/12);
      ring(128,128,14,'#ae9c80');specks(w,1608);
    });
    patch('grit',7,4,1,'#bcb3a0',w=>{
      for(let i=0;i<1326;i++)oval(w*rand(),255*rand(),14*rand(),6*rand(),i%2?'#513c1e18':'#f9f1d32a');
      specks(w,4413);
    });
    // Local calligraphy, read from the right. The three boards carry
    // the historical hall name only. No installed font is required.
    patch('plaque',0,5,3,'#f2deb4',w=>{
      fibres(w,.6);fill(249,0,3,256,'#805d3e');fill(503,0,3,256,'#805d3e');
      const paint='#16181f';
      const write=(x,list)=>at(x,14,1.05,1,()=>{
        for(const d of list){
          const [weight,...pts]=d;
          g.beginPath();g.moveTo(pts[0],pts[1]);
          for(let k=2;k+1<pts.length;k+=2)g.lineTo(pts[k],pts[k+1]);
          g.lineCap='round';g.lineJoin='round';g.strokeStyle=paint;g.lineWidth=weight*1.26;g.stroke();
          const [u,v]=pts.slice(-2);
          oval(u+3,v-1,weight*.76,weight*.701,paint);
          oval(pts[0]-1,pts[1]-2,weight*.72,weight*.61,paint);
        }
      });
      write(11,[
        [18,36,47,107,32,98,70,37,80],[18,36,57,29,136,11,181],
        [13,39,107,104,92],[14,50,83,51,139],[14,83,76,81,135],[16,34,148,107,132],
        [15,58,163,43,185],[15,91,158,109,175],
        [16,130,31,129,60,108,86],[15,136,32,169,22,166,61,184,67,205,55],
        [18,123,103,181,92,165,137,132,173,98,192],[18,130,113,165,161,201,182]
      ]);
      write(272,[
        [20,101,10,92,59],[18,45,39,154,26],[18,53,73,51,152],
        [20,58,67,139,57,132,151],[14,61,94,111,85],[15,58,116,111,110],
        [13,56,133,108,127],[19,16,166,97,153,175,152],
        [19,81,166,60,192,38,209],[20,124,177,154,186,176,206]
      ]);
      write(526,[
        [21,104,8,112,24],[19,43,41,184,30],[16,45,49,33,129,11,180],
        [15,99,47,57,90],[16,75,80,66,145],[15,128,47,95,81],[14,108,75,101,138],
        [13,151,51,158,65],[13,110,74,181,65],[13,149,77,141,129],[12,111,95,179,87],
        [12,110,113,179,105],[15,108,135,186,126],[17,65,163,49,183],
        [16,92,160,94,188,113,202,179,199,163,180],[14,121,153,143,172],[16,171,147,198,167]
      ]);
      specks(w,884);
    });
    patch('paper',3,5,2,'#334138',w=>{
      fibres(w,.53);
      for(let i=0;i<22;i++)fill(i*24,0,1,256,'#172e241a');
      specks(w,966);
    });
    patch('scroll',5,5,1,pine,w=>{
      at(132,116,1,1,()=>{
        for(const d of both)at(0,0,d,d,()=>curl(0,-47,2.49,1,.23,ivory));
      });
      fibres(w,.61);
    });
    patch('clay',6,5,1,'#ae8353',w=>{fibres(w,2);specks(w,3404)});
    patch('tile',7,5,1,'#656664',w=>{fibres(w,.73);specks(w,4095,'#342e2549','#e3d4be5a')});

    patch('dragon',0,6,4,'#779387',w=>{
      for(const i of [53,261,448,618,833,932]){
        curl(i,i%2?56:168,1.647,1,0,fern);
        curl(i+43,i%2?74:208,1.405,1,.78,ivory);
      }
      const body='M939 112C859 66 827 203 730 145S637 16 544 106S448 220 378 134S280 28 203 105';
      line(body,dark,48);line(body,ivory,37);line(body,rose,29);
      for(const [x,y,s] of [[378,124,1],[405,162,-1],[712,135,1],[755,147,-1]]){
        at(x,y,s,s,()=>{
          line('M0 0L-25 -59L-67 -45L-81 -81',dark,18);
          line('M0 0L-25 -59L-67 -45L-81 -81',saffron,10);
          for(let j=-1;j<=1;j++)line('M-81 -81l'+(j*18)+' -19',ivory,5);
        });
      }
      path('M43 105L119 72L135 52L172 65L226 46L200 82L249 113L196 116L204 151L149 136L60 151L83 135L35 138Z',rose,dark,6);
      line('M143 56L185 27L209 30M168 67L201 39L234 32',ivory,9);
      line('M42 121L107 113L143 124L82 132',black,8);
      line('M81 105Q59 39 29 81M115 130Q148 212 46 165',ivory,6);
      ring(126,89,13,ivory,dark,3);ring(123,88,5,black);
      path('M895 97Q955 148 975 54L976 110L1003 89Q985 149 919 135Z',saffron,dark,5);
      for(let j=0;j<20;j++)ring(292+25*j,103+63*sin(j*.51),4,ivory);
      edge(w);fibres(w,.91);specks(w,1213);
    });
    patch('rafter',4,6,2,deep,w=>{
      for(const x of [19,49,453,487]){
        fill(x,0,9,256,ivory);fill(x+10,0,6,256,fern);
      }
      for(let j=0;j<3;j++)at(225,42+85*j,1,.492,()=>{
        mirror(()=>{
          curl(142,1,1.62,1,.08,ivory);
          line('M64 -16Q126 -41 176 -63',lime,7);
          line('M43 10Q108 58 197 33',fern,9);
        });
        lotus(0,21,.95);
      });
      fibres(w,.87);specks(w,631);
    });
    patch('diamond',6,6,2,'#3a705c',w=>{
      for(let i=0;i<2;i++)at(128+i*256,128,1,1,()=>{
        line('M0 -112L114 0L0 112L-114 0ZM0 -94L97 0L0 94L-97 0Z',ivory,4.3);
        flower(0,0,75,8,saffron);
      });
      edge(w);fibres(w,.27);
    });
    patch('boards',0,7,2,'#b17e54',w=>{
      fibres(w,1.58);
      for(let i=1;i<5;i++){
        fill(0,51*i-2,w,4,'#2718077f');fill(0,51*i+2,w,1,'#f3ddaa84');
      }
    });
    patch('bark',2,7,2,'#73503c',w=>{fibres(w,2.02);specks(w,368)});
    patch('paint',4,7,2,'#894330',w=>{
      fibres(w,1.42);
      for(const y of [27,129,224]){
        fill(0,y,w,5,ivory);fill(0,y+7,w,9,rose);
      }
    });
    patch('wall',6,7,1,'#d9c697',w=>specks(w,2603,'#83694a1c','#fcf8ee23'));
    patch('none',7,7,1,'#ffffff');
    const tex=new T.CanvasTexture(cloth);
    tex.colorSpace=T.SRGBColorSpace;
    tex.anisotropy=4;
    return tex;
  }

  // Batch by removable part, so taking off the roof does not rebuild a mesh.
  const material = new T.MeshStandardMaterial({
    map:palette(),vertexColors:true,side:T.DoubleSide,roughness:.91,metalness:0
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
  const white = 0xffffff, ochre = 0xc09150, brass = 0xe2b56c, shadow = 0x43271c;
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
  // keep different painted finishes, including the walls of the mortises.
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
  // A pot-shaped beam is broader near the upper shoulder than at the foot.
  function jar(a,b,w,h,mat) {
    const loop=[[-.264,-.5],[.264,-.5],[.382,-.426],[.47,-.231],[.499,.036],[.473,.316],[.393,.457],[.282,.5],
      [-.282,.5],[-.393,.457],[-.473,.316],[-.499,.036],[-.47,-.231],[-.382,-.426]].map(([x,y])=>[x*w,y*h]);
    along(a,b,n=>mill(loop,[[0,0,0,.941,.934],[n*.17,.008],[n*.57,.018],[n*.92,.009],[n,0,0,.93,.945]],mat));
  }
  function lathe(x,z,rings,skin,n=18,ends='cut') {
    const p=(j,i)=>[x+rings[i][1]*cos(tau*j/n),rings[i][0],z+rings[i][1]*sin(tau*j/n)];
    const h=rings.at(-1)[0]-rings[0][0];
    const st=(j,i)=>{
      const t=(rings[i][0]-rings[0][0])/h;
      if(skin==='ringed')return [j/n,t];
      return [t,j/n];
    };
    const base=group.points.length/3,t=finish(skin),tip=finish(ends);
    // Shared rings keep the swelling of the posts legible at a grazing angle.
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
  // Recesses stay subdued even when the rafters are temporarily removed.
  // Vary colour on the timber itself, without extra lights or shadow maps.
  function ambient(name,x,y,z) {
    const edge=min(1,abs(abs(z)-wall)*2.1);
    if(name==='screens')return z<0?.769-.136*y:.96-.088*y;
    if(name==='brackets'||name==='upper'||name==='lower'||name==='crossing')
      return .73+.27*edge;
    if(name==='frame'){
      if(y<0)return .838+.159*min(1,-y);
      if(y<2.46)return .755+.186*min(1,abs(z)/wall)-.096*min(1,y);
      if(y<3.73)return .711+.239*edge;
      return .941-.144*min(1,abs(y-4.738));
    }
    if(name==='rafters')return .893+.099*min(1,abs(z)/wall);
    return 1;
  }
  function commit(){
    for(const [name,{points,colors,uv,indices}] of parts){
      if(!points.length)continue;
      const geo=new T.BufferGeometry();
      geo.setAttribute('position',new T.Float32BufferAttribute(points,3));
      const tex=new Uint16Array(uv.length),tone=new Uint8Array(colors.length);
      for(let i=0;i<tex.length;i++)tex[i]=Math.round(65535*uv[i]);
      for(let i=0;i<tone.length;i+=3){
        const a=255*ambient(name,points[i],points[i+1],points[i+2]);
        for(let j=0;j<3;j++)tone[i+j]=min(255,Math.round(a*colors[i+j]));
      }
      geo.setAttribute('uv',new T.BufferAttribute(tex,2,true));
      geo.setAttribute('color',new T.BufferAttribute(tone,3,true));
      geo.setIndex(indices);
      geo.computeVertexNormals();
      geo.computeBoundingSphere();
      const mesh=new T.Mesh(geo,material);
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
  function curlWood(x,y,z,s,r,d,col='scroll') {
    const p=seq(16,i=>{
      const a=PI*(i/6-.162),u=r*(.995-.049*i);
      return [x-s*u*cos(a),y+u*sin(a)];
    });
    ribbon(p,z,t=>r*(.47-t*.245),d,col,0x355d50);
    for(const f of both)ribbon(p,z+f*(d/2+.0018),r*.069,.004,0xd8c58f);
  }
  const plane=(x,z,w,b,h,t)=>{
    face([x-w/2,b,z],[x+w/2,b,z],[x+w/2,b+h,z],[x-w/2,b+h,z],t);
  };
  // Tapered, splayed blocks with a projecting lower foot. At the crossing
  // every raised corner is cut back to receive a pair of notched arms.
  function bearing(x,z,y,span,h,groove,crossed=false,curved=false) {
    const sk=curved?'cloud':'cap';
    const start=curved?.658:.732;
    const layers=curved?[[0,start],[.132,start],[.171,.552],[.311,.591],[.613,.874],[.721,1],[1,1]]:
      [[0,start],[.181,start],[.623,.988],[.662,1],[1,1]];
    const v=(i,s,a)=>{
      const [q,u]=layers[i];return [x+s*span*u/2,y+h*q,z+a*span*u/2];
    };
    if(!curved&&span<.224)layers.splice(2,1);
    const n=layers.length-1;
    const tint=i=>i===0?0x755038:sk;
    for(const s of both){
      for(const swap of [false,true]){
        const p=(i,r)=>swap?v(i,s,r):v(i,r,s);
        for(let j=1;j<=n;j++){
          const u=layers[j-1][0],a=layers[j][0];
          face(p(j-1,-1),p(j-1,1),p(j,1),p(j,-1),tint(j-1),[[0,u],[1,u],[1,a],[0,a]]);
        }
      }
    }
    for(const j of [0,n])face(v(j,-1,-1),v(j,-1,1),v(j,1,1),v(j,1,-1),j?'bark':'cut');
    if(!groove)return;
    const u=(span-groove)/2;
    const h0=min(.045,h*.342);
    for(const s of both){
      const w=crossed?u:span;
      for(const j of crossed?both:[0]){
        rail(x+j*(span-u)/2-w/2,x+j*(span-u)/2+w/2,y+h+.5*h0,z+s*(span-u)/2,u,h0,
          'green',0,'green');
      }
    }
  }
  // The groove is milled into the beam. The circular purlin is left round,
  // as visible in photographs of the dismantled eaves.
  function socket(z,h,r,wide,bottom,top,grain){
    const a=Math.asin((h-top)/(r+.002)),n=10;
    const cut=seq(n+1,j=>{
      const angle=a+(PI-2*a)*j/n;
      return [(r+.002)*cos(angle),h-(r+.002)*sin(angle)];
    });
    const loop=[[-wide/2,bottom],[wide/2,bottom],[wide/2,top],...cut,[-wide/2,top]];
    const count=grain==='frieze'?6:2;
    mill(loop,seq(count+1,k=>[-end+2*end*k/count,0,z]),grain,'cut',j=>j===1||j===loop.length-1?
      grain:j>=3&&j<=n+2?finish('cedar',.87-.501*sin(PI*(j-2.5)/n)):finish('green',.74),true);
    const w=wide/2+.002;
    for(const s of both)rail(-end+.003,end-.003,bottom+.016,z+s*w,.01,.019,0xd6b07b,0,0x864732);
  }
  function purlin(z,y,r) {
    round([-end-.015,y,z],[end+.015,y,z],r,'longBeam',22);
  }

  // Full-scale working grid. The column centre and one projection to
  // either side define the three seats of each outside bracket.
  const reach=.405;
  const eaveSlope=.4325, tieY=2.877, seat=3.014;
  const topRafter=z=>4.2495+(wall-z)*eaveSlope;
  const radius=.144, rafterR=.099;
  const support=z=>topRafter(z)-(radius+rafterR)*hypot(1,eaveSlope);
  const eave=support(wall+reach), lintel=support(wall), middle=support(inner);
  const upperSlope=.712;
  const ridge=middle+upperSlope*inner;
  const upperRafter=z=>middle+(radius+rafterR)*hypot(1,upperSlope)+(inner-z)*upperSlope;

  // Lower notch on the projecting arm, upper notch on every crossing
  // arm. The half-depth shoulder and the open eyes are solid outlines.
  function balance(z,y,h,w,tip) {
    const v=y+h,u=.059;
    const end=w/2,cut=end-.131;
    const right=[
      [.096,y],[.14,y+.009],[end-.107,y+.022],[end-.064,y+.036],
      [end-.028,y+h*.436],[end-.016,y+h*.653],[end,y+h*.705],
      [end,v],[cut,v],[cut-.014,v-.029],[cut-.046,v-.042],
      [cut-.067,v-.031],[cut-.081,v],[u,v],[u,y+h*.49]
    ];
    const loop=[...right,...right.map(([x,b])=>[-x,b]).reverse()];
    const notch=right.length-2;
    blade(loop,z,.106,'cloud',j=>j===notch+1?'cedar':
      j===notch||j===notch+2?'cut':tip?'green':0x305942);
    for(const s of both)for(const f of both){
      const p=arc([s*.112,y+.013],[s*(end-.022),y+.03],[s*(end-.016),y+h*.764],4);
      ribbon(p,z+f*.054,.007,.003,0xd3bc84);
    }
  }
  function tongue(y,h,index) {
    turn(0,0,PI/2,()=>{
      const t=y+h,gap=h*.504;
      const notches=index===0?[0]:[-reach,0,reach];
      const foot=[];
      for(const a of notches)foot.push([a-.054,y],[a-.054,y+gap],[a+.054,y+gap],[a+.054,y]);
      const head=[
        [[.487,y],[.528,y-.046],[.616,y-.098],[.698,y-.123],
          [.758,y-.119],[.804,y-.077],[.844,y+.008],[.816,y+.01],[.729,y-.019],
          [.65,y-.017],[.599,y+.017],[.528,t-.004],[.477,t]],
        [[.467,y],[.536,y+.008],[.599,y+.049],[.633,y+.095],[.674,y+.117],
          [.623,y+.128],[.574,y+.139],[.539,t],[.467,t]],
        [[.47,y],[.512,y-.009],[.602,y-.034],[.661,y-.046],[.687,y-.044],
          [.674,y+.009],[.634,y+.025],[.524,t],[.467,t]]
      ][index];
      const tail=[
        [[-.494,t],[-.558,t+.044],[-.621,t+.031],[-.659,t-.022],[-.628,y+.041],[-.57,y+.016],[-.533,y]],
        [[-.471,t],[-.507,t+.037],[-.576,t+.051],[-.638,t+.022],[-.655,t-.036],[-.625,y+.035],[-.565,y+.019],[-.534,y]],
        [[-.468,t],[-.507,t+.043],[-.556,t+.062],[-.604,t+.053],[-.637,t+.011],[-.641,y+.016],[-.586,y],[-.504,y]]
      ][index];
      const loop=[...foot,...head,...tail];
      blade(loop,0,.115,'arm',j=>j>=foot.length||j%4===3?'paint':j%4===1?'cedar':'cut');
      for(const s of both){
        const g=s*.059;
        const curls=arc([-.475,t-.029],[-.594,t+.062],[-.622,t-.025],5);
        ribbon(curls,g,.011,.004,0x264731);
        ribbon(curls,g+s*.002,.004,.004,0xeabf87);
        if(index===0){
          const p=[[.375,y+.032],[.481,y+.024],[.537,y-.007],[.616,y-.051],[.68,y-.079],
            [.727,y-.084],[.766,y-.069],[.807,y-.014]];
          ribbon(p,g,.023,.004,0x17362e);
          ribbon(p,g+s*.002,.006,.005,0xe0ba82);
        }
      }
    });
    if(index===0){
      const v=.846;
      face([-.055,y-.072,.809],[.055,y-.072,.809],[.055,y+.011,v],[-.055,y+.011,v],'leaf');
    }
  }
  function exterior(main,sample) {
    const pick=key=>part(sample?key:'brackets');
    pick('lower');
    bearing(0,0,tieY,.353,.137,.124,true);
    balance(0,seat,.139,.662,false);
    tongue(seat,.139,0);
    for(const s of both)bearing(s*.264,0,3.153,.141,.072,.113);
    for(const z of [-reach,0,reach])bearing(0,z,3.153,.171,.072,.122,true);
    pick('crossing');
    balance(0,3.225,.114,.945,true);
    for(const s of both)balance(s*reach,3.225,.114,.661,false);
    pick('upper');
    tongue(3.225,.114,1);
    for(const z of [-reach,0,reach]){
      bearing(0,z,3.339,.177,.082,.121,true);
      for(const s of both)bearing(s*(z?.257:.399),z,3.339,.145,.082,.114);
    }

    for(const z of [-reach,0,reach])balance(z,3.421,.091,.946,true);
    tongue(3.421,.091,2);
    for(const z of [-reach,0,reach]){
      for(const s of both)bearing(s*.392,z,3.512,.153,.068,0);
    }
    if(main){
      // The projecting mask is set on the end of the transverse beam.
      // Its outline narrows towards the foot and has a peaked forehead.
      rail(-.077,.077,3.578,.302,.669,.132,'green',.008,'green');
      const faceShape=[[-.134,3.462],[.134,3.462],[.164,3.551],[.159,3.751],
        [.098,3.796],[0,3.839],[-.097,3.794],[-.156,3.749],[-.163,3.545]];
      blade(faceShape,.663,.119,'mask',0x573b24,'bark');
      for(const s of both)ribbon(faceShape.concat([faceShape[0]]),.663+s*.061,.009,.006,0xc2ac73);
    } else {
      // Pink, blunt tapered ends alternate with the painted masks.
      bar([0,3.487,.61],[0,3.65,.64],.081,.111,'paint',.007,'paint');
    }
  }

  // Painted infill sits behind, rather than covering, the open brackets.
  function infill(x,side) {
    turn(x,side*wall,side===1?0:PI,()=>{
      const shape=[[-.355,2.888],[.355,2.888],[.352,2.976],[.271,3.036],[.229,3.062],[.204,3.123],
        [.128,3.178],[.119,3.304],[.094,3.382],[-.094,3.382],[-.119,3.304],[-.128,3.178],
        [-.204,3.123],[-.229,3.062],[-.271,3.036],[-.352,2.976]];
      blade(shape,-.01,.088,'seated',0x805334);
      plane(0,.039,.685,2.875,.019,0x573521);
    });
  }
  function brackets() {
    for(const s of both){
      for(let i=-3;i<=3;i++){
        turn(i*bay/3,s*wall,s===1?0:PI,()=>exterior(i%3===0,i===0&&s===1));
        if(i===3)continue;
        part('screens');
        infill((i+.5)*bay/3,s);
      }
      // The eaves have two circular purlins and one interior tie.
      part('frame');
      socket(s*(wall+reach),eave,radius,.281,3.58,eave-.072,'frieze');
      socket(s*wall,lintel,radius,.297,3.747,lintel-.072,'tie');
      rail(-end,end,3.6635,s*wall,.154,.167,'braid',.005,'cut',16);
      for(let j=-3;j<=3;j++){
        const x=j*bay/3;
        if(j%3)rail(x-.445,x+.445,3.632,s*(wall-reach),.167,.104,'longBeam');
        else rail(x-.44,x+.44,3.604,s*(wall-reach),.198,.048,'green');
      }
      part('outerPoles');
      purlin(s*(wall+reach),eave,radius);
      part('frame');
      purlin(s*wall,lintel,radius);
    }
  }

  function footing(x,z) {
    const n=10;
    const radii=seq(n,()=>.341+rand()*.042);
    const pts=(i,y,k)=>[x+cos(tau*i/n)*radii[i]*k,y,z+sin(tau*i/n)*radii[i]*k];
    for(let i=0;i<n;i++){
      const j=(i+1)%n;
      face(pts(i,-.048,1.15),pts(j,-.048,1.15),pts(j,.079,1),pts(i,.079,1),'granite');
      face(pts(i,.079,1),pts(j,.079,1),pts(j,.112,.874),pts(i,.112,.874),'grit');
      tri(pts(i,.112,.874),pts(j,.112,.874),[x,.112,z],'grit');
    }
  }
  function post(x,z,tall) {
    const top=tall?3.991:2.739,h=top-.112;
    footing(x,z);
    const width=tall?.222:.201;
    const shape=[[0,.956],[.061,.976],[.242,1.027],[.389,1.044],[.644,1.018],[.833,.985],[1,.911]];
    lathe(x,z,shape.map(([t,k])=>[.112+t*h,width*k]),'red',24);
    if(tall)return;
    const r=width*.922;
    lathe(x,z,[[2.49,r+.016],[2.539,r+.018],[2.675,r+.009],[2.737,r+.01]],'ringed',24,'green');
    lathe(x,z,[[2.461,r+.014],[2.483,r+.015]],0x5a3527,24,0x554232);
  }
  function basework() {
    part('plinth');
    // A cut through the terrace keeps the bedding visible behind the
    // stones. Only the centre portion of the flight lies within the cut.
    rail(-end-.025,end+.025,-.953,0,9.31,.121,0x463328,.036,0x352822);
    rail(-end-.013,end+.013,-.89,0,9.279,.017,0xb48a52,.006,brass);
    rail(-end,end,-.521,0,9.211,.721,'clay',.028,'clay');
    for(const s of both){
      for(let j=0;j<3;j++){
        let x=-end-.013;
        while(x<end-.035){
          const t=x+.411+.483*rand(),e=t<end-.379?t:end+.012;
          const d=.423+.062*rand();
          const y=-.766+.242*j;
          rail(x,e,y,s*(4.399+.04*rand()),d,.254,finish('granite',.737+rand()*.33),.033,'grit');
          x=e-.009;
        }
      }
    }
    for(let j=0;j<6;j++){
      const z=4.793+.299*j,h=-.122-.146*j;
      rail(-bay+.428,-.428,h-.081,z,.356,.162,'grit',.017,'granite');
      const y=h-.157;
      if(j<5)rail(-bay+.453,-.453,(-1.014+y)/2,z,.30,y+1.014,'granite',.004,'granite');
    }
    part('frame');
    rail(-end-.024,end+.024,-.083,0,9.326,.151,'grit',.014,'grit');
    for(const s of both){
      for(let j=0;j<12;j++){
        const x=(2*j/12-1)*end,z=s*3.998;
        rail(x+.001,x+end/6-.001,.012,z,1.27,.041,finish('grit',.851+.17*rand()),.006,'grit');
      }
      rail(-end+.023,end-.023,.01,s*3.27,.178,.045,'cedar',.004);
    }
    // Floor boards stop at the paired sill lines.
    for(let j=0;j<22;j++){
      const z=-3.182+(j+.5)*6.364/22;
      rail(-end+.021,end-.021,.015,z,.288,.046,finish('cedar',.835+.176*rand()),.004);
    }
  }
  function screen(width) {
    const x=width/2,a=.584,b=2.273;
    rail(-x+.036,x-.036,.404,0,.06,.418,'recess');
    rail(-x+.031,x-.031,1.422,-.007,.048,1.711,'paper');
    for(const s of both)slat(s*(x-.029),.196,2.307,0,.058,.107,'red');
    for(const y of [.218,.396,.578,2.266])rail(-x+.026,x-.026,y,.002,.12,.056,'red');
    // Real intersecting diamond lattice over a dark backing.
    const l=x-.058,slope=1.29;
    for(const f of both)for(let i=-4;i<18;i++){
      const mid=a+i*.132;
      const p=max(-l,(a-mid)/slope),q=min(l,(b-mid)/slope);
      if(q-p<.032)continue;
      const z=.031+f*.008;
      bar([p*f,mid+p*slope,z],[f*q,mid+q*slope,z],.018,.018,'green');
    }
    for(const j of [-1,1]){
      slat(j*(x-.079),.594,2.299,.04,.021,.029,'green',.003,'green');
      for(const y of [.28,2.103])round([j*(x-.027),y,.051],[j*(x-.027),y,.067],.011,0x493625,7,0x463124);
    }
  }
  function pull(x,y,z) {
    const n=16,q=i=>[x+.061*sin(i*tau/n),y+.065*cos(i*tau/n),z];
    round([x,y+.066,z-.064],[x,y+.066,z+.012],.021,0x584636,9,0x9b7743);
    for(let i=0;i<n;i++)round(q(i),q(i+1),.0065,0x6b5135,5,0x584021);
  }
  function windowBay(x,open) {
    turn(x,wall-.026,0,()=>{
      rail(-1.52,1.52,.104,0,.229,.178,'red',.009);
      rail(-1.523,1.523,2.354,0,.19,.138,'green',.006);
      for(const s of both){
        slat(s*1.205,.201,2.414,0,.098,.197,'green');
        slat(s*1.322,.232,2.331,-.05,.138,.132,'recess');
        slat(s*1.314,.229,2.326,.029,.066,.062,'red');
      }
      if(!open){
        for(let j=-1;j<=1;j++)turn(.773*j,-.002*j,0,()=>screen(.769));
        pull(-.402,1.117,.109);
      }else{
        // The worship bay is open, with the leaves stacked to the side.
        for(const s of both)turn(s*1.089,-.392,s*PI/2,()=>screen(.764));
        turn(.962,-.402,PI/2,()=>screen(.762));
      }
      for(let i=-3;i<=3;i++)plane(.337*i,.103,.337,2.349,.047,'diamond');
    });
  }
  function doorway() {
    part('screens');
    windowBay(-bay/2,true);windowBay(bay/2,false);
    for(const s of both){
      const x=bay*s/2;
      rail(x-1.521,x+1.521,1.258,-wall-.034,.137,2.486,'wall',.004,'wall');
      rail(x-1.56,x+1.56,.134,-wall,.202,.197,'bark');
      rail(x-1.55,x+1.55,2.384,-wall,.221,.133,'longBeam');
      slat(x,.187,2.402,-wall-.104,.073,.053,'bark');
      rail(x-1.529,x+1.529,.534,-wall+.077,.143,.084,'cedar');
    }
    part('board');
    // Inclined plaque over the centre of the hall.
    const t=.338;
    axes([-bay/2,2.48,wall+.458],axisX,[0,.925*cos(t),.925*sin(t)],[0,-sin(t),cos(t)],()=>{
      rail(-1.145,1.145,0,0,.095,.897,'green',.014,'bark');
      plane(0,.050,2.153,-.365,.741,'plaque');
      for(const s of both){
        rail(-1.158,1.158,s*.408,.042,.046,.08,'diamond',.006,'green');
        slat(1.113*s,-.403,.406,.031,.068,.049,'green');
        rail(-1.053,1.053,s*.369,.067,.009,.012,0xc5a46b,0,0x765031);
      }
    });
    for(const s of both){
      const x=-bay/2+s*.771;
      bar([x,2.812,wall+.543],[x,3.493,wall+.295],.043,.033,0x534032);
      round([x,2.811,wall+.514],[x,2.801,wall+.653],.023,0x826235,8,brass);
    }
  }
  function posts() {
    part('frame');
    for(const x of stations){
      for(const s of both)post(x,s*wall,false);
      if(x<=0)post(x,-inner,true);
    }
    for(const s of both){
      const z=s*wall;
      for(const f of both){
        const x=f*bay/2;
        rail(x-1.525,x+1.525,2.58,z,.249,.316,'longBeam',.011);
      }
      rail(-end,end,2.809,z,.395,.136,'tie',.004,'cut',2);
      rail(-end,end,2.733,z,.351,.021,0x9a492f,0,0x5d372b);
      for(const x of stations)plane(x,z+.201*s,.188,2.745,.127,'square');
    }
  }
  // Slender scroll-ended arms over the internal posts, markedly distinct
  // from the straighter, drooping tongues around the outer perimeter.
  function swan(x,y,z,w,h,d,angle=0) {
    turn(x,z,angle,()=>{
      const flank=[[0,0],[.39,0],[.51,.168],[.604,.17],[.662,.104],
        [.718,-.042],[.798,-.087],[.914,-.014],[.983,.132],[1,.326],
        [.951,.509],[.855,.603],[.761,.559],[.691,.412],[.608,.479],
        [.532,.786],[.423,.94],[.21,1],[0,1]];
      const profile=flank.concat(flank.slice(1,-1).reverse().map(([x,y])=>[-x,y]))
        .map(([x,b])=>[x*w,y+b*h]);
      blade(profile,0,d,'cloud',0x37573e);
      for(const side of both){
        for(const s of both){
          const p=seq(10,i=>{
            const a=i*.66,r=1-.081*i;
            return [side*w*(.833-.134*r*cos(a)),y+h*(.271+.297*r*sin(a))];
          });
          ribbon(p,s*(d/2+.003),.011,.005,0xe4ce97);
          const b=arc([side*.79*w,y+.108*h],[side*.49*w,y+1.11*h],[0,y+h*.8],5);
          ribbon(b,s*(d/2+.002),.007,.005,0x9eb57b);
        }
      }
    });
  }
  function scrollKnee(x,y,z,side) {
    turn(x,z,side*PI/2,()=>{
      const p=[[.143,y],[.638,y],[.582,y-.087],[.493,y-.117],
        [.35,y-.171],[.267,y-.336],[.152,y-.41]];
      blade(p,0,.162,'cloud','green');
      for(const f of both){
        const h=f*.086;
        curlWood(.506,y-.093,h,1,.103,.023);
        curlWood(.318,y-.179,h,1,.081,.023);
        ribbon(arc([.279,y-.341],[.354,y-.142],[.61,y-.076]),h,.021,.016,0xe4cba1);
      }
    });
  }
  function tallJoint(x,z,full) {
    const y=3.991;
    if(!full){
      turn(x,z,PI/2,()=>{
        swan(0,3.964,0,.453,.13,.22);
        rail(-.197,.197,4.028,0,.233,.134,'longBeam',.01);
      });
    } else {
      for(const s of both)scrollKnee(x,3.614,z,s);
      slat(x,3.831,3.977,z+.186,.096,.163,'paint',.011);
    }
    const b=full?y:4.072;
    bearing(x,z,b,.361,4.153-b,.117,true,true);
    swan(x,4.153,z,.424,.155,.108,PI/2);
    swan(x,4.191,z,.402,.142,.115);
    for(const f of both){
      bearing(x+f*.231,z,4.291,.121,.072,0,false,true);
      bearing(x,z+f*.201,4.268,.126,.052,0,false,true);
    }
    bearing(x,z,4.285,.181,.069,.104,true,true);
    // A transverse tenon shows on the exposed cut and carries a painted key.
    rail(x-.118,x+.118,4.29,z,.122,.113,'green',.005,'square');
    rail(x-.428,x+.439,4.412,z,.156,.105,'frieze',.009,'square');
    for(const f of both)bearing(x+f*.345,z,4.465,.112,.063,0,false,true);
    swan(x,4.36,z,.499,.158,.109,PI/2);
  }

  // The crest support includes openwork. The pale edges recur around the
  // curled leaves in the disassembly photographs of the surviving frame.
  function wave(x) {
    turn(x,0,PI/2,()=>{
      const y=4.535;
      const stem=[[0,y],[.461,y],[.39,y+.078],[.236,y+.112],
        [.113,y+.147],[.087,y+.243],[.163,y+.337],[.134,y+.39],[-.146,y+.39],
        [-.164,y+.334],[-.082,y+.245],[-.121,y+.154],[-.261,y+.103],
        [-.417,y+.076],[-.462,y]];
      blade(stem,0,.148,'green','bark');
      for(const s of both){
        let layer=0;
        const rib=(a,b,c,w)=>{
          const points=arc([s*a[0],a[1]+y],[s*b[0],b[1]+y],[s*c[0],c[1]+y],8);
          const d=.151+.004*(layer++)+(s>0?.002:0);
          ribbon(points,0,w,d,'green',0x612b22);
          for(const k of both)ribbon(points,(d/2+.001)*k,w*.167,.006,0xe8d595);
        };
        rib([0,.035],[.119,.26],[.375,.234],.067);
        rib([.199,.193],[.395,.343],[.493,.207],.057);
        rib([.153,.157],[.25,.227],[.233,.337],.046);
        rib([.017,.094],[.017,.236],[.17,.291],.051);
        curlWood(.421*s,y+.313,0,s,.112,.166);
        curlWood(.494*s,y+.171,0,-s,.092,.161);
        curlWood(.204*s,y+.339,0,-s,.09,.175);
      }
      for(const s of both)ribbon(arc([-.432,y+.028],[0,y+.171],[.432,y+.028],12),
        .086*s,.014,.006,0xe8d49e);
      bearing(0,0,y+.367,.279,.121,.095,true,true);
      swan(0,5.013,0,.362,.153,.11);
      swan(0,5.063,0,.293,.175,.098,PI/2);
      bearing(0,0,5.189,.231,.109,.088,true,true);
      slat(0,5.233,5.488,0,.139,.156,'frieze');
      swan(0,5.284,0,.352,.144,.132);
      bearing(0,0,5.408,.257,.131,.127,true,true);
      swan(0,5.535,0,.31,.163,.121,PI/2);
      rail(-.142,.142,5.602,0,.14,.158,'cloud',.015,'square');
      // Curved pair leaning in from the two intermediate supports.
      for(const s of both){
        const p=arc([s*1.533,4.55],[s*.678,4.919],[s*.093,5.827],17);
        ribbon(p,0,t=>.173-.042*t,.206,'bark','cedar','cut');
        for(const d of both){
          const line=arc([s*1.533,4.518],[s*.67,4.895],[s*.083,5.814],17);
          ribbon(line,d*.104,.011,.004,0xc4a372);
          for(const j of [2,14]){
            const [u,v]=p[j];
            round([u,v,d*.103],[u,v,d*.109],.021,0x593d28,7,0x694631);
          }
        }
      }
    });
  }
  function trusses() {
    for(const x of stations){
      part('frame');
      // At the two inner tall columns the rear aisle beam is short.
      // The adjacent transverse beam is uninterrupted across the room.
      const spans=x>0?[[-3.154,3.154]]:[[-3.154,-inner-.109],[-inner+.108,3.154]];
      for(const [u,v] of spans)jar([x,3.774,u],[x,3.774,v],.318,.392,
        v-u>3?'dragon':'longBeam');
      for(const s of both) {
        const z=wall*s;
        turn(x,z,s===1?0:PI,()=>{
          rail(-.101,.101,3.683,-.152,.493,.138,'arm',.007,'square');
        });
        const full=x<=0&&s<0;
        tallJoint(x,s*inner,full);
      }
      jar([x,4.394,-inner],[x,4.394,inner],.244,.276,'longBeam');

      wave(x);
    }

    // Short connecting ties across the opening and under the high frame.
    for(const s of both){
      for(const x of [-bay/2,bay/2]){
        rail(x-1.496,x+1.496,4.443,s*inner,.124,.138,'frieze');
        for(const f of both)bearing(x+1.301*f,s*inner,4.503,.14,.032,0);
      }
    }

    for(const s of both)socket(s*inner,middle,radius,.299,4.53,middle-.072,'longBeam');
    socket(0,ridge,radius,.301,5.68,ridge-.072,'tie');

    for(const s of both)purlin(s*inner,middle,radius);
    purlin(0,ridge,radius);
  }

  const overhang=5.409, flyStart=4.063, rafterTip=4.876;
  const flyY=z=>4.161-.265*(z-flyStart);
  const tileY=z=>6.63-.779*z+.056*z*z;
  const eavesWidth=3.646;
  function rafters() {
    const n=22,pitch=bay/10;
    for(const s of both)turn(0,0,s===1?0:PI,()=>{
      for(let j=0;j<n;j++){
        const x=(j-(n-1)*.5)*pitch;
        const a=z=>[x,upperRafter(z),z],b=z=>[x,topRafter(z),z];
        const u=z=>[x,flyY(z),z];
        const aged=finish('cedar',.814+.177*rand());
        part('rafters');
        round(a(.029),a(inner+.008),rafterR,aged,12);
        round(b(inner-.017),b(3.761),rafterR,aged,12);
        round(b(3.762),b(rafterTip),rafterR,'rafter',16,'palm');

        bar(u(flyStart),u(overhang-.034),.128,.148,'green',.006,'fly');
        const plate=[[x-.064,flyY(4.528)-.0781,4.528],[x+.064,flyY(4.528)-.0781,4.528],
          [x+.064,flyY(5.361)-.0781,5.361],[x-.064,flyY(5.361)-.0781,5.361]];
        face(...plate,'lotusEnd');
      }

      rail(-eavesWidth-.012,eavesWidth+.012,3.812,4.791,.111,.146,'lotusStrip',.006,'cut',6);
      rail(-eavesWidth-.017,eavesWidth+.017,3.878,5.403,.124,.111,'frieze',.006,'cut',6);
      rail(-eavesWidth-.013,eavesWidth+.013,3.939,5.423,.119,.024,0x9b7047,.003);
    });
  }

  function subroof(l,r,s) {
    // Bedding, boarding, a thin layer above the flying rafters and the
    // curved clay bed can each be read separately along the section.
    const deck=[
      [0,upperRafter(0)+.12],[inner,upperRafter(inner)+.12],
      [inner,topRafter(inner)+.106],[4.862,topRafter(4.862)+.106]
    ];
    function sheathing(a,b,h,mat) {
      const p=(x,[z,y],rise=0)=>[x,y+rise,s*z];
      face(p(l,a),p(r,a),p(r,b),p(l,b),mat);
      face(p(l,a,h),p(r,a,h),p(r,b,h),p(l,b,h),'cedar');
      for(const x of [l,r])face(p(x,a),p(x,b),p(x,b,h),p(x,a,h),'cut');
      for(const v of [a,b])face(p(l,v),p(r,v),p(r,v,h),p(l,v,h),'bark');
    }
    sheathing(deck[0],deck[1],.036,'boards');
    sheathing(deck[2],deck[3],.038,'boards');
    const nose=[[flyStart,flyY(flyStart)+.075],[overhang,flyY(overhang)+.075]];
    sheathing(nose[0],nose[1],.041,'boards');
    const contour=[[0,deck[0][1]+.036],[inner,deck[1][1]+.036],[inner,deck[2][1]+.038],
      [flyStart,topRafter(flyStart)+.144],[flyStart,nose[0][1]+.041],[overhang,nose[1][1]+.041],
      ...seq(15,j=>{const z=overhang*(1-j/14);return [z,tileY(z)]})];
    const cut=contour.map(([z,y])=>[s*z,y]);
    mill(cut,[[l],[r]],'clay','clay');
    for(const x of [l,r]){
      const m=x===l?-1:1;
      if(!x&&l===0)continue;
      for(let j=0;j<9;j++){
        const z=.392+.512*j;
        const h=z<inner?upperRafter(z)+.196:z<flyStart?topRafter(z)+.183:flyY(z)+.156;
        const width=.126+rand()*.076;
        if(h+.079>tileY(z)||abs(z-4.063)<.103||abs(z-inner)<.11)continue;
        // End grain of narrow bedding timbers, set into the clay layer.
        bar([x-m*.055,h,s*z],[x+m*.006,h,s*z],width,.072,'bark',.009,'cut');
      }
    }
  }
  // Each row of pans has a concave water channel. The roll tiles above
  // their joints narrow towards the ridge and overlap the preceding row.
  function courses(l,r,s,n) {
    const pitch=(r-l)/n;
    const pans=[[-.5,.068],[-.369,.038],[0,.01],[.369,.038],[.5,.068]];
    const rolls=seq(7,j=>[.074*cos(j*PI/6),.063+.079*sin(j*PI/6)]);
    const segments=12;
    function run(x,profile,j,barrel,hue) {
      const z0=overhang*j/segments,z1=overhang*(j+1)/segments;
      const p=(k,z,upper)=>{
        const [u,b]=profile[k];
        const f=barrel?(upper?.843:1):pitch;
        return [x+f*u,tileY(z)+b+(upper?.002:.016),s*z];
      };
      const end=profile.length-1;
      for(let k=0;k<end;k++){
        const a=p(k,z0,true),b=p(k+1,z0,true),c=p(k+1,z1,false),d=p(k,z1,false);
        const level=barrel?.907+.18*sin(PI*k/end):.94;
        face(a,b,c,d,finish('tile',hue*level));
        const lift=([x,y,z])=>[x,y-.024,z];
        face(d,c,lift(c),lift(d),0x514c42);
      }
      if(barrel&&j===segments-1){
        const y=tileY(z1)+.075;
        round([x,y,s*(z1-.06)],[x,y,s*(z1+.049)],.096,'tile',14,'tileEnd');
      }
    }
    for(let i=0;i<n;i++){
      const a=l+i*pitch,b=l+(i+1)*pitch;
      for(let j=0;j<segments;j++){
        run((a+b)/2,pans,j,false,.846+.201*rand());
        run(b,rolls,j,true,.845+.259*rand());
        if(i===0&&l<0)run(a,rolls,j,true,.875+.17*rand());
      }
      const y=tileY(overhang)-.024;
      const z=s*(overhang+.009);
      for(let k=0;k<4;k++){
        const p=(p,h)=>[(a+b)*.5+pitch*p[0],y+p[1]+h,z];
        face(p(pans[k],-.038),p(pans[k+1],-.038),p(pans[k+1],.027),p(pans[k],.027),'tileEnd');
      }
    }
  }
  function ridgeTiles(l,r) {
    for(let j=0;j<5;j++){
      const w=.622-.053*j;
      rail(l,r,6.64+j*.064,0,w,.064,j===0?'tile':'grit',.01,'clay');
    }
    rail(l,r,6.9545,0,.354,.053,'tile',.01);
    for(let j=0;j<8;j++){
      const x=l+(r-l)*j/8,y=l+(r-l)*(j+1)/8;
      round([x+.003,6.985,0],[y-.003,6.985,0],.119,finish('tile',.916+.089*rand()),12,'tileEnd',.133);
    }
  }
  function roof() {
    rafters();
    for(const [l,r,partName] of [[-eavesWidth,0,'west'],[0,eavesWidth,'east']]){
      part(partName);
      for(const s of both)subroof(l,r,s);

      for(const s of both)courses(l,r,s,12);
      ridgeTiles(l,r);
    }
  }
  basework();
  posts();
  doorway();
  brackets();
  trusses();
  roof();
  commit();
  const exposed=['east'];
  const bare=[...exposed,'west','rafters'];
  const isolated=[...bare,'board','plinth','frame','screens','brackets','outerPoles'];
  const views=[];
  const shot=(label,note,position,target,fov=44,hide=[],mode='orbit')=>{
    views.push({label,note,position,target,fov,hide,mode});
  };
  shot(['두 칸의 단면','Two-bay section'],
    ['정면 일곱 칸 중 두 칸을 잘라 보았습니다. 오른쪽 지붕을 걷어 내니 서까래와 보가 드러납니다.',
     'Two bays from the seven-bay front. The roof is open on the right to reveal the rafters and beams.'],
    [13.165,6.484,12.422],[0,1.635,.39],39,exposed);
  shot(['마당에서','From the courtyard'],
    ['배흘림기둥 위와 기둥 사이에 놓인 공포가 함께 처마를 받칩니다.',
     'Bracket clusters sit over the swelling columns and between them to carry the eaves.'],
    [-.94,1.681,9.974],[-.142,2.566,3.301],41,[],'look');
  shot(['기둥 위 공포','Bracket over a column'],
    ['앞뒤로 뻗은 살미와 좌우로 걸친 첨차 사이에 작은 받침인 소로가 보입니다.',
     'Small bearing blocks sit between the projecting arms and the arms running across the front.'],
    [1.507,3.775,4.989],[0,3.237,3.46],37,isolated);
  shot(['맞물린 턱','Notched crossing'],
    ['위층 살미를 들어내 세 첨차의 홈을 드러냈습니다. 아래층의 두 부재는 서로의 턱에 맞물립니다.',
     'Removing the upper projecting arm reveals three notches. Below, the two arms meet in a half-lap joint.'],
    [-1.175,3.993,4.452],[0,2.99,3.45],38,[...isolated,'upper']);
  shot(['안쪽 고주','Tall inner post'],
    ['안쪽 높은 기둥에서는 굽을 낸 주두와 안으로 말린 첨차가 보를 받칩니다.',
     'A footed capital and curling arms carry the beam above the tall inner post.'],
    [1.96,2.845,-.818],[0,3.976,-1.647],39,[],'look');
  shot(['보와 도리','Beams and purlins'],
    ['지붕과 기단을 걷어 냈습니다. 앞뒤로 건 보와 기둥 줄을 따라 뻗은 도리를 구별해 보세요.',
     'With the roof and plinth removed, follow the beams across the hall and the purlins along the column lines.'],
    [14.57,8.55,5.18],[0,1.64,0],39,[...bare,'board','screens','plinth']);
  shot(['용마루 아래','Beneath the ridge'],
    ['덩굴을 새긴 대공과 양옆의 휜 부재가 마루도리 아래에서 ㅅ자로 만납니다.',
     'Two curved braces rise beside the carved support to meet beneath the ridge purlin.'],
    [6.996,5.039,.442],[bay,5.074,0],38,bare);
  shot(['겹처마','Double eaves'],
    ['둥근 서까래 위로 네모난 부연이 더 뻗었습니다. 그 위에 흙을 깔고 기와를 포갰습니다.',
     'Square flying rafters extend beyond the round rafters. Overlapping tiles rest on a bed of clay.'],
    [5.463,3.324,6.75],[2.62,3.825,4.591],37);
  shot(['장여의 홈','Grooved bearing'],
    ['처마 끝의 도리를 들어냈습니다. 도리 밑을 둥글게 감싸는 장여의 홈이 보입니다.',
     'The outer purlin is lifted away. Its bearing beam has a curved bed that cradles the round timber.'],
    [5.087,4.408,4.369],[3.421,3.796,3.654],33,[...bare,'outerPoles','board']);
  return {root,views,caption:[
    '사리원 성불사 응진전의 사진과 기록을 바탕으로 만들었습니다. 보이지 않는 이음과 부재 치수는 추정입니다.',
    'Based on photographs and records of Eungjin Hall at Songbul Temple, Sariwon. Concealed joints and member sizes are estimates.'
  ]};
}
