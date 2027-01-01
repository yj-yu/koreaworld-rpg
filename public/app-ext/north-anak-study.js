// Anak Tomb No. 3. Local metres, x east, z south. No game or network dependencies.
// NRICH 4305 and NAHF kk.d_0003. Interpretive artwork, not a facsimile.
export function build(T) {
  const root = new T.Group()
  root.name = 'anak-study'
  let seed = 357
  const rand = () => ((seed = Math.imul(seed,1664525) + 1013904223 >>> 0) / 4294967296)
  const pi = Math.PI, tau = 2*pi, tiles = []
  const ink='#39281f', line='#643723', umber='#815030', red='#a03622', dark='#68271d', clay='#be5430'
  const black='#272020', pine='#49544a', cream='#f3dfb3', pale='#edd1a0', gold='#c39851', ochre='#aa7134'
  const flesh='#ebc193', olive='#796942', plum='#6f3731', russet='#85321d'
  let g
  function at(x,y,sx,sy,fn,angle=0){
    g.save()
    g.translate(x,y)
    if(angle)g.rotate(angle)
    g.scale(sx,sy)
    fn()
    g.restore()
  }
  function alpha(a,fn){g.save();g.globalAlpha*=a;fn();g.restore()}
  function fill(c,x,y,w,h){g.fillStyle=c;g.fillRect(x,y,w,h)}
  function brush(p,c,s,w){
    if(c){g.fillStyle=c;g.fill(p)}
    if(s&&w){g.strokeStyle=s;g.lineWidth=w;g.stroke(p)}
  }
  const paths=new Map()
  function path(c,d,s=ink,w=1.5){
    let p=paths.get(d)
    if(!p){p=new Path2D(d);paths.set(d,p)}
    brush(p,c,s,w)
  }
  function pen(c,w,d){path(null,d,c,w)}
  function stroke(c,w,...xy){
    const p=new Path2D()
    p.moveTo(xy[0],xy[1])
    for(let i=2;i<xy.length;i+=2)p.lineTo(xy[i],xy[i+1])
    brush(p,null,c,w)
  }
  function oval(c,x,y,w,h=w,s=null,l=1,a=0){
    const p=new Path2D()
    p.ellipse(x,y,w,h,a,0,tau)
    brush(p,c,s,l)
  }
  function blend(x,y,u,v,...stops){
    const d=g.createLinearGradient(x,y,u,v)
    for(let i=0;i<stops.length;i+=2)d.addColorStop(stops[i],stops[i+1])
    return d
  }
  function both(fn){for(const i of [-1,1])at(0,0,i,1,()=>fn(i))}
  function scroll(text,x,y,s,c=ink){
    g.font='600 '+s+'px "Noto Serif CJK KR","Songti SC","Yu Mincho",serif'
    g.textAlign='center'
    g.fillStyle=c
    for(const k of text){
      if(k!==' ')at(x+s*(rand()-.5)*.12,y,.94,1,()=>g.fillText(k,0,0),(rand()-.5)*.12)
      y+=s*1.03
    }
  }
  function tile(id,w,h,art,kind='mural'){tiles.push({id,w,h,art,kind})}

  // Reusable grain. Paint and masonry use the same mineral surface.
  function stoneGrain(){
    const n=384, canvas=document.createElement('canvas')
    canvas.width=canvas.height=n
    const ctx=canvas.getContext('2d'), data=ctx.createImageData(n,n)
    const lum=new Float32Array(n*n)
    for(let d=64;d>=1;d/=2){
      const size=n/d+1, a=Float32Array.from({length:size*size},()=>rand()-.5)
      for(let i=0;i<size;i++){
        a[(i+1)*size-1]=a[i*size]
        a[(size-1)*size+i]=a[i]
      }
      for(let j=0;j<n;j++){
        const r=Math.floor(j/d)*size, v=j%d/d
        for(let i=0;i<n;i++){
          const l=r+Math.floor(i/d), u=i%d/d
          const f=a[l]*(1-u)+a[l+1]*u, t=a[l+size]*(1-u)+a[l+size+1]*u
          lum[j*n+i]+=(f*(1-v)+t*v)*(d===1?65:42+d*.38)
        }
      }
    }
    for(let i=0;i<n*n;i++){
      const l=lum[i], c=128+l+(l<-49?-19:l>53?22:0)
      data.data[i*4]=c+4
      data.data[i*4+1]=c
      data.data[i*4+2]=c-9
      data.data[i*4+3]=255
    }
    ctx.putImageData(data,0,0)
    return canvas
  }
  function weather(t,noise){
    const {w,h,kind}=t, mural=kind==='mural', stone=kind==='stone', trim=kind==='trim'
    const scale=Math.min(450,Math.max(100,w*.68))
    g.save()
    g.globalCompositeOperation='overlay'
    g.globalAlpha=mural ? .49:.47
    g.drawImage(noise,0,0,w,h)
    g.globalAlpha=mural ? .51:.40
    g.fillStyle=g.createPattern(noise,'repeat')
    g.fillRect(0,0,w,h)
    g.restore()
    // Speckling, mineral deposits and small chips stop at the edges of a stone.
    for(let i=0;i<w*h/735;i++){
      const x=rand()*w,y=rand()*h,r=rand()**5*4+.38
      const rim=Math.min(x,w-x,y,h-y)<.09*Math.min(w,h)
      const c=rand()<.52?'#392015':'#fff4d8'
      g.globalAlpha=(rim ? .27:.13)*rand()+.025
      if(r<1.7)fill(c,x,y,r*1.8,r)
      else oval(c,x,y,r,.28*r+.52,null,0,rand()*.7-.2)
    }
    g.globalAlpha=1
    if(stone){
      for(let i=0;i<125;i++){
        const x=w*rand(),y=h*rand(), r=4+rand()*17
        stroke('#231b1714',rand()+.45,x,y,x+r,y-r*.42)
        stroke('#fff4cf18',rand()+.31,x,y+1,x+r,y-r*.43+1)
      }
    }
    if(!trim){
      for(let i=0;i<w/250+1;i++){
        const x=w*rand(), y=rand()<.5?0:h, f=y===0?1:-1, bend=(rand()-.5)*3
        let a=x,b=y
        for(let j=0;j<6;j++){
          const u=a+bend+(rand()-.5)*scale*.046,v=b+f*rand()*scale*.052
          stroke('#41251054',.9,a,b,u,v)
          stroke('#fff9d948',.8,a+1,b,u+1,v)
          a=u;b=v
        }
      }
    }
    if(mural){
      // Translucent, irregular remnants of deposits over the pigments.
      for(let j=0;j<w*h/18850;j++){
        const x=rand()*w,y=rand()*h,r=rand()**2*scale*.12
        at(x,y,1,.45+rand(),()=>{
          const d=g.createRadialGradient(0,0,0,0,0,r+.001)
          d.addColorStop(0,j%4?'#efdaab43':'#3d230e34')
          d.addColorStop(1,'#dfbb8300')
          fill(d,-r,-r,r*2,r*2)
        },rand())
      }
    }
    if(mural||kind==='slab'){
      fill(blend(0,0,0,h,0,'#1f151082',.075,'#25140712',.22,'#00000000',.73,'#00000000',.96,'#29140935',1,'#20150783'),0,0,w,h)
      fill(blend(0,0,w,0,0,'#1b120a7c',.053,'#210b0711',.2,'#00000000',.84,'#00000000',.968,'#24181021',1,'#20150976'),0,0,w,h)
    }
  }
  function atlas(){
    const canvas=document.createElement('canvas'), noise=stoneGrain(), rects={}, shelves=[]
    const W=3328, pad=6
    let H=0
    tiles.sort((a,b)=>b.h-a.h)
    for(const t of tiles){
      const w=t.w+2*pad,h=t.h+2*pad
      let row=shelves.find(r=>r.x+w<=W)
      if(!row){row={x:0,y:H};shelves.push(row);H+=h}
      t.x=row.x+pad;t.y=row.y+pad
      row.x+=w
    }
    const limit=(globalThis.innerWidth||1200)<660?2352:3232
    const ratio=Math.min(1,limit/H)
    canvas.width=Math.round(W*ratio)
    canvas.height=Math.round(H*ratio)
    g=canvas.getContext('2d',{alpha:false})
    g.scale(canvas.width/W,canvas.height/H)
    g.lineCap='round'
    g.lineJoin='round'
    fill('#89705a',0,0,W,H)
    for(const t of tiles){
      const {id,x,y,w,h,art,kind}=t
      rects[id]=[(x+.55)/W,1-(y+.55)/H,(w-1.1)/W,-(h-1.1)/H]
      g.save()
      g.translate(x,y)
      g.beginPath()
      g.rect(-pad,-pad,w+2*pad,h+2*pad)
      g.clip()
      const m=kind==='mural'
      fill(m?'#b29670':kind==='slab'?(id==='floor'?'#988773':'#94816d'):kind==='trim'?'#ab916e':'#a18e79',-pad,-pad,w+2*pad,h+2*pad)
      if(m){
        const b=g.createRadialGradient(w*.47,h*.43,0,w*.46,h*.49,Math.max(w,h)*.63)
        b.addColorStop(0,'#f6dfb6a0')
        b.addColorStop(1,'#48241063')
        fill(b,-pad,-pad,w+pad*2,h+pad*2)
      }
      g.save()
      if(m)g.globalAlpha=.95
      art?.(w,h)
      g.restore()
      weather(t,noise)
      g.restore()
    }
    g=null
    const tex=new T.CanvasTexture(canvas)
    tex.colorSpace=T.SRGBColorSpace
    tex.anisotropy=limit<2600?2:4
    tex.name='anak-pigment'
    return [tex,rects]
  }
  // Frontal and turned heads. Each layer is drawn in the local space of a face.
  function cap(kind){
    if(kind===3){
      path(black,'M-20 12Q-30 -19 -10 -18Q13 -24 18 -4L20 5Q16 0 13 -3L2 -1L-14 -3Z')
      oval(ink,-12,-19,8,8)
      stroke(ochre,1.4,-16,-15,0,-15)
    }else if(kind===1){
      path('#dac496','M-22 5L-26 -27Q-4 -36 26 -27L22 5L17 6L16 -10L-16 -10L-17 6Z',line)
      for(let i=-21;i<=22;i+=3)stroke('#896842',.55,i*.84,0,i,-25)
      path(black,'M-18 0L-19 -19Q0 -24 19 -19L18 0Z')
      path(pale,'M-7 -13Q-2 -13 0 -10Q4 -13 8 -13L0 -8Z',gold,.7)
    }else{
      path(black,kind===2?'M-21 3L-24 -22L20 -15L17 3Z':'M-21 3L-24 -28Q-10 -45 2 -40Q-7 -37 -8 -30Q6 -37 14 -35Q7 -26 8 -22L19 -20L17 3Z')
      pen('#866648',1.1,kind===2?'M-22 -8Q10 -9 19 -15':'M-21 -17Q-9 -12 15 -15M-16 -30L-8 -24')
    }
    pen('#977455',1,'M-18 -3Q0 -5 16 -3')
  }
  function hair(small){
    path(black,'M-21 12Q-27 -9 -8 -14Q13 -23 20 -4L22 9L16 11L10 -2Q-3 -1 -18 6Z')
    both(()=>{
      path(black,small?'M3 -11C22 -51 46 -34 30 -16Q26 -12 24 -6Q26 -29 13 -17Z':
        'M-7 -12C10 -46 51 -29 37 -12Q27 -3 33 20L24 29Q23 8 23 -6Q32 -21 17 -20L8 -8Z')
      pen('#925336',1,'M11 -17Q25 -31 32 -24')
    })
    oval(black,-2,-20,small?11:20,small?13:10,ink,1,-.21)
    pen(red,2.5,'M-21 -10Q0 -2 21 -12')
    for(let j=-1;j<=1;j++)oval(gold,j*6,-8-Math.abs(j),1.4)
  }
  function portrait(x,y,s,kind=1,side=0,woman=false,tip=0){
    const turn=Math.abs(side)
    at(x,y,s*(side<0?-1:1),s,()=>{
      path(flesh,'M-14 20L-14 45L-2 61L15 42L13 20Z',line,1.2)
      path(black,'M-20 28Q-25 13 -19 -6Q5 -20 17 -2L18 21L10 10L-17 7L-19 26Z')
      path(blend(-15,0,9,40,0,'#e2b489',.51,'#f4d4a9',.87,'#e8bc8e',1,'#cd966f'),'M-18 0Q4 -6 17 0L20 14Q22 28 15 36Q5 47 -3 43Q-19 35 -19 17Z',line,1.1)
      both(i=>{
        if(i<0||!turn){
          path(flesh,'M17 17C24 9 25 20 21 26Q18 28 17 23',line,.9)
          pen(umber,.7,'M19 18Q22 15 20 21L19 24')
        }
      })
      at(5*turn,0,1-.26*turn,1,()=>{
        both(i=>{
          oval('#d486622e',11,23,7,4)
          path(ink,'M2 8Q4 1 17 6Q9 4 2 8Z',ink,.45)
          pen(line,.45,'M5 9Q10 7 16 10')
          path('#fbedd3','M4 13Q9 10 16 12Q12 16 4 13Z',line,.69)
          oval(black,9.5+turn*i*1.58,12.74,1.57,1.42)
          oval(pale,9.42+turn*i*1.55,12.14,.47)
          pen(ink,.7,'M4 13Q11 10 17 12')
          pen(umber,.5,'M7 15L13 15')
        })
        pen(umber,.73,'M0 10Q0 17 2 22Q6 21 5 24L2 24L0 25L-3 24Q-7 24 -4 22')
        path(woman?red:russet,'M-6 31L-2 29L0 30L2 29L6 31L2 33L-3 33Z',null)
        stroke(dark,.63,-6,31,5,31)
        if(!woman){
          both(()=>{
            path(ink,'M0 27C4 24 8 30 19 28Q11 32 5 29L1 28Z',null)
            pen(ink,.62,'M2 27Q12 29 24 26M4 28Q12 31 25 30')
            for(let j=0;j<(kind===3?19:15);j++)stroke(ink,.39,j,40.5-j*.52,j*1.2,49-j*.87+4.5*Math.sin(j*4.7))
          })
          path(ink,'M-4 36Q1 38 4 36L1 40Z',null)
        }else{
          oval(red,-12,21,.85)
          oval(red,12,21,.85)
        }
      })
      if(woman)hair(kind!==1)
      else cap(kind)
    },tip)
  }
  function floret(x,y,r,c=cream){
    at(x,y,r,r,()=>{
      for(let i=0;i<5;i++)oval(c,Math.sin(tau*i/5)*.62,Math.cos(tau*i/5)*.62,.26,.44,null,0,-tau*i/5)
      oval(ochre,0,0,.28)
    })
  }
  function buds(x,y,size){
    at(x,y,size,size,()=>{
      both(()=>{
        path('#b44129','M0 2Q13 1 19 -19Q16 -15 12 -16Q3 -18 0 2Z')
        path('#f8deb0','M2 -2Q5 -12 12 -14L16 -16Q12 -5 2 -2Z',null)
        oval(ink,9,-9,1.8,2.5)
      })
      path(pale,'M0 0Q-15 -12 0 -29Q15 -12 0 0Z',dark,2)
      oval(red,0,-12,2.7,4.7)
    })
  }
  function canopy(x,y,r,tall){
    at(x,y,r,tall,()=>{
      fill(dark,-135,-1,270,7)
      both(()=>{
        stroke(russet,2.6,134,-4,134,157)
        fill(cream,130,129,3,24)
        path(plum,'M0 5Q22 29 54 14Q61 24 77 24C105 43 109 92 134 144L134 5Z',dark)
        pen('#d45f3a',2,'M2 8C58 24 105 0 129 122M21 12Q98 0 126 82M58 7C100 8 121 23 129 42M84 5Q109 7 129 22M68 21Q96 46 84 75Q77 84 78 52M45 15Q45 69 38 32L36 16')
        pen('#4c241c',1.8,'M82 22Q104 30 102 67M111 39L130 52M120 95L134 112')
        path(gold,'M76 18L86 18L82 24Z',null)
        for(let j=0;j<4;j++){
          const a=14+29*j
          pen(red,2,'M'+a+' '+(a*.12)+'q9 '+(a*.37+28)+' 11 4')
        }
        stroke(ink,1.65,135,0,164,46,188,87)
        for(let j=0;j<4;j++){
          at(143+j*13,17+j*22,1,1,()=>{
            path(cream,'M-4 0Q0 8 -3 21L18 13Q8 10 4 0Z',umber,1)
            pen(ink,2.3,'M-2 2L5 0M-6 22Q13 21 18 11')
            for(let l=0;l<4;l++)stroke(umber,.8,l*2,5,l*4,17-l*1.5)
          })
        }
        buds(133,-8,.96)
      })
      path('#8e3728','M-136 -6Q-65 -11 0 -34Q71 -13 136 -6Z',ink,1.8)
      for(let j=-5;j<=5;j++)stroke(j%2===0?ink:clay,1.6,j*24,-6,j*2,-30)
      stroke(ink,1,-137,-5,137,-5)
      fill(pale,-135,-4,270,8)
      for(let j=-133;j<=132;j+=5)stroke(line,.86,j,-4,j,4)
      both(()=>{
        path('#903828','M-1 -32Q25 -39 35 -53Q14 -54 0 -47Z',ink)
        path(pale,'M0 -32Q17 -41 19 -58Q3 -53 -2 -42Z',red)
      })
      buds(0,-32,.87)
    })
  }
  function hands(x,y,s){
    at(x,y,s,s,()=>{
      path(flesh,'M-30 4L-22 -7Q-12 -10 1 -6L16 -10Q23 -13 26 -7L29 2L7 7Q-2 10 -13 8L-27 14Z',line)
      path(flesh,'M9 -6Q4 -8 -10 -5L-15 -3L-18 3L-9 6L6 1Z',line,.77)
      for(let i=0;i<4;i++)stroke(umber,.87,-18,i*2-3,-9,i*2-5,1,i*2-2)
      pen(line,1,'M-11 7Q-3 9 9 -1')
    })
  }
  function palm(x,y,s,a=0){
    at(x,y,s,s,()=>{
      path(flesh,'M-9 -2Q-4 -7 1 -6L11 -6Q13 -1 7 -1L17 0Q22 3 17 6L5 8Q-3 9 -11 4Z',line,.86)
      pen(line,.56,'M-1 0L8 -1M7 2L17 2M6 5L16 4M-2 1L4 4')
    },a)
  }
  function fan(x,y,s){
    at(x,y,s,s,()=>{
      stroke(ink,5,24,52,-4,-18)
      path(olive,'M-5 -7C-5 -21 -26 -13 -24 -39C-24 -61 14 -62 12 -24L0 -8Z')
      for(let i=0;i<5;i++)pen('#e4bd72',1.25,'M-2 -11Q'+(i*6-20)+' -19 '+(i*7-21)+' -41')
      path(gold,'M-8 -13L3 -18L6 -9L-4 -5Z')
    })
  }
  function aide(x,y,s,side,robe,woman=false,role=0){
    at(x,y,s*side,s,()=>{
      path(robe,'M-21 34Q-4 40 15 35Q38 54 34 95L52 179Q19 192 -50 178L-43 57Z')
      path(pale,'M-23 36L1 53L16 37L23 42L1 66L-29 40Z')
      path(robe,'M17 52Q30 61 37 78L47 116Q41 127 25 124L8 89L15 66Z')
      for(let i=0;i<4;i++)stroke(line,1,-30+17*i,118,-39+24*i,176)
      stroke(dark,2.3,-43,103,-3,108,26,102)
      if(role===1){
        path('#d5a055','M35 62L56 23L62 25L45 67Z',line,1.3)
        stroke(ink,2,24,72,51,55)
        stroke(black,2,41,62,54,56)
      }
      if(role===4){
        path(gold,'M30 54L63 60L63 94L30 91Z')
        for(let i=0;i<7;i++)stroke(line,.8,33+i*4,56+i,33+i*4,90+i*.45)
        stroke(pine,1.4,27,65,63,70)
        stroke(pine,1.4,27,85,63,90)
      }
      if(role===2){
        stroke(ink,3,36,95,39,12)
        path(gold,'M22 -15L60 -20L57 19L25 19Z')
        for(let i=0;i<6;i++)stroke(line,.73,28+i*5,-14,28+i*5,16)
      }
      if(role===3){
        path(ink,'M13 72L75 74L55 79L30 78Z')
        path(olive,'M29 56L60 56L48 65L52 72L36 72L40 65Z')
        pen('#ebd5a9',1.5,'M44 55Q56 46 43 30Q39 22 46 8')
      }
      path(robe,'M-42 62Q-51 89 -34 110L11 106L8 76L-13 81Z')
      path(cream,'M4 75L16 74Q13 94 24 111L7 111Z')
      palm(28,80,1.13,role===1?-.52:role===3 ? .12:-.09)
      pen('#e2ab6d',1,'M-32 57Q-25 75 -22 74M-26 132Q-30 149 -40 169M-4 141L2 173M18 134L33 166')
      pen('#653327',1.5,'M15 112L26 149L32 165M-20 111L-28 130L-33 161M-9 118L-8 160')
      pen('#572615',1.8,'M-39 69L-27 90L0 81M-36 81L-29 96L1 102M-21 56L-14 71')
      portrait(1,0,role===2 ? .92:1,0,1,woman,role===1 ? .054:role===4 ? .068:role===3?-.06:0)
    })
  }
  function tripleStandard(x,y,s){
    at(x,y,s,s,()=>{
      stroke(ink,3,0,-30,0,199)
      oval(gold,0,-29,4,5,line)
      for(let j=0;j<3;j++){
        at(0,j*37,1,1,()=>{
          path(dark,'M-18 8Q-19 -12 0 -18Q20 -12 18 8Z')
          pen(clay,2,'M-15 -2Q0 -23 15 -2M-15 3L16 3')
          for(let n=-7;n<=7;n++)stroke(n%3?red:gold,1.5,n*2.3,5,n*2.5,23+Math.abs(n))
        })
      }
    })
  }
  function master(){
    at(0,0,1.34,1.34,()=>{
      at(393,0,1,1,()=>{
        path('#ead6aa','M-128 72H128V277H-128Z',russet)
        path('#ab7e46','M-104 207H104L144 235V313H-148V235Z')
        for(let i=0;i<6;i++)for(let j=0;j<17;j++){
          const u=j*16-128, v=220+i*14+Math.max(0,Math.abs(u)-92)*.59
          if(i%2===0)pen(line,1,'M'+u+' '+v+'q4 7 9 0q-6 -4 -3 -7')
          else floret(u+5,v,3.6,gold)
        }
        canopy(0,67,1,1)
        path('#4f261a','M-181 342H178V360H-180Z')
        stroke(red,4,-178,349,177,349)
        path(blend(-20,278,5,339,0,'#9e4030',1,'#562c23'),'M-34 269Q-124 255 -123 309C-123 367 -53 338 0 337C68 351 124 345 120 309C118 272 72 262 34 268Z',ink,3)
        both(()=>{
          path(blend(0,261,0,339,0,'#953321',.49,'#ad4732',1,'#792f29'),'M11 276C54 252 108 281 103 306Q90 338 47 332L7 333Z',ink,1.8)
          pen('#52251b',2,'M35 287Q75 297 75 327M19 319Q39 324 46 307M80 283Q108 299 81 319')
        })
        path(blend(0,170,0,330,0,'#89332a',.53,'#a43e22',.92,'#7d2b21',1,'#b45039'),'M-15 173Q-46 180 -60 201L-79 278L-36 287Q-31 306 -56 333Q-20 347 0 337Q22 346 49 333L33 287L73 280L54 202Q42 179 15 174Z',ink,2)
        path(cream,'M-28 178L0 198L24 175L34 184L-12 234L-11 211L-34 188Z')
        path(pine,'M-27 186L0 209L30 181L34 187L-9 230L-19 217L-32 193Z')
        both(i=>{
          path('#8e3021','M32 186Q58 186 66 209Q85 263 87 280L46 297L30 247L45 229Z')
          path('#5a2b26','M29 191Q52 207 39 241L23 239L12 223Z',null)
          path('#bb4627','M34 200Q42 220 25 230Q33 216 34 200Z',null)
          pen('#492721',3,'M59 208Q60 233 43 248M51 198Q60 228 42 242M70 228L56 253M60 259L80 276M53 265L74 278')
          pen('#522524',1.1,'M8 286Q25 292 36 313M19 288Q58 303 48 329M20 276Q56 290 67 330M40 268Q74 284 84 296M62 241Q72 243 79 264')
          pen('#d15c31',2.8,'M33 202Q32 218 22 224M9 292Q20 313 6 328M55 207Q47 224 51 235')
          path(gold,i>0?'M29 250Q52 241 51 288L33 298Q30 263 17 263Z':'M14 233Q38 238 41 288L20 291Q21 260 8 255Z')
          pen(cream,1.8,i>0?'M29 257Q45 254 45 289':'M24 241Q37 250 35 284')
        })
        path('#5f2520','M-14 232L-5 245L-8 343L-21 338Z',line)
        fan(-17,254,.99)
        path(flesh,'M-23 252Q-27 237 -18 236L-11 235L-5 239L-9 246L-6 253L-18 258Z',line)
        pen(line,.8,'M-8 240L-17 241M-8 244L-17 246M-9 248L-16 250')
        path(flesh,'M38 258Q32 244 20 253L-6 269Q-4 280 11 275Z',line)
        for(let i=0;i<4;i++)stroke(umber,.8,3+i*2,271+i,18+i,259+i)
        portrait(0,137,1.05)
        tripleStandard(160,153,1)
      })
      aide(224,168,.98,1,'#c2965e',false,1)
      aide(166,218,.7,1,ochre,true)
      aide(614,190,.9,-1,'#77503b',false,4)
      aide(685,225,.63,-1,olive)
      alpha(.72,()=>{
        scroll('記室',188,175,9,red)
        scroll('小史',137,212,8,red)
        scroll('門下拜',711,212,9,red)
        scroll('省事',647,174,9,red)
      })
    })
  }
  function lady(){
    at(0,0,1.44,1.44,()=>{
      path('#efd9ae','M85 70H363V303H83Z',line)
      for(let j=0;j<9;j++)for(let i=0;i<10;i++){
        const x=95+i*27+(j%2)*8,y=89+j*24
        floret(x,y,5.1,'#b7623e')
        pen('#b66b47',.65,'M'+x+' '+y+'q-3 -9 4 -11m-4 11q2 8 -4 10')
      }
      canopy(221,68,1.07,1)
      path('#49271b','M65 357L77 286L384 284L270 357L267 377H250L248 359H87V374H68Z')
      path('#c39357','M71 349L116 298L364 292L266 349Z',red,2.3)
      stroke(red,2,270,354,377,289)
      path('#d1a160','M171 258C105 248 74 295 105 320Q129 351 212 321C264 354 323 303 284 285L222 254Z')
      path(cream,'M152 254Q188 279 260 272Q307 290 227 302Q169 272 126 280Q122 300 145 308L204 309Q182 331 129 317Q96 308 127 268Z',line)
      pen(line,1.4,'M141 292L159 298L194 288M157 330Q203 331 222 310M210 305Q225 325 269 302')
      path('#95522e','M196 159Q160 165 157 196L145 251Q135 277 178 281Q246 260 283 291L284 218L247 162Z')
      path(plum,'M164 180L189 154L228 173L241 155Q269 167 284 209L205 225L164 205Z')
      for(let j=0;j<3;j++)for(let i=0;i<8;i++)floret(178+i*12,181+10*j+i*1.5,3.2)
      path(cream,'M186 157L205 148L232 161L242 151L247 164L229 185L193 171Z')
      path('#ba8040','M163 207Q182 195 203 220L251 227Q285 207 276 182Q315 198 297 269L259 272L219 260L184 274L153 259Z')
      pen('#703c25',2,'M162 210Q186 219 188 254M182 213L203 263M270 197Q299 218 289 258M278 213L282 251')
      path(plum,'M179 268Q218 240 275 270L318 302Q252 316 179 268Z')
      for(let j=0;j<2;j++)for(let i=0;i<7;i++)floret(205+i*13,264+4*i+j*10,3.2,gold)
      path('#f9e7bd','M191 268Q205 202 229 209Q246 205 252 225Q258 250 262 263Q233 277 191 268Z')
      pen('#ad8152',.8,'M205 260L222 218M218 265L226 217M239 217Q251 231 249 259M239 259L241 235')
      pen(ink,1.8,'M233 213L231 264')
      pen(pine,5,'M183 263Q204 181 252 218Q262 228 271 262')
      pen('#e7bc74',1.55,'M126 299Q149 299 154 295M131 302Q178 309 184 303M261 272Q280 277 300 298M154 244L164 263M280 226Q288 245 282 254')
      portrait(212,111,1.11,1,1,true,.032)
      aide(84,198,.74,1,'#a46336',true,2)
      aide(48,184,.91,1,red,true)
      aide(383,203,.98,-1,russet,true,3)
    })
  }
  function guard(left,inside=false){
    at(left?0:260,0,left?1:-1,1,()=>{
      at(130,207,2.16,2.46,()=>{
        path(black,'M-29 205L-31 212L-7 214L-9 206M8 208L9 214L43 216L25 207Z')
        path('#c4a474','M-34 114L34 111Q47 169 27 209H5L-2 167Q-3 191 -6 208H-34Q-40 140 -34 114Z')
        for(let i=-3;i<=3;i++)pen('#836044',.83,'M'+i*9+' 130q-5 45 1 70')
        path(left?'#aa5134':russet,'M-17 37Q-35 43 -37 75L-31 98L-37 125Q-4 132 39 125L30 98L34 61Q29 44 15 37Z')
        path(cream,'M-23 40L5 57L19 40L26 45L3 67L-30 44Z')
        stroke('#543e30',2,-29,45,4,66,22,48)
        stroke(pine,3.4,-32,108,2,113,33,109)
        stroke(cream,1,-30,108,2,112,33,109)
        stroke(cream,1.85,-35,121,6,125,37,121)
        both(()=>{
          path('#9d462f','M31 60Q48 93 29 103L10 101L12 79L23 81Z')
          path(pale,'M10 80Q16 80 18 85L17 103H9Z')
          pen(dark,2,'M37 66Q37 83 24 88M34 62Q35 74 27 82M35 96L23 98M31 72L19 83')
          pen(cream,.6,'M37 74Q33 87 25 91')
        })
        hands(4,87,.6)
        portrait(2,0,1,left?2:0,1)
      })
    })
    if(inside)return
    if(left){
      const text=['永和十三年十月戊子朔卄六日','癸丑使持節都督諸軍事','平東將軍護撫夷校尉樂浪','昌黎玄菟帶方太守都','鄕候幽州遼東平郭','都鄕敬上里冬壽字',' 安年六十九薨官']
      for(let i=0;i<text.length;i++)alpha(.9-i*.036,()=>scroll(text[i],200-i*23,26,13.1))
    }else alpha(.7,()=>scroll('帳下督',51,102,18,red))
  }
  tile('seated',1072,616,master)
  tile('woman',648,693,lady)
  tile('left',260,760,()=>guard(true))
  tile('right',260,760,()=>guard(false))
  tile('keeper',260,760,()=>guard(true,true))
  // Pack animals, drays and the work in the eastern annexe.
  function animal(x,y,s,c,kind=0,down=false,gait=0){
    const ox=kind===1, arm=kind===2
    at(x,y,s,Math.abs(s),()=>{
      path(black,'M40 -16C76 -25 52 15 78 26Q46 25 51 5Q50 -7 40 -7Z')
      for(let i=0;i<4;i++){
        const d=i<2?-1:1, u=(34+i%2*5)*d
        at(u,0,i%2===0?1:-1,1,()=>{
          path(i%2?c:'#64402e','M-8 12Q-7 18 -4 26L1 32L-5 53L0 54L9 31L5 13L6 3Z',ink,1.2)
          path(black,'M-7 52L1 52L1 57L-14 57Z')
        },((i%2===0?1:-1)*.38+(i===2?-.4:0))*gait)
      }
      path(c,'M-54 0Q-48 -26 -24 -21C4 -17 18 -20 29 -22Q61 -25 53 12Q48 24 37 21Q22 14 17 19Q-6 24 -31 19Q-58 25 -54 0Z')
      if(ox){
        if(c!==black)path('#eed9ac','M-18 -20C0 -14 10 7 1 13L17 17Q31 9 32 1C23 22 15 17 9 16L-21 20L-10 6Z',null)
        pen(line,1.6,'M20 16Q25 3 35 0M-24 9L-32 20')
      }else pen(line,1.5,'M32 19Q11 10 21 -6M-27 18L-24 11')
      at(-34,-6,1,1,()=>{
        path(c,'M3 22C-19 24 -20 -12 -28 -11L-48 1Q-61 5 -61 -6L-43 -31L-38 -48L-30 -39L-21 -49L-20 -35C-5 -26 1 -1 12 -8')
        if(!ox)path(black,'M-18 -38C0 -34 3 -12 18 -12C2 -8 -5 -24 -19 -33Q-37 -27 -47 -25L-39 -38Z',null)
        else{
          path(gold,'M-36 -35Q-61 -46 -48 -55Q-49 -40 -31 -41Z')
          path(gold,'M-24 -36Q-8 -37 -12 -57Q0 -39 -21 -32Z')
        }
        oval(cream,-36,-27,4,3,ink)
        oval(black,-37,-27,2)
        oval(black,-54,-6,2)
        stroke(red,2.2,-44,-34,-27,-11,-51,-2,-58,-14)
        pen(line,1,'M-59 -3L-49 -6M-40 -21L-53 -8M-31 -39Q-11 -34 -6 -19')
      },down?-1.11:0)
      if(!down)pen(red,1.9,'M-81 -6Q-28 8 1 -30M-69 -15Q-66 7 -49 20')
      if(arm){
        path('#c0a072','M-86 -19L-73 -45Q-64 -55 -55 -37L-31 -21L29 -22L49 -13L61 39L-61 39L-60 -10L-76 -13Z',red,2)
        for(let j=-6;j<=5;j++)stroke(line,1.25,j*9,-19,j*10,36)
        for(let j=-1;j<=3;j++)stroke(j===3?red:line,1.55,-58,1+11*j,50,1+11*j)
        stroke(red,2.6,-33,-19,-31,36,8,36,8,-19)
        stroke(red,1.8,-54,-34,-42,-24,-49,28)
        oval(cream,-70,-33,8,8,ink)
        oval(black,-72,-33,3)
      }
    })
  }
  function wheel(x,y,r){
    at(x,y,r/30,r/30,()=>{
      oval(null,0,0,30,30,ink,3.7)
      oval(null,0,0,27,27,ochre,1.8)
      for(let i=0;i<20;i++)stroke(i%2?line:ink,1,0,0,27*Math.cos(tau*i/20),27*Math.sin(tau*i/20))
      oval(ink,0,0,5)
      oval(gold,0,0,2)
    })
  }
  function cart(x,y,s,shade=false){
    at(x,y,s,s,()=>{
      stroke(red,3,-132,-10,-53,9,14,-10)
      stroke(ink,1.7,-116,-16,-45,5,18,-14)
      stroke(ink,2,-132,-19,-129,-6,-119,-10)
      path('#b37238','M-56 -28H10L23 -21L21 -2L-58 -1Z',ink)
      path('#dfc289','M-49 -41L-5 -54L32 -43L30 -10L-39 -16Z',line)
      stroke(ink,2.5,-54,-42,12,-40,24,-54)
      if(shade){
        stroke(ink,2,28,-18,27,-79,-67,-79,-46,-38)
        stroke(line,1.55,-16,-40,-65,-74,19,-72)
        path('#e5d6ad','M-83 -84L19 -84L31 -77L-63 -77Z',ink)
      }else{
        stroke(ink,2,-59,-28,-101,-81,-73,-78,-47,-43)
        stroke(red,1.6,-46,-43,-64,-88,26,-78)
        path('#d2b27b','M-64 -88L19 -88L37 -76L34 -66L-69 -79Z')
        stroke(ink,2,30,-65,27,-34)
      }
      wheel(-28,-6,27)
      wheel(9,4,32)
    })
  }
  function bird(x,y,s){
    at(x,y,s,s,()=>{
      path(black,'M1 1Q0 -14 -6 -11Q-10 -21 -18 -15Q-23 -10 -15 -8Q-19 2 1 3L21 -1L0 -3Z')
      path(clay,'M-17 -15L-30 -10L-18 -11Z',red,1)
      oval(cream,-13,-13,1)
      stroke(line,1.5,-8,1,-8,7,-12,7)
    })
  }
  function roof(x,y,w,h,crest=false){
    at(x,y,w/200,h/51,()=>{
      path('#846642','M-85 -4L79 -4L102 40Q89 49 0 49Q-85 49 -102 42Z')
      for(let j=-9;j<=9;j++){
        stroke('#57452f',1.6,j*8.9,0,j*10.4,43)
        stroke('#bd965b',1.1,j*8.9+1.8,2,j*10.4+2.7,42)
        oval('#d4bb82',j*10.4,46,2.2,2.4,ink,.9)
      }
      fill('#4c3b2d',-84,-9,168,6)
      stroke(gold,1.1,-84,-5,84,-5)
      both(()=>{
        path(crest?cream:'#735139','M73 -4Q87 -7 84 -24L91 -21Q99 -8 83 3L102 36L108 27Q111 48 93 42L73 5Z')
        oval(ochre,79,-4,4,4,ink)
      })
    })
  }
  function shed(x,y,w,h,crest=false){
    for(const dx of [-.46,.46]){
      fill(ink,x+w*dx-4,y+29,10,h-19)
      fill(crest?cream:'#b79565',x+w*dx-2,y+29,6,h-20)
    }
    stroke(umber,4,x-w*.49,y+h+8,x+w*.49,y+h+8)
    roof(x,y,w,Math.min(58,w*.2),crest)
  }
  function cook(x,y,s,c=red){
    at(x,y,s,Math.abs(s),()=>{
      path(c,'M-8 16L-20 35L-16 73L20 78L15 27L7 19Z')
      path(cream,'M-15 57L15 59L28 106H-26Z',line)
      for(let i=-2;i<3;i++)stroke(umber,1.3,5*i,65,i*10,103)
      stroke(black,2.5,-16,56,15,58)
      path(c,'M-18 38Q-13 63 29 48L28 37L2 42L-6 33')
      path(cream,'M20 37L29 37L31 54L22 53Z')
      path(flesh,'M31 39L44 40L49 44L36 45L29 48Z',line)
      portrait(0,0,.49,0,1,true)
      stroke(ink,1.5,-10,23,3,32,11,23)
    })
  }
  function jar(x,y,r){
    at(x,y,r/20,r/20,()=>{
      path('#bd9356','M-15 0Q-26 13 -14 32L12 32Q27 14 15 0Z')
      oval(ink,0,0,15,5,cream,1.6)
      pen(umber,1.2,'M-19 12Q0 18 19 12M-18 16Q0 23 18 16')
    })
  }
  function kitchen(){
    at(0,64,1.25,1.25,()=>{
      // Three hands around a raised hearth. The dogs are in the forecourt.
      at(0,0,1,1,()=>{
        path('#c9a564','M22 138L135 85L251 90L244 203L35 264Z')
        stroke(ink,4,60,149,60,237,225,173,226,96)
        path('#604631','M5 151L157 57L254 68L261 117L207 109L45 167Z')
        for(let j=0;j<14;j++)stroke('#c5a56c',1.8,17+j*10,146-j*6,46+j*11,163-j*3.7)
        for(let j=0;j<5;j++)stroke(ink,1,155+j*17,60,210+j*11,107)
        stroke('#443427',5,53,154,56,256,224,193,223,106)
        stroke(pale,1.4,57,154,58,253,221,193,220,107)
        bird(176,56,.68)
        cook(91,136,.56)
        path('#f7dfac','M26 179L125 155L185 142L184 186L40 241Z',line)
        path('#d5a15c','M62 211L185 166L185 189L62 241Z',line)
        path('#7e2c1b','M131 214L131 196Q146 179 159 188L159 203Z')
        path('#e57525','M134 211L134 196L139 202L145 187L149 200L156 192L154 204Z',null)
        path('#35291b','M112 137L166 122Q179 161 149 168Q123 174 112 137Z')
        oval('#d5c391',139,130,28,6,ink,1.4,-.25)
        pen('#ece4bc',2.4,'M133 124Q153 112 138 97M145 119Q155 100 152 97')
        stroke(ink,2.4,147,132,184,147)
        cook(209,127,-.51,'#b06142')
        cook(177,181,-.45,pine)
        path('#7e562f','M112 177L113 164Q144 180 166 157L166 166Z',line)
        stroke(ink,2,158,201,142,198)
        stroke(ink,1.4,140,128,113,155)
        path('#efd6a0','M25 179L27 247L64 245L70 168L44 158Z')
        fill('#5d3e22',39,201,20,44)
        path(cream,'M12 188L44 160L80 182L62 184L44 172L23 190Z')
        for(let j=0;j<2;j++)at(82+j*141,267-j*22,j?-.36:.43,.4,()=>{
          path(umber,'M-49 -29L-51 -38L-39 -30L-31 -37L-31 -23L-22 -12L20 -9Q36 -4 42 -20Q44 -30 33 -27Q29 -24 36 -23Q25 -20 25 -28C27 -40 59 -31 42 -11L28 1L30 19H22L17 4H-19L-24 19H-32L-30 -13L-57 -23Z')
          oval(black,-43,-26,2.5)
        })
      })
      shed(358,102,130,142,true)
      bird(350,90,.68)
      for(let i=0;i<4;i++)at(315+30*i,138,1,1,()=>{
        pen(ink,1.75,'M0 -12L0 15Q-10 19 -4 28Q7 30 4 21')
        path(i%2?russet:'#ac5233','M0 26L6 34Q-3 46 6 61L4 80Q-10 79 -7 55Q-10 39 0 26Z',line)
        pen('#dd9062',1.1,'M-2 38Q-1 67 1 70')
      })
      shed(609,120,323,155)
      fill('#9a7750',610,149,5,129)
      bird(661,110,.77)
      cart(557,236,.81,true)
      cart(734,236,.71)
      alpha(.48,()=>cart(619,295,.46))
    })
  }
  function well(){
    path('#a84828','M32 461L217 396L413 469Z',line)
    pen(ink,7,'M80 447Q102 172 56 102Q68 60 80 122M58 91L312 48')
    pen(cream,2.2,'M80 446Q94 276 74 173M85 88L288 56')
    stroke(ink,3,17,381,213,170,125,245,286,91)
    stroke(ink,2.8,287,55,287,354)
    oval(olive,87,274,10,10,ink)
    cook(338,322,-.95)
    cook(386,383,-.65,olive)
    jar(135,362,26)
    jar(167,331,21)
    jar(338,392,24)
    jar(158,422,26)
    path('#826340','M204 364H292L268 333H180Z',ink,3.5)
    path('#dab576','M204 364H292V418H204Z',ink,3.5)
    path('#b69362','M204 364V418L180 391V333Z',ink,2)
    for(let i=0;i<10;i++)stroke(umber,1.25,211+i*8,367,208+i*8,415)
    oval('#59442c',286,342,8,6,cream)
    path('#a57e4d','M188 440L308 438L333 447L308 460H187L169 450Z')
  }
  tile('hearth',1000,625,kitchen)
  tile('water',440,594,well)
  tile('mill',355,590,()=>{
    shed(177,105,290,322,true)
    cook(80,225,1.56)
    cook(262,292,-1.1,pine)
    path('#644534','M46 396L153 380L209 356L252 390L131 422L35 420Z')
    path('#dfbd83','M211 397L290 376L309 411L245 438Z')
    oval(ink,263,406,17,12)
    stroke(ink,7,100,271,154,316,85,406)
    jar(64,387,24)
  })
  tile('horses',356,584,()=>{
    shed(183,172,335,234)
    for(let i=0;i<3;i++)animal(185-i*42,276+i*26,-1.14,[olive,red,ochre][i],0,true,.25)
    stroke(line,10,136,393,301,329)
    stroke(line,3,148,390,150,427,279,393,279,342)
  })
  tile('oxen',425,564,()=>{
    shed(216,169,372,225)
    animal(142,260,1.05,black,1,true)
    animal(302,328,1.18,umber,1,true,.45)
    stroke(line,14,52,281,248,355)
    stroke(gold,7,48,280,248,355)
    stroke(line,4,67,292,67,322,228,387,229,351)
  })
  // Costumes and instruments shared by the reception and the processional bands.
  function horn(){
    path(ochre,'M8 16C49 7 55 -23 45 -40L63 -52Q92 1 9 21Z',ink,1.7)
    stroke(ink,3,39,-38,67,-56)
    pen(cream,1.9,'M24 13Q62 -1 57 -32')
    stroke(red,2.8,48,-32,64,-42)
  }
  function drum(x,y,r){
    at(x,y,r,r,()=>{
      path(red,'M-23 -17L-4 -28Q19 -27 23 -11V21L4 28L-24 21Z')
      oval('#c0874a',-8,3,19,23,ink,1.5)
      oval(null,-8,3,16,20,red,2)
      for(let i=0;i<10;i++)oval(gold,15+Math.cos(i*.6)*7,Math.sin(i*.6)*20,1.1)
      stroke(ink,2,-8,5,20,-29)
      oval(russet,-8,3,3)
    })
  }
  // At the size of the remote ranks, faces are under twelve texels wide.
  function smallHead(x,y,size,maid,hat){
    at(x,y,size,Math.abs(size),()=>{
      path(flesh,'M-19 -7L16 -7L20 18Q23 35 8 43L-7 40L-20 21Z',line,1.5)
      path(black,maid?'M-19 16Q-48 -2 -31 -21L-15 -13Q-16 -37 -6 -38Q8 -39 10 -16Q34 -31 23 -6L16 4L12 -1L-18 3Z':
        hat?'M-18 22L-22 -31Q-19 -42 -3 -40L-5 -30L14 -32L11 -19L19 -15L17 0L-15 -1Z':
        'M-17 24L-21 -25L16 -16L17 0L-15 -1Z',null)
      stroke(ink,2.4,6,10,16,10)
      stroke(line,1.7,12,12,16,24,10,25)
      stroke(maid?red:ink,2,-4,30,7,28,16,30)
      if(!maid)stroke(ink,2,8,41,5,46,0,42)
    })
  }
  function person(x,y,s,job,coat=red){
    const k=job==='civil'||job==='maid', step=job==='march'||job==='drum'||job==='flute'
    at(x,y,s,Math.abs(s),()=>{
      if(k){
        path(coat,'M-19 53L-24 122Q-10 129 25 124L19 55Z')
        for(let j=-2;j<=2;j++)stroke(dark,1,j*7,61,j*9,122)
        stroke(ink,1.7,-21,121,20,122)
      }else both(i=>{
        at(0,64,1,1,()=>{
          path(ink,'M7 57L14 58L19 62L6 62Z')
          path(job==='drum'?'#c9b483':'#e1c494','M0 0L17 0Q23 29 14 57H6L0 30Z')
          pen(umber,1,'M7 39L15 44M9 34L17 40M6 53L15 51')
        },step?-.47:job==='horn'?-.22:0)
      })
      path(coat,'M-9 18L-17 24Q-24 38 -17 56L-23 80Q-1 83 20 80L16 49L17 27L9 20Z')
      stroke(job==='spear'?cream:ink,2.4,-21,77,17,78)
      path(cream,'M-13 22L3 36L11 21L16 24L4 42L-17 25Z',ink,1)
      stroke('#473325',2.7,-17,56,17,57)
      if(job==='maid'||job==='civil')stroke(pale,1,-12,36,-16,80)
      if(Math.abs(s)<1)smallHead(0,0,.52,job==='maid',k)
      else portrait(0,0,.50+.033*Math.cos(x),k?0:2,1,job==='maid',.052*Math.sin(y+x))
      if(job==='axe'||job==='civil'){
        pen('#e2a46f',1.05,'M-12 34L-8 37M-12 59L-18 74M-9 62L-10 77M7 59L13 76')
        pen('#612d1b',.96,'M-13 32L3 47M-10 59L-16 73M10 65L12 77')
      }
      if(job==='axe'){
        stroke(ink,2.3,21,20,21,106)
        path(black,'M14 17H29L33 26H14Z')
        path(coat,'M13 25Q25 29 24 57L16 59L9 49M-17 26Q-20 34 -14 41')
        path(cream,'M14 54L24 52L24 58L14 60Z',ink,.86)
        palm(19,52,.34)
      }else if(job==='civil'){
        tripleStandard(27,0,.56)
      }else if(job==='flag'||job==='spear'){
        stroke(ink,2.5,25,-56,25,113)
        path(cream,'M20 -53L25 -72L30 -53Z')
        if(job==='flag')path(red,'M24 -51Q2 -67 -42 -54L-65 -41L-23 -47L-45 -22L-4 -34L24 -22Z')
        else for(let i=0;i<4;i++)stroke(clay,2,25,-53,15+i*7,-38+i*2)
      }
      const raised=job==='flute'||job==='horn'
      path(coat,raised?'M-19 29L-12 52Q12 51 27 22L18 16L-2 33L-8 29':'M-18 31Q-25 53 -9 56L11 51L9 38L-8 43L-10 33')
      path(cream,raised?'M10 22L16 13L29 22L24 31Z':'M6 38L12 36L17 52L9 55Z')
      if(job==='flute')stroke(ink,3,10,17,43,38)
      if(job==='horn')horn()
      if(job==='drum'){
        stroke(ink,1.9,-19,27,27,63)
        drum(20,62,.94)
      }
      if(raised){
        oval(flesh,23,21,7,4,line)
        oval(flesh,job==='flute'?33:44,job==='flute'?31:6,5,5,line)
      }else if(Math.abs(s)<1)oval(flesh,19,43,8,3.5,line)
      else hands(18,43,.32)
    })
  }
  function reception(){
    stroke(line,2,1,309,610,309)
    for(let i=0;i<7;i++)person(53+i*80,81,1.67,i<3?i===1?'flag':'spear':'civil',i<3?[pine,ochre,black][i]:i%2?red:russet)
    alpha(.7,()=>{for(let i=0;i<8;i++)person(54+i*70,358,1.59,'axe',i%2?red:'#c78f62')})
  }
  function musicians(){
    stroke(ink,2,0,320,460,320)
    person(321,111,-1.56,'horn',cream)
    for(let i=0;i<3;i++){
      at(96+i*139,414,-1.7,1.7,()=>{
        path(cream,'M-19 42Q-41 80 -39 91L22 91Q36 61 13 43Z')
        for(let j=-3;j<=2;j++)stroke(red,1.4,j*6,52,j*9-6,90)
        path('#eac799','M-14 18Q-26 40 -22 66L19 65L16 21Z')
        stroke(pine,4,-16,19,3,34,13,20)
        portrait(0,0,.62,0,1)
        if(i===0)drum(26,46,.88)
        else if(i===1){
          stroke(ink,3,12,18,32,43)
          path(ochre,'M25 43L40 26L44 46L24 56Z')
        }else horn()
        stroke(ink,2,-17,29,-14,48,14,36)
        stroke(red,2,10,36,6,49)
        oval(flesh,14,33,6,3.4,line)
      })
    }
  }
  function bouts(){
    stroke(ink,1.7,0,322,492,322)
    for(let i=0;i<6;i++)person(45+78*i,366+i%2*5,-1.78,'axe',i%2?'#a5452d':'#9e5037')
    for(let i=0;i<2;i++)at(i?365:115,93,i?-.98:1,.95,()=>{
      path(pale,i?'M12 108Q8 138 40 158L58 192L47 204L72 211L82 204L76 189Q66 132 42 104Z':
        'M7 110Q31 135 62 119Q61 136 78 158L82 178Q89 182 105 175L95 162Q95 131 90 98Q80 87 43 95L26 80Z')
      path(pale,'M-29 98Q-36 136 -62 159L-87 199L-92 210Q-60 213 -58 207L-67 200Q-42 176 -16 159L12 118Z')
      path(pale,'M-16 16L-43 26L-62 55Q-84 53 -86 33L-80 13L-92 6L-102 22L-96 56Q-88 99 -55 84L-37 68L-25 105L26 97L30 47L48 36L67 3L70 -10L91 -17L87 -25L57 -25L39 2Q-2 15 -16 16Z')
      path('#833a29','M-34 92Q-7 104 26 86L43 107L16 127Q-18 116 -34 92Z')
      pen(line,1.7,'M-22 41Q-14 52 0 41Q5 51 22 40M-6 70L3 73M-86 189L-61 156M58 0L73 -10M-86 29L-98 23')
      pen(umber,1.4,'M-39 33Q-52 63 -64 62M-46 31Q-46 57 -69 69M28 25L42 20L59 1M-84 29L-88 45L-69 61M-83 191L-77 195M-68 203L-76 206')
      pen(line,1.15,'M-90 14L-95 26M-86 12L-91 23M56 -18L74 -20M62 -14L82 -21M67 -11L83 -16M-65 210L-66 205M-69 211L-70 204')
      stroke(umber,1,-14,50,-17,61,-12,72)
      stroke(umber,1,12,52,7,65,15,78)
      portrait(-1,-2,.91,3,1,false,i ? .13:-.08)
      oval(black,-11,-25,8)
      for(let j=0;j<12;j++)stroke(ink,.72,-12+j*2,29+j%3,-10+j*2,43+j%3)
    })
  }
  function shields(){
    for(let j=0;j<5;j++)at(54+104*j,145,1,1,()=>{
      stroke(ink,3,29,-77,29,252)
      path(pine,'M22 -82L29 -121L35 -82Z')
      for(let k=0;k<8;k++)stroke(red,2.9,29,-78,18+3*k,-45+6*rand())
      path('#322b24','M-36 47Q-34 15 -3 13Q30 12 31 50Q19 113 30 182C45 271 -55 267 -34 182Q-21 119 -36 47Z',red,5)
      path(black,'M28 -96L15 -90L11 -76L18 -82L28 -84Z')
      alpha(.62,()=>{
        stroke(clay,2,-23,47,-15,121,-23,209,-1,228,19,206,15,124,20,51,-2,27,-23,47)
        oval(ochre,-2,135,7,9,red)
      })
    })
  }
  tile('court',610,624,reception)
  tile('band',460,630,musicians)
  tile('bouts',490,734,bouts)
  tile('arms',520,578,shields)
  function concert(){
    for(let i=0;i<3;i++)at(155+216*i,180,1.45,1.46,()=>{
      path(blend(0,81,0,139,0,'#c7874f',1,'#e9c999'),'M-28 73Q-67 85 -49 128C-38 140 21 124 48 130Q57 125 55 111Q55 93 29 81Z')
      pen(line,1.4,'M-42 125Q-16 131 4 121L26 119M-41 119Q-28 113 -22 85M5 106Q22 122 44 121')
      pen(cream,1.5,'M-36 124Q-9 125 0 120M11 105Q20 117 31 118')
      const coat=[russet,ochre,'#84523e'][i]
      path(coat,'M-14 40Q-41 48 -41 88L-47 108Q-30 116 36 106L26 53L11 37Z')
      path(i===0?red:i===1?'#cc9957':'#a56a42','M-16 46L3 61L19 47L26 78Q16 105 13 106L-37 106Q-19 95 -20 82Z',null)
      stroke(ink,2.5,-31,97,3,95,25,98)
      pen(line,1.1,'M-29 53L-5 69L-13 92M-3 72L17 54M-20 61Q-17 78 -27 90')
      path(cream,'M-19 40L4 59L20 41L26 51L4 69L-26 49Z')
      portrait(0,-1,1,0,1,false,[.072,-.06,.133][i])
      path(coat,['M21 51Q31 48 33 81L38 92L17 104L13 79Z','M24 49Q22 56 43 39L52 52Q29 96 14 79Z','M21 52Q38 68 43 67L40 81L16 74Z'][i])
      pen(cream,2.2,['M13 88L30 85','M29 50L44 59','M32 64L29 77'][i])
      if(i===0){
        path('#633821','M-62 109L79 82L85 103L-56 128Z')
        for(let j=0;j<6;j++)stroke('#ecc891',.74,-59,111+j*2.9,78,85+j*2.9)
        for(let j=0;j<14;j++)stroke(ochre,1,-38+j*7,120-j*1.42,-35+j*7,107-j*1.42)
        path(coat,'M-37 59Q-49 82 -28 98L-7 98L-11 80L-23 70')
        path(cream,'M-25 84L-8 75L-4 96L-20 101Z')
        palm(-13,100,.77,-.25)
        palm(25,92,.73,.39)
      }else if(i===1){
        stroke(ink,10,9,86,65,13)
        stroke(gold,6,9,86,65,13)
        oval('#b68a4f',4,88,29,25,ink,1.9,-.5)
        stroke(red,1.8,0,99,64,17)
        for(let j=0;j<4;j++)stroke(cream,.88,-6+j*3,94,60+j*1.2,18)
        path(coat,'M-31 50Q-57 70 -21 95L-9 80L-13 68L-20 65')
        path(cream,'M-22 87L-12 70L-6 81L-16 96Z')
        palm(43,45,.69,.29)
        palm(-7,86,.77,-.35)
      }else{
        stroke(ink,6,12,31,68,98)
        stroke(gold,2.5,13,34,67,99)
        path(coat,'M-35 57C-52 85 8 109 31 62L12 48L-2 65L-21 60')
        path(cream,'M9 52L17 47L30 60L16 71Z')
        palm(25,48,.71,-.16)
        palm(40,64,.72,.21)
      }
      pen(dark,1.7,'M-30 57L-24 86M-25 54L-19 76M-26 119L-34 127')
    })
    // Crossed feet and clapping hands, as in the first record of the east wall.
    at(866,163,1.19,1.18,()=>{
      path('#c59360','M-32 74Q-36 103 12 141L44 175L42 186L15 176L-44 129L-57 89Z')
      path('#e0b17b','M-4 74L23 74Q34 112 16 128L-44 181L-59 178L-37 163Q-18 134 -27 120Z')
      pen(red,2.6,'M-40 153L-25 164M-43 158L-30 168M19 164L30 155M22 167L33 158')
      path('#a75630','M-54 169L-74 181Q-77 190 -47 185L-39 175M30 170L41 186L18 185L11 178L24 179Z')
      path(red,'M-23 29Q21 29 35 83Q5 110 -47 80Z')
      path('#78503b','M-17 36Q-48 30 -58 14L-76 21Q-49 60 -13 60Z')
      path('#a85734','M18 47Q-44 93 -65 33L-48 23L-29 43L15 24Z')
      path('#b56b43','M-64 33Q-83 10 -81 -6L-72 -8L-56 6L-46 18L-49 23Z')
      path('#ca8151','M-58 34Q-72 20 -74 4L-71 -7L-49 10L-47 19Z')
      pen(line,.94,'M-62 21L-70 -1M-58 14L-65 -2M-67 19L-73 2M-57 19L-53 10')
      pen(dark,1.5,'M-10 64L-26 65L-37 61M1 34L-14 54L-33 51M18 48L-8 61M-32 101L-14 116M-11 106L1 136M-27 147L-11 156')
      path('#af6637','M-19 7Q-28 27 -15 38Q4 46 9 23L8 4Z')
      path('#cf8454','M-20 11L-28 18L-18 21L-21 28Q2 37 4 15Z',line)
      oval(ink,-15,13,3,2)
      for(let i=0;i<11;i++)oval(black,-18+i*3.3,-3+Math.abs(i-4)*1.6,5+rand()*4,6+rand()*4,line)
      stroke(ink,4,-39,71,26,78)
      pen(cream,2.1,'M-39 85L25 93M-58 36L-49 25')
    })
  }
  tile('concert',1040,576,concert)
  // The eastern procession reads from right to left, towards the return gallery.
  const cloaks=[russet,red,'#a14b30',ochre,'#723929',pine,'#8c492d',cream]
  function rider(x,y,s,role,j){
    const armed=role==='armour', female=role==='maid'
    at(x,y,s,s,()=>{
      const c=armed?'#ba8050':cloaks[(j+1)%cloaks.length]
      animal(0,0,1,[umber,russet,ochre,'#cf986b',pine][j%5],armed?2:0,false,.28+(j%4)*.18)
      path(red,'M-33 -21L-22 -34H23L28 -15L17 -10L-24 -12Z')
      path(c,'M-17 -71L3 -70L16 -24Q-14 -13 -35 -22L-19 -41Z')
      path('#dcc08b','M-19 -27Q-45 -19 -25 20L-14 22L-12 -9L12 -20Z')
      path(black,'M-30 20L-13 19L-14 29L-44 28L-34 25Z')
      stroke(dark,2,-17,-63,-3,-55,3,-64)
      smallHead(-9,-86,-.46,female,!armed)
      if(armed){
        for(let i=-3;i<=3;i++)stroke(line,1.4,4*i-5,-61,5*i-6,-23)
        for(let i=0;i<5;i++)stroke(dark,1.5,-23,-60+i*7,8,-60+i*7)
        path('#c69455','M-21 -82Q-22 -103 -5 -106Q6 -101 5 -87L-1 -72L-4 -87Z')
        stroke(red,2.5,-20,-91,5,-93)
        for(let i=0;i<5;i++)pen(ink,3,'M-7 -106Q'+(i*8-15)+' -156 '+(i*14-27)+' -119')
        stroke(ink,2.8,-23,3,-70,-133)
        path(black,'M-75 -128L-78 -151L-65 -130Z')
      }
      if(role==='parasol'){
        stroke(ink,2,-35,-124,-30,-25)
        path('#cdb580','M-83 -107Q-59 -143 -34 -131Q-13 -138 14 -107Q-17 -118 -34 -105Q-64 -120 -83 -107Z')
      }
      if(role==='flag'){
        stroke(ink,2,-32,-136,-31,-37)
        path(red,'M-31 -132Q20 -142 66 -102L27 -111L67 -73Q31 -100 -32 -103Z')
      }
      if(role==='drum')drum(-41,-39,.73)
      if(role==='horn')at(-9,-86,-.5,.5,horn)
      path(c,'M3 -56Q-9 -34 -34 -53L-38 -41Q-13 -23 10 -40')
      oval(flesh,-37,-48,6,4,line)
    })
  }
  function parade(){
    const step=(x,y,s,job,i)=>person(x,y,-s,job,cloaks[(i*5+1)%8])
    for(let j=0;j<3;j++){
      for(let i=0;i<5;i++){
        const x=92+i*179+(j===0?25:0), y=105+j*197
        rider(x,y,.72+(i%2)*.04,'rider',i+j)
        step(x+61,y-72,.79,'march',i+3*j)
      }
    }
    for(let i=0;i<8;i++){
      step(976+40*i,52,.63,'spear',i+4)
      step(940+44*i,491,.77,'march',i+3)
      stroke(ink,2,906+i*44,545,970+i*44,509)
      path(clay,'M'+(901+i*44)+' 537l52 -13l3 10l-54 14Z')
    }
    for(let i=0;i<5;i++){
      rider(1330+89*i,103,.74,'armour',i)
      rider(1380+90*i,542,.79,'armour',i+1)
    }
    for(let i=0;i<5;i++)rider(1801+86*i,103,.74,i===4?'flag':'rider',i)
    for(let j=0;j<2;j++)for(let i=0;i<4;i++){
      const x=952+(i%2)*125+j*60, y=209+j*148+(i>1?52:0)
      step(x,y,.57,'march',i+3)
      if(i<2){
        stroke(black,3,x-6,y+17,x+72,y+20)
        path(ochre,'M'+(x+16)+' '+(y+16)+'q18 -65 35 0Z',ink)
        drum(x+33,y+41,.83)
      }
      step(x+60,y,.63,'drum',i)
    }
    for(let i=0;i<8;i++)step(1184+i*40,182,.58,'spear',i+2)
    for(let i=0;i<9;i++)step(1156+i*42,242,.63,i<4?'march':'spear',i)
    for(let i=0;i<14;i++)step(1340+i*44,152,.57,i%2?'flute':'spear',i)
    for(let i=0;i<7;i++){
      step(1190+i*48,347,.67,'flute',i+2)
      step(1201+i*47,416,.67,'march',i+5)
    }
    rider(895,301,.78,'flag',6)
    rider(1282,301,.72,'flag',5)
    for(let j=0;j<4;j++)for(let i=0;i<4;i++){
      rider(1965+i*82,208+j*98,.76,['rider','parasol','drum','horn'][j],i+j)
      if(i===3)step(2250,149+j*99,.57,'march',i)
    }
    for(let i=0;i<4;i++)rider(1926+i*93,568,.78,'maid',i)
    // Banner, ox, axle, hood and rider are separate drawings.
    stroke(ink,4,1512,318,1512,128)
    path(black,'M1509 127L1554 118L1569 234L1548 220L1513 227Z')
    scroll('聖上幡',1535,153,22,'#eb5637')
    step(1537,267,.78,'march',3)
    animal(1641,323,.91,'#c6aa76',1,false,.39)
    stroke(red,4,1568,305,1804,326)
    stroke(ink,2,1570,315,1778,336)
    wheel(1739,316,37)
    path('#b97f48','M1668 299L1775 268L1882 297L1836 326L1707 335Z')
    stroke(ink,6,1810,295,1819,235,1587,235,1639,308)
    stroke(russet,3,1759,298,1611,252)
    at(1772,274,.87,.87,()=>{
      path(red,'M-39 47Q-26 3 -30 -17L13 -16L36 47Z')
      path(cream,'M-29 -11L-12 7L5 -13L13 -5L-20 25Z')
      portrait(-10,-44,.88,1,-1)
      fan(-31,15,.75)
      hands(-22,18,.7)
    })
    path('#ded09d','M1553 192L1780 192L1934 232L1816 225L1593 225Z')
    stroke(line,4,1565,203,1783,203,1894,228)
    stroke(line,4,1577,214,1785,214,1840,225)
    wheel(1805,318,56)
    for(let i=0;i<9;i++)step(1546+i*42,351,.66,i<5?'march':'flute',i)
    for(let i=0;i<2;i++)for(let j=0;j<10;j++)step(1482+j*46+13*i,413+48*i,.61,j%3?'march':'spear',i+2*j)
    for(let i=0;i<2;i++)for(let j=0;j<3;j++)step(1829+37*j,241+i*57,.68,j?'maid':'march',j)
  }
  tile('parade',2304,976,parade)
  tile('return',1160,446,()=>{
    // Abraded northern continuation. Individual positions no longer identifiable.
    for(let j=0;j<3;j++)for(let i=0;i<8;i++){
      const x=69+i*142,y=67+j*91
      alpha(.10+rand()*.25,()=>rider(x,y,.54,'rider',i+j))
      alpha(.08+rand()*.18,()=>person(x+58,y-48,-.47,'march',pine))
    }
  })
  tile('pavilion',906,155,()=>{
    alpha(.64,()=>{
      for(let i=0;i<2;i++)at(294+i*175,11+i*16,1,.76,()=>{
        shed(0,36,288,105,true)
        fill('#bd975e',-112,77,224,38)
        for(let j=-4;j<=4;j++)stroke(line,3,j*24,68,j*24,145)
        stroke(ink,4,-122,115,123,115)
        roof(0,34,306,36,true)
      })
    })
  })
  // The lotus petals on the end slabs are outlined. The returns on the capitals
  // instead carry flowers in profile, in both red and dark pigment.
  function lotus(x,y,r,colour=red){
    at(x,y,r/100,r/100,()=>{
      for(let i=0;i<8;i++)at(0,0,1,1,()=>{
        path('#49332318','M0 -23Q-22 -60 0 -94Q23 -63 0 -23Z',ink,1.4)
        pen(line,1.2,'M0 -44L0 -85')
      },i*pi/4)
      for(let i=0;i<8;i++)at(0,0,1,1,()=>{
        path('#b94d2523','M-6 -10C-25 -44 -47 -68 -9 -87L0 -101L9 -87C43 -72 26 -46 6 -10Z',colour,3)
        pen('#eaaf6f',1.7,'M3 -21Q53 -71 3 -89')
      },i*pi/4+pi/8)
      oval('#b4522c',0,0,16,16,dark,1.5)
      oval(gold,0,0,11,11,cream,1)
      for(let j=0;j<8;j++)oval(dark,7*Math.cos(j*pi/4),7*Math.sin(j*pi/4),1.4)
    })
  }
  function leafFace(colour){
    at(135,119,1,1,()=>{
      both(()=>{
        path('#f0d6a26e','M0 -2Q66 -13 93 -76Q66 -48 27 -68L0 -33Z',colour,5)
        pen(colour,3,'M9 -16Q61 -28 73 -54M2 -4Q56 8 62 -12Q36 -7 31 -19')
      })
      path('#e8c590','M0 -5Q-56 -47 0 -114Q53 -52 0 -5Z',colour,5)
      pen(colour,2,'M0 -8Q-25 -49 0 -92Q26 -50 0 -8')
      oval(colour,0,-4,19,6)
    })
  }
  function mask(type){
    const c=type===2?'#516451':type===0?'#dac493':'#c39963'
    fill('#ae9366',0,0,288,152)
    at(144,82,1,1,()=>{
      both(()=>{
        path(c,'M0 -54Q24 -70 64 -46L103 -67L91 -26Q73 -24 58 -9Q66 47 0 64Z',line,2)
        for(let i=0;i<6;i++){
          at(0,i*7,1,1,()=>{
            pen(ink,2,'M49 -15Q80 -38 110 -23')
            pen(pale,2.5,'M53 -12Q75 -28 101 -21')
          })
        }
        path('#e9d6a6','M7 -5Q18 -36 64 -30Q45 -4 17 -4Z',ink,2.6)
        oval('#51674d',35,-18,9,10,ink,1.5)
        pen(umber,.9,'M17 -14Q37 -32 55 -26M21 -7Q47 -9 58 -23M43 -35L58 -38M48 -39L80 -47')
        oval(black,34,-19,4)
        oval(cream,32,-22,1.7)
        path(type===1?'#754326':cream,'M4 -11Q14 -41 80 -51Q92 -51 103 -66Q91 -39 70 -39Q30 -38 4 -11Z',ink,2.2)
        pen(ink,2,'M7 -30Q14 -45 50 -50M7 5Q36 5 68 -20')
      })
      path(cream,'M-48 15Q-47 0 -29 9Q0 24 31 8Q51 1 48 18Q44 65 0 59Q-48 63 -48 15Z',ink,2.1)
      path('#392b22',type===0?'M-39 15Q0 40 39 15Q35 37 30 40L13 46L-9 45L-31 39Q-42 28 -39 15Z':'M-43 11Q0 34 43 12Q38 60 0 53Q-36 55 -43 11Z')
      path('#8b4029','M-17 42Q-7 31 0 37Q10 31 16 42Q-4 47 -17 42Z',null)
      both(()=>{
        path(cream,'M21 22L36 14Q34 27 24 39Z',line,1)
        path(cream,'M10 45L19 44L17 38Z',line,.65)
        pen(umber,1.3,'M36 4Q47 4 48 24Q44 36 42 41M5 8Q31 25 33 6M25 52Q35 46 36 42')
        pen(ink,2.4,'M0 -26Q2 -17 9 -5C31 5 6 14 3 5Q1 2 8 1')
        for(let j=0;j<3;j++)path(cream,'M'+(j*6)+' 24l5 -1l-1 7l-4 1Z',line,.8)
        pen(red,1.8,'M36 4Q18 18 11 14')
      })
    })
  }
  for(let j=0;j<3;j++)tile('mask'+j,288,152,()=>mask(j),'trim')
  tile('leaf',270,145,()=>leafFace(red),'trim')
  tile('leafDark',270,145,()=>leafFace(black),'trim')
  tile('lotus',504,504,()=>{
    lotus(252,252,166)
    for(let j=0;j<4;j++)at(252,252,1,1,()=>{
      pen('#a7423090',5,'M-100 -184L-71 -184M60 -184L95 -184')
      alpha(.57,()=>floret(-189,-187,11,ink))
    },j*pi/2)
    pen('#251b0f86',1.35,'M4 452L212 343L504 252M7 253L119 316L204 371L365 505')
  })
  tile('sky',584,432,()=>{
    lotus(292,216,107)
    alpha(.59,()=>{
      oval(red,110,213,38,38,russet,2)
      oval(cream,476,213,39,39,ink,2)
      for(const d of [-1,1])for(let j=0;j<7;j++){
        oval(ink,140+50*j,210+d*(115+24*Math.sin(j)),4.1)
      }
    })
  })
  tile('scroll',1100,99,(w,h)=>{
    fill('#735440',0,0,w,h)
    for(let i=0;i<5;i++)at(i*220,0,1,1,()=>{
      pen('#c3ac81',13,'M-2 53C52 -3 106 99 171 66Q224 41 180 23C145 4 115 30 144 42Q158 46 160 32M44 38C72 6 127 17 114 45C102 62 80 47 98 34M191 59Q211 71 222 51')
      pen('#eadab2',3.6,'M-2 49C64 0 117 100 173 61Q224 31 169 18M54 38Q123 5 104 50')
      path('#d69a64','M39 40Q10 22 34 9Q12 6 5 9L11 20Q-1 13 -17 9L8 41Z',ink,1.3)
      path('#a54427','M94 61Q59 58 54 81Q106 87 94 61Z',ink,1.2)
      pen(ink,1.9,'M-2 58Q34 18 88 63Q136 94 178 68M74 75Q80 62 94 66')
      pen(gold,3,'M0 9L219 9M1 90L222 90')
    })
  },'trim')
  tile('stone',474,353,null,'stone')
  tile('slab',480,510,null,'slab')
  tile('floor',488,488,(w,h)=>{
    for(let j=0;j<17;j++)stroke('#3c24181d',.65,rand()*w,j*30,rand()*w,j*26)
  },'slab')
  tile('shaft',158,518,(w,h)=>{
    for(let i=0;i<145;i++){
      const x=rand()*w,y=rand()*h
      stroke(i%2?'#ffdc9f21':'#2c1d131f',.5+rand()*5,x,y,x+(rand()-.5)*5,y+rand()*85)
    }
    fill(blend(0,0,0,h,0,'#32190780',.16,'#00000000',.81,'#00000000',1,'#290e0583'),0,0,w,h)
  },'stone')
  // One sRGB atlas, two batches. Shading is baked on the stone, including the
  // underside of the roof. No lights, shadows or texture files are required.
  const [map,rects]=atlas()
  const mat=new T.MeshBasicMaterial({map,vertexColors:true,side:T.DoubleSide})
  let xyz=[],uv=[],rgb=[]
  function flush(name){
    const geo=new T.BufferGeometry()
    for(const [id,a,n] of [['position',xyz,3],['uv',uv,2],['color',rgb,3]])
      geo.setAttribute(id,new T.Float32BufferAttribute(a,n))
    geo.computeBoundingSphere()
    const mesh=new T.Mesh(geo,mat)
    mesh.name=name
    root.add(mesh)
    xyz=[];uv=[];rgb=[]
  }
  const quadUV=[[0,0],[1,0],[1,1],[0,1]]
  function facet(points,surface,value=1,coords=quadUV){
    let [x,y,w,h]=rects[surface]
    if(surface==='stone'&&points.length===4&&coords===quadUV){
      // Preserve the grain scale on very long headers and narrow reveals.
      const d=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1],a[2]-b[2])
      const aspect=d(points[1],points[0])/d(points[3],points[0])
      const sw=Math.min(1,Math.max(.06,aspect*.75)),sh=Math.min(1,Math.max(.06,1.333/aspect))
      x+=rand()*w*(1-sw)
      y+=rand()*h*(1-sh)
      w*=sw
      h*=sh
    }
    const order=points.length===4?[0,2,1,0,3,2]:[0,2,1]
    for(const i of order){
      xyz.push(...points[i])
      uv.push(x+w*coords[i][0],y+h*coords[i][1])
      const exposure=typeof value==='number'?value:value[i]
      const rock=surface==='stone'||surface==='floor'||surface==='shaft'||surface==='slab'
      rgb.push(exposure,exposure*(rock?1.013:.996),exposure*(rock?1.043:.964))
    }
  }
  function wall(x,z,X,Z,b,t,surface='stone',value=1){
    facet([[x,t,z],[X,t,Z],[X,b,Z],[x,b,z]],surface,value)
  }
  function level(x,X,z,Z,y,surface,value,underside=false){
    if(underside)facet([[x,y,Z],[X,y,Z],[X,y,z],[x,y,z]],surface,value)
    else facet([[x,y,z],[X,y,z],[X,y,Z],[x,y,Z]],surface,value)
  }
  // Slabs use world-facing side names. North faces are viewed looking south.
  function block(x,X,z,Z,b,t,faces={},v=1){
    function side(s,x0,z0,x1,z1,d){
      if(faces[s]===false)return
      const k=faces[s]||'stone'
      const f=k==='stone'?v*d:k==='slab'?v*.82:v
      wall(x0,z0,x1,z1,b,t,k,[f*.82,f*.86,f*.98,f*.94])
    }
    side('S',x,Z,X,Z,1.01)
    side('E',X,Z,X,z,.83)
    side('N',X,z,x,z,.68)
    side('W',x,z,x,Z,.75)
    if(faces.U!==false)level(x,X,z,Z,t,faces.U||'stone',v*1.22)
    if(faces.D!==false)level(x,X,z,Z,b,faces.D||'stone',v*(faces.D ? .94:.46),true)
  }
  function foundation(x,X,z,Z){
    block(x,X,z,Z,-.245,-.171,{},.19)
    block(x,X,z,Z,-.171,-.018,{D:false},.54)
  }
  const frontPosts=[-1.65,-.51,.81]
  const backPosts=[-1.795,-.9,.038,.967,1.986]
  const nearPosts=[
    ...frontPosts.map(x=>[x,-1.526]),[1.996,-1.526],[-.87,1.355],[.87,1.355],
    [-1.982,-.561],[-1.982,.543],[3.05,-.892],[3.05,-.03]
  ]
  function paving(x,X,z,Z,y,n,m,b=-.018){
    function light(u,v){
      const rim=Math.min(u-x,X-u,v-z,Z-v)
      let power=.9-.44*Math.exp(-6*rim)
      for(const [px,pz] of nearPosts)power*=1-.74*Math.exp(-7*((u-px)**2+(v-pz)**2))
      return power
    }
    block(x,X,z,Z,b,y-.009,{D:false},.31)
    for(let i=0;i<n;i++)for(let j=0;j<m;j++){
      const width=(X-x)/n,depth=(Z-z)/m
      const u=x+i*width,v=z+j*depth, h=y-rand()*.0016
      const gain=.82+.12*rand(),dx=width-.006,dz=depth-.006
      const cols=Math.max(2,Math.ceil(dx/.29)),rows=Math.max(2,Math.ceil(dz/.29))
      const flip=rand()<.5,turn=rand()<.5
      block(u+.003,u+width-.003,v+.003,v+depth-.003,y-.009,h,{U:false,D:false},.44)
      for(let ix=0;ix<cols;ix++)for(let iz=0;iz<rows;iz++){
        const cells=[[ix,iz],[ix+1,iz],[ix+1,iz+1],[ix,iz+1]]
        const pts=[],tones=[],coords=[]
        for(const [cx,cz] of cells){
          const a=cx/cols,d=cz/rows
          const ax=u+.003+dx*a,az=v+.003+dz*d
          pts.push([ax,h,az])
          tones.push(light(ax,az)*gain)
          coords.push([flip?1-a:a,turn?1-d:d])
        }
        facet(pts,'floor',tones,coords)
      }
    }
  }
  const s=-1.90, e=2.98, f=1.365, a=-1.365, h=2.055
  const w=-2.10, we=-3.80, ez=3.17, ex=4.41
  const rz=-4.925, nz=-5.065, end=-5.755, open=-.965
  // Vestibule, front hall, asymmetrical annexes, rear hall and L-shaped gallery.
  foundation(w,ez,nz,1.56)
  foundation(-2.55,ez,-5.946,nz)
  foundation(-3.99,w,-1.87,1.69)
  foundation(ez,4.60,-1.926,1.444)
  foundation(-1.27,1.27,1.56,4.26)
  paving(s,e,a,f,0,3,2)
  paving(s,1.90,rz,a,.21,3,2)
  paving(1.90,2.11,-1.605,a,.21,1,1)
  paving(2.11,e,nz,a,0,1,3)
  paving(-2.36,e,end,nz,0,4,1)
  paving(we,w,-1.68,1.50,.17,1,2)
  paving(ez,ex,-1.736,1.254,.14,1,2)
  paving(-1.085,1.085,1.88,4,.008,2,2)
  paving(-.76,.76,f,1.88,.088,1,1)
  paving(-.76,.76,4,4.26,.044,1,1)
  paving(w,s,-.628,.61,.17,1,1)
  paving(e,ez,open,.033,.14,1,1)
  block(-1.085,-.76,f,1.88,-.018,h,{E:'slab',N:false},.81)
  block(.76,1.085,f,1.88,-.018,h,{W:'slab',N:false},.81)
  block(s,-1.085,f,1.56,-.018,h,{N:false},.81)
  block(1.085,e,f,1.56,-.018,h,{N:false},.81)
  // Continuous orthostats around the jambs.
  wall(-.76,f,s,f,0,h,'band')
  wall(e,f,.76,f,0,h,'court')
  block(-1.27,-1.085,1.56,4.0,-.018,2.495,{E:'arms'},.85)
  block(1.085,1.27,1.56,4.0,-.018,2.495,{W:'arms'},.85)
  for(const sign of [-1,1]){
    const u=sign===1 ? .76:-1.27
    block(u,u+.51,4,4.26,-.018,2.495,{N:'slab'},.78)
  }
  // Plain pivoted stone leaves, shown open to make the passage legible.
  for(const sign of [-1,1]){
    const x=.704*sign,z=4.085, angle=sign>0 ? .645:.94
    const corner=(u,v,y)=>[x+sign*(u*Math.cos(angle)-v*Math.sin(angle)),y,z-u*Math.sin(angle)-v*Math.cos(angle)]
    const lo=.052,hi=2.482,d=sign>0 ? .765:.75
    const ring=y=>[corner(-.059,0,y),corner(.059,0,y),corner(.059,d,y),corner(-.059,d,y)]
    const A=ring(hi),B=ring(lo)
    facet(A,'stone',.95)
    for(let i=0;i<4;i++){
      const k=(i+1)%4
      facet([A[i],A[k],B[k],B[i]],i%2?'slab':'stone',i%2?(sign===1 ? .62:.78):.93)
    }
    block(x-.038,x+.038,z-.04,z+.04,.044,lo,{},.58)
    block(x-.038,x+.038,z-.04,z+.04,hi,2.495,{},.64)
  }
  // West portrait room.
  block(w,s,.61,1.50,-.018,h,{E:'left',W:'slab'},1.06)
  block(w,s,-1.68,-.628,-.018,h,{E:'right',W:'keeper'},1.06)
  block(we,w,1.50,1.69,-.018,h,{N:'woman'},1.12)
  block(we,w,-1.87,-1.68,-.018,h,{S:'slab'},.90)
  block(-3.99,we,-1.87,1.69,-.018,h,{E:false},.90)
  wall(we,1.50,we,-1.68,.17,h,'seated',1.14)
  block(s,s+.154,-.628,.61,-.018,.083,{U:'floor'},.78)
  // East annexe. The outer gallery and the mill share one thickness of stone.
  block(e,ez,.033,1.254,-.018,h,{W:false,E:'horses'})
  block(e,ez,1.254,1.56,-.018,h,{W:false})
  wall(e,.033,e,f,0,h,'bouts',1.05)
  wall(e,f,e,1.56,-.018,h,'stone',.84)
  block(e,ez,-1.736,open,-.018,h,{W:false,E:'mill'})
  block(e,ez,end,-1.736,-.018,h,{W:false})
  wall(e,end,e,open,0,h,'parade',1.12)
  block(ez,ex,1.254,1.444,-.018,h,{N:'oxen'})
  block(ez,ex,-1.926,-1.736,-.018,h,{S:'water'})
  block(ex,4.60,-1.926,1.444,-.018,h,{W:false},.88)
  wall(ex,-1.736,ex,1.254,.14,h,'hearth',1.14)
  block(e-.135,e,open,.033,-.018,.066,{U:'floor'},.78)
  // The rear floor is raised. No reconstructed coffin or access through a wall.
  block(w,s,nz,-1.68,-.018,h,{E:'slab'},.83)
  block(1.90,2.11,rz,-1.605,-.018,h,{W:'concert',E:'slab'},1.06)
  block(s,2.11,nz,rz,-.018,.802,{N:'pavilion',S:'slab'},.91)
  block(s,2.11,nz-.033,rz+.031,.802,.836,{},.85)
  block(-2.55,-2.36,end,nz,-.018,h,{E:'slab'},.74)
  block(-2.55,w,nz,-4.91,-.018,h,{},.73)
  block(-2.55,ez,-5.946,end,-.018,h,{S:'return'},.82)
  function shaft(x,z,b,t,r,n){
    const p=(i,y,d)=>{
      const a=((i+.5)/n)*tau
      return [x+d*Math.cos(a),y,z+d*Math.sin(a)]
    }
    const d=r*.5/Math.cos(pi/n)
    for(let i=0;i<n;i++){
      const q=.69+.29*Math.sin((i+1)*tau/n+.7)
      facet([p(i,t,d*.95),p(i+1,t,d*.95),p(i+1,b,d),p(i,b,d)],'shaft',[q*.80,q*.77,q*.98,q*.89])
    }
  }
  function head(x,z,b,t,width,mark,side){
    const rings=[[0,.55],[.10,.57],[.32,.64],[.56,.80],[.72,.97],[1,1]]
    const p=(x0,z0,v)=>[x+x0*width*.5,b+(t-b)*v,z+z0*width*.5]
    for(let j=1;j<rings.length;j++){
      const [v,k]=rings[j-1],[V,K]=rings[j]
      const uv0=[[(1-K)*.5,1-V],[(1+K)*.5,1-V],[(1+k)*.5,1-v],[(1-k)*.5,1-v]]
      const value=.64+.42*V
      facet([p(-K,K,V),p(K,K,V),p(k,k,v),p(-k,k,v)],mark||'stone',value,uv0)
      facet([p(K,-K,V),p(-K,-K,V),p(-k,-k,v),p(k,-k,v)],'stone',value*.74,uv0)
      for(const i of [-1,1]){
        facet([p(K*i,K*i,V),p(K*i,-K*i,V),p(k*i,-k*i,v),p(k*i,k*i,v)],side||'stone',value*(i>0 ? .95:.87),uv0)
      }
    }
    const r=width/2,d=width*.275
    level(x-r,x+r,z-r,z+r,t,'stone',1.13)
    level(x-d,x+d,z-d,z+d,b,'stone',.60,true)
  }
  function column(x,z,y,w,key,shape='oct',side='leaf'){
    const bracket=shape==='bracket'||shape==='cross'
    const t=h-(bracket ? .243:0),b=t-w*(bracket ? .94:.9)
    shaft(x,z,y,b,w,shape==='oct'?8:4)
    head(x,z,b,t,w*(bracket?1.58:1.72),key,side)
    if(bracket){
      const cross=shape==='cross'
      function seat(u,r,depth,lo,hi,k){
        const dx=cross?0:u,dz=cross?u:0
        const rx=cross?depth:r,rz=cross?r:depth
        block(x+dx-rx,x+dx+rx,z+dz-rz,z+dz+rz,lo,hi,{},k)
      }
      const span=cross ? .67:1
      seat(0,.167*span,.105,t,t+.046,.87)
      seat(0,.246*span,.108,t+.046,t+.121,.98)
      for(const j of [-1,1]){
        seat(j*.187*span,.042*span,.054,t+.121,t+.147,.76)
        seat(j*.187*span,.055*span,.066,t+.147,t+.184,.9)
        seat(j*.187*span,.069*span,.078,t+.184,h,1.03)
      }
    }
  }
  // First three supports are octagonal, fourth is square with a bracket arm.
  for(const [j,x] of frontPosts.entries())column(x,-1.526,.206,.307,'mask'+(j%2),'oct',j===1?'leafDark':'leaf')
  column(1.996,-1.526,.206,.196,'mask1','bracket')
  for(const [j,x] of backPosts.entries())
    column(x,-4.998,.836,.182,[null,'mask0','mask0','mask2',null][j],'square',null)
  for(const x of [-.87,.87])column(x,1.355,0,.17,null,'bracket',null)
  for(const z of [-.561,.543])column(-1.982,z,.17,.128,null,'cross',null)
  for(const z of [-.892,-.03])column(3.05,z,.14,.122,null,'cross',null)
  flush('chambers')

  // Parallel ledges followed by two sets of four stone corner slabs.
  function triangleSlab(A,B,C,y,Y){
    const p=(q,v)=>[q[0],v,q[1]]
    const tris=[A,B,C]
    facet(tris.map(q=>p(q,y)),'stone',[.60,.49,.79],[[0,1],[.5,0],[1,1]])
    facet(tris.map(q=>p(q,Y)),'stone',1,[[0,1],[.5,0],[1,1]])
    for(let j=0;j<3;j++){
      const u=tris[j],v=tris[(j+1)%3]
      wall(u[0],u[1],v[0],v[1],y,Y,'stone',j===2 ? .88:.69)
    }
  }
  function coffer(x,X,z,Z,b,y,n,dx,dz,id,paint=false){
    let lo=b
    for(let i=0;i<n;i++){
      const k=i===0 ? .048:dx,d=i===0 ? .048:dz
      const B=b+(y-b)*(i+1)/(n+2),u=i===0 ? .115:.064
      const c=paint&&i===0?'scroll':'stone'
      const v=i===0 ? .90:.928-i*.052
      // Inner edge, soffit and body of each course.
      block(x-u,X+u,z-u,z+d,lo,B,{S:c},v)
      block(x-u,X+u,Z-d,Z+u,lo,B,{N:c},v)
      block(x-u,x+k,z+d,Z-d,lo,B,{E:c},v)
      block(X-k,X+u,z+d,Z-d,lo,B,{W:c},v)
      x+=k;X-=k;z+=d;Z-=d;lo=B
    }
    let p=[[x,z],[X,z],[X,Z],[x,Z]]
    const mid=([a,b],[u,v])=>[(a+u)*.5,(b+v)*.5]
    for(let stage=0;stage<2;stage++){
      const q=p.map((a,i)=>mid(a,p[(i+1)%4]))
      const t=stage===0?(lo+y)*.5:y
      for(let j=0;j<4;j++)triangleSlab(q[(j+3)%4],p[j],q[j],lo,t)
      p=q;lo=t
    }
    const r=(X-x)*.25+.06,d=(Z-z)*.25+.06
    block((x+X)*.5-r,(x+X)*.5+r,(z+Z)*.5-d,(z+Z)*.5+d,y,y+.14,{D:id||'stone'},1.1)
  }
  block(-1.27,1.27,1.365,1.88,h+.003,2.50,{},.92)
  block(-1.27,1.27,4,4.26,2.495,2.74,{},.83)
  block(s,2.11,-1.605,a,h+.003,2.31,{S:'scroll'},.95)
  block(w,s,-.628,.61,h+.003,2.214,{},.84)
  block(e,ez,open,.033,h+.003,2.214,{},.85)
  block(s,2.11,nz,rz,h+.003,2.30,{},.84)
  coffer(-1.085,1.085,1.88,4,2.495,3.488,3,.085,.078)
  coffer(s,e,a,f,h,3.47,4,.409,.086,'sky',true)
  coffer(s,1.90,rz,-1.605,h,3.01,3,.153,.069,'lotus',true)
  coffer(we,w,-1.68,1.50,h,2.92,3,.07,.37,'lotus',true)
  coffer(ez,ex,-1.736,1.254,h,3.11,3,.052,.434)
  const galleryLift=(2.50-h)/2
  for(let j=0;j<2;j++){
    const p=j*.07
    for(const u of [2.08+p,e-.122-p])
      block(u,u+.122,nz,a,h+j*galleryLift,h+(j+1)*galleryLift,{},.86)
    for(const v of [end-.024+p,nz-.09-p])
      block(-2.36,e,v,v+.114,h+j*galleryLift,h+(j+1)*galleryLift,{},.87)
  }
  block(e,ez,end,nz,h,2.50,{},.80)
  block(-2.55,-2.36,end,nz,h,2.50,{},.78)
  block(2.077,3.074,nz,a,2.50,2.628,{},.87)
  block(-2.403,3.074,end-.048,nz,2.50,2.628,{},.86)
  flush('ceiling')
const caption=[
    '안악3호분의 실측 치수와 발굴 도판을 바탕으로 한 복원도입니다. 색과 지워진 선, 일부 건축 세부는 추정했습니다.',
    'A study of Anak Tomb No. 3 based on published dimensions and excavation plates. Colours, missing lines and some architectural details are interpretive.'
  ]
  const views=[
    {
      label:['천장을 걷어 낸 석실','Open chambers'],
      note:['가까운 쪽이 남쪽 입구입니다. 두 곁방 사이의 앞방에서 널방 오른쪽으로 회랑이 이어집니다.',
        'The entrance is at the near, southern end. A gallery wraps around the east and north sides of the burial chamber.'],
      position:[2.16,13.44,5.47],target:[.21,.78,-.62],fov:44.5,mode:'orbit',hide:['ceiling']
    },
    {
      label:['앞방의 돌기둥','Stone columns'],
      note:['널방 앞의 세 팔각기둥과 오른쪽 네모기둥을 비교해 보세요. 주두 정면에는 귀면, 옆면에는 연꽃이 보입니다.',
        'Three octagonal pillars stand beside a square one on the right. Their capitals carry masks at the front and lotuses on the sides.'],
      position:[.125,1.31,1.27],target:[.23,1.298,-2.29],fov:59,mode:'look'
    },
    {
      label:['두 장하독과 묵서','Guards and inscription'],
      note:['서쪽 곁방 양옆의 장하독이 서로 마주 봅니다. 왼쪽 머리 위 묵서의 영화 13년은 서기 357년입니다.',
        'Two guards face each other across the western doorway. The inscription above the left guard gives a date corresponding to 357 CE.'],
      position:[.50,1.093,.006],target:[-2,1.058,-.014],fov:52,mode:'look'
    },
    {
      label:['서쪽 곁방의 남성상','Portrait beneath a canopy'],
      note:['주미를 든 인물 옆으로 크기가 다른 시종들이 서 있습니다. 무덤의 주인이 누구인지는 견해가 갈립니다.',
        'Attendants of different sizes flank the seated figure holding a ceremonial whisk. The tomb owner’s identity remains disputed.'],
      position:[-2.045,1.132,-.081],target:[-3.80,1.111,-.09],fov:64,mode:'look'
    },
    {
      label:['남벽의 여성상','Woman on the south wall'],
      note:['평상 위 여성이 서벽 쪽으로 몸을 돌렸습니다. 장막의 술과 옷의 꽃무늬, 시녀가 받친 향로를 보세요.',
        'The seated woman turns towards the west wall. Look for tassels, floral silk and an attendant carrying a censer.'],
      position:[-2.896,1.113,-.393],target:[-2.98,1.128,1.50],fov:55,mode:'look'
    },
    {
      label:['부엌과 살림채','Kitchen and outbuildings'],
      note:['왼쪽부터 부엌과 고깃간, 수레 보관소입니다. 북벽에는 우물, 남벽에는 외양간이 있습니다.',
        'From left to right are the kitchen, meat store and carriage shed. Turn to the north for the well or south for the oxen.'],
      position:[2.895,1.121,-.371],target:[4.41,1.144,-.307],fov:68,mode:'look'
    },
    {
      label:['수박희와 의장대','Contest and honour guard'],
      note:['맞선 두 장사 아래에 도끼를 든 부월수가 줄지어 있습니다. 오른쪽 남벽에는 입구를 향한 의장대가 보입니다.',
        'A row of axe bearers stands beneath two contestants. On the south wall to the right, the honour guard faces the entrance.'],
      position:[.887,1.226,-.955],target:[2.697,1.139,.823],fov:49,mode:'look'
    },
    {
      label:['널방의 무악도','Music and dance'],
      note:['세 악사와 다리를 교차해 춤추는 인물입니다. 훼손이 커서 초기 조사 기록을 바탕으로 선을 보완했습니다.',
        'Three musicians accompany a dancer with crossed legs. Early records inform this interpretation of a heavily damaged scene.'],
      position:[-.498,1.218,-3.24],target:[1.9,1.271,-3.27],fov:53,mode:'look'
    },
    {
      label:['모줄임과 겹연꽃','Corbels and lotus'],
      note:['네 귀퉁이에 돌을 걸쳐 천장을 좁혔습니다. 맨 위 덮개돌에는 붉은 꽃잎 여덟 장 사이로 검은 꽃잎이 솟습니다.',
        'Diagonal slabs reduce the opening in two stages. Pointed dark petals alternate with eight red petals on the capstone.'],
      position:[.104,1.04,-1.918],target:[.003,2.422,-3.521],fov:67,mode:'look'
    },
    {
      label:['동쪽 회랑의 대행렬','Procession in the east gallery'],
      note:['검은 깃발 뒤에 소가 끄는 수레가 보입니다. 악대와 기병의 행렬은 북쪽으로 이어지며 인원과 간격은 추정입니다.',
        'An ox cart follows the black banner. Musicians and cavalry continue north. The number and spacing of figures are approximate.'],
      position:[2.18,1.405,-1.245],target:[2.98,1.463,-2.134],fov:63,mode:'look'
    }
  ]
  return {root,views,caption}
}
