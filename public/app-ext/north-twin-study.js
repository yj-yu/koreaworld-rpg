// Ssangyong. One atlas of original paintings and sections through the stonework.
// Local units are metres. -Z points to the back of the tomb, +X to its east wall.
export function build(T) {
  const W=4096,H=3328,pi=Math.PI,tau=2*pi,canvas=document.createElement('canvas')
  const scale=(globalThis.innerWidth||1200)<660?.5:.75
  canvas.width=W*scale;canvas.height=H*scale
  const g=canvas.getContext('2d',{alpha:false}),tiles={}
  g.scale(scale,scale)
  let seed=193113
  function rnd(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296}
  const bone='#eed6a3',ivory='#f5dfb2',sand='#cea875',clay='#b3764b',rust='#813d2c',
    ochre='#bd7938',gold='#e3ae55',ink='#321f1d',black='#262325',brick='#a4412e',
    carmine='#7b2a21',jade='#496459',slate='#40525a',pale='#9aaf91',rose='#dd9363'
  function box(x,y,w,h,c){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function paint(path,c,b,w=1.8){
    if(typeof path==='string')path=new Path2D(path)
    if(c){g.fillStyle=c;g.fill(path)}
    if(b){g.strokeStyle=b;g.lineWidth=w;g.stroke(path)}
  }
  const P=(d,c,b=ink,w)=>paint(d,c,b,w),F=(d,c)=>paint(d,c),L=(d,w=1.8,c=ink)=>paint(d,null,c,w)
  function O(x,y,a,b,c,edge,w){
    const p=new Path2D()
    p.ellipse(x,y,a,b,0,0,tau);paint(p,c,edge,w)
  }
  function pin(x,y,r,c,b,w){O(x,y,r,r,c,b,w)}
  function at(x,y,s,fn,angle=0,sy=s){
    g.save();g.translate(x,y);g.rotate(angle);g.scale(s,sy);fn();g.restore()
  }
  function opacity(a,fn){g.save();g.globalAlpha*=a;fn();g.restore()}
  function rad(x,y,rx,ry,stop,end='rgba(40,15,5,0)'){
    at(x,y,rx,()=>{
      const grad=g.createRadialGradient(0,0,0,0,0,1)
      grad.addColorStop(0,stop);grad.addColorStop(1,end);box(-1,-1,2,2,grad)
    },0,ry)
  }
  function fade(x1,y1,x2,y2,c='rgba(39,15,9,.66)'){
    const grad=g.createLinearGradient(x1,y1,x2,y2)
    grad.addColorStop(0,c);grad.addColorStop(.4,'rgba(48,18,5,.2)')
    grad.addColorStop(1,'rgba(48,18,5,0)')
    box(Math.min(x1,x2),Math.min(y1,y2),Math.abs(x2-x1)||1300,Math.abs(y2-y1)||1500,grad)
  }
  function tile(key,x,y,a,b,w,h,fn,bg='#d3aa78',edge=0){
    tiles[key]=[x+5,y+5,a-10,b-10]
    g.save();g.beginPath();g.rect(x,y,a,b);g.clip()
    box(x,y,a,b,bg)
    g.translate(x+5,y+5);g.scale((a-10)/w,(b-10)/h)
    g.lineCap='round';g.lineJoin='round'
    fn(w,h)
    if(edge) {
      fade(0,0,edge,0);fade(w,0,w-edge,0);fade(0,0,0,edge);fade(0,h,0,h-edge)
    }
    g.restore()
  }
  // Interrupted outlines, chalky fragments and graphite-thin cracks in the render.
  function erosion(w,h,n=40){
    for(let i=0;i<n;i++){
      const x=rnd()*w,y=rnd()*h,sz=(rnd()+.2)**2
      rad(x,y,sz*138,sz*125,i%3?'rgba(92,44,23,.12)':'rgba(255,229,165,.16)')
      for(let k=0;k<5;k++){
        const a=x+(rnd()-.5)*149,b=y+(rnd()-.5)*56
        const d=rnd()*sz*6
        O(a,b,d,d*(.26+rnd()),rnd()>.4?'rgba(69,36,20,.16)':'rgba(250,226,179,.35)')
      }
      if(i%8===1)opacity(.4,()=>at(x,y,sz,()=>{
        L('M0,0l-8,11 3,7 -8,17 9,19 -2,6 6,15 -5,6 -1,22 -14,31 M-5,57l-5,4 -1,8 -13,15',.9,ink)
      },rnd()*pi))
    }
  }
  function missing(d,x,y,w,h){
    g.save()
    const p=new Path2D(d)
    paint(p,'#99816a','#78563c',9)
    L(p,4,'#ebc393');g.clip(p)
    for(let i=0;i<31;i++){
      const a=x+w*rnd(),b=y+h*rnd()
      rad(a,b,26+rnd()*104,20+rnd()*65,rnd()<.5?'rgba(59,39,31,.18)':'rgba(197,163,123,.38)')
    }
    at(x,y,w/480,()=>ashlar(true),0,h/240)
    L(p,23,'rgba(39,29,25,.22)')
    g.restore()
    L(d,1.7,'#765039')
  }
  // Multiple lengths of grain share the same deterministic pigment sample.
  function patina(){
    const chip=document.createElement('canvas')
    chip.width=chip.height=512
    const c=chip.getContext('2d'),v=c.createImageData(512,512)
    for(let i=0;i<v.data.length;i+=4){
      const l=255*rnd()
      v.data[i]=l;v.data[i+1]=l*.96;v.data[i+2]=l*.93;v.data[i+3]=255
    }
    c.putImageData(v,0,0);g.save()
    g.globalCompositeOperation='overlay'
    for(const [s,a] of [[16,.21],[48,.22],[154,.19],[320,.14]]){
      g.globalAlpha=a;g.drawImage(chip,s,0,s,s,0,0,W,H)
    }
    g.globalCompositeOperation='source-over';g.globalAlpha=.139
    for(let y=0;y<H;y+=512)for(let x=0;x<W;x+=512)g.drawImage(chip,x,y)
    g.restore()
  }
  function stone(floor){
    box(0,0,512,512,floor?'#b19475':'#ae8e70')
    for(let i=0;i<144;i++){
      const x=512*rnd(),y=512*rnd()
      rad(x,y,95*rnd(),66*rnd(),i%2?'rgba(66,47,45,.25)':'rgba(230,217,171,.2)')
    }
    erosion(512,512,85)
    if(floor) {
      fade(0,0,96,0);fade(512,0,416,0)
      for(const s of [0,512])for(const t of [0,512])rad(s,t,166,144,'rgba(37,16,10,.72)')
      L('M111 469L114 452L126 439L125 414L135 410L136 402L139 374M124 414L103 402L89 398',.8,'rgba(42,32,26,.61)')
      fade(0,0,0,65);fade(0,512,0,445)
    }
  }
  function register(){
    box(0,0,W,H,'#9c7855')
    tile('stone',0,2752,512,244,512,512,()=>stone(false))
    tile('coping',0,2996,512,88,512,80,coping)
    tile('cut',0,3084,512,244,480,240,()=>ashlar(false),'#a38567')
    tile('floor',512,2752,512,432,512,512,()=>stone(true))
    tile('sill',512,3184,512,144,512,170,threshold,'#88684f')
    tile('front',1024,2752,640,576,1000,936,frontWall)
    tile('sun',1664,2752,632,316,640,320,()=>corner(1))
    tile('moon',2296,2752,632,316,640,320,()=>corner(2))
    tile('mist',2928,2752,632,316,640,320,()=>corner(0))
    tile('plume',3560,2752,536,316,640,320,()=>corner(3))
    tile('phoenix',1664,3068,768,260,720,185,skyBird)
    tile('link',2432,3068,752,260,890,410,link)
    tile('clouds',3184,3068,912,260,1000,500,corridor)
    tile('east',0,0,1330,928,1200,1060,offering,undefined,40)
    tile('north',1330,0,1032,928,1100,1040,husband,undefined,44)
    tile('south',2362,0,920,928,1100,1040,birds,undefined,34)
    tile('west',3282,0,814,928,1200,1060,lost,undefined,37)
    tile('left',0,928,952,1008,960,1200,()=>pillar(-1),carmine)
    tile('right',952,928,952,1008,960,1200,()=>pillar(1),'#8b2e22')
    tile('azure',1904,928,824,800,1000,950,azure,undefined,37)
    tile('tiger',2728,928,824,800,1000,950,tiger,undefined,37)
    tile('porter',3552,928,304,800,320,960,porter,undefined,25)
    tile('wall',3856,928,240,800,270,950,(w,h)=>erosion(w,h,40),'#ca9c68',24)
    tile('foot',1904,1728,276,208,200,148,()=>floret(false),rust)
    tile('cap',2180,1728,276,208,200,148,()=>floret(true),brick)
    tile('lozenge',2456,1728,268,208,260,200,lozenge)
    tile('arabesque',2724,1728,352,208,480,180,()=>wave(0))
    tile('vine',3076,1728,352,208,480,180,()=>wave(1))
    tile('stem',3428,1728,332,208,320,214,buds)
    tile('vapor',3760,1728,336,208,360,188,vapor)
    tile('procession',0,1936,1080,816,1350,1000,()=>march(1),undefined,42)
    tile('horse',1080,1936,1080,816,1350,1000,()=>march(-1),undefined,48)
    tile('eGuard',2160,1936,432,816,450,880,()=>guard(1),undefined,26)
    tile('wGuard',2592,1936,432,816,450,880,()=>guard(-1),undefined,26)
    tile('trefoil',3024,1936,536,536,528,528,()=>bloom(3),undefined,32)
    tile('rosette',3560,1936,536,536,528,528,()=>bloom(5),undefined,32)
    tile('dipper',3024,2472,1072,140,1080,135,()=>stars(2))
    tile('cluster',3024,2612,1072,140,1080,135,()=>stars(3))
    patina()
  }
function talon(x,y,s,a) {
    at(x,y,s,()=>{
      P('M-22 4Q-32 88 -71 108Q-95 113 -106 95Q-111 79 -99 81Q-117 91 -119 106Q-113 147 -60 138Q-31 133 -5 83Q3 155 32 175Q20 143 27 121Q57 144 82 135Q37 111 19 62L8 4Z',ochre,ink,3.2)
      P('M-22 2Q-7 -15 6 -2Q45 37 94 27 L131 7Q167 8 158 38Q152 17 132 27Q163 44 144 64Q144 43 127 44Q143 60 126 74Q125 55 102 53Q35 84 -2 55Z',gold,ink,3.2)
      L('M-11 38Q24 65 98 42 M17 45Q63 35 94 42M-14 53Q-63 159 -109 109 M-16 13Q4 20 22 41',3.3,rust)
      L('M-45 101Q-21 87 -23 96 M3 75Q-9 57 -17 76 M15 100L22 130M78 37L96 34',4,ivory)
      for(let i=0;i<4;i++)L('M'+(23+i*12)+' 39q-4 8 3 18',2.9,rust)
    },a)
  }
  function snout(){
    for(const [x,y,s,a] of [[107,12,1.1,.32],[122,66,.95,.92],[83,-36,1,-.26]])at(x,y,s,()=>{
      P('M0 48C30 -49 112 32 138 -12C158 -47 130 -62 117 -41Q125 -47 138 -36Q144 -19 109 -16Q20 -41 -16 22Z',gold,ink,3)
      L('M-9 32Q18 -1 55 -4T118 -5',3,rust)
    },a)
    P('M87 -52 C124 -90 141 -82 162 -115 L166 -85L201 -91 Q162 -58 128 -51Q109 -43 97 -6Z',gold,ink,4)
    P('M132 -31Q181 -43 189 -55C190 -21 157 -9 128 16L142 46L174 66Q91 69 82 93Q33 124 -22 79Q-77 97 -107 59L-67 65Q-54 19 -95 -5Q-123 -25 -106 -45Q-93 -61 -65 -37Q-37 -57 -27 -44Q-16 -93 41 -71Q73 -94 95 -61Z',gold,ink,4.1)
    P('M27 3Q48 56 -30 49Q-50 61 -17 65Q31 92 86 23Q73 65 34 82Q56 93 112 72Q102 107 26 98L-55 76Q-80 77 -78 65L-58 42L-87 -12L-34 -12Z',ink,rust,2.2)
    P('M-72 59 Q-94 21 -121 24 Q-104 -4 -69 20Q-40 36 -21 27Q-19 56 -72 59Z',brick,ink,3)
    L('M-74 39Q-97 8 -114 20',4,rose)
    for(let i=0;i<4;i++){
      const a=-79+i*18
      P('M'+a+' -8l10 21 6 -17Z',bone,ink,2)
      P('M'+a+' 66l12 -18 5 20Z',bone,ink,2)
    }
    P('M-98 -29Q-129 -22 -95 -4Q-69 10 -55 -7Q-36 5 -17 -1Q9 -14 -7 -25Q-24 -45 -43 -33L-59 -20Q-75 -41 -98 -29Z',ochre,ink,3)
    P('M-99 -13Q-76 5 -72 -18Q-89 -13 -94 -20Z',black,ink,2.3)
    P('M-26 -35Q-7 -74 34 -54Q74 -46 98 -71 Q83 -27 52 -17Q5 -10 -26 -35Z',brick,ink,3.5)
    P('M-14 -34Q1 -53 19 -46Q39 -39 66 -40Q35 -14 8 -22Z',bone,ink,3.1)
    pin(8,-34,11.8,ink,ochre,2.6)
    pin(4,-37,3.8,ivory)
    L('M-15 -49Q-11 -98 64 -73 M2 -55Q55 -67 79 -60 M-5 32Q53 46 69 5 M100 32Q103 60 134 58',4,ink)
    L('M49 -9Q117 -52 89 6 Q62 60 29 62 M43 9Q98 -23 71 11 M-40 79L-18 78Q48 128 142 50',3,rust)
    P('M74 -28Q112 -69 114 -123Q134 -103 133 -84Q161 -83 161 -98Q160 -49 112 -58L97 -28Z',bone,ink,4)
    L('M-28 -31C-100 -123 -124 17 -163 -4Q-187 -20 -171 -31M-49 12Q-119 0 -125 41Q-131 72 -146 53',4,bone)
    L('M-96 -31Q-140 -59 -146 -20Q-149 3 -166 -1 M30 -5Q27 21 2 18',2.2,ink)
  }
  function pillar(s){
    // An unrolled band wraps across all eight facets. Extend two ends through
    // the back seam and taper the long tail instead of repeating eight decals.
    const knots=[[s>0?571:473,239],[737,332],[924,171],[1174,128],[1400,344],
      [1645,485],[1828,555],[2070,469],[2389,689],[2652,790],
      [2840,853],[3026,766],[3270,947],[3510,1104],[3683,1135],[3757,1021]]
    function wrap(x,y,fn,ext=204) {
      for(let n=-4;n<=1;n++){
        const t=x+960*n
        if(t>-ext&&t<960+ext)at(t,y,1,fn)
      }
    }
    const points=[]
    for(let i=0;i<knots.length-1;i++){
      const a=knots[Math.max(0,i-1)],b=knots[i],c=knots[i+1],d=knots[Math.min(i+2,knots.length-1)]
      const n=Math.ceil(Math.hypot(c[0]-b[0],c[1]-b[1])/14)
      for(let j=0;j<n;j++){
        const t=j/n
        const [x,y]=b.map((p,k)=>p+.5*t*((c[k]-a[k])+t*((2*a[k]-5*p+4*c[k]-d[k])+t*(-a[k]+3*p-3*c[k]+d[k]))))
        points.push({x,y,r:(65-38*x/3800)*Math.min(1,(3774-x)/179)})
      }
    }
    at(s>0?0:960,0,s,()=>{
      for(const [x,y,q,a] of [[189,209,1,.31],[453,555,.84,-1.7],[616,712,.73,.83],[291,1056,.61,.04]]) {
        opacity(.74,()=>at(x,y,q,()=>{
          P('M0 0Q121 52 161 -20 Q159 2 132 30Q159 31 180 12Q145 67 81 44 Q49 67 4 37Q-12 24 0 0Z',clay,ink,2)
          L('M5 14Q103 59 144 11',3,gold)
        },a))
      }
      for(let j=points.length-1;j>0;j--){
        const a=points[j-1],b=points[j]
        const theta=Math.atan2(b.y-a.y,b.x-a.x)
        wrap(a.x,a.y,()=>{
          at(0,0,a.r/50,()=>{
            P('M-12 -44L-19 -83L15 -43Z',ochre,ink,2.6)
            O(5,0,41,53,ink)
            O(4,0,42,48,ochre)
            F('M-27 -23Q-2 -37 26 -17L32 17L-18 38Z',gold)
            L('M4 -45 Q25 -29 4 -8 M-2 -8Q17 5 -7 28 M1 29L28 30M10 35L28 35',2.9,rust)
            if(j%2) L('M-4 -21Q14 -12 -3 2M-2 30L13 45',3.3,bone)
          },theta)
        },92)
      }
      for(const [x,y,a,q] of [[750,292,1.16,1.1],[357,272,-.11,.95],[128,476,.88,.81],[344,645,.31,1],[870,850,.05,.91],[275,857,.87,.74]]){
        wrap(x,y,()=>talon(0,0,q,a),240)
      }
      at(s>0?500:387,s>0?211:204,s>0?1.058:.996,snout,s>0?.35:.46)
      L('M-8 9H968 M-8 1191H968',14,ink)
      L('M-8 21H968 M-8 1179H968',4,gold)
      erosion(960,1200,102)
    },0,1)
  }
function frame(w,h,gate=false) {
    const s=w/1100
    at(0,0,s,()=>{
      box(6,995,1088,42,rust)
      box(6,999,1088,4,carmine)
      for(const u of half)at(u>0?0:1100,0,u,()=>{
        P('M4 20H47V352L54 383L58 982L38 1035H4Z',rust,ink,3)
        L('M10 212V1004 M38 438L42 948',4,clay)
        P('M41 357L39 302L87 292V238L19 231V208H145L150 270L129 293H112V319L59 323V337H67V357Z',brick,ink,3)
        P('M5 328H99V315L129 313L131 232H158V199H193V167H4Z',rust,ink,3)
        P('M47 264H105L112 247V227H51Z',sand,ink,3)
        P('M39 295H127L132 287H142L133 315H41Z',brick,ink,3)
        P('M7 180H161V199L144 219H4Z',brick,ink,3)
        box(8,337,55,7,clay)
        P('M6 8H55V37L163 119H110L15 51H6Z',brick,ink,3)
        if(gate){
          box(159,184,45,855,rust)
          box(164,224,6,742,clay)
          L('M156 182V1005',4,carmine)
        }
      },0,1)
      P('M550 18L697 120H619L550 65L480 120H402Z',brick,ink,4)
      box(515,0,69,31,rust)
      box(525,29,49,21,brick)
      box(0,116,1100,62,brick)
      L('M0 116H1100 M0 177H1100',4,carmine)
      L('M0 126H1100',3,clay)
      if(!gate){
        for(const u of [261,840])at(u,106,.86,()=>{
          P('M-23 2L-12 -8Q-49 -43 -17 -62L-25 -71L23 -71L14 -60Q48 -42 13 -8L21 2Z',clay,rust,3.4)
          L('M-17 -56Q0 -33 15 -55M-22 -68H24 M-12 -15H14',3,ink)
          L('M-8 -62Q-61 -94 -81 -63Q-94 -50 -77 -46M8 -62Q71 -103 87 -69Q96 -53 74 -42',3,jade)
          plump(0,-60,.46)
        })
      }
    },0,h/1040)
  }
  function frontWall() {
    frame(1000,936)
    for(const s of half)at(s>0?0:1000,0,s,()=>{
      box(92,17,33,919,rust)
      box(99,46,4,870,clay)
    },0,1)
    erosion(1000,936)
  }
  function sacred(){
    P('M-34 -27Q-65 -55 -40 -71Q-19 -91 -24 -106 C-5 -112 3 -90 -4 -76L-23 -53Q-7 -33 23 -50L84 -69L55 -39Q34 -30 25 -16Q-19 8 -34 -27Z',clay,ink,2.6)
    P('M-36 -53Q-73 -75 -48 -106Q-36 -126 -12 -116L-2 -98Q-26 -76 -26 -48',ochre,ink,2)
    P('M-43 -106L-84 -98L-52 -93L-39 -97Z',gold,ink,2)
    L('M-46 -115Q-24 -137 -7 -123 Q18 -103 28 -121 M-34 -113Q-7 -111 3 -93Q18 -88 20 -98',2.5,ink)
    pin(-38,-104,5.3,bone,ink,1.6);pin(-38,-104,2.7,black)
    for(let i=0;i<3;i++)at(45,-43,1,()=>{
      P('M-14 9Q20 -37 61 -34Q91 -22 133 -57Q124 -36 94 -25Q77 0 44 -3Q8 -8 -14 9Z',i===1?brick:clay,ink,2.1)
      L('M-8 4Q20 -24 68 -16 Q100 -22 116 -38',1.8,ink)
    },i*.25-.05)
    for(const s of half)at(s>0?-3:-30,-37,1,()=>{
      for(let i=0;i<6;i++)at(2,0,.86,()=>{
        P('M-1 -4L-7 -45Q-6 -70 20 -111Q6 -76 11 -36Q13 -20 4 -8Z',i%2?ochre:clay,ink,2.4)
        L('M3 -15Q-1 -51 8 -79',1.7,rust)
      },.1*i-.2)
      O(-4,-9,12.7,23,clay,ink,1.8)
      for(let i=0;i<4;i++)L('M-8 '+(-23+i*5)+'Q-3 '+(-15+i*5)+' 3 '+(-21+i*5),1.8,ink)
    },s>0?.18:-.73)
    L('M-26 -18L-32 9L-53 14 M-32 9L-41 16 M7 -12L18 9L3 16 M18 9L28 16',2.7,ink)
    for(let i=0;i<5;i++)pin(-16+i*9,-22,1.7,ink)
  }
  function birds() {
    frame(1100,1040,true)
    at(334,112,-.824,sacred,.065,.824)
    at(746,109,.855,sacred,-.045,.855)
    opacity(.21,()=>{
      for(let i=0;i<98;i++){
        const x=206+rnd()*700,y=112+rnd()*63
        O(x,y,5+rnd()*21,6+rnd()*11,pale)
      }
    })
    erosion(1100,1040,53)
  }
  function drape(x,y,s){
    at(x,y,s,()=>{
      P('M-50 12L46 20L30 356L0 425L-37 367Z',sand,ink,2.7)
      for(let i=0;i<6;i++)at(0,16+i*62,1,()=>{
        P('M-38 0L-2 51L38 1L32 32L0 80L-37 35Z',i%2?ochre:jade,ink,2.4)
        L('M-31 5L0 39L29 1',2,rust)
      })
      P('M-40 0L-25 49H24L47 0Z',clay,ink,2)
      L('M-37 8H40M-29 38H30',3,gold)
      pin(0,23,13,bone,rust,2.5)
    })
  }
  function seated(x,man){
    at(x,549,.742,()=>{
      P('M-18 -67Q-57 -56 -62 -16Q-64 -4 -81 14L-60 29L-8 19L21 24L80 20L63 -8Q58 -45 19 -67Z',man?brick:clay,ink,3)
      P('M-23 -66L10 -22L27 -57L14 -69L7 -52L-6 -69Z',bone,ink,2.1)
      P('M-29 -60L10 -21L25 -55L40 -41L19 -7L3 -5L-35 -51Z',rust,ink,2.4)
      for(const m of half)at(0,0,m,()=>{
        P('M42 -42Q71 -45 61 -2Q45 17 1 0L11 -28L44 -21',rose,ink,2.5)
        P('M13 -32L29 -27L22 7L8 1Z',rust,ink,2)
        for(let i=0;i<3;i++)pin(42+i*4,-13+i*5,2.9,brick)
      },0,1)
      P('M-55 12Q-16 5 -1 19Q65 2 71 17L75 33L-83 31Z',man?ochre:rust,ink,2)
      hands(0,-18,.9)
      O(0,-90,24,32,'#e8aa89',rust,2.7)
      if(man) {
        P('M-29 -93L-25 -135Q-7 -149 21 -137L29 -91L18 -106Q0 -112 -22 -104Z',black,ink,2)
        P('M-24 -110L-29 -143Q11 -154 22 -143L25 -111Z',slate,ink,2)
        L('M-16 -143V-119 M5 -148V-118 M13 -143V-115',1.8,black)
        L('M-18 -94L-9 -96L-5 -94M5 -94L12 -96L18 -94M0 -94L-4 -84L3 -84',2,ink)
        pin(-11,-90,2.6,ink);pin(11,-90,2.6,ink)
        O(0,-74,7,2.8,brick)
        L('M-2 -78L-15 -72 M2 -78L15 -72',2.1,rust)
      }else{
        O(1,-121,18,15,black)
        F('M-26 -82Q-34 -119 -3 -117Q32 -120 25 -87L15 -106H-13Z',black)
        pin(14,-81,4.5,brick);pin(-15,-81,4.5,brick)
        // No eyes or mouth survive clearly in the woman's portrait.
        rad(0,-91,35,37,'rgba(208,162,107,.92)')
      }
    })
  }
  function tortoise(x,y,s){
    at(x,y,s,()=>{
      P('M-64 17Q-28 11 -14 -9L53 -3Q53 -31 78 -29Q97 -25 83 -13L70 -6L59 18L73 37L62 48L40 45L38 29Q-2 44 -30 27L-28 45L-45 42L-55 17Z',jade,ink,3)
      P('M-51 8Q-52 -38 -6 -44Q40 -49 55 -6L60 13Q16 28 -57 15Z',ochre,ink,3)
      for(let i=0;i<4;i++){
        const a=-38+i*24
        P('M'+a+' 12l-9 -12 6 -16 13 -1 10 14 -11 14Z',i%2?jade:rust,ink,2)
      }
      L('M-37 -17Q-5 -59 33 -19 M57 -12L68 -8 M55 -5L62 -2',3,ink)
      pin(75,-22,3,ink)
      L('M35 31C93 14 59 -57 23 -74Q-10 -105 -47 -81C-63 -71 -84 -86 -73 -94 M-34 -62C-105 -25 9 71 -44 60',10,ink)
      L('M35 31C93 14 59 -57 23 -74Q-10 -105 -47 -81C-63 -71 -84 -86 -73 -94 M-34 -62C-105 -25 9 71 -44 60',4,sand)
      P('M-81 -86Q-73 -119 -45 -105L-28 -114L-27 -102Q-47 -101 -27 -91Q-51 -77 -63 -91Z',jade,ink,2.8)
      pin(-48,-99,4,bone,ink,2);pin(-47,-99,2.1,ink)
      L('M-43 -99Q-9 -99 -4 -109L3 -110M-8 -105L1 -104',2,brick)
    },0,Math.abs(s))
  }
  function husband(){
    frame(1100,1040)
    P('M256 268L525 209L808 267L790 302L258 292Z',bone,rust,3)
    for(let i=-6;i<=6;i++)P('M526 212L'+(536+i*42)+' 295h-22Z',brick,rust,1.1)
    plump(525,218,.38)
    for(const j of [0,1]){
      const x=324+190*j
      P('M'+x+' 300q88 127 189 3Z',clay,rust,2)
      L('M'+x+' 300q91 98 189 1',5,brick)
    }
    drape(304,264,.962);drape(781,270,.92)
    P('M377 421L543 355L696 421Z',ochre,rust,2.3)
    for(let i=0;i<12;i++)L('M'+(386+26*i)+' 419l'+(77-14*i)+' -32',2.6,ink)
    box(380,425,316,16,jade);box(410,432,15,160,rust);box(655,427,14,157,rust)
    box(399,564,286,44,clay);box(397,569,279,5,ink)
    for(let i=0;i<9;i++)at(425+i*30,591,.119,lozenge)
    seated(482,false);seated(593,true)
    for(const x of [354,711]){
      const s=x<500?-1:1
      at(x,502,s*.421,()=>maiden(5),0,.417)
    }
    opacity(.7,()=>{tortoise(201,580,.758);tortoise(915,562,-.7)})
    missing('M581 202L617 183L688 191L733 212L770 168L858 183L919 160L985 144L1099 157V404L1054 434L999 459L980 484L925 500L887 483L871 504L836 488L816 505L772 486L732 501L683 470L665 429L624 399L617 344L593 307L608 278L580 260L590 240Z',588,175,501,335)
    for(let j=0;j<9;j++)rad(406+rnd()*32,585+rnd()*91,34,39,'rgba(224,177,128,.21)')
    erosion(1100,1040,98)
  }
  function lost(){
    frame(1200,1060)
    // The western procession was fragmentary even at survey. Keep its field quiet.
    opacity(.32,()=>{
      L('M141 640H929 M325 583L326 482 M522 643Q536 572 501 521 M1011 415V515',3,rust)
      for(let i=0;i<4;i++)at(320+120*i,520,.401,()=>{
        L('M-23 139L55 121 M-23 50Q15 31 30 76T17 120M24 121L47 240',4,ink)
      })
    })
    missing('M339 268Q414 220 572 237L634 266L751 248L898 290L956 354L968 459L926 498L965 579L897 672L824 696L755 686L671 678L511 708L392 681L345 625L304 570L295 489L263 435L301 316Z',282,238,651,484)
    erosion(1200,1060,114)
  }
function bloom(n) {
    const rear=n===5
    at(264,264,1,()=>{
      function turn(r,angle,fn){
        for(let i=0;i<8;i++)at(0,0,r,fn,angle+i*pi/4)
      }
      // Eight axes. The pointed outer tips enclose softer petals in the rear chamber.
      turn(1,pi/8,()=>{
        P('M0 -241Q12 -201 43 -193Q87 -180 65 -120Q-2 -72 -65 -120Q-87 -180 -43 -193Q-12 -201 0 -241Z',rear?clay:brick,ink,4)
        F('M0 -214Q9 -189 30 -184L0 -153L-30 -184Q-12 -191 0 -214Z',sand)
      })
      turn(1,0,()=>{
        const petal=rear?'M0 -229Q5 -210 35 -207 C104 -178 55 -99 0 -80 C-55 -99 -104 -178 -35 -207 Q-5 -211 0 -229Z':
        'M0 -247Q8 -213 41 -200 Q88 -177 58 -130 Q45 -103 0 -77 Q-86 -125 -60 -179 Q-51 -202 -19 -216Z'
        P(petal,rear?rose:clay,ink,5)
        P('M0 -196Q60 -167 30 -135L0 -105L-30 -135Q-59 -169 0 -196Z',rear?clay:ochre,rust,2.8)
        L('M0 -187V-129M-7 -181Q-26 -154 -9 -132M7 -181Q24 -155 9 -132',3,ink)
        L('M-52 -165Q-45 -192 -20 -194M51 -159Q48 -180 32 -187',4,bone)
        if(!rear){
          L('M0 -140V-103Q-3 -90 -19 -98M0 -101Q13 -88 22 -102',3,ink)
          pin(-19,-102,6,ivory,rust,2);pin(22,-102,6,ivory,rust,2)
        }
      })
      if(rear){
        turn(.85,pi/8,()=>{
          P('M0 -181Q9 -148 45 -144L19 -85H-20L-46 -144Q-13 -149 0 -181Z',gold,ink,4)
        })
        turn(1,pi/8,()=>{
          P('M0 -145Q70 -113 25 -61Q10 -46 0 -41Q-65 -79 -28 -125Z',sand,ink,4)
          L('M0 -131Q14 -108 2 -77M-7 -131Q-23 -106 -6 -80',2.8,rust)
        })
      }
      turn(rear?.73:1,0,()=>{
        P('M0 -114C55 -111 27 -49 0 -23 C-28 -49 -52 -109 0 -114Z',rear?rose:bone,ink,4)
        if(!rear)pin(0,-87,9.3,brick,ink,2.8)
      })
      pin(0,0,rear?32:54,rear?ochre:rust,ink,5)
      pin(0,0,rear?22:39,rear?gold:brick,bone,3)
      if(!rear)turn(1,0,()=>pin(0,-24,6,gold,ink,2))
      pin(0,0,11,rear?clay:ink)
    })
    erosion(528,528,19)
  }
  function corner(kind){
    // Cloud points fold toward the tip of each triangular slab.
    for(const s of half)at(320,0,s,()=>{
      P('M11 29Q41 111 142 160 C210 183 180 255 146 220Q121 192 144 185Q123 173 96 210 C61 259 95 306 147 309 C184 312 199 277 181 260 Q170 249 160 268 C176 275 155 294 145 268 Q114 218 175 237 Q216 253 200 290Q236 271 267 306Q236 291 231 313H96 Q-3 232 72 171 Q114 143 87 122Q39 98 11 29Z',kind===3?ochre:clay,ink,3)
      L('M29 96C122 206 68 110 50 252Q57 291 89 309 M133 172Q181 158 180 208 M182 254Q208 259 246 308',4,rust)
      P('M181 202Q218 208 240 268 Q261 286 296 311Q259 302 232 283 Q203 250 170 238Q202 245 181 202Z',jade,ink,3)
      L('M68 174Q110 154 99 122 M201 222L227 271',3,ivory)
      pin(188,304,5.5,rust,ink,2)
    },0,1)
    if(kind===1||kind===2)at(320,192,1,()=>{
      pin(0,0,119,kind===1?brick:ivory,ink,4)
      pin(0,0,110,kind===1?'#ba492d':'#d3bb82',clay,2)
      if(kind===1) {
        P('M-81 -39L-66 -46Q-67 -70 -41 -62Q-28 -59 -26 -34Q-20 -16 -7 -24 Q21 -41 48 -60 L36 -41L85 -63L62 -32L87 -35 Q72 -12 38 -6 Q14 28 -4 30 C-66 43 -57 -14 -48 -28Z',black,ink,2)
        L('M-57 -60 C-69 -94 -26 -93 -29 -73 Q-35 -65 -40 -77 M-42 -58 Q-18 -74 -4 -84 C28 -99 34 -65 11 -65 Q-5 -69 9 -75',4,ink)
        for(let j=0;j<4;j++)at(-34,-6+j*6,1,()=>L('M0 0Q21 19 89 -24',2.1,sand),-.1*j)
        for(const [x,y,a]of [[-38,19,.52],[-17,25,.05],[1,22,-.46]])at(x,y,1,()=>{
          L('M0 0L-3 23L-1 43M-22 55L-1 43L12 51 M-1 43L-7 58',5,ink)
        },a)
        pin(-56,-50,5,bone,ink,1.7);pin(-56,-50,2,ink)
        P('M-83 -39L-65 -45L-57 -36L-72 -32Z',ochre,ink,2)
      }else{
        for(const s of half)at(0,0,s,()=>{
          P('M8 -32C38 -25 36 -72 51 -67L65 -24L79 -18L75 -9L51 -13L42 -37L20 -4Z',jade,ink,3)
          P('M10 17Q56 -26 65 12Q75 48 30 71L36 88L53 89L48 96L20 93L12 68Q13 56 35 34L17 44Z',jade,ink,3)
          L('M37 23L52 10Q63 13 46 42 M60 -46L63 -17 M58 -20L80 -20M57 -18L75 -8 M23 89L40 101',3,ink)
        },0,1)
        P('M-18 -32Q-71 -26 -68 -56Q-51 -70 -29 -64Q7 -86 18 -47 Q19 -22 32 -5 Q47 31 4 54Q-37 49 -30 0Q-36 -20 -18 -32Z',jade,ink,4)
        for(const [x,y,r] of [[-16,-26,6],[10,-19,5],[0,3,9],[13,21,6],[-16,13,5],[-2,37,4]])pin(x,y,r,ochre,ink,2)
        L('M-60 -45Q-53 -40 -30 -49 M-29 -22Q-11 -45 12 -29M-9 -19L-8 28',2,ink)
        pin(-39,-58,7,gold,ink,2);pin(-40,-58,3,ink)
        P('M-57 -46Q-75 -33 -80 -62Q-90 -77 -92 -42Q-102 -27 -78 -5Q-91 -27 -65 -27Z',brick,ink,2)
      }
    })
    else {
      plume(320,253,1.68,0,kind===3?brick:jade)
      for(const s of half)at(320,246,s,()=>{
        L('M0 0Q-15 49 50 45 C93 34 53 -20 34 2Q28 16 44 18 M11 -59Q62 -25 52 -78',4,ink)
      },0,1)
      pin(320,300,10,brick,ink,3)
    }
    erosion(640,320,12)
  }
  function floret(head){
    const a=head?1:-1
    at(100,head?0:148,1,()=>{
      for(const x of [-90,90]){
        at(x,0,.83,()=>{
          P('M0 118Q-8 92 -76 39Q-26 26 0 1Q20 19 84 44Q14 90 0 118Z',clay,ink,3)
          L('M0 87L-51 42L0 19L51 42Z',3,ivory)
        })
      }
      P('M0 147Q-26 90 -95 32Q-39 34 0 4Q40 34 95 32Q16 108 0 147Z',head?ochre:gold,ink,3)
      P('M0 126Q-15 82 -69 46Q-17 43 0 19Q21 42 69 46Q15 82 0 126Z',head?brick:rust,ink,3)
      if(head) {
        L('M0 30V108 M-9 44Q-22 66 -4 92 M9 44Q22 66 4 92 M-19 42Q-27 51 -39 56L-19 73 M19 42Q27 51 39 56L19 73',3.7,bone)
      }else{
        P('M0 107Q-15 83 -48 57Q-28 52 0 34Q28 52 48 57Q12 85 0 107Z',clay,ink,2.8)
        pin(0,65,17,bone,rust,3);pin(0,65,9,gold,ink,2.4)
      }
    },0,a)
    L('M0 5H200M0 143H200',6,ink)
  }
function knuckles(x,y,s,a){
    at(x,y,s,()=>{
      P('M-22 10Q-27 0 -20 -18L-5 -16L-6 -34Q2 -46 9 -28Q23 -26 24 -6Q23 7 15 10L9 22L-17 20Z',rose,ink,2.4)
      L('M-10 -18Q-10 -8 -3 -1 M1 -23Q0 -11 6 -6M11 -22Q10 -12 16 -10 M-25 -12Q-8 -8 -11 4Q-6 0 -5 -2',2.2,rust)
    },a)
  }
  function sentinel(sword){
    // Raised brows, the exposed teeth and sideburns are reported attributes.
    if(!sword) {
      P('M-68 -12Q-99 10 -105 50L-125 93L-67 63L-54 40Z',black,ink,3)
      L('M-62 -15L-77 15',8,brick)
    }
    P('M-53 101Q-52 76 -29 44L-17 13L44 36L51 107L13 147Z',rose,ink,3)
    P('M-54 -33 Q-32 -68 24 -56 Q69 -50 70 5L76 33Q80 57 59 71Q31 86 -4 67L-33 54Q-77 36 -54 -33Z',rose,ink,3.8)
    P('M-32 39C-58 38 -75 18 -66 -12Q-83 -22 -69 -34Q-68 -60 -40 -58Q-16 -89 20 -75Q49 -74 54 -52 Q74 -49 62 -19Q35 -40 27 -25Q8 -36 -7 -17L-3 12L-24 4Q-20 22 -32 39Z',black,ink,3.2)
    for(let i=0;i<6;i++)at(-39+i*14,-35,.8,()=>{
      L('M-25 -14C-8 -22 19 -17 8 -3Q1 5 -6 -2Q-8 -9 -1 -8 M-8 -27Q4 -31 13 -22',2,slate)
    },i*.21-.53)
    P('M-26 1Q-48 -20 -51 3Q-53 35 -30 35Q-19 30 -26 1Z',rose,ink,2.8)
    L('M-39 22Q-40 10 -33 11L-40 1 M-28 49Q-6 77 7 88',3.3,ink)
    P('M-10 1Q13 -21 44 0 Q25 20 -4 8Z',ivory,ink,3.2)
    P('M49 -5Q66 -25 72 -5L73 5Q60 14 49 4Z',ivory,ink,3.1)
    O(24,-2,9,11,black,ink,2);O(64,-2,7,9,black)
    pin(26,-4,2.5,ivory);pin(66,-4,2.5,ivory)
    F('M-23 -22Q2 -32 43 -5L42 -15Q4 -41 -23 -22Z',black)
    F('M47 -11Q66 -33 75 -21Q62 -22 48 -3Z',black)
    P('M44 -8Q50 -11 52 1L62 17Q76 24 60 30L54 27Q44 34 37 31L31 28Q30 23 39 21Z',rose,ink,2.5)
    F('M37 27L43 24L46 28Z',ink)
    P('M16 48Q35 33 60 39L74 54Q64 75 35 62L19 55Z',brick,ink,2.9)
    P('M22 50Q44 39 64 46L68 56L30 56Z',ivory,ink,2.1)
    for(let i=0;i<5;i++)L('M'+(34+i*6)+' 46v10',1.4,ink)
    P('M14 35Q30 29 43 37Q29 37 21 48Q11 62 -2 53Q10 51 14 35Z',ink,black,1)
    P('M-24 6Q-5 20 0 49Q26 72 56 71Q64 84 34 96 L42 83Q23 101 6 90Q17 88 17 82Q-16 82 -29 52Q-24 37 -24 6Z',black,ink,2.1)
    L('M-13 32Q-30 62 13 73M-5 60Q8 82 28 78 M1 29Q27 31 29 20 M-6 14L16 17',2.4,rust)
  }
  function guard(dir){
    const sword=dir===1
    const coat=sword?ochre:jade,lining=sword?brick:rust
    box(15,5,25,862,rust);box(411,5,24,862,rust)
    box(22,815,398,29,brick);box(20,36,399,27,rust)
    at(226,42,dir,()=>{
      for(const k of half)at(0,0,k,()=>{
        P('M28 497Q76 480 110 503Q121 547 99 605Q128 646 115 690L120 732Q145 744 162 715Q186 682 198 728Q195 772 112 774L49 772L53 713Q43 692 48 673 Q2 619 17 570Z',bone,ink,3)
        P('M54 716Q80 732 118 714L126 733Q145 744 162 715Q191 690 198 728Q199 750 174 764Q126 782 48 769Z',black,ink,3.1)
        L('M52 759Q162 770 181 736 M83 723L81 741 M95 719L92 745M111 716L107 744',3,clay)
        L('M31 539Q24 631 82 644M66 620Q43 601 41 561M80 706Q62 689 67 653 M76 575Q102 595 94 631',3.5,rust)
        L('M45 686Q71 706 116 683 M51 703Q100 719 119 694',7,lining)
        for(let i=0;i<3;i++)L('M'+(52+i*17)+' 665l6 35',2,rust)
      },0,1)
      P('M-21 135Q-121 140 -137 222Q-127 264 -85 375Q-97 438 -139 512Q-91 550 -12 527Q49 554 157 501Q107 390 83 356L114 211Q92 154 42 149Z',coat,ink,4)
      P('M-97 148L-63 142Q59 193 92 316Q69 274 62 371L135 515L111 531Q59 442 42 362Q70 261 -99 149Z',lining,ink,3.5)
      L('M-94 167Q44 234 58 312M-84 392Q-77 437 -115 491M-101 460Q-71 443 -48 405 M29 435Q37 477 68 521 M-65 513Q5 521 56 489 M19 375L4 476',3,ink)
      L('M-132 501Q-65 548 0 501Q52 528 144 485 M-92 146Q52 198 90 330',7,bone)
      at(sword?6:8,103,.848,()=>sentinel(sword),sword?-.12:.08)
      P('M-88 347Q-4 364 91 329L98 355Q22 376 -74 375Z',brick,ink,2.8)
      P('M17 354Q-55 374 -37 343Q-31 330 16 346Q54 316 65 334Q62 357 17 354Z',gold,rust,3.2)
      P('M17 350Q-11 407 -9 476L-24 459L-39 479Q-25 388 17 350Q18 415 69 451L40 464Q12 409 17 350Z',brick,ink,2.4)
      if(sword){
        P('M-94 161Q-162 117 -171 228Q-176 291 -159 345Q-145 381 -177 421Q-117 419 -91 387Q-70 356 -94 308L-34 336L-15 274Q-103 256 -90 201',coat,ink,3.7)
        P('M89 168Q159 152 169 208Q177 260 185 365Q155 348 145 318Q149 361 168 402Q86 390 112 292L70 256L95 211',coat,ink,3.7)
        L('M-90 292Q-119 316 -150 285Q-135 343 -161 394Q-106 365 -114 324M120 242Q137 333 181 346M88 197L133 171',4,lining)
        at(12,278,1,()=>{
          P('M-211 -12L22 -12V13H-202Z',black,ink,2.5)
          L('M-199 8L20 8',3,bone)
          for(const x of [-187,-85,-74,-20])box(x,-12,5,24,ochre)
          box(21,-10,95,20,brick);box(16,-20,8,40,ink)
          L('M112 0H117',15,ink)
          pin(130,0,22,ochre,ink,3.2);pin(130,0,15,clay,ink,2.5)
          L('M147 -7Q165 0 147 35C140 71 79 69 68 48Q61 35 69 18',5,carmine)
        },-.431)
        knuckles(-8,293,.994,.921);knuckles(78,245,-1.02,-.781)
        L('M-56 274L-72 323M-62 273L-80 320M97 218L119 255 M105 215L128 254',7,lining)
      }else {
        P('M-89 147Q-159 154 -165 236Q-147 287 -111 362Q-108 391 -137 441Q-72 413 -65 347L-42 269L-61 217',coat,ink,3)
        P('M81 177Q126 159 160 245Q173 397 128 421Q109 443 144 483Q94 470 80 418L62 245',coat,ink,3.1)
        P('M-178 680L93 136L105 142L-161 685Z',clay,ink,3)
        P('M78 150L168 41L160 98L107 163Z',pale,ink,3)
        L('M102 156L161 59',4,bone)
        L('M78 151L107 164M74 159L101 173',6,brick)
        P('M-149 231L-68 293Q-33 223 12 217L36 243Q-34 338 -67 363Q-123 323 -149 231',clay,ink,3.3)
        P('M130 294Q135 380 123 398L-17 439L-31 399L83 349L91 279',clay,ink,3.4)
        knuckles(39,248,1.042,.72);knuckles(-42,424,1.09,-.81)
        L('M-15 235L16 273M-24 243L7 284 M-11 389L6 435 M0 387L14 433',6,black)
      }
    },0,1)
    erosion(450,880,76)
  }
// The figures of the east wall travel towards the couple. Their unequal
  // heights, cuffs and skirts make the order of the procession legible.
  function profile(type=0,n=0){
    const monk=type===2,man=type===5,queen=type===3
    P('M-9 30Q-7 43 -14 47L0 70L14 43Q5 43 11 24Z',rose,ink,1.45)
    if(!monk) {
      P('M-12 14Q-11 -9 6 -4Q31 -1 24 20L25 31Q20 38 12 37L6 23Z',black,ink,2)
      if(man)L('M17 19L28 76L16 61L14 41',6,black)
      else if(n===2){
        P('M12 17Q24 22 26 48L21 62L17 38L9 23Z',black,ink,1.2)
        L('M19 30L24 49',1.5,slate)
      }
    }
    const skin=man?'#dc9769':queen?'#edbc91':'#eeb788'
    P('M-18 20Q-23 2 -6 -4Q8 -12 17 6Q22 14 18 22L11 31Q7 39 -6 40Q-16 39 -16 31L-19 29L-17 26L-23 25Q-19 21 -18 20Z',skin,ink,1.4)
    if(!monk){
      P('M-17 12C-29 5 -24 -4 -16 -5Q-10 -22 2 -15Q18 -18 19 -11 Q35 -10 26 6Q33 21 14 25Q12 11 2 10 Q-10 2 -17 12Z',black,ink,1.8)
      L('M-17 8Q-9 1 7 10 M-12 1Q-6 -8 9 -3 M12 3Q16 14 24 9',1.2,slate)
      if(queen){
        O(6,-10,15,10,black);pin(-11,-8,8.5,black)
        L('M-14 -9Q2 -2 10 -9Q17 -14 23 -10',1.7,slate)
      }
    }
    P('M9 20Q15 14 15 21Q14 32 7 28',skin,rust,1.1)
    L('M13 21L11 25',.85,ink)
    if(type!==7) {
      L('M-16 16Q-8 11 0 15',1.8,black)
      F('M-16 20Q-10 16 -3 18Q-11 22 -16 20Z',ink)
      pin(-11,19.8,1.5,black)
      L('M-17 24L-14 25',1,rust)
      P('M-16 30L-12 29L-7 30Q-12 34 -16 32Z',brick,rust,.72)
      if(!monk&&!man)pin(-3,26,2.9,'rgba(173,56,44,.59)')
      if(man)L('M-14 28Q-10 26 -6 29Q-3 32 2 31 M-12 37Q-5 36 -3 40L-10 45',1.7,ink)
    }
  }
  function pleats(color=ivory){
    P('M-37 196L47 199Q55 239 89 300Q76 302 71 301Q60 305 45 301Q37 305 28 302L14 305L-5 301Q-21 304 -29 301Q-54 304 -62 300Z',color,ink,2)
    for(let j=0;j<23;j++){
      const a=-36+j*3.69,b=-59+j*6.41
      L('M'+a+' 204L'+b+' '+(300+2*Math.sin(j)),j%3===0?2.8:1.25,j%3===0?clay:ink)
    }
  }
  function dots(x,y,w,h,shade=rust,step=13){
    for(let j=0;j<h;j+=step)for(let i=(Math.floor(j/step)%2)*step/2;i<w;i+=step)pin(i+x,j+y,2.35,shade)
  }
  function breeches(n) {
    for(const s of [-1,1]){
      at(s*26,0,1,()=>{
        P('M-14 276Q-18 294 -41 293Q-51 287 -48 298 Q-29 307 17 302L18 276Z',black,ink,2)
        L('M-40 297Q-16 302 18 297',1.8,gold)
      })
    }
    const d='M-44 183Q-77 257 -59 280Q-47 297 -23 286L-7 292L8 286Q36 298 50 284Q75 290 62 260 Q61 218 42 180Z'
    const base=n===5?sand:n===6?'#879588':bone
    P(d,base,ink,2)
    g.save();g.clip(new Path2D(d))
    if(n<7)dots(-62,181,135,116,n===5?rust:ink,n===6?11:13)
    else for(let i=-36;i<64;i+=24)L('M'+i+' 208q-9 38 4 80',1.6,clay)
    g.restore()
    L('M0 211Q-4 276 -14 287 M-44 275Q-54 249 -39 237 M43 283Q18 266 39 235 M-60 273Q-57 281 -40 281',2,rust)
  }
  function hands(x,y,s=1) {
    at(x,y,s,()=>{
      P('M-27 -4L-10 -11L2 -11L21 -6L25 5L6 6L-3 9L-23 5Z','#e5b080',ink,1.9)
      L('M-11 -3Q2 -9 13 -5M-14 1Q-6 0 -1 -2L13 0 M-12 5Q-5 5 0 3L18 5',1.1,rust)
    })
  }
  function jacket(n) {
    const noble=n===3,trim=noble?brick:n%2?black:rust
    const cloth=noble?black:n===5?'#879588':n===4?sand:n===2?pale:ivory
    const d='M-12 41Q-43 57 -37 106L-50 229L57 214L44 123Q56 74 14 40L1 55Z'
    P(d,cloth,ink,2.6)
    if(n>3&&n<7){
      g.save();g.clip(new Path2D(d));dots(-56,49,116,166,n===4?ink:rust,n===6?16:12);g.restore()
    }
    P('M-13 41L-2 59L-12 215L-26 218L-13 75L-21 48Z',trim,ink,2)
    P('M14 41Q-5 67 -2 98L3 220L22 216L11 88L23 47Z',trim,ink,1.8)
    P('M-48 211L56 197L57 216L-50 231Z',trim,ink,2)
    for(let i=0;i<5;i++)L('M'+(-42+i*19)+' '+(219-i*2.7)+'l8 -3 5 6 4 -5',2,noble?gold:bone)
    for(let i=0;i<8;i++){
      L('M'+(8+i*.91)+' '+(68+i*17)+'l7 -4',1.8,noble?bone:sand)
      pin(-14-i*.86,77+i*17,1.45,gold)
    }
    L('M-18 78L-24 178M26 182L14 164M12 54L8 74',1.55,noble?slate:clay)
    const cuff=noble?rust:black
    at(-7,noble?113:128,1,()=>{
      for(const s of half)at(3,0,s,()=>{
        P('M32 -55Q54 -63 62 -3 Q71 62 36 52Q10 42 5 -3Q12 -11 37 -8',cloth,ink,2.1)
        if(n>3&&n<7)dots(36,-24,25,57,n===4?ink:rust,11)
        P('M6 -7Q21 -15 38 -5L54 47L42 53Q28 49 20 34Z',cuff,ink,2)
        P('M8 3L26 3L40 47Q15 45 8 3Z',bone,ink,1.5)
        L('M36 4Q43 15 44 31 M22 -15Q31 -23 47 -18',1.9,noble?clay:rust)
        pin(36,8,2.4,gold);pin(43,24,2.4,gold)
      },0,1)
      hands(4,-2,noble?1.02:.76)
    },0,noble?1.05:.82)
  }
  function censer(){
    P('M-28 4H27L19 -7H-18Z',ochre,ink,1.8)
    P('M-14 -7L-8 -21Q-28 -24 -29 -39H29 Q28 -24 7 -21L12 -7Z',jade,ink,1.9)
    O(0,-38,32,6,ochre,ink,2.5)
    P('M-24 -40L-10 -52L0 -57L22 -40Z',gold,ink,1.4)
    L('M-16 -33L-12 -28M3 -34L9 -29',1.8,ivory)
    for(let i=0;i<3;i++)at(0,0,1,()=>L('M8 -54C-6 -79 -43 -84 -31 -104Q-17 -121 2 -109C35 -89 42 -122 18 -132C-6 -146 -12 -155 15 -171Q52 -196 23 -220',i===0?3:1.7,i===0?ink:jade),.1*i,1-i*.18)
  }
  function incense(){
    pleats();P('M-33 49L32 49L43 192L-42 198Z',pale,ink,2.3)
    P('M-33 45L-18 40L4 81L11 195H-10L-9 85Z',ink,rust,2)
    P('M-40 180L42 173L42 187L-40 196Z',ink,rust,2)
    profile();at(-4,-19,1,censer)
    for(const s of half)at(0,0,s,()=>{
      P('M31 71Q35 123 57 75L43 15L25 13L20 59L8 72L15 119Q31 128 42 106',bone,ink,2)
      P('M24 43L49 41L44 16L25 14Z',black,ink,2)
      P('M29 18L17 -5Q14 -19 26 -20Q26 -9 36 -6L40 14Z',rose,ink,2)
      L('M16 -13L25 3M22 -12L30 6',1.5,rust)
    },0,1)
  }
  function monk(){
    P('M-18 42Q-58 49 -49 104L-61 301Q-43 311 72 302L107 298Q34 246 43 82Q38 59 18 41Z',black,ink,2.8)
    profile(2)
    P('M-1 73Q36 96 70 290Q13 276 -7 254Q-12 282 -61 291L-55 116Z',bone,ink,2.6)
    for(let i=0;i<5;i++)at(-6,130+i*25,1,()=>{
      P('M0 0Q23 55 72 60Q29 61 -4 22Q-22 69 -48 68Q-18 56 0 0Z',i%2?clay:ochre,ink,1.5)
    })
    P('M20 39L41 55Q32 89 20 119L-9 174L-23 133Q11 80 20 39Z',brick,ink,2)
    for(let j=0;j<4;j++)L('M'+(10-j*9)+' '+(67+j*20)+'l19 10',2.6,gold)
    P('M41 65Q61 103 35 118Q16 112 -12 108L-16 89L11 81L38 94',slate,ink,2.5)
    P('M-21 83Q-5 92 -5 108Q-35 127 -40 152Q-57 119 -49 97Z',rust,ink,2.4)
    P('M-35 86L-38 64Q-37 45 -26 56L-19 74L-20 92L-35 94Z',rose,ink,1.9)
    L('M-27 61L-26 81 M-32 58L-31 82',1.2,rust)
    P('M-10 98L-25 117Q-38 118 -32 109L-22 94Z',rose,ink,1.5)
  }
  function maiden(n) {
    if(n>=4)breeches(n);else pleats(n===2?sand:bone)
    profile(n===3?3:0,n===2||n===4||n===6?2:0);jacket(n)
  }
  function offering(){
    frame(1200,1060)
    L('M81 645Q510 648 1116 640',1.9,rust)
    const group=[[134,.447],[246,.693],[356,.49],[491,.823],[694,.607],[795,.566],[884,.54],[1010,.47],[1084,.454]]
    group.forEach(([x,s],i)=>at(x,645-s*302,s,()=>i===0?incense():i===1?monk():maiden(i)))
    erosion(1200,1060,92)
  }
function porter(){
    box(12,0,55,960,rust)
    box(260,0,41,960,brick)
    box(15,877,277,46,rust)
    at(172,265,-1.84,()=>{
      for(const m of half)at(0,0,m,()=>{
        P('M6 247L29 302Q33 303 58 298Q90 299 64 310H19L9 286Z',black,ink,1.6)
        P('M1 165L39 168Q75 222 48 272L60 298L15 294Q-5 268 5 214Z',brick,ink,2)
        for(let y=196;y<278;y+=17)for(let x=17+(y%2)*6;x<48;x+=18)pin(x,y,4,ink)
        L('M14 278L50 276 M17 285L53 286 M2 212Q18 248 13 257',2.5,clay)
      },0,1)
      P('M-15 46Q-33 56 -41 89L-50 190L56 181L39 71L13 47Z',gold,ink,2)
      P('M-13 42L9 81L23 49L36 54Q17 75 13 96L28 185L13 184Q5 97 -23 47Z',rust,ink,2)
      L('M-48 175L55 164M-34 126L44 118',7,rust)
      profile(5)
      P('M-18 6L-22 -26Q-9 -44 10 -39Q32 -40 24 -3L31 7L30 16Z',black,ink,2)
      L('M-16 7Q0 57 14 12M4 29L13 105 M18 26L28 86',1.9,ink)
      L('M-12 -18L-10 -1 M12 -30L17 -11',1.5,slate)
      P('M-30 62Q-54 44 -64 89L-55 138Q-50 150 -19 120L-14 96L-30 82',ochre,ink,2)
      P('M33 63Q68 61 61 121Q41 144 -28 130L-27 89Q15 74 32 88',gold,ink,2)
      P('M-17 91L-23 133L-42 131L-37 88Z',rust,ink,2)
      L('M-18 98L27 88M-11 104L28 98 M-10 125L30 136Q62 123 42 116',2,ochre)
      hands(-42,109,.68)
    },0,1.84)
    erosion(320,960,37)
  }
  function azure(){
    frame(1000,950)
    // The missing middle of the front east wall cuts off the Azure Dragon.
    opacity(.88,()=>{
      P('M278 288Q530 366 667 421C835 433 811 285 740 309Q722 313 702 290Q654 273 663 246L767 226Q849 222 856 341Q860 429 794 462C609 514 459 415 295 383Z',pale,ink,4)
      L('M294 379Q603 465 706 437Q838 426 823 323 Q809 283 759 287',4,ink)
      for(let i=0;i<14;i++)at(443+i*24,400+44*Math.sin(i*.2),.7,()=>{
        P('M0 43L-15 10L0 -6L23 9L35 32L30 43Z',i%2?jade:pale,ink,3)
        L('M-2 9L20 30 M2 28L21 40',3,ink)
      },.02*(i-7))
      for(let i=0;i<6;i++)at(632+i*28,398-4*i,.64,()=>{
        P('M3 4Q0 -99 -78 -108Q-16 -145 -13 -110L-24 -126Q17 -124 13 -56L29 -95Q33 -44 3 4Z',i%2?pale:jade,ink,4)
      },-.19+i*.18)
      at(723,245,-.75,()=>{
        P('M78 18Q87 134 205 152C160 146 122 117 114 175 Q105 147 76 148Q66 106 11 70Z',jade,ink,4)
        snout()
        L('M-39 -68C-118 -58 -179 -170 -266 -103 Q-314 -76 -265 -86',5,ink)
      },-.26,.74)
      at(768,419,1,()=>talon(0,0,.96,.26))
      L('M845 413C940 256 837 440 946 357 M820 428C971 376 938 467 859 425 M808 453Q892 529 860 598Q815 645 853 702 M439 420Q550 517 463 573',4,ink)
      at(932,440,.64,()=>plume(0,0,1,-.82,jade))
      L('M521 382Q659 331 721 404M844 448Q946 541 863 570',3,clay)
    })
    missing('M48 146L71 139L126 133L163 84L291 73L336 34L402 62L445 39L462 66L535 81L560 113L594 166L570 206L594 252L554 316L515 376L448 448L396 465L345 497L230 524L121 503L73 473L46 393L23 291L30 247Z',22,42,551,455)
    erosion(1000,950,162)
  }
  function tiger(){
    frame(1000,950)
    // Very little of the White Tiger remains. Preserve interrupted strokes.
    opacity(.68,()=>{
      P('M236 568Q232 444 453 465L555 413L764 459L810 561L868 598Q813 633 745 587Q635 618 521 552Q456 582 382 549Q286 502 236 568Z',bone,ink,3)
      L('M235 505Q90 428 181 322Q257 298 219 402Q264 408 287 395 M285 502C186 441 103 406 168 300 M205 337Q164 374 210 410',4,ink)
      for(let i=0;i<14;i++)at(290+i*31,474,1,()=>{
        F('M0 0L22 15L-5 75L11 28Z',i%2?jade:ink)
      },i*.058-.48)
      P('M286 530Q409 566 304 643L265 701L203 704L232 681L263 679Q326 606 252 579Z',bone,ink,3)
      P('M671 570L776 571L625 676L569 676L567 654L619 642Z',bone,ink,3)
      L('M232 680L222 691 M254 683L243 693M601 651L597 666 M619 651L615 668',4,ink)
      L('M194 411Q217 459 276 455 M197 444Q205 474 266 474 M280 623L321 606 M689 624L672 599 M715 598L695 585',9,ink)
      at(818,557,1,()=>{
        P('M-79 -33Q-150 -92 -75 -101Q-49 -69 -22 -91Q67 -109 68 -39L90 -7L66 12Q78 35 90 30Q76 69 23 40L-80 20Z',bone,ink,3)
        P('M0 -35Q32 -62 54 -22L38 -17Z',jade,ink,3)
        pin(33,-31,6,ink)
        F('M57 -15L94 -15L85 1L65 4Z',black)
        L('M19 17L106 8M27 23L122 36 M27 27L99 52',3,ink)
        L('M-21 -81L-9 -43M-50 -72L-33 -34 M-70 -36L-33 -27',6,ink)
      },-.11)
    })
    missing('M236 140L319 103L383 130L464 103L521 143L597 128L635 104L737 142L776 129L827 183L849 196L884 291L930 323L932 410L902 477L872 517L806 544L751 524L695 542L689 523L633 519L585 495L502 521L456 490L331 535L278 516L226 502L187 437L195 368L158 323L167 221Z',163,132,750,391)
    erosion(1000,950,176)
  }
// Vignettes from the entrance passage. The mounted archer faces against
  // the direction of the cart, as in the recorded pieces.
  function cart(second=false){
    P('M40 44L155 10L287 59L275 71L156 29L34 66Z',second?black:slate,ink,3)
    L('M49 53L158 19L285 64',3.7,ink)
    L('M60 63L94 154L223 154L269 70M79 60L110 124L194 149L230 54',3,rust)
    for(let i=0;i<9;i++){
      const x=77+18*i,y=58-18*Math.sin(i*.39)
      L('M'+x+' '+y+'v13',1.8,ink)
      pin(x,y+16,4,bone,rust,1.8)
    }
    P('M102 104Q116 81 182 80L221 88L217 108Z',ochre,rust,3)
    P('M106 105L219 99L210 158L92 165Z',second?sand:bone,ink,3)
    for(let i=0;i<6;i++)L('M'+(105+i*19)+' 104l-5 53',3,rust)
    L('M96 118L216 111 M94 126L214 119',2,second?black:rust)
    for(let i=0;i<5;i++)pin(109+i*18,121-i*1.1,2.1,gold)
    box(89,153,128,11,rust)
    P('M193 160L303 167L306 174L194 170Z',ochre,ink,2.4)
    P('M75 135L80 82Q90 74 104 86V135Z',rose,ink,2)
    P('M76 77Q81 51 95 76L103 87H76Z',slate,ink,2)
    P('M75 114L99 119L106 173H69Z',clay,rust,2.1)
    pin(146,162,49,black,ink,2)
    pin(146,162,39,sand,ink,2)
    for(let i=0;i<16;i++)at(146,162,1,()=>L('M0 0L39 0',4,black),i*pi/8)
    pin(146,162,11,ochre,ink,3);pin(146,162,4,black)
    at(240,157,.89,()=>{
      for(const [x,y,a] of [[24,-2,.34],[36,12,-.22],[159,2,second?.18:.48],[167,-4,second?-.83:-.51]])at(x,y,1,()=>{
        P('M-7 0L13 6L4 44L8 80L19 87H-2L-9 48Z',ivory,ink,2.1)
        F('M-4 77H9L20 87H-3Z',black)
      },a)
      P('M22 2Q-9 -52 25 -52L69 -42L145 -51L181 -86Q196 -91 213 -67L239 -55L226 -39L204 -40Q189 -19 190 6Q172 37 145 21L88 17L42 25Q23 29 22 2Z',bone,ink,2.8)
      P('M172 -77Q157 -67 164 -99L184 -85L202 -101L199 -79L191 -75Z',clay,ink,2.5)
      L('M188 -86Q174 -104 191 -126 M203 -73Q228 -78 225 -119 M211 -73L219 -39L199 -43L171 -60 M38 -39Q16 -49 5 -1Q-9 33 -16 34',3.2,ink)
      L('M20 -57L19 -3L30 14M150 -48L152 -9L166 4',5,brick)
      pin(206,-67,3.7,black)
      O(228,-52,7,5,black)
      L('M48 -34Q87 -28 133 -40M165 -39L175 -11',2.1,rust)
    })
    L('M202 157L382 143L392 130',4,black)
    box(368,116,18,34,rust)
    at(54,100,-.35,()=>maiden(2),0,.35)
  }
  function runningHorse(tint,armor) {
    for(const [x,y,s,a] of [[95,211,1,.3],[112,228,1,-.19],[265,219,-1,.82],[241,233,-1,-.2]])at(x,y,s,()=>{
      P('M-13 -8L17 -2Q9 27 -20 42L-82 66L-92 77L-107 72L-93 60L-32 27L-21 5Z',tint,ink,2.9)
      F('M-96 57L-84 69L-93 81L-112 75Z',black)
      L('M-93 64L-28 34L-16 27',1.8,rust)
    },a,1)
    P('M247 187Q262 141 314 158L383 181Q301 198 276 177L273 190Z',black,ink,3.2)
    L('M279 162Q310 174 352 179M274 153Q316 148 364 164M298 178Q329 190 373 183',2.8,clay)
    L('M287 176Q345 196 374 204M310 165Q349 155 389 178M302 167Q351 175 402 173 M290 164Q329 194 404 188',2.4,black)
    P('M45 144L46 128L60 119L83 119Q99 116 111 131 Q136 169 177 165 Q233 133 266 157Q295 176 282 206Q276 231 242 233 L196 233Q138 260 99 231Q73 211 75 181L55 163Q46 173 25 167L18 157Z',tint,ink,3)
    P('M48 131L27 102L57 120L70 101L74 126Z',tint,ink,2.3)
    L('M80 128Q103 140 110 167Q115 187 145 190 M42 146L46 165L89 154 M71 116Q80 138 65 158L97 186L102 224M115 170Q186 207 259 167',5,black)
    O(55,142,5,4,ink);pin(29,158,3.3,black)
    P('M77 119Q112 101 127 137Q134 161 180 154L191 176Q133 179 111 141Z',black,ink,3)
    for(const [x,y] of [[57,128],[74,157],[101,173],[107,205],[202,183],[232,178],[254,172]]){
      pin(x,y,5,pale,black,2.3);pin(x,y,1.5,ivory)
      L('M'+x+' '+(y+5)+'v13',2.8,brick)
    }
    if(armor){
      P('M77 147Q150 176 268 164L313 229L106 250L90 224Z',pale,ink,3)
      for(let i=0;i<4;i++)for(let j=0;j<10;j++){
        const x=108+j*16,y=174+i*14-x*.033
        P('M'+x+' '+y+'l14 -1 1 12 -7 4 -8 -3Z',pale,jade,1.4)
      }
    }else {
      L('M216 167Q213 223 266 214 M193 182Q216 226 260 220 M276 199Q262 219 245 208 M181 193Q207 215 195 223',1.8,rust)
      L('M234 171Q258 186 284 176',4,black)
    }
    P('M118 172L216 161L215 254L117 260Z',black,ink,2.8)
    P('M131 177L203 168L201 237L131 243Z',armor?brick:sand,ink,2.6)
    P('M109 164L125 148Q146 163 198 147L212 174L114 185Z',rust,ink,2)
    L('M164 178V230Q150 233 152 246Q176 266 184 245Q185 235 170 229Z',4,bone)
  }
  function rider(armored=false,escort=false){
    runningHorse(armored?clay:escort?sand:bone,armored)
    L('M43 151Q115 204 135 137M42 154Q96 245 162 135',2.8,ink)
    P('M153 141Q139 169 171 189L162 222Q164 234 179 232Q201 209 193 185L199 134Z',ivory,ink,3)
    P('M161 221L178 223L181 243L151 243L143 234L160 233Z',ink,slate,2)
    if(!armored&&!escort){
      P('M191 142L220 84L235 91L219 160Z',ochre,ink,2.1)
      for(let i=0;i<5;i++){
        const x=205+i*5,y=94+i
        L('M'+x+' '+y+'l10 -44',2,ink)
        L('M'+(x+8)+' '+(y-33)+'l3 -10',3.6,bone)
      }
    }
    const tint=armored?slate:escort?pale:ivory
    P('M147 62Q177 50 198 91L213 140L151 145L122 171L127 148L142 132L134 85Z',tint,ink,2.8)
    P('M148 59L134 71L165 115L182 141L192 133Z',black,black,2)
    if(armored){
      for(let j=0;j<3;j++)for(let i=0;i<4;i++)P('M'+(143+i*12+j*4)+' '+(81+j*13)+'h11l2 12h-10Z',jade,ink,1.45)
    }
    at(149,38,.86,()=>profile(5))
    if(armored){
      P('M126 46L124 26L142 12L158 18L177 37L171 85H156L153 47Z',brick,ink,2.9)
      L('M128 39L169 36M144 16L143 35M155 22L159 37',3.3,gold)
      L('M99 84L218 168',3.4,ink)
      P('M112 88L72 56L93 84Z',black,ink,2)
      P('M134 18Q102 -6 95 12Q110 14 132 33Z',ink,rust,2)
    }else if(escort){
      P('M123 26L133 -3L158 -25L171 28L156 31Z',black,ink,2.9)
      L('M99 84L230 164 M166 27L177 46',3.1,ink)
    }else{
      P('M125 32Q120 14 150 15Q174 11 174 34Z',black,ink,2.8)
      L('M141 15L162 -27M156 17L175 -21',2.8,ink)
      P('M149 1L175 -48Q177 -31 149 1Z',slate,ink,2.1)
      P('M163 7L191 -41L186 -20Z',jade,ink,2.1)
    }
    P('M146 72Q128 72 130 95L105 78L100 98Q142 143 157 109',tint,ink,2)
    P('M179 73Q201 72 193 118L150 129L146 113L178 101',tint,ink,2.7)
    L('M98 98L113 78 M143 111L151 131M137 131L189 128',6,black)
    knuckles(98,83,.36,-.72);knuckles(139,119,.41,1.13)
    if(!armored)L('M98 86L78 61M81 65L74 49L92 63',2.7,ochre)
  }
  function drummer(){
    breeches(6)
    profile(5)
    P('M-16 48Q-43 56 -45 109L-53 196L53 191L47 119Q42 60 16 48Z',bone,ink,2)
    P('M-13 46L22 108L31 183L16 186Q20 118 -21 59Z',rust,ink,2.1)
    L('M-52 179L52 174M-15 48L-48 146',6,black)
    P('M-56 114L4 103Q29 130 1 162L-59 158Z',brick,ink,3)
    O(-56,136,15,24,bone,ink,3)
    for(let i=0;i<3;i++)L('M'+(-47+i*16)+' 117l8 36 8 -39',2,bone)
    L('M-66 125L-40 74M-49 104L39 136',3,ink)
    P('M35 73Q60 75 64 100Q74 142 13 137L9 112Q27 111 35 111',bone,ink,2)
    knuckles(8,124,.56,-.53)
    P('M-21 7L-19 -26L17 -40L18 10Z',black,ink,3)
    L('M-10 -18L12 -21',2,ivory)
  }
  function march(east){
    if(east>0){
      at(69,146,.838,cart);at(726,157,.768,()=>cart(true))
      at(421,355,-.758,()=>rider(true),0,.758)
      at(528,341,.832,()=>rider(false),.026)
      opacity(.67,()=>at(956,355,.696,()=>rider(false,true)))
      for(let i=0;i<3;i++)at(125+145*i,657-i*8,-.826,()=>maiden(i===2?1:2),0,.81+i*.023)
      at(570,644,.83,drummer)
      at(729,681,.72,()=>maiden(5));at(878,709,.627,()=>maiden(4))
      opacity(.63,()=>at(1045,682,.72,drummer))
      opacity(.46,()=>at(1180,665,.732,()=>maiden(7)))
      missing('M0 0H396L356 63L241 56L155 91L42 75L58 301L28 381L0 371Z',0,0,350,116)
      missing('M1267 281L1350 241V878L1228 837L1206 788L1147 725L1211 645L1236 511L1218 443L1249 404Z',1172,285,172,489)
    }else{
      opacity(.74,()=>{
        at(840,165,-.93,cart,0,.93)
        at(124,390,.781,()=>rider(false))
        at(976,287,.795,()=>rider(false))
        for(let i=0;i<5;i++)at(665+128*i,591+i*6,.75-i*.011,()=>maiden(i===2?1:2))
      })
      missing('M0 0H463L496 109L377 230L424 331L276 403L93 362L0 398Z',0,0,400,410)
      missing('M45 762L162 724L312 636L404 709L622 825L782 895L1141 973L1006 1000H38Z',61,813,940,191)
    }
    for(let i=0;i<35;i++)rad(1328*rnd(),1000*rnd(),34+rnd()*87,32+rnd()*51,'rgba(226,188,133,.31)')
    erosion(1350,1000,162)
  }
// Continuous cloud scroll and honeysuckle friezes, drawn as repeating units.
  function wave(heavy) {
    const path='M-4 82 C76 5 155 5 244 90 S402 177 484 82'
    const paleLine=heavy?jade:clay
    F('M0 0H480V180H0Z',heavy?sand:'#dfb783')
    for(const x of [0,480]){
      at(x,x?180:0,1,()=>{
        P('M-1 87C50 147 127 143 182 99C216 76 225 86 244 91 C211 79 197 53 179 51 C102 27 127 100 91 76 Q32 63 -1 87Z',heavy?clay:'#d9a671',ink,2)
        if(heavy){
          P('M0 92Q53 45 137 56 C153 56 167 64 153 75 C142 83 133 71 128 76 Q97 108 60 84 Q32 76 0 92Z',jade,ink,3)
          L('M70 58Q145 55 118 100 C95 137 53 87 82 84 Q95 83 89 94 M157 64 C179 91 151 108 136 111 Q184 101 173 74 M36 106Q61 117 82 106',5)
          L('M-2 103Q59 145 144 122Q166 118 184 100',4,bone)
        }else {
          L('M18 88C89 93 104 163 165 143C205 131 209 90 169 93 C149 95 151 120 175 116',4)
          for(let i=0;i<5;i++)pin(14+i*11,121+i*6,5-.5*i,rust)
        }
      },x?pi:0)
    }
    L(path,heavy?23:12,ink);L(path,heavy?12:5,paleLine)
    L('M0 4H480 M0 176H480',7,rust)
    for(let i=0;i<9;i++){
      const y=106+41*Math.sin(i*.41)
      pin(250+i*13,y,4.24-i*.245,brick)
    }
  }
  function lozenge(){
    P('M0 100L130 0 260 100 130 200Z',clay,ink,4)
    P('M22 100L130 16 238 100 130 184Z',bone,rust,2.5)
    O(130,100,46,58,ochre,ink,4);O(130,102,33,46,brick,ink,2.5)
    O(130,101,18,35,gold,rust,4)
    for(const x of [0,260]){
      for(const b of [0,200])at(x,b,x?-1:1,()=>{
        for(let i=0;i<7;i++)L('M'+i*11+' 13v'+(70-i*10),3.4,ink)
      },0,b?-1:1)
    }
    box(0,0,260,8,ink);box(0,192,260,8,ink)
  }
  function plump(x=0,y=0,s=1,a=0){
    at(x,y,s,()=>{
      P('M0 0C-32 -8 -46 -40 -19 -71 Q-5 -84 0 -99 Q9 -80 20 -72 C49 -40 27 -7 0 0Z',brick,ink,2.8)
      P('M0 -9Q-22 -25 -13 -54Q-5 -69 0 -83Q29 -49 0 -9Z',ochre,ink,2)
      L('M0 -16Q1 -42 0 -67 M-6 -16Q-24 -33 -23 -52 M6 -16Q25 -35 22 -54',2.3,ink)
      pin(0,-31,7.1,ivory,ink,2)
      P('M-36 -28Q-14 -23 0 -12Q22 -29 36 -28Q22 6 0 6Q-23 5 -36 -28Z',jade,ink,3)
    },a)
  }
  function buds(){
    P('M124 200L147 171 132 128 149 109H175L189 128 177 171 198 200Z',clay,ink,3)
    L('M124 200H198 M137 145H184 M140 151H182',4,rust)
    L('M160 179Q166 112 160 24',5,jade)
    plump(160,104,.93)
    for(const s of half)at(160,147,s,()=>{
      L('M0 0C25 -71 91 -28 116 -64S99 -101 97 -91',4,ink)
      L('M14 -20Q36 -71 68 -68',3,ink)
      plump(67,-68,.72,-.17)
      P('M7 4Q57 -43 92 -36Q141 -22 128 -3Q118 9 114 -9C129 -13 76 -22 63 1Q67 -23 7 4Z',jade,ink,2)
      L('M21 -6Q93 -49 103 -20 M25 -46Q-11 -112 4 -125',2,ink)
      pin(38,-58,4,brick)
    },0,1)
  }
  function vapor(){
    for(const s of half)at(s>0?0:360,s>0?0:188,s,()=>{
      P('M-3 91Q74 32 103 41C161 43 133 68 156 63C181 58 149 24 199 23C229 24 222 44 217 47C211 51 197 45 208 41 C178 36 194 65 176 82Q130 112 92 72Q43 60 -3 110Z',clay,ink,2.6)
      L('M0 81Q66 23 102 32 M45 93C122 61 128 143 209 81',4,rust)
      L('M105 15C134 -7 154 51 166 17 M78 65Q114 59 136 85',3,ink)
    })
  }
  function stars(j) {
    for(let i=0;i<4;i++)at(270*i,10,.74,vapor,0,.62)
    const groups=j===2?
      [[[73,55]],[[206,40],[342,61],[221,103]],[[625,53],[740,90],[851,57]],[[908,58],[974,32],[1034,89]]]:
      [[[601,46],[782,31],[937,40],[996,74],[843,101],[707,98],[577,84],[601,46]]]
    for(const q of groups){
      if(q.length>1)L('M'+q.join('L'),3.2,ink)
      for(const [x,y] of q){
        pin(x,y,19.5,ivory,ink,2.1)
        if(j===3)L('M'+(x-10)+' '+(y+10)+'q10 -8 9 -22 q1 13 11 21',3.5,rust)
        else pin(x,y,8,brick,ink,1.2)
      }
    }
    L('M0 2H1080 M0 132H1080',5,rust)
    erosion(1080,130,9)
  }
  function plume(x,y,s,a=0,fill=rust) {
    at(x,y,s,()=>{
      P('M0 0C-7 -7 -34 -12 -43 -39Q-49 -57 -40 -65 Q-32 -36 -16 -36Q-26 -66 -7 -75Q-3 -97 13 -98Q8 -87 14 -69Q22 -57 16 -43Q41 -60 39 -70Q61 -24 0 0Z',fill,ink,2.6)
      L('M0 -2Q-11 -35 4 -73 M0 -4Q-18 -19 -29 -43 M0 -5Q24 -13 31 -43',2.8,gold)
    },a)
  }
  function bird(){
    P('M-68 19 C-42 -19 -35 4 -38 -22 C-44 -46 -67 -13 -71 -32Q-67 -73 -30 -64 C-9 -53 -30 -18 -8 -15 Q19 -27 62 4L102 38 Q70 21 31 32C-21 56 -15 9 -39 -2Z',brick,ink,3)
    P('M-69 -52L-103 -35L-68 -42Z',gold,ink,2)
    pin(-55,-50,5.6,bone,ink,2);pin(-54,-50,2.1,ink)
    L('M-57 -63C-37 -77 -25 -73 -12 -62S13 -69 0 -71 M-49 -61Q-25 -66 -22 -50',2.1,ink)
    for(let i=0;i<4;i++) {
      const color=[jade,brick,ochre,jade][i]
      at(51+i*6,19-i*4,.83,()=>{
        P('M0 5C35 -59 94 41 146 -13Q133 23 106 26 Q55 21 0 5Z',color,ink,2.7)
        L('M3 2Q26 -15 75 2Q116 15 134 3',3,bone)
      },(i-1.5)*.28)
    }
    for(let i=0;i<4;i++)at(-3,19,1,()=>{
      P('M0 0Q-1 -76 79 -94 Q38 -69 26 -18 Q22 -2 0 0Z',i%2?brick:jade,ink,2.7)
      L('M8 -7Q21 -61 59 -82',2.6,bone)
    },.24*i-.45)
    P('M-15 3Q-8 -26 18 -30Q35 -33 33 0Q6 24 -15 3Z',gold,ink,2.5)
    for(let i=0;i<3;i++)O(0+i*8,-6,4.5,7.7,rust,ink,1.8)
    L('M-14 31L-38 59L-65 55M-37 59L-60 68 M10 35L39 62L65 61M39 62L51 74',3.4,ink)
  }
  function skyBird(){
    at(0,0,.77,vapor,0,1);at(480,0,.71,vapor,0,1)
    at(305,117,1.01,bird)
    plump(154,157,1)
    plump(606,165,1)
    L('M0 3H720 M0 181H720',6,rust)
  }
  function corridor(){
    for(let j=0;j<2;j++)for(let i=0;i<2;i++)at(i*500,250*j,1.4,vapor,0,1.27)
    erosion(1000,500)
  }
  function link(){
    for(let j=0;j<2;j++) for(let i=0;i<2;i++)at(445*i,205*j,.92,()=>wave(0),0,1.12)
    erosion(890,410)
  }
function ashlar(exposed){
    const courses=exposed?2:4,dy=240/courses
    const seam=exposed?'rgba(67,53,43,.5)':'rgba(64,47,37,.78)'
    for(let j=0;j<courses;j++){
      const y=j*dy
      let x=-100*rnd()
      while(x<480){
        const w=exposed?102+rnd()*169:77+rnd()*98
        const t=rnd()*9-4,b=rnd()*7-3
        const poly=[
          [x+t+5,y+2],[x+w*.39,y+1+rnd()*3],[x+w-4,y+b+2],
          [x+w+1,y+8],[x+w-3,y+dy*.64],[x+w-5,y+dy-5],
          [x+w-12,y+dy-b],[x+8,y+dy-t],[x+3,y+dy-6],[x,y+dy*.72],[x+t,y+7]
        ]
        const color=rnd()>.56?'rgba(211,193,162,.13)':'rgba(46,43,42,.08)'
        P('M'+poly.join('L')+'Z',color,seam,exposed?1.7:2)
        L('M'+poly.slice(0,4).join('L'),1.3,'rgba(229,205,158,.46)')
        L('M'+poly.slice(5,9).join('L'),2.7,'rgba(63,50,44,.36)')
        if(rnd()>.36)at(x+w*.53,y,1,()=>{
          L('M0 2L-6 12L-3 19L-10 28L-8 36M-6 13L-12 16L-15 25',1.4,seam)
          L('M-7 2L-8 8 M1 8L-1 12',1.9,'rgba(236,210,168,.48)')
        })
        for(let i=0;i<21;i++){
          const u=x+w*rnd(),v=y+rnd()*dy
          O(u,v,1+rnd()*7,.7+rnd()*1.81,i%2?'rgba(52,46,38,.22)':'rgba(217,206,183,.23)')
        }
        x+=w
      }
    }
  }
  function threshold(){
    for(const x of [96,416]) {
      rad(x,85,125,79,'rgba(47,25,14,.91)')
      rad(x,84,105,91,'rgba(54,29,24,.67)')
    }
    L('M246 0L257 48L261 113L256 179',2,'rgba(46,30,24,.52)')
    L('M248 0L259 48L263 113L258 179',1.2,'rgba(228,217,177,.71)')
    erosion(512,170,14)
  }
function coping(){
    // Thin reveals make the horizontal edges of the cut distinguishable when
    // a room is only a few dozen pixels across.
    let x=-12
    for(let i=0;i<6;i++){
      const z=x+73+rnd()*61
      const c=['#a89881','#b9a287','#ab9682','#b29e87','#ad967a','#b8a185'][i]
      P('M'+x+' 0L'+(z-7)+' 0L'+z+' 6L'+(z-3)+' 31L'+(z-1)+' 73L'+(z-5)+' 79H'+x+'Z',c,'#6e5a41',1.8)
      L('M'+(z-7)+' 4L'+(z-4)+' 25L'+(z-7)+' 45L'+(z-4)+' 66',1.3,'#d0b997')
      x=z+1.5
    }
    for(let j=0;j<145;j++){
      const x=510*rnd(),y=80*rnd()
      O(x,y,6*rnd()+.8,2*rnd()+.3,j%3?'rgba(79,59,45,.17)':'rgba(242,225,193,.33)')
    }
    L('M0 3H512',2.9,'#cfb598')
    L('M0 78H512',3,'#75624a')
    L('M189 4L211 19L219 17L242 38 M207 18L211 36L208 51 M407 73L389 54L398 27L389 6',.93,'#6b5a49')
  }
// Split any faces crossing the survey axis. A section removes all the western
  // halves together, including the soffits. Each half shares the same atlas.
  const root=new T.Group(),bins={}
  let part='Wall'
  function face(points,id='stone',shade=1,st=null){
    const [u,v,a,b]=tiles[id]
    const p=points.map((q,i)=>{
      let [x,y,z]=q
      if(z<-.41)z+=Math.min(1,(-z-.41)/2.975)*.035*x/1.385
      return [x,y,z,...(st?st[i]:[+(i===1||i===2),+(i>1)]),Array.isArray(shade)?shade[i]:shade]
    })
    for(const sign of [1,-1]){
      const pts=[]
      for(let i=0;i<p.length;i++){
        const A=p[(i+p.length-1)%p.length],B=p[i]
        if(A[0]*B[0]<0){
          const t=A[0]/(A[0]-B[0])
          pts.push(A.map((q,j)=>q+(B[j]-q)*t))
        }
        if(B[0]*sign>=0)pts.push(B)
      }
      if(pts.length<3||sign<0&&pts.every(q=>!q[0]))continue
      const name=(sign>0?'east':'west')+part
      const s=bins[name]??={pos:[],uv:[],color:[]}
      for(let i=2;i<pts.length;i++){
        for(const [x,y,z,r,t,k] of [pts[0],pts[i-1],pts[i]]){
          s.pos.push(x,y,z);s.uv.push((u+a*r)/W,1-(v+b*t)/H)
          s.color.push(k,k*.966,k*.92)
        }
      }
    }
  }
  function line(a,b,t){return a.map((x,i)=>x+t*(b[i]-x))}
  function repeat(a,b,c,d,id,n,light=1){
    for(let j=0;j<n;j++){
      const r=j/n,s=(j+1)/n
      face([line(a,b,r),line(a,b,s),line(d,c,s),line(d,c,r)],id,light)
    }
  }
  function sheet(x1,x2,z1,z2,y,id,k){
    face([[x1,y,z1],[x2,y,z1],[x2,y,z2],[x1,y,z2]],id,k)
  }
  function plain(x1,x2,y1,y2,z,k,id='stone',uv){
    face([[x1,y2,z],[x2,y2,z],[x2,y1,z],[x1,y1,z]],id,k,uv)
  }
  function along(z1,z2,y1,y2,x,k,id='stone',uv){
    face([[x,y2,z1],[x,y2,z2],[x,y1,z2],[x,y1,z1]],id,k,uv)
  }
  const half=[-1,1]
  function band(id,W,out,z,Z,y) {
    part='Wall'
    sheet(-W,W,z,Z,0,id,.72)
    sheet(-out,out,z,Z,-.16,'stone',.37)
    along(z,Z,-.16,0,0,.59)
    for(const s of half) {
      along(z,Z,-.16,0,out*s,.48)
      const h=y-.018,b=out*s,u=(out-.017)*s
      along(z,Z,0,h,b,.72,'cut')
      face([[u,y,z],[u,y,Z],[b,h,Z],[b,h,z]],'stone',1.18)
      face([[s*W,y,z],[s*W,y,Z],[u,y,Z],[u,y,z]],'coping',1.05)
      for(const end of [z,Z])plain(s*W,s*out,0,y,end,.73)
    }
  }
  function chamber(rear) {
    const w=rear?1.385:1.16,t=w-(rear?.056:.041)
    const z=rear?-3.385:.41,Z=rear?-.41:2.68
    const y=rear?2.59:2.17,out=rear?1.82:1.578
    const nz=z+(rear?.058:0),sz=Z-(rear?0:.029)
    band('floor',w,out,z,Z,y)
    for(const s of half) {
      const v=s>0
      const id=rear?v?'east':'west':v?'azure':'tiger'
      face([[s*t,y,v?nz:sz],[s*t,y,v?sz:nz],[s*w,0,v?Z:z],[s*w,0,v?z:Z]],id,[.93,1.01,.72,.65])
      face([[s*t,y,nz],[s*t,y,sz],[s*w,y,Z],[s*w,y,z]],'stone',.96)
    }
    if(rear){
      face([[-t,y,nz],[t,y,nz],[w,0,z],[-w,0,z]],'north',[1.04,.96,.65,.71])
      face([[-t,y,nz],[t,y,nz],[w,y,z],[-w,y,z]],'stone',1.01)
      const q=z-.44
      sheet(-out,out,q,z,y,'coping',1.05)
      sheet(-out,out,q,z,-.16,'stone',.35)
      along(q,z,-.16,y,0,.97,'cut')
      plain(-out,out,-.16,y,q,.83,'cut')
      for(const s of half)along(q,z,-.16,y,s*out,.76)
    }
    // The two south-wall returns are distinct from the tall deities in the passage.
    for(const south of rear?[true]:[true,false]){
      const key=rear?'south':south?'porter':'front'
      const gap=!rear&&south?.53:.885,clear=gap>.6?2.125:1.84
      const d=south?Z:z,e=south?sz:nz,atTop=d+(e-d)*clear/y
      const high=w+(t-w)*clear/y
      const norm=x=>.5+(south?-x:x)/(2*w),h=1-clear/y
      for(const s of half){
        const B=s*w,A=s*high,G=s*gap
        const uv=key==='porter'?null:[[norm(B),h],[norm(G),h],[norm(G),1],[norm(B),1]]
        face([[A,clear,atTop],[G,clear,atTop],[G,0,d],[B,0,d]],key,[.86,1,.72,.6],uv)
      }
      part='Roof'
      const top=key==='porter'?'wall':key
      face([[-t,y,e],[t,y,e],[high,clear,atTop],[-high,clear,atTop]],top,.92,[
        [norm(-w),0],[norm(w),0],[norm(w),h],[norm(-w),h]])
      if(clear===1.84)repeat([-t,y-.035,e-.001],[t,y-.035,e-.001],[t,clear,atTop-.001],[-t,clear,atTop-.001],'arabesque',3,.85)
      part='Wall'
    }
    crown(rear,t,nz,sz)
  }
  function portal(short) {
    const z=short?-.41:2.68,Z=short?.41:3.62,o=short?0:3.145
    const gap=short?.885:.53,k=short?2.125:1.84,w=short?1.82:1.578,t=short?1.578:.981
    const a=short?2.59:2.17,b=short?2.17:2.11
    const low=short?.11:0
    part='Wall'
    sheet(-gap,gap,z,Z,low,short?'sill':'floor',short?.87:.61)
    sheet(-w,w,z,o,-.16,'stone',.35)
    sheet(-t,t,o,Z,-.16,'stone',.35)
    along(z,Z,-.16,low,0,.57)
    if(short)for(const p of [z,Z])plain(-gap,gap,0,low,p,.68)
    for(const s of half){
      const n=s*gap,e=s>0
      along(e?z:Z,e?Z:z,low,k,n,short?.51:.88,short?'wall':e?'eGuard':'wGuard')
      along(z,o,-.16,a,s*w,.66,'cut')
      along(o,Z,-.16,b,s*t,.75,'cut')
      sheet(n,s*w,z,o,a,'stone',1.05)
      sheet(n,s*t,o,Z,b,'stone',1.04)
      plain(s*t,s*w,-.16,a,o,.8)
      plain(n,s*t,b,a,o,.81)
      along(z,o,k,a,n,.71)
      along(o,Z,k,b,n,.72)
    }
    part='Roof'
    if(!short)sheet(-gap,gap,z-.029*k/a,z,k,'wall',.6)
    sheet(-gap,gap,z,Z,k,short?'link':'wall',.76)
    sheet(-gap,gap,z,o,a,'stone',.88)
    sheet(-gap,gap,o,Z,b,'stone',.89)
    plain(-gap,gap,b,a,o,.68)
    along(z,o,k,a,0,.92,'cut')
    along(o,Z,k,b,0,1,'cut')
    if(!short) {
      part='Wall'
      for(const s of half)plain(.53*s,.69*s,0,b,Z,.69,'wall')
      sheet(-gap,gap,Z-.15,Z,.213,'stone',1.03)
      for(const d of [Z-.15,Z])plain(-gap,gap,0,.213,d,.69)
      along(Z-.15,Z,0,.213,0,.75)
      part='Roof'
      plain(-gap,gap,k,b,Z,.77,'stone')
    }
  }
  function passage() {
    const z=3.62,Z=6.336
    band('floor',.69,.981,z,Z,2.11)
    for(const s of half){
      const e=s>0,k=e?1:-1
      along(e?z:Z,e?Z:z,0,2.11,.69*k,[.95,.88,.67,.69],e?'procession':'horse')
      const t=.652*s
      for(const x of [Z-.14,Z-.06])plain(.69*s,t,0,2.11,x,.51)
      along(Z-.14,Z-.06,0,2.11,t,.64)
      sheet(.69*s,t,Z-.14,Z-.06,2.11,'stone',.69)
    }
    plain(-.981,.981,-.16,0,Z,.64)
    // Only the surveyed length is drawn. The continuation had collapsed.
    part='Roof'
    const u=5.78
    for(let j=0;j<3;j++){
      const d=z+(u-z)*j/3,e=z+(u-z)*(j+1)/3
      sheet(-.69,.69,d,e,2.11-j*.028,'clouds',.76-j*.075)
      sheet(-.981,.981,d,e,2.27-j*.028,'stone',.72)
      for(const s of half)along(d,e,2.11,2.27-j*.028,.981*s,.64)
      along(d,e,2.11-j*.028,2.27-j*.028,0,.67)
      plain(-.981,.981,2.27-j*.028-(j===2?.216:.028),2.27-j*.028,e,.55)
      if(j===0)plain(-.981,.981,2.11,2.27,z,.55)
      else plain(-.69,.69,2.11-j*.028,2.138-j*.028,d,.55)
    }
    // A pair of pivot sockets, no conjectural door leaves.
    for(const s of half) {
      for(let j=0;j<16;j++){
        const rim=(i,r,y)=>[s*.595+r*Math.cos(i*pi/8),y,3.692+r*Math.sin(i*pi/8)]
        face([rim(j,.057,2.109),rim(j+1,.057,2.109),rim(j+1,.034,2.096),rim(j,.034,2.096)],'stone',.54)
        face([rim(j,.034,2.096),rim(j+1,.034,2.096),rim(j,0,2.101)],'stone',.1)
      }
    }
  }
function crown(rear,w,z,Z) {
    part='Roof'
    const top=rear?[2.59,2.81,3.02,3.247,3.545,3.85]:[2.17,2.345,2.527,2.71,3.02,3.267]
    const sign=rear?['lozenge','dipper','cluster','vine','vapor']:['arabesque','phoenix','vine','stem','vapor']
    const counts=rear?[10,1,1,3,2]:[4,3,4,3,2]
    const mid=(z+Z)*.5,quad=(y,r,d)=>[[-r,y,mid-d],[r,y,mid-d],[r,y,mid+d],[-r,y,mid+d]]
    let walk=quad(top[0],w,(Z-z)/2)
    const north=points=>Math.min(...points.map(p=>p[2]))
    const south=points=>Math.max(...points.map(p=>p[2]))
    let cl=rear?1.653:1.408,cd=rear?1.664:1.466
    for(let j=0;j<5;j++){
      const low=top[j],high=top[j+1],inset=[.121,.124,.112][j]
      const next=walk.map(([x,y,z],i)=>j<3?
        [x-Math.sign(x)*inset,y,z-Math.sign(z-mid)*(inset+(rear?.033:0))]:
        line(walk[i],walk[(i+1)%4],.5))
      const up=next.map(([x,y,z])=>[x,high,z])
      const base=quad(low,cl,cd),rim=quad(high-.009,cl,cd),cap=quad(high,cl-.023,cd-.023)
      const topOut=quad(high,cl-.125,cd-.127)
      for(let i=0;i<4;i++){
        const k=(i+1)%4
        if(j<3)face([walk[i],walk[k],next[k],next[i]],'stone',[.43,.43,.74,.74])
        else {
          const id=rear?j===3&&i===1?'sun':j===3&&i===3?'moon':'mist':'plume'
          face([walk[i],next[i],next[(i+3)%4]],id,[.67,1.06,1.06],[[.5,0],[1,1],[0,1]])
        }
        let id=sign[j],n=counts[j]
        if(rear&&(j===1||j===2)&&i!==1){id='vapor';n=4}
        repeat(up[i],up[k],next[k],next[i],id,n,[.73,.73,1.03,1.03])
        face([rim[i],rim[k],base[k],base[i]],'stone',.79-j*.036)
        face([cap[i],cap[k],rim[k],rim[i]],'stone',1.14)
        face([cap[i],cap[k],topOut[k],topOut[i]],'stone',.61)
      }
      const y=mid-cd,Y=mid+cd
      along(y,north(next),low,high,0,[.46,.54,.93,.88])
      along(south(next),Y,low,high,0,[.44,.51,.96,.88])
      walk=up;cl-=.125;cd-=.127
    }
    const h=top[5]
    face(walk,rear?'rosette':'trefoil',1.03)
    sheet(-cl,cl,mid-cd,mid+cd,h+.17,'stone',.9)
    for(const s of half) {
      along(mid-cd,mid+cd,h,h+.17,s*cl,.6)
      plain(-cl,cl,h,h+.17,mid+s*cd,.68)
    }
    along(mid-cd,mid+cd,h,h+.17,0,.73)
  }
  function pillars() {
    part='Shaft'
    for(const s of half) {
      const x=s*.5525,a=s<0?.182:.189
      // Across flats, not the radius to a corner. One painted petal per face.
      const layers=[
        [.11,.322],[.124,.322],[.139,.307],[.154,.301],
        [.185,.293],[.222,.263],[.241,.227],[.247,a],
        [1.697,a-.025],[1.703,a+.009],[1.715,a+.012],[1.76,a+.012],
        [1.773,a+.056],[1.839,a+.056],[1.848,a+.037],[1.865,a+.031],
        [1.889,.237],[1.927,.258],[1.97,.274],[2.019,.279],[2.047,.279],
        [2.052,.298],[2.116,.298],[2.125,.286]]
      for(let j=0;j<8;j++){
        const a0=(j-.5)*pi/4,a1=(j+.5)*pi/4
        const point=(id,angle)=>{
          const [y,d]=layers[id],r=d/Math.cos(pi/8)
          return [x+r*Math.sin(angle),y,r*Math.cos(angle)]
        }
        const side=.739+.232*Math.cos(j*pi/4-.878*s)+.08*Math.sin(j*pi/2)
        for(let i=0;i<layers.length-1;i++){
          const top=i+1,lo=layers[i][0],hi=layers[top][0]
          let id='stone',u=0,U=1,v=.1,V=.9,k=1
          if(i===7) {
            id=s<0?'left':'right'
            const q=(j+4)%8
            u=q/8;U=(q+1)/8;v=0;V=1;k=1.14
          } else if(i>=3&&i<=6) {
            id='foot';v=(.247-hi)/.093;V=(.247-lo)/.093;k=1.13
          } else if(i>=15&&i<=19){
            id='cap';v=(2.047-hi)/.182;V=(2.047-lo)/.182;k=1.26
          } else if(i===12||i===21){
            id='vine';k=.86
          } else k=i===1||i===9||i===20?1.23:i===0?.61:.73
          face([point(top,a0),point(top,a1),point(i,a1),point(i,a0)],id,
            [k*side*(i===7?.89:1),k*side*(i===7?.89:1),k*side,k*side],
            [[u,v],[U,v],[U,V],[u,V]])
        }
        face([point(layers.length-1,a0),point(layers.length-1,a1),[x,2.125,0]],'stone',1.03)
      }
    }
  }
  function model(){
    register();chamber(true);chamber(false);portal(true);portal(false);passage();pillars()
    const map=new T.CanvasTexture(canvas)
    map.colorSpace=T.SRGBColorSpace;map.anisotropy=scale<.7?2:4
    const mat=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide})
    for(const [name,data] of Object.entries(bins)){
      const geo=new T.BufferGeometry()
      for(const [n,buf,l] of [['position',data.pos,3],['uv',data.uv,2],['color',data.color,3]]){
        geo.setAttribute(n,new T.Float32BufferAttribute(buf,l))
      }
      const mesh=new T.Mesh(geo,mat);mesh.name=name;root.add(mesh)
    }
  }
model()
  const views=[]
  function pose(a,b,c,d,position,target,fov,hide){
    views.push({label:[a,b],note:[c,d],position,target,fov,mode:hide?'orbit':'look',...(hide?{hide}:{})})
  }
  pose('널길과 두 방','Two chambers','긴 널길 끝의 앞방은 두 팔각기둥을 지나 널방으로 이어집니다.',
    'A long passage leads to the front chamber. A pair of octagonal columns marks the way to the burial chamber.',
    [-6.12,16.73,4.25],[0,.87,1.231],30,['westRoof','eastRoof'])
  pose('세로 단면','Long section','두 방 모두 석재를 세 단 좁혀 쌓고 두 번 모서리를 건너지른 뒤 뚜껑돌을 덮었습니다.',
    'In each chamber three courses step inward. Two more bridge the corners before a capstone closes the roof.',
    [-9.56,3.33,1.64],[0,1.48,1.23],43,['westWall','westRoof','westShaft'])
  pose('널길의 행렬','Passage procession','행렬 중 일부만 그렸습니다. 기마인물 벽화 조각은 국립중앙박물관에 남아 있습니다.',
    'Only a selection of the procession is shown. A fragment of a mounted figure survives at the National Museum of Korea.',
    [-.604,.992,4.943],[.69,.975,4.943],68)
  pose('두 역사','Two guardians','동쪽의 칼과 서쪽의 창은 기록을 따르고, 두 역사의 얼굴과 옷 색은 추정했습니다.',
    'Written accounts place a sword to the east and a spear to the west. The guardians’ faces and clothing colours are conjectural.',
    [0,1.01,4.275],[0,1.008,2.69],86)
  pose('쌍기둥','Twin columns','두 팔각 돌기둥 사이에는 약 73cm의 틈이 있습니다. 주춧돌과 기둥머리에는 연꽃을 그렸습니다.',
    'The octagonal stone columns stand about 73 cm apart. Lotus blossoms adorn their bases and capitals.',
    [0,1.14,2.471],[0,1.14,0],58.75)
  pose('용과 기둥머리','Dragon and capital','붉은 기둥에 용이 몸을 감고 올라갑니다. 펼친 그림을 기둥에 맞춘 방향은 추정했습니다.',
    'Dragons coil up the red shafts. The alignment of the unrolled designs on the stone is approximate.',
    [.129,1.348,.698],[.541,1.661,.087],76)
  pose('앞방의 세 겹 연꽃','Three rings of petals','뾰족한 잎과 둥근 속잎이 세 겹을 이룹니다. 연봉오리와 인동잎이 그 아래를 둘렀습니다.',
    'Three rings of pointed and rounded petals open above panels of lotus buds and honeysuckle.',
    [.056,.84,1.76],[.03,3.26,1.422],72)
  pose('공양행렬','Nine worshippers','머리에 향로를 인 여인 뒤에 승려와 귀부인, 시녀 여섯이 북벽을 향합니다.',
    'A woman balances an incense burner on her head. A monk, a noblewoman and six attendants follow her north.',
    [-.913,1.258,-1.948],[1.322,1.338,-1.893],45)
  pose('장막 속 부부','The seated couple','장막 안에 두 손을 모은 부부가 보입니다. 부인의 얼굴과 벽면 일부는 지워졌습니다.',
    'A couple sit with hands folded under a canopy. The woman’s features and parts of the plaster have been lost.',
    [-.096,1.412,-1.415],[-.028,1.389,-3.3],54)
  pose('문 위의 두 주작','Vermilion Birds','마주 보는 주작 한 쌍 아래로 앞방이 보입니다. 벽의 목조 가구도 채색한 그림입니다.',
    'Two Vermilion Birds face one another above the opening. The timber supports on the walls are painted, too.',
    [-.81,1.579,-2.817],[.064,1.58,-.347],53.2)
  pose('널방의 하늘','Celestial ceiling','다섯 겹 연꽃 아래 해와 달에는 세발까마귀와 두꺼비가 있습니다. 일부 별의 위치는 추정했습니다.',
    'Below the five-ring lotus, a three-legged crow inhabits the sun and a toad the moon. Some star positions are inferred.',
    [.24,.91,-1.66],[.01,3.82,-1.936],70)
  return {root,views,caption:['쌍영총 석실을 조사 도면과 옛 모사도에 따라 재해석했습니다. 없어진 벽화의 색과 세부는 추정입니다.',
    'A study of the Twin Column Tomb based on survey drawings and early copies. Colours and details of lost paintings are inferred.']}
}
