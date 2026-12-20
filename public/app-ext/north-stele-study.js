// Pukkwan Victory Monument. The slab is in metres. The two drawn impressions
// follow the layout of the National Museum of Korea's pair, Gu 9431.
// The letterforms are new drawings. Blank and abraded areas carry no text.
export function build(T) {
  const root = new T.Group(), exhibits = [], views = [];
  const { PI, cos, sin, sqrt, min, max, abs, floor, hypot, round } = Math;
  const tau = 2 * PI, mix = (a,b,t) => a + (b-a)*t;
  const clamp = v => min(1,max(0,v));
  const smooth = v => v*v*(3-2*v);
  const rgb = hex => new T.Color(hex).toArray();
  const shade = (c,f) => [c[0]*f,c[1]*f,c[2]*f];
  const tint = (a,b,w) => [mix(a[0],b[0],w),mix(a[1],b[1],w),mix(a[2],b[2],w)];
  const blend = (a,b,w) => a.map((n,i)=>mix(n,b[i],w));
  const axis = (x,y,z) => new T.Vector3(x,y,z);
  function group(name) {
    const g = new T.Group();
    g.name = name;
    root.add(g);
    exhibits.push(g);
    return g;
  }
  const tablet=group('slab'), roof=group('crown'), base=group('plinth');
  const leaves=group('impressions'), process=group('rubbing'), comparison=group('supports');
  function hash(i,j,seed=0) {
    let n = Math.imul(i,0x27d4eb2f) ^ Math.imul(j,0x165667b1) ^ seed;
    n = Math.imul(n ^ n>>>15,0x85ebca6b);
    n = Math.imul(n ^ n>>>13,0xc2b2ae35);
    return ((n ^ n>>>16)>>>0)/4294967296;
  }
  function noise(x,y,seed=31,mask=-1) {
    const i=floor(x),j=floor(y),u=smooth(x-i),v=smooth(y-j);
    const a=i&mask,b=j&mask,c=(i+1)&mask,d=(j+1)&mask;
    return mix(mix(hash(a,b,seed),hash(c,b,seed),u),mix(hash(a,d,seed),hash(c,d,seed),u),v);
  }
  function map(pixels,w,h,tile=false) {
    const tex=new T.DataTexture(pixels,w,h);
    tex.colorSpace=T.SRGBColorSpace;
    tex.generateMipmaps=true;
    tex.minFilter=T.LinearMipmapLinearFilter;
    tex.magFilter=T.LinearFilter;
    tex.anisotropy=4;
    if(tile)tex.wrapS=tex.wrapT=T.RepeatWrapping;
    tex.needsUpdate=true;
    return tex;
  }
  function mineralGrain() {
    const n=384,p=new Uint8ClampedArray(n*n*4);
    for(let j=0;j<n;j++)for(let i=0;i<n;i++){
      const u=i/n,v=j/n,k=(j*n+i)*4;
      const mica=hash(i,j,21), pore=hash(i,j,82);
      const cloud=noise(u*16,v*16,39,15), warm=noise(u*8,v*8,2,7);
      const salt=noise(u*128,v*128,7,127);
      const v0=217+36*(cloud-.5)+45*(salt-.5)+42*(mica-.5)+21*(pore-.5)+
        (mica>.956?25:mica<.022?-41:0)-(pore<.026&&salt<.47?38:0);
      p[k]=v0+11*warm;p[k+1]=v0+4;p[k+2]=v0+11-12*warm;p[k+3]=255;
    }
    return map(new Uint8Array(p.buffer),n,n,true);
  }
  const mineral=mineralGrain();
  const stone=new T.MeshStandardMaterial({vertexColors:true,map:mineral,
    bumpMap:mineral,bumpScale:.00052,roughness:.92,side:T.DoubleSide});
  const dark=new T.MeshLambertMaterial({vertexColors:true,side:T.DoubleSide});
  const fibre=new T.MeshStandardMaterial({vertexColors:true,map:mineral,
    roughness:.97,side:T.DoubleSide});

  // Independent indexed grids meet at sharp arrises. A shared batch keeps the
  // many small scales, ribs, letters and edge mouldings cheap to rotate.
  function batch(parent,name,material=stone) {
    const pos=[],color=[],uv=[],indices=[];
    const vertex=(x,y,z,c,u=x*3.6+z*1.95,v=y*3.6-z*2.8)=>{
      const n=pos.length/3;
      pos.push(x,y,z);
      color.push(c[0],c[1],c[2]);
      uv.push(u,v);
      return n;
    };
    const mesh=()=>{
      const g=new T.BufferGeometry();
      for(const [key,data,size] of [['position',pos,3],['color',color,3],['uv',uv,2]])
        g.setAttribute(key,new T.Float32BufferAttribute(data,size));
      g.setIndex(indices);
      g.computeVertexNormals();
      const m=new T.Mesh(g,material);
      m.name=name;
      parent.add(m);
      return m;
    };
    const cell=(i,j,k,l,flip)=>{
      if(flip)indices.push(i,k,j,i,l,k);
      else indices.push(i,j,k,i,k,l);
    };
    const grid=(nx,ny,fn,flip=false)=>{
      const p=pos.length/3;
      for(let j=0;j<=ny;j++)for(let i=0;i<=nx;i++){
        vertex(...fn(i/nx,j/ny,i,j));
        if(i&&j){
          const l=p+(nx+1)*j+i;
          cell(l-nx-2,l-nx-1,l,l-1,flip);
        }
      }
    };
    const quad=(a,b,c,d,flip=false)=>cell(vertex(...a),vertex(...b),vertex(...c),vertex(...d),flip);
    const tri=(a,b,c)=>indices.push(vertex(...a),vertex(...b),vertex(...c));
    // Keep every vertex within one grid interval of a cut. Long runs on the
    // smooth stone can share a coarser strip without opening a seam.
    function relief(w,h,depth,point) {
      const samples=new Float32Array((w+1)*(h+1)),active=new Uint8Array(samples.length);
      for(let j=0;j<=h;j++)for(let i=0;i<=w;i++){
        const value=depth(i/w,j/h);
        const k=(w+1)*j+i;
        samples[k]=value;
        if(value>0)for(let r=max(0,j-1);r<=min(h,j+1);r++){
          const s=(w+1)*r;
          active.fill(1,s+max(0,i-1),s+min(w,i+1)+1);
        }
      }
      let previous;
      for(let j=0;j<=h;j++){
        const row=[];
        for(let i=0;i<=w;i++){
          const k=j*(w+1)+i;
          if(i===w||!(i%9)||active[k])
            row.push([i,vertex(...point(i/w,j/h,samples[k]))]);
        }
        if(previous){
          for(let a=0,b=0;a<previous.length-1||b<row.length-1;){
            if((previous[a+1]?.[0]??w+1)<=(row[b+1]?.[0]??w+1)){
              indices.push(previous[a][1],previous[a+1][1],row[b][1]);
              a++;
            }else{
              indices.push(previous[a][1],row[b+1][1],row[b][1]);
              b++;
            }
          }
        }
        previous=row;
      }
    }
    return {mesh,grid,quad,tri,relief};
  }
  function sample(t,values) {
    const k=t*(values.length-1),i=min(values.length-2,floor(k));
    return mix(values[i],values[i+1],k-i);
  }
  function along(t,nodes) {
    const s=t*(nodes.length-1),i=min(nodes.length-2,floor(s)),f=s-i;
    const a=nodes[max(0,i-1)],b=nodes[i],c=nodes[i+1],d=nodes[min(nodes.length-1,i+2)];
    return b.map((v,k)=>v+.5*f*(c[k]-a[k]+f*(2*a[k]-5*v+4*c[k]-d[k]+f*(3*(v-c[k])+d[k]-a[k]))));
  }
  // Smooth sweeps for the carved crest, its beards and overlapping claws.
  function roll(b,nodes,color,sides=7,intervals=0,ratio=1) {
    nodes=nodes.map(([x,y,z,r,t=1])=>[x,y,z,r,t]);
    const count=intervals||nodes.length-1, points=[];
    for(let i=0;i<=count;i++)points.push(intervals?along(i/count,nodes):nodes[i]);
    let ref;
    const rings=points.map(([x,y,z,r,t=1],i)=>{
      const ahead=axis(...points[min(i+1,count)]),behind=axis(...points[max(0,i-1)]);
      const w=ahead.sub(behind).normalize();
      ref=ref||(abs(w.z)<.9?axis(0,0,1):axis(1,0,0));
      const h=axis().crossVectors(ref,w).normalize();
      ref=axis().crossVectors(w,h).normalize();
      return [x,y,z,max(.00014,r),t,h,ref];
    });
    b.grid(sides,count,(u,v,i,j)=>{
      const [x,y,z,r,t,h,n]=rings[j],s=r*sin(tau*u)*ratio,c=r*cos(tau*u);
      return [x+c*h.x+s*n.x,y+c*h.y+s*n.y,z+c*h.z+s*n.z,shade(color,t)];
    });
  }
  function oval(b,x,y,z,a,h,d,c,n=10,m=6,angle=0) {
    const co=cos(angle),si=sin(angle);
    b.grid(n,m,(u,v)=>{
      const q=PI*(v-.5)*.971,s=a*cos(tau*u)*cos(q),t=h*sin(q);
      return [x+s*co-t*si,y+s*si+t*co,z-d*sin(tau*u)*cos(q),shade(c,.77+.23*v)];
    });
  }
  // Title in seal script, in reading order. Each path is a start point and
  // quadratic control/end pairs, on a 100 by 116 design grid.
  const seals=[
    ['北',[
      [18,8,36,6,36,12,39,73,28,108],
      [36,26,17,25,13,44,8,57,9,81],
      [81,6,59,5,59,11,57,74,69,108],
      [59,25,79,25,83,42,89,60,89,81]
    ]],
    ['關',[
      [45,7,13,6,12,9,8,12,11,26,13,67,8,87],
      [11,18,30,18,45,18],[41,19,42,28,38,29,24,31,12,30],
      [56,6,86,6,87,10,90,11,89,22,87,71,91,86],
      [55,18,71,18,89,18],[58,18,59,27,64,29,75,31,88,30],
      [32,35,32,36,32,39],[63,35,63,37,63,39],
      ...[32,64].flatMap(x=>[
        ...[39,59].map(y=>[x,y,x-11,y-1,x-11,y+5,x-11,y+12,x-5,y+11,
          x+11,y+12,x+11,y+6,x+11,y-1,x,y]),[x,50,x,55,x,59]]),
      [33,70,35,96,28,110],[17,79,25,82,33,81],
      [63,70,62,89,68,110],[64,81,72,81,78,78]
    ]],
    ['大',[
      [50,5,50,7,50,9],
      [22,56,12,21,24,13,30,8,50,9,75,8,80,17,88,26,81,56],
      [39,10,43,62,32,109],[63,10,58,65,69,109]
    ]],
    ['捷',[
      [28,5,20,17,22,32,27,85,18,109],
      [10,22,13,37,23,37,34,36,37,22],
      [10,55,14,72,24,71,33,71,37,54],
      [49,10,62,17,80,10],
      [48,24,76,21,80,27,84,30,81,42,78,49,68,49,56,49,49,50],
      [41,38,67,35,81,38,85,39,87,42],
      [63,6,64,40,64,75],[64,65,81,65,81,57],
      [49,60,49,75,54,75,73,76,77,82,83,90,88,108]
    ]],
    ['碑',[
      [34,11,8,8,9,14,12,70,7,89],
      [21,24,21,41,21,56,21,64,27,63,34,63,34,54,35,37,35,23],
      [21,37,27,37,35,37],[65,7,65,9,65,11],
      [56,33,44,35,44,22,45,9,65,10,88,9,85,22,83,35,75,34],
      [53,22,65,22,76,22],[65,22,66,36,56,41,42,49,42,85],
      [79,43,61,68,70,110],
      [64,50,51,74,73,76,80,79,86,61]
    ]]
  ];

  // Hand-drawn running script. Two hexadecimal digits locate a point on the
  // writing square. A component name followed by two points reuses its strokes
  // within a smaller rectangle. Repeated characters receive separate pressure.
  const strokes={
    一:'26e5',
    二:'34b3 1dec',
    三:'34c3 57a6 1dec',
    十:'16e5 718f',
    口:'233d 23d2cc 3dcc',
    日:'323e 32d1ce 37b6 3ddc',
    月:'434a2e 43d1debb 47b6 4aca',
    曰:'233d 23d2cd 49a7 3dcc',
    人:'82765a1e 78abed',
    大:'16e5 82775b1e 78aced',
    土:'36c5 728d 1eec',
    王:'23d2 47b6 728c 1dec',
    木:'26e5 718e 76591d 88aded',
    山:'717c 353d d4cd 3ccd',
    石:'24e2 83591b 686d 67d5cc 6ddc',
    言:'6183 14d3 46b5 48b7 5a5e 5ababd 5ebd',
    門:'121e 127176 1463 1666 9297 92e1eecc 94d4 97c6',
    金:'815419 84b6e6 57b6 39c8 778d 3a6c c99b 2edc',
    隹:'614418 464e 92a4 45e3 47b6 4aca 4dec 949d',
    氵:'3164 1658 3e79',
    扌:'14d3 616b5d3c 1ad7',
    彳:'c19727 d59a1d 798e',
    又:'14d3a96c1e 468bed',
    心:'391c 646a8cddeb 8397 b6ea',
    言旁:'4272 15d4 37b6 39a8 4a4e 4acabd 4ebd',
    小:'718e5b 4619 96dc',
    刂:'435a a1bdbf9b',
    宀:'7193 3417 34e3c6',
    九:'71675a2e 25a39bbcecea',
    鳥:'7143 4347 43c2c5 45a4 47e6 49e8debc 2a1e 5b6e 8b9d bacc',
    羊:'3254 c194 25d4 47b7 29d9 758f',
    足:'口21b6 868c 89d8 392e 498cee',
    走:'土12e7 878d 88c8 4a2e 4b8dee',
    斤:'c134 34391d 37e5 879f',
    西:'15d3 353d 3494dd 64cc58 367a 6ced',
    耳:'13e2 434d b2be 46a5 49a8 1dca',
    臣:'232d 23d2 6365 27c5b8 29b8 696c 2ded',
    臼:'7134 343d 95d3ce 3766 9ac8 3ddc',
    禾:'a234 26e5 748e 754a1c 89db',
    寸:'17e6 a1ad9e7b 496b',
    爿:'6264 242666 3969 616a3e1f',
    文:'7184 16e4 b55c1e 548add',
    士:'17e5 728c 4dbd',
    田:'233d 23e2dd 37b7 738c 3ddc',
    戈:'16c4 5167aceeea b6792d a1d3',
    示:'34b3 18d5 838d5c 4a2d aacb',
    白:'7135 333e 33d2cc 47b7 3dcc',
    工:'25c3 758c 2dda',
    米:'3356 c296 17e6 718e 664a2d 99ed',
    歹:'13d2 624725 4686b84c1c 476b',
    有:'16d3 8255370a 676e 67c5debb 69b8 6bba',
    明:'口127d 3766 月71ef',
    朝:'十0085 日148a 十0a8f 月82ed',
    鮮:'5124 346345 田158a 2b1e 3c4e 5b6d 7a8c 羊71ef',
    國:'口10ee 戈52dd 口3689 3b89',
    咸:'35391d 35d3 戈50ee 4786 口489c b1d3',
    鏡:'金007f 立70f6 日75d9 995c4e b8bcdeedeb',
    道:'1244 1736293b 1c4b8cceed 6174 b184 44d3 8476 日56cb 58b7',
    壬:'b144 17e5 728c 3deb',
    辰:'d232382b1e 45b3 38d7 686eab ca9b 879bde',
    義:'羊10d8 我07ff',
    兵:'b143 434a 46b5 9699 1ae9 6b3e 9cdd',
    捷:'扌006f 54e3 919d 66d5c9 47f6 59c8 99d9 7a5d 7b9dee',
    碑:'石007d a183 7377 73d2d7 75c4 77d6 a3a6896a 4bfa aabe',
    在:'16d3 8364390b 474e a6ac 68d7 5dec',
    昔:'24c3 4246 b197 17e6 日47cd',
    之:'6284 2694b56a3c 1c5b9def',
    難:'1382 3134 6164 口1477 444b1e 2897 1a99 5a9c 隹70ef',
    其:'22d2 4249 b1a9 45a4 47a7 19f9 5b2d 9bce',
    力:'16c4cbae8c 72694c2e',
    戰:'口0044 口4184 田1488 454e 1a99 戈71ff',
    破:'石006c 74796c4e 74d3b5 9197 又66fe',
    賊:'貝116f 戈60ff 76c5 956d a8c9',
    雄:'2393 52461a 866a4c8a 769b 隹70ff',
    鳴:'口1268 鳥52fe',
    世:'18e5 424d 717a b1aa 79a9 4dec',
    者:'24b2 7276 17e6 d2a57a1d 日58ce',
    誦:'言旁007e 73d1b4 8495 757e 75c4dcca 77c7 7aca a5ae',
    不:'14c2 a4691d 778e 97db',
    倦:'61381a 373e 7184 d2a4 54d4 46f6 927749 a6eb 79ccba8a 7a7c9eedeb',
    若:'14d3 4136 b192 18e6 72571b 595e 59c8cc 5dbc',
    起:'走008f 83d1c6 86c5 868a9cceeb',
    單:'口1164 口81d4 田34ca 788f 1beb',
    微:'彳005f 山4196 4797 5a798c9b 593e b298 a6e4 d5aa8e a7bbee',
    全:'816419 83b6e7 57b6 49b9 878c 3ddd',
    勝:'月016e 7183 d2a4 65e4 67f7 92775a a7eb 69d8 998d5e d9cdaeab',
    克:'26d4 7176 口36b9 594b2d 899dcdeeeb',
    復:'彳004f 7254 63c1 日55c8 987a4b 7ac99c4e 7abeed',
    方:'6284 14d3 7467471d 67b6bdae9b',
    關:'門00ff 5346563868 a3859588b8 394b7b 6a6c4d 999d 9bbbba',
    北:'3364 626d 1c6a 919ccdeee9 e499',
    分:'614519 a2b5ed 4897bb9d8b 776a2e',
    首:'4365 b184 15e5 8677 日47cd 49b8',
    兩:'14e2 353e 35e4edbc 737e 543a 567b b599 b6cb',
    路:'足007e 9174 85d3a869 8698ec 口69dd',
    入:'5274b9ee 75693b1d',
    會:'825326 83a5e6 54b3 口25d8 5677 a687 7578 日48be',
    寧:'宀01e5 心34c7 口38da 5859 8889 1bea 7a8e6c',
    府:'7282 33d2 33492e 735a3b 676e 67e6 b3bdaa 698b',
    吏:'24d3 3639 36b4cb 39b8 72794c1e 499cde',
    也:'18e4d998 728b 444b6dcdeeeb',
    各:'615525 43c2784a1b 5588eb 口59be',
    州:'53593e 1738 949c 7688 d1de a6c8',
    城:'土006e 747a5e 74e3 78a7ab99 戈80ef',
    至:'23d2 6347b6 a5c7 土38ee',
    此:'545c 5976 323b 1d7b d793 919badceeeeb',
    貝:'3239 32c2b9 34a4 37b6 39b9 5a1e 9bdd',
    立:'6284 24d3 466b b58c 1deb',
    我:'725424 16d4 545c4e2c 1a88 9197acdedb c6996c b1d3',
    谷:'6225 a1d4 8567491b 86eb 口59be',
    間:'門00ff 日57bc',
    聞:'門00ff 耳37be',
    欣:'斤007f 9274 84d3b7 969a5d 99bbef',
    然:'4215 3483591b 2658 4975 a19669 74d3 96da b1e3 2b0d 5b6e 9bad cadd',
    從:'彳005f 625647 6498 b29677 b4e8 878d 89b8 593e 599cee',
    血:'8135 343c 34d2cc 646c 949c 1ded',
    誓:'扌0077 斤81f6 言17ef',
    募:'24e2 4144 a1a4 日44b7 78492c 18e7 97b9ed 力29de',
    得:'彳005f 日52c6 67d7 寸58ef',
    百:'14d3 7356 日35ce',
    餘:'金007e 816459 83b5e7 57b6 68e7 878e6d 593d aadd',
    邊:'1234 1636293b 2c5a8cee 6143 日43b6 47d5 5849 b7d8 方49cc',
    諸:'言旁006e 者52ff',
    公:'613618 a2b5ee 85693cbd aacd',
    使:'614419 464e 吏51ff',
    引:'126255 2565 2517696c5e4c b1ce',
    南:'14e3 7277 363e 36e5debd 5778 a688 48b8 4bca 888e',
    趣:'走007f 耳51b9 又98eb',
    川:'43492e 748c b2ce',
    軍:'2315 23d2c5 35c4 田46c9 728e 1bea',
    勢:'2462 4245 1484 3516 5586 1888 5759 九82e9 a6d9 力29de',
    稍:'禾007e 7294 c1a4 9196 858e 85d4ddcb 87c7 8aca',
    壯:'爿018e 土70f9 88db',
    爲:'2354 815916 36c3b6 56d5c8 47d8decc 2a1e 4b6e 8a9d bbdc',
    聲:'士0074 口0476 333618 又80e7 耳28ee',
    援:'扌005f d264 5476 8496 d4a7 67b6 58e7 87694d 又79fe',
    將:'爿006f 8595b1 94d2ba77 84a5 寸66ff',
    屯:'24d2 373ad7d4 717b9ddeea',
    塔:'土006f 54d3 6264 a1a4 917658 97ea 78c8 口69de',
    伏:'512418 364d 大31ef a1c3',
    七:'17e4 61697ddeea',
    千:'b144 17e5 738e',
    津:'氵005f 64b2b7 37f5 58c7 5aca 4cee 828e',
    臨:'臣006e 9265 73d2 口74b8 口69ad 口a9ee',
    溟:'氵005f 5346 53d2e5 日75bb aaab 3ceb 7c5e abde',
    年:'513416 43e2 57b6 5759 1ae9 838e',
    正:'24d2 748c 87d6 474c 1dec',
    端:'立006e 山51e6 47f7 977a 595e 59d8decd 898e b9be',
    吉:'士01e8 口38bd',
    行:'彳005f 72c1 47e5 a5ad8e7b',
    奏:'23d3 35b5 16e6 72552a 97ea 35c5 58b8 1aea 79694d1e 99cd',
    父:'614325 a2e5 c5895c1e 478bde',
    老:'25a3 6466 16d6 d1970c 595c7ddeeb d76a',
    以:'333b68 6286 d1a97c5d a8de',
    實:'宀01e5 45c4 37d6 49b8 4439 9489 b4ac 貝48be',
    訪:'言旁006e 方61ef',
    問:'門00ff 口57bc',
    前:'4354 b284 15e5 473e 47848d6b 5978 5b79 a6aa d4ddbd',
    故:'十0068 口267b a18569 94e3 c5b96e 89cded',
    事:'14e3 口34c6 48c7cc 1af9 4cbc 717d6f4d',
    蹟:'足007f 64d2 65c5 47e7 8288 貝68de',
    徘:'彳005f 74784d 4474 4777 4a7a a1be a4e3 a7d6 aada',
    徊:'彳005f 口41ee 口75bb',
    指:'扌006f 727597d5d3 d184 日78de',
    顧:'1261 口1376 381c 隹2689 93d2 b396 貝85ed',
    語:'言旁006f 五52d9 口79dd',
    長:'44d3 4446 47c6 48b8 19f8 494e9b c99b 89acde',
    幸:'35c4 7186 17e6 4759 b799 39ca 1ceb 7a8e',
    延:'225323 23674a1c 265b9dee c173 a3ab a6d5 767a 6ceb',
    安:'宀01e6 18d7 73498bcc b7996c2d',
    俱:'613419 464d 6369 63d2c9 65c5 67c7 69c9 4bea 8b5e bbee',
    碣:'石006e 日62c7 8547 66d6dfcc 996c a9bc 797dcc',
    遂:'1235 1736293c 1c5b9dee 5284 b194 45e4 9557 87989b8c6b 885a 995c d5b8 99da',
    伐:'613419 464e 戈52ef',
    鳩:'九007d 鳥71ff',
    材:'木007f 66e4 b1bdae8c b6995c',
    來:'26c4 727e 664a1e 78bbee 4619 476a b699 b7e9',
    請:'言旁006e 72b2 65c4 47e6 9196 686d 68c7decb 6ab9 6cca',
    系:'b153 734687 a47a4acb a9db 788e6d 5b2e aadc',
    銘:'金007f a18575 94d2a86c 85aa 口89ee',
    摧:'扌005e 山51d5 隹47ef',
    海:'氵005f 726537 63c1 674cdc 67c5cbba 39e7 8798 7a9b',
    洶:'氵005f 716546 72d2ddac 85ba a579 696bcac7',
    旣:'232b58 236366 2454 2665 285b 73d2 8569c8 b297693d a99caeedeb',
    平:'25d2 4667 c597 19f8 748e',
    爾:'15e3 644627 94b5e6 373e 37d5deca 738e 4869 5849 4b6c 6b4d 98b9 b799 9bbc ba9c',
    虫:'343a 34d3c9 3ac9 718d 1ecc aadd',
    天:'34c2 16d6 7266491e 76baee',
    蚕:'天00e7 虫27de',
    曲:'242d 24d3cc 27c7 2ccb 515b a19b',
    農:'曲00f8 辰18fe',
    厓:'b144 443a1e 土44d9 土49ee',
    刻:'4263 13a3 442767 74491b 784c0d 5b8e 刂72ff',
    詞:'言旁006f 72d1ddae8b 65b4 口67bb',
    用:'33382d 32d2decb 47b6 4ac9 738e',
    無:'614416 33e2 17e6 4a53 737a 939a c2ba 2aea 3b1e 5b6e 8b9e bade',
    窮:'宀01e5 6445 94c6 5336 464a 46747e6c 3777 1979 8a2e 95d4d8 97d8 9799dccb',
    申:'333b 33d2ca 37c5 3bca 728e',
    後:'彳004f a16494 d29868b7 b6d9 886b4c 79c8ac6e 79bcee',
    六:'6284 14d4 583d a7ed',
    五:'24c2 634d 47b5ac 1ded',
    中:'333b 33d2ca 3aca 718e',
    訓:'言旁006e 川61ff',
    夫:'35b3 18e7 72784b1e 88acee',
    守:'宀01e7 寸26ee',
    掌:'3253 8285 b184 宀03e7 口45b8 a94a 3bcb 1ddc 7a8f6d',
    樂:'白41a8 311324511747 c1a3b4e1a7d7 木19ef',
    院:'125137594a3a 121e 宀50f6 二66e9 896c4e b9bedeec',
    知:'3115 2484 1686 544b2e 578b 口84ed',
    製:'2213 2383 1584 2629 26868868 5159 a2a6 d1d8b7 889a 1be9 8a6b2d 6b6f9d ca9b 9bdd',
    敎:'2163 714516 1575 2384 4678595d3c 1b99 b185 a4d3 c49c7e 98abee',
    兼:'3254 b184 26e4 656c4e a5ae 47c6ca 19f8 4bcb 5b1e bbee',
    子:'33c287 76888b7e5d 18e7',
    侍:'613419 464e 土52e8 寸59ef',
    講:'言旁006e 74e3 65d5 48e6 8186 c2b6 676e 67d6ddcb 79ca 1bea a7ac',
    輔:'田1367 1271 1a79 424d 73d2 858d 84d4deac 96c6 99ca a1ab c1e2',
    德:'彳005f 十42e7 口55e8 8588 b5b8 4ae9 心4aee',
    撰:'扌005f 64828474 74758696 a2d1d3b3 b3b5ded5 68e7 787c c6bb 5bea 8b4e acde',
    通:'1244 1736293b 2c5b9dee 63c285 7395 656c 65c5dbba 68b7 6aba 959c',
    政:'正007d a18669 94e3 d4ba6d 879bee',
    曹:'15e3 5158 9198 3438 34c4b8 36b6 38b8 日49be',
    參:'6144b3 83a4 241565 a495d5 86532a 86eb 8759 a85b ba7c4e',
    議:'言旁006e 義50ff',
    彖:'6345c4 4536a6 26d6 765839 66898d6e5b 86592b 886b2e d6a9 a7baef',
    篆:'3114 2262 4354 9174 92e2 b2c4 彖14ef',
    散:'1272 3436 6164 1686 383e 37777d5b 3969 3b6a b18568 94d3 c4b98e 97abde',
    孝:'24c3 6265 17e6 d1a50b 子49ee',
    陵:'125137584939 121e 土52d6 7548 a5c7e7 7859 89caac5e 79ce',
    奉:'24d3 35b5 17e6 61541a 96e9 48b8 2bcb 1ddc 778f',
    書:'44c3c7 16e5 36c6 8189 39d8 1bfa 日4bbe',
    水:'1565491c 718c7e5c 86a9ed d398',
    則:'貝108f 刂81fe',
    陸:'115137594a3a 111e 土51d6 6537 a5c7e7 土68ee',
    焉:'正00d6 6648d8 473aeaddbc 2b0d 5b6d 8b9e bacb',
    史:'3438 34d3d7 38d7 71795c2e 488cdd',
    氏:'c134 343e78 37c5 8388bceeea',
    記:'言旁006e 83d1d7 77d7 778caddee8',
    雖:'口0175 虫057e 隹71ff',
    酋:'3254 a285 25d4 333d 35d4dc 656859 9498b9 3aba 3dcc',
    猶:'1254685c4e3c 512415 55280b 酋62ff',
    位:'613419 464e 立52ef',
    地:'土116e 也51ff',
    忠:'中13d9 心09ef',
    相:'木117e 日72ef 86c5',
    感:'咸10e9 心19ee',
    卒:'5284 14e4 654719 5678 a588 a6dd 1bea 788e',
    能:'411475 5375 272d 27666d5c 2969 2c6b 9295c6d5 d294 999cbdedeb d89b',
    合:'816419 83a5e7 56b5 口49bd',
    取:'耳008e 又72ff',
    萬:'15e3 4245 b2a5 田44b8 2a3e 29d8debb 787c 5dba aacb',
    曆:'d232372b1e 禾4497 禾93e7 日59cd',
    怒:'421577 1586 623717 又72e7 心18ef',
    與:'3214264a 2545 2847 626595 6291 68a799 b3d2ca b5d5 b8c8 1bea 6b2e acde',
    假:'613419 464e 646e 63939767 69a8 6b9a a2e1d6b6 又a6fe',
    驅:'馬016e 73e2 757eee 口86c8 口79ac 口b9dc',
    馬:'23c2 2339 35b4 37b6 39d9dcae 7278 2a1d 4a5d 7b8d aabc',
    都:'者108e 92e1c6e9ebda 929e',
    而:'15d3 7356 363d 36d5dccb 666c 959d',
    列:'歹108e 刂82ff',
    君:'33c2c7 16e4 37c6 725619 口48ce',
    郡:'君008e 92e1c6e9ebda 929e',
    鐵:'金016e 十62b6 46e5 口7799 6bab 999c 6ebd 戈a0ff',
    嶺:'山11e5 令069d 頁86ff',
    於:'方018f 916557 93c5f7 88b9 8bde',
    是:'日32b7 27d7 888c 89c8 481e 498ded',
    到:'至008d 刂81fe',
    富:'宀00e6 45b5 口36c8 田39ce',
    所:'c274 747a5d 89e6 c7ce 6123 24290d 24646828',
    署:'口21d5 5354 9295 者14dd',
    官:'宀00e6 455e 45c4b858 5acacc 5dbc',
    張:'引006f 長51ff',
    莫:'14e2 4244 b194 日44b8 大19de',
    自:'7234 日32ce 39b9',
    保:'613419 464e 口62c6 木47ee',
    家:'宀00e6 彖15fe',
    等:'3114 3362 4253 9175 92d2 b3c4 土14d9 寸19ee',
    謀:'言旁006e 64d3 7377 b1b7 75b4 77b6 木48fe',
    武:'4483 15e4 444b 4767 272c 1d8a 9196abeee9 b2d3',
    才:'26d4 a1ac9e7c a4692c',
    可:'14e3 口2598 b4bd9e8b',
    主:'5284 王16ee',
    鍾:'金007e 重61ff',
    重:'b154 15d4 田36c9 737d 4bcb 1eec',
    慶:'6283 33c3 334a1e 口34d6 6365 a3a5 心57d9 794939 6acb9c4e 7aadee',
    源:'氵016f 原62ef',
    原:'d132391e 8265 白54d9 小39de',
    次:'1336 1c57 816447 64e3c6 978a5e 97bbee',
    時:'日017e 土72d8 寸67ee',
    上:'718d 88d6 1dec',
    樓:'木006e 76c5 73c2c7 47f4 a199 女68ff',
    數上:'24a3c7 17d6 818b 25b5 37b8 女0aed',
    女:'8167498bcc 26e5 b6896c1d',
    脅:'力30b4 力1488 力84e8 月39cf',
    卽:'223c78 227277 2574 3766 4769 939e 92e1dbbb',
    亦:'6273 15e4 64594d2e 949c8e6c 381b c7da',
    應:'7282 33d3 33391e 645647 5759 隹74ea 心3aef',
    附:'126136495937 121e 815447 756d 76e4 c1ccbd9a 88aa',
    益:'4365 b184 15e4 55491a 96e9 口39cd 696d 999d 1dec',
    衆:'血01e7 887c6e5d 5837 5847391c 675b2e d6aa 979ade',
    當:'2234 7174 b194 2416 24e3c6 口45b8 田39de',
    令:'825419 83a5e8 7587 28c8ab 69bd',
    偏:'513419 364e 91b3 54694d 54c3c767 585d 58e6ecdb 898d b8bd',
    頁:'15d3 7355 貝35ce',
    領:'令108d 頁72ef',
    精:'米007d 72c3 84c4 58e6 a1a7 月68de',
    數:'數上008f b277 95d4 c5aa6e 87bbee',
    護:'言旁005f 64e2 7174 b1a4 隹64e9 又49ee',
    遇:'1235 1736293b 1c5b9dee 田63d7 575c 67d7dcca 919b 7bc9 aabc',
    于:'34c2 17e5 738d6f5d',
    加:'力018e 口84ee',
    坡:'土016e 74796c4e 74d3b5 9197 又66fe',
    衛:'彳004f 638364 46a4 口5699 58a8 999d 6a5cbb b2e2 b5e5 d6debc',
    左:'16d3 81573a1c 工57ed',
    柵:'木008f 736e 73d1ddcb 939c b3bc 57f6',
    右:'16d3 81573a1c 口57ed',
    疾:'8392 44d2 44492d 1537 1949 知左45ef',
    知左:'412316 34b3 16d6 655a2d 66abed',
    呼:'口126a c265 6688 c5a7 59f7 949c8e6c',
    先:'4227 44c3 8286 17e6 575b1e 979cbdedea',
    登:'12513518 1336 91a4e7 b1a3 e3c5 56b5 口47b9 5a7d ba9c 1dec',
    爭:'8135 63c285 44c3ca 18e7 49b9 788d6e5b',
    敢:'226353 耳049d a18569 95e4 d5b97e 97bced',
    動:'重118d 力82ef',
    振:'扌006e 辰63ee',
    雙:'隹0089 隹70e9 又39de',
    浦:'氵005e 54e3 766e 76c5ddcc 79b8 7bcb 919c c1e3',
    及:'24a277d6ab3e 55491c 578aee',
    交:'7183 15e4 5437 96d8 b7895c1d 579bde',
    鋒:'金016e 9264 84c3b568 77da 88b8 69d9 5beb 97ae',
    皆:'北1066 9295ade4 d294 白38cd',
    還:'1235 1736293b 1c5b9dee 口53d5 7475 a3a4 56e5 口77b8 996b 7a8cab c8ab aadb',
    休:'613419 464e 木42fe',
    利:'禾119d 刂72fe',
    役:'彳005e 746456 74a3b6d6 又57ef',
    死:'15d3 歹138e 939cabedeb d598',
    退:'1235 1736293b 1c5b9dee 63c2c7 636c9a 66c5 67c6 c89a 97da',
    壤:'土016e 92a2 63e2 口6395 口a3e5 65d5 67d7 39e8 7999 b5b9 a9695c 8a8eca b9de',
    見:'日21da 37b6 5a4c2e 9a9caeceeb',
    觀:'5142 6315 口1345 口5486 隹269d 見71fe',
    察:'宀00d4 553524 5482681a 4677 94a5e9 b396 示28de',
    功:'工117d 力61ee',
    久:'614419 54c3a95c1e 98beec',
    評:'言旁015e 平51ff',
    差:'羊12e9 674a2d 工59de',
    建:'225323 23674a1c 265b9dee 65c4c8 47f6 68c7 89d8 5adb 91ac',
    祠:'6284 1594492d 474e 4778 詞旁62ef',
    詞旁:'12d1dcae8b 25b4 口36ab',
    祀:'3244 1574490c 474e 4778 83d2d7 87c7 868cbdede9',
    同:'121e 12e1debb 45b4 口47ba',
    庚:'7283 33d2 33391d 54b4ba 38eb 89c8 818a7c4e 89afeb',
    旅:'方017e 816548 74d3 b5888eaa e7bc a7dd',
    孫:'子017e 系71ef',
    詳:'言旁007e 羊62ef',
    想:'相01d8 心19ef',
    風:'34391e 34d1dceee9 a366 虫47ad',
    營:'火1176 火81e6 3426 36d5e8 口58ba 口3bdd',
    火:'71785b1d 2549 d387 86bdee',
    壁:'248385 2417 口3678 立91e6 99ea c5b9 土19de',
    陣:'116137685839 111e 73d2 田65da 4be9 92ae',
    去:'土00e9 77584cda abdd',
    京:'6284 14e3 口46c8 小38fe',
    八:'6254381c a2b6ee',
    出:'3337b7d2 718c 3a3e dadc 3ddc',
    生:'52351a 35c3 48b8 818c 1ddc',
    舊:'14d3 3234 b194 隹35b9 臼39ce',
    免:'7125 53b366 口35ca 766a4c1e 9a9caddeeb',
    塞:'宀00e5 44c4 36d6 17e8 5358 a3a8 786a2c 99eb 土4add',
    誰:'言旁016e 隹51ef',
    載:'十0286 25c4 十188e 田168b 1d8c 戈71ef',
    垂:'b244 15d4 3649 b6a9 18e7 3bca 738e 2ddd',
    烈:'列00e8 2b1d 4a5d 8a9e bade',
    東:'25d3 田35cb 718e 75681d 99ee',
    盛:'成00e9 皿19de',
    成:'34371d 34c3 37867958 戈51ff',
    皿:'333c 34d2cc 646c 949c 1ded',
    非:'61684d 3565 2767 1969 919e 94c3 96c6 99d9',
    命:'合00d6 口377c 979e 97e6ccaa',
    斯:'其009e 斤71ff',
    邦:'3472 1585 1887 61674b1e 929f 92e1c5e8daa9',
    受:'c134 3455 7385 b395 2417 25e4d7 又37ce',
    抗:'扌006e 91a4 64e3 87754e 87b6bddee9',
    師:'3114 2425 24646637 262d 29686c3c 83d2 a3ae 777c 77d5ddbb',
    征:'彳005e 正42fe',
    光:'3456 7177 d396 17d6 673c1e 979badede9',
    惠:'14e3 田36c8 717a 3ab9 a8cb 心0aef',
    始:'女007e a18767d6 b5d8 口79dd',
    終:'糸016e 各62eb 9cbb 8dce',
    糸:'715685 b3683bc9 a9db 788e6d 5b2e aadc',
    民:'323e69 32d1c5 36c5 39d8 8699bcdeea',
    戎:'35d4 62591d 5528 5587 戈51fe',
  };

  // Coordinates are zero-based columns from the right and rows from the top.
  // The reverse has an additional visible line at several damaged column heads
  // compared with the lacuna marks in the Jangseogak transcription RD04233.
  const front=[
    [0,0,'有明朝鮮國咸鏡道壬辰義兵大捷碑'],[1,24,'中訓大夫守掌樂院正知製'],[1,36,'敎兼'],
    [1,39,'世子侍講院輔德'],[1,50,'撰'],[2,34,'通政大夫吏曹參議知製'],
    [2,45,'敎'],[2,50,'篆'],[3,35,'朝散大夫前行'],
    [3,42,'孝陵參奉'],[3,50,'書'],[4,0,'在昔壬辰之難其力戰破賊雄鳴一世水戰則有'],
    [4,26,'陸戰則有'],[4,41,'之延安焉史氏記之'],[5,0,'者誦之不倦雖然此猶有位地'],
    [5,21,'若起單微'],[5,30,'忠義相感'],[5,35,'卒能用'],
    [5,39,'合取全勝克復一方者關北之'],[6,4,'萬曆中'],[6,18,'中國怒我不與假道遂大入'],
    [6,30,'長驅至都'],[6,40,'而列郡'],[7,2,'二人分兵首兩路'],
    [7,25,'入北道兵'],[7,31,'鐵嶺以北無城守焉於是'],[8,0,'會寧府吏也'],
    [8,11,'到富寧'],[8,31,'諸長吏'],[8,38,'鏡城吏'],
    [8,49,'明川'],[9,12,'所署官'],[9,17,'州城聲張勢立'],
    [9,32,'人莫自保鏡城'],[9,43,'士也'],[9,49,'國家'],
    [10,2,'至此'],[10,21,'等謀起義兵諸人'],[10,33,'爲將'],
    [10,40,'有文武才無兵可戰'],[11,0,'山谷間聞義兵起欣然從之'],[11,15,'爲主將鍾城府使'],
    [11,25,'慶源府使'],[11,32,'爲次將'],[11,36,'血誓義募兵得百餘人時北'],
    [12,1,'諸公使人'],[12,18,'義兵州城明朝'],[12,29,'上南城樓'],
    [13,0,'脅從卽引兵南趣明川'],[13,16,'會寧人亦'],[13,25,'以應義兵軍勢稍壯來附者益衆吉州人'],
    [14,0,'兵爲聲援當是時'],[14,9,'令偏將領精兵數千'],[14,18,'吉州'],
    [14,22,'大軍屯南關以護之十一月遇賊于加坡將戰'],[14,44,'諸將'],[14,48,'爲中衛'],
    [15,0,'將屯白塔'],[15,10,'爲伏兵將分屯石城'],[15,23,'爲左衛將屯木柵'],
    [15,33,'爲右衛將屯'],[15,45,'爲左右']
  ];
  const rear=[
    [0,12,'諸軍'],[0,15,'起'],[0,21,'之士無不疾呼先登者'],
    [1,7,'伏者爭起應之衆至七千餘人'],[1,22,'吉州城'],[1,26,'不敢動列伏'],
    [1,42,'城津'],[1,48,'臨溟'],[2,28,'兵聲大振'],
    [2,36,'十二月又戰于雙浦戰'],[3,7,'不及交鋒皆散走'],[3,16,'又破之明年正月又戰于端川三戰三勝還屯吉州休士'],
    [3,43,'軍不利'],[4,3,'至白塔大戰'],[4,11,'是役也'],
    [4,23,'戰死然'],[4,27,'遂退不敢復北當是時'],[4,47,'於平壤'],
    [5,3,'行奏捷'],[5,7,'行在'],[5,11,'引見'],
    [5,31,'時觀察使'],[5,44,'義兵功聲'],[6,4,'不行久之'],
    [6,11,'時觀察使'],[6,18,'北評事'],[6,26,'父老以實聞'],
    [6,48,'官有差又建祠'],[7,5,'祀同事諸人'],[7,19,'庚辰'],
    [7,25,'評事'],[7,29,'義旅之子孫訪問前故得事蹟爲詳'],[7,44,'然想諸公之風'],
    [8,4,'者觀其營壁戰陣之所徘徊指顧'],[8,21,'而不能去間語其長老曰'],[8,37,'三京'],
    [8,40,'而八路'],[8,44,'諸公出萬死一生'],[9,3,'我國家'],
    [9,8,'王舊地卒免於'],[9,16,'而邊塞之人'],[9,27,'忠義者又誰之力也幸州延安俱有碑碣載事垂烈東西者'],
    [9,52,'以關北'],[10,2,'之盛而'],[10,9,'非諸君之'],
    [10,15,'咸應曰然'],[10,24,'公命之遂伐石鳩材以人來請文'],[10,38,'非其人又來曰斯役也公實首議不得命'],
    [11,4,'其事系之銘曰'],[12,7,'大邦我'],[12,14,'以國受'],
    [12,20,'北原'],[12,30,'不抗而從'],[12,42,'士也'],
    [13,11,'武夫'],[13,15,'山摧海洶師征'],[13,34,'我忠北土旣平爾蚕我農'],
    [13,45,'大君曰'],[14,3,'光惠始終士風其烈民可卽戎臨溟之厓有石'],[14,23,'刻之誦詞用'],
    [14,29,'無窮'],[15,3,'申後六十五年十月'],[15,12,'日立']
  ];
  const lineX=c=>(7.5-c)*.03865;
  const lineY=(back,r)=>back?.88-r*.03124:.735-r*.03132;
  const major=[...new Set('有明朝鮮國咸鏡道壬辰義兵大捷碑在昔之難遂伐石鳩材爾蚕我農六十五年十月日立北土旣平')];
  const letters=[...new Set(major.join('')+[...front,...rear].map(e=>e[2]).join(''))];
  const marks=(glyph,x=0,y=0,w=15,h=15)=>{
    const paths=[];
    for(const pen of strokes[glyph].split(' ')){
      const key=pen.match(/^[^0-9a-f]+/)?.[0]||'';
      const xy=[];
      for(let i=key.length;i<pen.length;i+=2)
        xy.push([x+parseInt(pen[i],16)*w/15,y+parseInt(pen[i+1],16)*h/15]);
      if(key){
        const [[x0,y0],[x1,y1]]=xy;
        paths.push(...marks(key,x0,y0,x1-x0,y1-y0));
      }else paths.push(xy);
    }
    return paths;
  };
  // A tapered moving point builds the recesses and the uninked paths. The
  // same field is sampled by the relief, the paper and the enlarged section.
  function trace(w,h,draw) {
    const field=new Float32Array(w*h);
    const line=(x0,y0,r0,x1,y1,r1)=>{
      const dx=x1-x0,dy=y1-y0,len=dx*dx+dy*dy||1;
      const reach=max(r0,r1)+.75;
      const l=max(0,floor(min(x0,x1)-reach)),right=min(w-1,max(x0,x1)+reach);
      const bottom=min(h-1,max(y0,y1)+reach);
      for(let y=max(0,floor(min(y0,y1)-reach));y<=bottom;y++)for(let x=l;x<=right;x++){
        const t=clamp(((x-x0)*dx+(y-y0)*dy)/len);
        const a=x-mix(x0,x1,t),b=y-mix(y0,y1,t);
        const depth=(mix(r0,r1,t)-sqrt(a*a+b*b)+.32);
        if(depth>field[y*w+x])field[y*w+x]=depth;
      }
    };
    draw(line);
    return field;
  }
  function cutLetter(id,n) {
    const shape=marks(letters[id]);
    const width=min(.585,.396+1.21/(shape.length+3)),s=n/17;
    return trace(n,n,line=>{
      for(const [k,path] of shape.entries()){
        const count=4+(path.length-1)*3;
        const f=hash(id,k,101);
        const tilt=(hash(k,id,1)-.55)*.24;
        let prev;
        for(let j=0;j<=count;j++){
          const t=j/count,p=along(t,path),wave=sin(t*PI);
          const x=(p[0]+.95+.025*(7-p[1])+tilt*wave)*s;
          const y=(p[1]+.98+(p[0]-7)*.012+wave*(hash(k,id,4)-.64)*.31)*s;
          const end=k===shape.length-1&&path.length>2;
          const r=s*width*(.74+.33*f+.27*sin(PI*(.17+1.8*t))+.33*t)*
            min(1,.64+9*t,end?.21+(1-t)*1.65:.84+3*(1-t));
          const q=[x,y,r];
          if(prev)line(...prev,...q);
          prev=q;
        }
      }
    });
  }
  function cutSeal(index,w,h,factor=1) {
    return trace(w,h,line=>{
      for(const [k,p] of seals[index][1].entries()){
        let x=p[0],y=p[1];
        let prev=[x*w/100,y*h/116,w*factor*.014];
        for(let i=2;i<p.length;i+=4){
          const [a,b,c,d]=p.slice(i,i+4);
          for(let j=1;j<=11;j++){
            const f=j/11,g=1-f;
            const q=[(g*g*x+2*g*f*a+f*f*c)*w/100,(g*g*y+2*g*f*b+f*f*d)*h/116,
              w*factor*(.01565+.00125*cos(i+f+k)+.00125*hash(k,i,2))];
            line(...prev,...q);
            prev=q;
          }
          x=c;y=d;
        }
      }
    });
  }
  const sealW=196,sealH=228;
  const fields=seals.map((_,i)=>cutSeal(i,sealW,sealH));
  const stamp=(field,u,v,w=sealW,h=sealH)=>{
    const x=clamp(u)*(w-1),y=clamp(v)*(h-1),i=min(w-2,floor(x)),j=min(h-2,floor(y)),k=i+w*j;
    return mix(mix(field[k],field[k+1],x-i),mix(field[k+w],field[k+w+1],x-i),y-j);
  };

  function facsimile() {
    // Keep the close reading cells twice as large as the surrounding text.
    const cell=60,columns=18,w=cell*columns,rows=Math.ceil(major.length*2/columns);
    const h=cell*(2*rows+Math.ceil((letters.length-major.length)/columns)),tall=h+sealH;
    const incised=new Uint8ClampedArray(w*h*4),paper=new Uint8ClampedArray(w*tall*4);
    const coords=letters.map((ch,i)=>{
      const big=i<major.length,n=big?cell*2:cell;
      const j=big?i:i-major.length,across=w/n;
      return [n,(j%across)*n,(big?0:2*rows*cell)+floor(j/across)*n];
    });
    for(let i=0;i<letters.length;i++){
      const [n,l,r]=coords[i],values=cutLetter(i,n);
      for(let y=1;y<n-1;y++)for(let x=1;x<n-1;x++){
        const v=x+y*n,d=values[v];
        if(d<=0)continue;
        const k=((r+y)*w+l+x)*4;
        const grain=hash(x,y,i);
        const incline=values[v-1]-values[v+1]+.59*(values[v-n]-values[v+n]);
        const color=43+35*grain+max(-24,12*incline)+61*max(0,incline-.8)-d*6;
        incised[k]=color;
        incised[k+1]=color+5;
        incised[k+2]=color+11;
        incised[k+3]=clamp((d-.06)*1.8)*246;
        const t=235+26*grain;
        paper[k]=t;paper[k+1]=t-4;paper[k+2]=t-13;
        paper[k+3]=clamp((d-.43)*1.75+grain*.34)*255;
      }
    }
    for(const [i,f] of fields.entries())for(let j=0;j<f.length;j++){
      if(!f[j])continue;
      const k=((h+floor(j/sealW))*w+i*sealW+j%sealW)*4;
      paper[k]=255;paper[k+1]=246;paper[k+2]=228;paper[k+3]=255*clamp(f[j]+hash(i,j)-.94);
    }
    const layer=tex=>new T.MeshBasicMaterial({map:tex,vertexColors:true,transparent:true,
      depthWrite:false,alphaTest:.034,polygonOffset:true,polygonOffsetFactor:-1,polygonOffsetUnits:-1});
    const mark=layer(map(new Uint8Array(incised.buffer),w,h));
    const copy=layer(map(new Uint8Array(paper.buffer),w,tall));
    const symbol=(b,ch,point,color,isPaper,seal=-1)=>{
      const height=isPaper?tall:h;
      const [sw,x,y]=seal<0?coords[letters.indexOf(ch)]:[sealW,seal*sealW,h];
      const sh=seal<0?sw:sealH;
      const pieces=seal<0?1:4;
      b.grid(pieces,pieces,(u,v)=>[...point(u,v),color,
        (x+.5+u*(sw-1))/w,(y+.5+(1-v)*(sh-1))/height]);
    };
    return {mark,copy,symbol};
  }
  const {mark,copy,symbol}=facsimile();
  const white=rgb(0xffffff);
  const sealX=i=>.236-i*.118;
  const sealY=.852,sealHeight=.138;
  function characters(back,output,surface,paper=false,selection=null) {
    const runs=selection?[selection]:back?rear:front;
    for(const [column,row,words] of runs)for(let j=0;j<words.length;j++){
      const ch=words[j],r=row+j,a=hash(column,r,221),b=hash(column,r,90);
      const x=lineX(column)+(a-.5)*.0019,y=lineY(back,r)+(b-.5)*.0009;
      if(ch==='　')continue;
      const w=.0275+.0028*b,h=.0288+.0018*a;
      const focus=back?column===15||column===10&&r>=27&&r<32||column===13&&r>=36&&r<44:
        column===0||column===4&&r<6;
      const color=shade(white,paper?.8+.17*b:(focus?.81:1.57)+.21*b);
      symbol(output,ch,(u,v)=>surface(x+(u-.5)*w+(v-.5)*(b-.5)*.002,
        y+(v-.5)*h+(u-.5)*(a-.5)*.0015),color,paper);
    }
    if(paper&&!back&&!selection)for(let i=0;i<5;i++)
      symbol(output,'',(u,v)=>surface(sealX(i)+(u-.5)*.118,sealY+(v-.5)*sealHeight),white,true,i);
  }


  // The 187 by 66 by 13 cm central slab has a colder, mottled surface and a
  // much older patina than the modern crown. Grooves in the title are actual
  // depressions. On the much smaller body text the relief is shaded in the map.
  const pale=rgb(0xe5ded5),cool=rgb(0xaeb7bf),black=rgb(0x333637),sand=rgb(0xb39163);
  const faceW=.295,faceH=.921;
  const stoneColor=(x,y,side)=>{
    const u=x*11.8,v=y*10.4,s=side<0?21:13;
    const wash=noise(u,v*.51,s,255),freckle=noise(u*7.4,v*4.1,21);
    const lower=clamp((-.36-y)*1.51);
    const upper=clamp((y-.48)*2.9);
    const warmth=clamp(.58*wash+.51*upper+.31*lower-.36);
    const crust=noise(u*.58+.5,v*.41,s+7);
    const wet=noise(u*1.65,v*.32,332)-.48;
    const edge=clamp(10*(abs(x)-.258));
    const rusty=clamp(2*(crust-.66)+edge*.5+lower*.47);
    const carbon=clamp(2*(.37-freckle));
    const cast=1.035+.24*(wash-.53)+.18*(freckle-.44)+.24*wet+.23*upper-.2*lower-
      .16*edge-.22*carbon-.19*rusty-.1*clamp(44*(y-.896));
    return shade(tint(tint(cool,pale,warmth*.8),sand,.35*rusty),cast);
  };
  const slab=batch(tablet,'inscribed-stone');
  for(const side of [1,-1]){
    slab.grid(43,93,(u,v)=>{
      const x=(u*2-1)*faceW,y=mix(-faceH,side<0?faceH:sealY-sealHeight/2,v);
      return [side*x,y,.065*side,stoneColor(x,y,side)];
    });
  }
  for(let i=0;i<5;i++){
    const f=fields[i];
    slab.relief(98,114,(u,v)=>clamp(stamp(f,u,1-v)/3.3),(u,v,amount)=>{
      const x=sealX(i)+(u-.5)*.118,y=sealY+(v-.5)*sealHeight;
      const tint=1-.87*amount**.59;
      return [x,y,.065-.00238*amount,shade(stoneColor(x,y,1),tint)];
    });
  }
  const edges=[[1,-1],[1,1],[-1,1],[-1,-1],[1,-1]];
  const border=(a,b,t)=>{
    const x=a*faceW,y=b*faceH;
    const cut=clamp(47*(-x-.239)+12*(y-.838)-2.6);
    const chip=max(0,.58-noise(x*42,y*55,11))*.009+cut*.006;
    const away=clamp((abs(t)-.5)*4);
    const extent=clamp(min(1.5-abs(t),1));
    const sx=x+a*((.035-chip)*extent);
    const sy=y+b*((.014-.47*chip)*extent);
    const sz=Math.sign(t)*min(.065,.114*abs(t))-.003*chip;
    const z=abs(t)===1?.065*t:sz;
    const c=stoneColor(sx,sy,t);
    return [sx,sy,z,shade(c,.76+.23*away+.13*noise(sx*65,sy*71,t>0?99:6))];
  };
  for(let e=0;e<4;e++){
    const [a,b]=edges[e],[c,d]=edges[e+1];
    for(const side of [1,-1]){
      const foot=(u,t)=>{
        const x=mix(a,c,u),y=mix(b,d,u);
        return t===1?[x*faceW,y*faceH,.065*side,stoneColor(x*faceW,y*faceH,side)]:
          border(x,y,side*t);
      };
      const div=e%2===0?124:48;
      for(const [l,r] of [[1,.78],[.78,.48],[.48,0]])
        slab.grid(div,1,(u,v)=>foot(u,mix(l,r,v)),side>0);
    }
  }
  slab.mesh();
  const scripts=batch(tablet,'engraved-passages',mark);
  characters(false,scripts,(x,y)=>[x,y,.06505]);
  characters(true,scripts,(x,y)=>[-x,y,-.06505]);
  scripts.mesh();
  const split=batch(tablet,'weathering',dark);
  function fissure(points,side,w) {
    const n=points.length;
    const shades=[shade(pale,.72),rgb(0x5b5550),rgb(0x797668)];
    split.grid(2,n*6,(u,v,i,j)=>{
      const [x,y]=along(v,points);
      const [nx,ny]=along(min(1,v+.001),points);
      const [px,py]=along(max(0,v-.001),points);
      const a=Math.atan2(ny-py,nx-px);
      const e=(u-.5)*w*(.4+.82*noise(0,v*29,3))+w*(hash(j,1)-.5)*.93;
      return [(x-sin(a)*e)*side,y+cos(a)*e,side*(.06511+(i===1?.00026:0)),shades[i]];
    });
  }
  fissure([[.022,-.004],[.048,-.026],[.073,-.054],[.129,-.079],[.18,-.081],[.209,-.115],[.296,-.132]],1,.00145);
  fissure([[-.272,.912],[-.298,.9],[-.311,.881]],1,.002);
  fissure([[.218,.381],[.209,.266],[.192,.143],[.193,.046],[.171,-.091],[.18,-.159],
    [.172,-.302],[.18,-.449],[.204,-.558],[.193,-.659],[.2,-.707],[.188,-.782],[.201,-.84],[.198,-.915]],-1,.0024);
  fissure([[.19,-.777],[.167,-.816],[.165,-.849],[.113,-.89]],-1,.0012);
  split.mesh();


  const cap=batch(roof,'curved-eaves');
  const stoneLight=rgb(0xdde3e8),stoneMid=rgb(0xc2cbd3),shadow=rgb(0x969893);
  // Profiles run around all four edges. Width and projection change at each
  // course. The long faces have a second row of much shorter recesses.
  const levels=[
    [.934,.358,.119,.001,.57],[.939,.38,.138,.002,.66],
    [.944,.39,.151,.002,.88],[.954,.401,.163,.002,.92],
    [.96,.405,.167,.002,.74],[.968,.419,.175,.004,.9],
    [.977,.425,.18,.005,.93],[.984,.424,.18,.006,.66],
    [1.068,.528,.232,.032,.82],[1.074,.545,.236,.039,.94],
    [1.078,.548,.237,.041,.67],[1.117,.582,.249,.06,.84],
    [1.125,.591,.253,.064,.92],[1.13,.595,.254,.069,.68],
    [1.137,.6,.259,.072,.89],[1.145,.604,.259,.076,.99],
    [1.171,.608,.254,.082,.94],[1.182,.604,.24,.086,1.04]
  ];
  function corner(q,r,[y,w,d,lift,tone],inset=0,value=1) {
    const turn=(abs(q)*abs(r))**12,raised=abs(q)**4.8;
    return [q*(w-turn*.011-inset),y+lift*raised+.002*r*r,
      r*(d-turn*.011-inset),shade(stoneLight,tone*value)];
  }
  for(let e=0;e<4;e++){
    const [a,b]=edges[e],[c,d]=edges[e+1];
    for(let j=1;j<levels.length;j++){
      const lower=levels[j-1],upper=levels[j];
      const short=e%2===0,lowerSet=j===8;
      const grooves=lowerSet||j===11;
      if(grooves){
        const count=short?10:lowerSet?24:26;
        cap.grid(count*8,5,(u,v,i)=>{
          const within=abs(4-i%8)/4;
          const chamfer=clamp(min(v,1-v)*6);
          const flute=clamp((.8-within)*2.65)*chamfer;
          const depth=(lowerSet?.024:.014)*flute;
          const L=blend(lower,upper,v);
          if(lowerSet)L[0]+=.0048*sin(v*PI)*(1-within);
          else L[0]+=.003*sin(v*PI)*within;
          return corner(mix(a,c,u),mix(b,d,u),L,depth,1-.69*flute+.15*within);
        },true);
      }else{
        cap.grid(short?14:32,1,(u,v)=>corner(mix(a,c,u),mix(b,d,u),v?upper:lower),true);
      }
    }
  }
  cap.grid(32,14,(u,v)=>{
    const q=u*2-1,r=v*2-1;
    const p=corner(q,r,levels[levels.length-1]);
    p[1]+=.016*(1-r*r);
    p[3]=shade(p[3],.78+.24*clamp(2*abs(r)+abs(q)-.75));
    return p;
  },true);
  cap.grid(32,14,(u,v)=>corner(u*2-1,v*2-1,levels[0]));
  for(const s of [-1,1]){
    roll(cap,[[s*.573,1.224,-.249,.004],[s*.596,1.247,-.224,.015],
      [s*.601,1.258,-.15,.018],[s*.602,1.265,0,.019],
      [s*.601,1.258,.15,.018],[s*.596,1.247,.224,.015],[s*.573,1.224,.249,.004]],stoneLight,10,14);
    for(const t of [-1,1]){
      oval(cap,s*.589,1.236,t*.244,.019,.023,.012,stoneMid);
      roll(cap,Array.from({length:16},(_,i)=>{
        const angle=i*.52,r=.0132*(1-.047*i);
        return [s*(.589+r*cos(angle)),1.236+r*sin(angle),t*.256,.0027];
      }),stoneLight,5);
    }
  }
  cap.mesh();

  const ridge=batch(roof,'paired-dragon-finial');
  const carving=rgb(0xd5dbdf),under=rgb(0xaab0b7),shadeLine=rgb(0x777a7b);
  const sill=1.193;
  for(const s of [-1,1]){
    const path=(nodes,c=carving,n=7,count=0,ratio=1)=>roll(ridge,nodes.map(([x,y,z,...rest])=>
      [s*x,sill+y,z,...rest]),c,n,count,ratio);
    const lump=(x,y,z,rx,ry,rz,c=carving,angle=0,n=12,m=7)=>
      oval(ridge,x*s,sill+y,z,rx,ry,rz,c,n,m,angle*s);
    // Ridge seat and the two low bridges along the curling spines.
    path([[-.006,.012,0,.017,.74],[.05,.019,0,.024,.81],
      [.16,.018,0,.024],[.255,.017,0,.023],[.277,.01,0,.008]],stoneMid,11,9,3.12);
    path([[-.012,.159,0,.051,.95],[.014,.153,0,.066],[.056,.139,0,.067],
      [.096,.127,0,.063],[.151,.119,0,.073],[.202,.128,0,.071],[.246,.144,0,.055]],
      under,14,18,1.22);
    lump(.176,.1,0,.121,.079,.089,stoneMid,.12,15,9);
    lump(.103,.076,0,.058,.048,.061,stoneMid,-.25);
    lump(.231,.145,0,.084,.059,.081,carving,-.28,15,9);
    lump(.278,.128,0,.055,.037,.07,stoneMid,-.24);
    lump(.293,.119,0,.035,.026,.069,under,-.23);
    path([[.259,.123,0,.029],[.289,.124,0,.027],[.314,.116,0,.023],
      [.327,.116,0,.019]],stoneMid,10,6,2.46);
    lump(.279,.044,0,.035,.043,.069,stoneMid);
    lump(.206,.037,0,.043,.027,.063,carving);
    lump(.258,.097,0,.061,.017,.058,stoneMid,-.12);
    // Front and back faces carry matching relief where the rear is obscured.
    for(const face of [1,-1]){
      const ribbon=(pts,c,n=6,k=0)=>path(pts.map(([x,y,z,r])=>[x,y,z*face,r]),c,n,k);
      const boss=(x,y,z,a,h,d,c,tilt=0,n=9,m=5)=>lump(x,y,z*face,a,h,d,c,tilt,n,m);
      // A folded crest and paired horns trail inward from the brow.
      ribbon([[.002,.199,.016,.008],[.018,.213,.031,.011],[.043,.209,.038,.014],
        [.098,.198,.047,.015],[.161,.194,.051,.014],[.22,.176,.058,.008]],carving,8,11);
      ribbon([[.072,.207,.067,.002],[.102,.199,.073,.008],[.136,.185,.077,.011],
        [.151,.17,.079,.009],[.204,.167,.074,.01],[.223,.153,.067,.003]],stoneLight,6,10);
      ribbon([[.026,.179,.061,.003],[.06,.187,.073,.01],[.113,.176,.079,.014],
        [.169,.147,.084,.017],[.205,.152,.081,.009]],carving,7,9);
      for(let k=0;k<4;k++){
        const dx=k*.017;
        ribbon([[.102+dx,.194-.006*k,.062,.001],[.086+dx,.178-.006*k,.074,.0055],
          [.062+dx,.165-.004*k,.079,.006],[.043+dx,.15-.003*k,.081,.0015]],stoneMid,5,6);
      }
      // The eye is set between a raised lid and a sharply arched eyebrow.
      boss(.245,.151,.075,.022,.012,.0085,shadeLine,-.2);
      boss(.246,.152,.083,.014,.0092,.007,carving,-.24);
      boss(.252,.149,.09,.0052,.004,.0037,shadow);
      ribbon([[.181,.159,.079,.002],[.209,.172,.082,.008],[.237,.175,.081,.012],
        [.254,.164,.081,.01],[.27,.158,.072,.008],[.288,.164,.05,.002]],stoneLight,7,10);
      ribbon([[.219,.139,.086,.002],[.24,.13,.086,.006],[.267,.134,.073,.006],
        [.284,.144,.065,.007],[.302,.14,.056,.002]],carving,6,9);
      boss(.302,.13,.058,.011,.009,.008,shadow,-.3);
      ribbon([[.29,.129,.067,.003],[.301,.142,.068,.0065],[.315,.135,.06,.006],
        [.323,.118,.05,.003]],stoneLight,6,7);
      ribbon([[.199,.106,.077,.0015],[.226,.107,.071,.004],
        [.26,.099,.066,.0055],[.3,.095,.057,.0032],[.315,.096,.048,.001]],shadeLine,6,9);
      ribbon([[.196,.097,.081,.002],[.216,.091,.074,.006],[.248,.086,.066,.006],
        [.276,.086,.06,.005],[.316,.09,.044,.003]],carving,6,10);
      ribbon([[.141,.134,.083,.001],[.154,.115,.097,.007],[.186,.116,.098,.009],
        [.215,.123,.085,.007],[.236,.115,.075,.002]],carving,6,9);
      // Shield-shaped scales nest under the shoulder, each with a shaded lip.
      for(let j=0;j<4;j++)for(let k=0;k<8-j;k++){
        const x=.058+k*.019+j*.006, y=.142-.018*j-.115*(x-.07);
        const z=.076+.016*sin((k+.3)*.407);
        ribbon([[x-.008,y+.005,z,.0014],[x-.007,y-.004,z+.004,.0044],
          [x,y-.01,z+.008,.005],[x+.007,y-.005,z+.004,.004],
          [x+.008,y+.005,z,.0018]],(j+k)%2?stoneMid:carving,5);
      }
      for(let j=0;j<4;j++)for(let k=0;k<3;k++){
        const x=.011+.0163*k+.005*j,y=.186-.016*j;
        const z=.058+.005*j+.004*k;
        ribbon([[x-.007,y+.005,z,.001],[x-.005,y-.003,z+.004,.0036],
          [x+.001,y-.008,z+.006,.0039],[x+.007,y-.004,z+.005,.004],
          [x+.009,y+.005,z,.001]],carving,5);
      }
      // Beard-like curls below the cheeks and the projecting snout.
      ribbon([[.29,.119,.065,.0014],[.267,.122,.075,.004],
        [.246,.109,.084,.0053],[.218,.106,.092,.004],[.208,.094,.093,.0051],
        [.189,.084,.095,.0048],[.174,.092,.098,.0015],[.184,.101,.099,.0012]],stoneLight,6,19);
      ribbon([[.275,.112,.066,.0014],[.258,.108,.078,.004],[.23,.096,.088,.0039],
        [.216,.088,.093,.0039],[.194,.074,.092,.004],[.18,.079,.098,.001]],carving,6,13);
      // Foreleg, three toes and a curling haunch over the ridge seat.
      ribbon([[.158,.089,.071,.013],[.21,.072,.079,.024],[.257,.071,.074,.016],
        [.286,.051,.066,.028],[.3,.029,.068,.014]],stoneMid,8,9);
      for(let n=0;n<3;n++){
        const x=.275+n*.021;
        ribbon([[x-.006,.071,.059,.004],[x-.003,.063,.073,.011],
          [x,.044,.086,.013],[x-.002,.023,.093,.008],[x+.003,.003,.095,.0017]],carving,7,8);
        ribbon([[x-.013,.054,.084,.002],[x,.055,.09,.003],[x+.011,.054,.086,.002]],stoneLight,5);
      }
      ribbon([[.132,.088,.067,.01],[.092,.07,.074,.012],[.08,.044,.07,.008],
        [.107,.026,.078,.013],[.152,.041,.082,.011]],carving,7,9);
      const coil=[];
      for(let i=0;i<=15;i++){
        const a=i*.51,r=.031*(1-.054*i);
        coil.push([.177+r*cos(a),.049+r*sin(a),.085+.006*i/15,.0063-.0002*i]);
      }
      ribbon(coil,carving,5);
      for(let i=0;i<5;i++){
        const x=.013+i*.031;
        boss(x,.023,.07,.015,.01,.007,carving,.2,7,4);
      }
    }
  }
  oval(ridge,0,sill+.168,0,.046,.052,.061,stoneMid,14,8);
  ridge.mesh();


  // The lotus support photographed during the 2005 display and the lower
  // uncarved slab seen at Kimchaek are kept in separate assemblies.
  function block(b,levels,c,offX=0) {
    const point=(x,z,[y,w,d,light])=>{
      const edge=1-.018*(abs(x)*abs(z))**12;
      return [offX+x*w*edge,y,z*d*edge,shade(c,light)];
    };
    for(let e=0;e<4;e++){
      const [x,z]=edges[e],[a,d]=edges[e+1];
      for(let j=1;j<levels.length;j++)b.grid(18,1,(u,v)=>
        point(mix(x,a,u),mix(z,d,u),v?levels[j]:levels[j-1]),true);
    }
    for(const top of [0,1])b.grid(18,18,(u,v)=>
      point(u*2-1,v*2-1,levels[top?levels.length-1:0]),!!top);
  }
  const foot=batch(base,'weathered-footstone');
  const earth=rgb(0xc4b386),oxide=rgb(0x9b763f);
  const footP=(u,v,profile=1)=>{
    const n=noise(u*3.7,v*3.4,614),grain=noise(u*17,v*12,4),moss=noise(u*7,v*5,8);
    const edge=max(abs(u),abs(v)),arc=1-.079*abs(u*v)**4;
    const ring=clamp(4*(edge-.75)),crown=clamp(3.1*(edge-.46));
    const f=arc*(.976+ring*(n-.3)*.059+.026*profile);
    const x=u*.69*f,z=v*.452*f;
    const notch=clamp(1-hypot((u+.538)*4.09,(v-.96)*10));
    const rise=.008*crown*(moss-.56)+ring*(.024*(n-.76)+.012*(grain-.6));
    const y=-1.089+.155*profile+rise-.03*notch*profile;
    const stain=clamp(1.55-hypot(3.91*x,6.16*z)+.9*(moss-.4));
    const rim=clamp(1.1-abs(abs(z)-.103)*27)*clamp(1.4-3.7*abs(x));
    const tone=1.07+.36*(moss-.54)+.24*(grain-.5)
      -.21*stain-.12*(1-profile)-.14*notch-.11*rim;
    const c=tint(tint(earth,pale,n*.42),oxide,.31*stain+.33*notch+.24*rim);
    return [x,y,z,shade(c,tone)];
  };
  // The present low, rounded support is a single stone. The exhibit
  // deliberately leaves the attachment under the standing slab unspecified.
  foot.grid(42,26,(u,v)=>footP(u*2-1,v*2-1),true);
  foot.grid(42,26,(u,v)=>footP(u*2-1,v*2-1,0));
  for(let e=0;e<4;e++){
    const [x,z]=edges[e],[a,d]=edges[e+1];
    foot.grid(e%2===0?26:42,4,(u,v)=>{
      const q=mix(x,a,u),p=mix(z,d,u);
      const [xi,y,zi,c]=footP(q,p,v);
      const f=1+sin(PI*v)*(.034+.04*noise(q*14,p*13,v*52));
      return [xi*f,y,zi*f,shade(c,.81+.15*v)];
    },true);
  }
  const fieldstone=foot.mesh();
  const other=fieldstone.clone();
  other.position.set(.817,1.089,0);other.name='support-at-kimchaek';
  comparison.add(other);
  const plinth=batch(comparison,'lotus-pedestal');
  const ox=-.808;
  block(plinth,[[0,.696,.404,.73],[.016,.702,.406,.89],[.038,.687,.4,.96],
    [.046,.682,.396,.82],[.166,.682,.396,.88],[.17,.696,.404,.97],
    [.19,.692,.403,.86],[.221,.644,.36,.94],[.27,.521,.282,.99],
    [.275,.474,.239,.95]],stoneLight,ox);
  for(const s of [-1,1]){
    // A raised median rib divides the sweeping petals of the upper course.
    for(let i=-5;i<=5;i++){
      const x=i*.116;
      plinth.grid(8,7,(u,v)=>{
        const fan=.65+.35*v,span=.997-.86*(1-v)**5-.58*v**5;
        const center=u*2-1,k=cos(PI*center/2)*sin(PI*v);
        const height=k*(.012+.012*sin(abs(center)*PI))+.006*max(0,1-abs(center)*7)*k;
        return [ox+x*fan+center*.056*fan*span,.271-v*.08+height,
          s*(.271+.125*v+height),shade(stoneLight,.86+.25*k)];
      },s>0);
    }
    for(let i=-2;i<=2;i++)plinth.grid(7,7,(u,v)=>{
      const fan=.64+.36*v,h=.022*sin(v*PI)*sin(u*PI);
      return [ox+s*(.521+v*.171+h),.269-v*.08+h,
        (i+u-.5)*.138*fan,shade(stoneLight,.84+h*16)];
    },s<0);
    // Shallow ornamental scrolls under the petals, simplified from the face.
    for(let i=-3;i<=3;i++){
      const x=ox+i*.181;
      const points=[];
      for(let j=0;j<=17;j++){
        const a=j*.5,rad=.052-.0025*j;
        points.push([x+rad*sin(a)*1.42,.102+rad*cos(a),s*.397,.0056]);
      }
      roll(plinth,points,carving,5);
      roll(plinth,[[x-.089,.075,s*.398,.002],[x-.069,.115,s*.397,.0055],
        [x-.037,.151,s*.397,.0041],[x+.014,.141,s*.397,.0028]],carving,5,6);
    }
  }
  plinth.mesh();


  // New paper and ink made from variable pressure, worn fibres and soft dabs.
  // No source pixels or simulated letter shapes fill the omitted passages.
  function inkedPaper(){
    const w=288,h=736,p=new Uint8ClampedArray(w*h*4);
    for(let j=0;j<h;j++)for(let i=0;i<w;i++){
      const u=i/(w-1),v=j/(h-1);
      const edge=min(i,w-1-i,.79*j,.79*(h-1-j));
      const rng=hash(i,j,4),wisp=noise(i*.1,j*.145,9);
      const weave=noise(i*.72,j*.76,13),fold=noise(i*.074,j*.015,61);
      const ink=noise(i*.033,j*.037,31);
      const bruise=clamp(1.6*(ink-.56)+.45*(wisp-.5));
      const pulp=clamp(.5+(3.9-edge+3.8*(wisp-.5)+1.95*weave)/1.5);
      const press=28+19*fold+45*bruise+55*(weave-.55)+32*(rng-.47)+
        (rng>.955&&fold>.34?69:0)+(rng>.985?51:0)-(wisp>.6?7:0);
      const k=4*(j*w+i),paper=218+17*weave+10*wisp+14*rng;
      const foldLine=abs(v-.472-.004*u);
      const bend=foldLine<.002?28:foldLine<.005?-12:0;
      const tone=mix(press+bend,paper,pulp);
      p[k]=tone+6;p[k+1]=tone-1;p[k+2]=tone-8-10*pulp;p[k+3]=255;
    }
    return new T.MeshLambertMaterial({vertexColors:true,
      map:map(new Uint8Array(p.buffer),w,h),side:T.DoubleSide});
  }
  const print=inkedPaper();
  function impression(back){
    const w=back?.622:.62,h=back?1.76:1.78,offset=back?-.866:.866;
    const sheet=batch(leaves,back?'reverse-sheet':'obverse-sheet',print);
    const text=batch(leaves,back?'reverse-rubbing':'obverse-rubbing',copy);
    const paperPoint=(u,v,layer=0)=>{
      const x=offset-(u-.5)*w;
      const y=(v-.5)*h;
      const wave=.0035*sin(PI*(u*4+.29*v))+.001*sin(PI*(v*11+u*.45));
      const curl=.027*(2*u-1)**8+.032*(2*v-1)**10;
      return [x,y,-.031-wave-curl-layer];
    };
    sheet.grid(34,68,(u,v,i,j)=>{
      const un=(i===0||i===34)?u+.0074*(hash(i,j,32)-.5):u;
      const vn=(j===0||j===68)?v+.005*(hash(i,j,7)-.5):v;
      return [...paperPoint(un,vn),shade(white,.96+.08*sin(PI*v*4)),
        back?1-u:u,back?1-v:v];
    });
    characters(back,text,(x,y)=>paperPoint(.5+x/.647,.5+y/1.889,.0014),true);
    sheet.mesh();text.mesh();
  }
  impression(false);
  impression(true);
  // The five small lifted strips are reading aids. Each stands next to the
  // matching excerpt without covering the passage being compared.
  const passages=[
    [false,0,10,'義兵大捷碑',1],
    [false,4,0,'在昔壬辰之難',1],
    [true,10,27,'遂伐石鳩材',-1],
    [true,13,40,'爾蚕我農',-1],
    [true,15,9,'十月　日立',-1]
  ].map(([back,column,row,words,direction],i)=>{
    const panel=group('excerpt-'+i),side=back?-1:1;
    const sheet=batch(panel,'ink-on-paper-'+i,print),text=batch(panel,'paper-reserve-'+i,copy);
    const y0=lineY(back,row+.5*(words.length-1));
    const height=.062+.037*words.length;
    const w=.066,h=.031*words.length+.023,x0=lineX(column),delta=direction*.076;
    const point=(u,v,layer=0)=>{
      const dx=(u-.5)*w,dy=(v-.5)*h;
      const curl=.0058*(2*u-1)**4+.0055*(2*v-1)**6;
      return [(x0+delta+dx+dy*.018*direction)*side,y0+dy-.018*dx*direction,
        side*(.0683+curl+.0007*sin(11*v+.6*u)+layer)];
    };
    sheet.grid(18,34,(u,v,j,k)=>{
      const ragged=(j===0||j===18)?.018*(hash(j,k,52)-.5):0;
      const fray=(k===0||k===34)?.008*(hash(k,j,25)-.5):0;
      return [...point(u+ragged,v+fray),shade(white,.914+.06*sin(11*v)),
        i%2===0?u:1-u,i===2||i===4?1-v:v];
    });
    characters(back,text,(x,y)=>point(.5+(x-x0)/w,.5+(y-y0)/h,.00061),true,[column,row,words]);
    sheet.mesh();text.mesh();
    return {panel,side,x:x0+delta*.5,y:y0-.137*height,height};
  });


  // Two new demonstration pieces show the same truncated seal character in
  // section. The right-hand paper is pressed into the grooves. The broad,
  // deep V channels are didactic and do not measure damage to the monument.
  const blocks=batch(process,'cut-stone-samples');
  const sheet=batch(process,'pressed-paper-and-inking-pad',fibre);
  const section=cutSeal(2,sealW,sealH,1.93);
  const level=(u,v)=>clamp(stamp(section,u,.869*(1-v))/5.39);
  const ink=rgb(0x363637),wax=rgb(0xfff9ea),cloth=rgb(0xd5c8a1);
  const span=.342,reach=.334;
  const width=116,height=104;
  const mainStone=rgb(0xb9b6ac);
  for(const s of [-1,1]){
    const center=s*.187;
    const top=(u,v,d)=>{
      const x=center+(u-.5)*span,z=(.5-v)*reach;
      return [x,.113-d*.033,z,shade(mainStone,(1-.76*d**.55)*(.93+.16*noise(x*18,z*14,9)))];
    };
    blocks.relief(width,height,level,top);
    for(const side of [1,-1]){
      blocks.grid(width,1,(u,v)=>{
        const d=level(u,side===1?0:1);
        return [center+span*(u-.5),v*(.113-d*.033),side*reach/2,shade(mainStone,.76+.21*v-.07*d)];
      },side<0);
      blocks.grid(2,1,(u,v)=>[center+span*side/2,v*.113,(.5-u)*reach,shade(mainStone,.76+.2*v)],side<0);
    }
    blocks.grid(1,1,(u,v)=>[center+(u-.5)*span,0,(v-.5)*reach,shade(mainStone,.72)]);
  }
  const reserve=(u,v,d)=>{
    const x=.187+(u-.5)*span,z=(.5-v)*reach;
    const fray=clamp((u-.9)*12);
    const raised=.033*fray**2*(.86+.14*cos(v*4.2));
    const grit=noise(u*77,v*82,49);
    const dry=clamp(.89+4.3*(d-.41));
    const margin=min(u,1-u,v,1-v);
    const brushed=clamp(1.58-(u+.055*(grit-.5))*1.44)*clamp(60*margin);
    const darken=clamp(.87+.26*brushed+.32*(grit-.68)-.16*noise(u*18,v*20,52));
    const tone=tint(ink,wax,1-(1-dry)*clamp(2.67*brushed)*darken);
    const contact=1-.47*clamp(1-hypot((x-.310)*13,(z+.052)*13));
    return [x,.115-.0326*d+raised,z,shade(tone,contact*(.97+.16*grit))];
  };
  sheet.grid(width,height,(u,v)=>reserve(u,v,level(u,v)));
  // A pale deckle extends beyond the cut edge to make the folded paper clear.
  sheet.grid(width,1,(u,v)=>{
    const d=level(u,0),[x,y,z]=reserve(u,0,d);
    return [x,y-.0032*(1-v),z+.0014*(1-v),wax];
  });
  sheet.grid(height,1,(u,v)=>{
    const [x,y,z]=reserve(1,u,0);
    return [x+.007*v,y+.028*v,z,cloth];
  },true);
  const cx=.307,cz=-.059;
  const pad=[
    [.116,.003,.0,ink],[.116,.033,.0,ink],[.121,.042,.0,ink],
    [.133,.044,.12,ink],[.139,.04,.18,shade(cloth,.56)],
    [.154,.039,.25,cloth],[.17,.028,.48,cloth],[.188,.018,.4,cloth],
    [.203,.019,.25,shade(cloth,.7)],[.217,.024,.72,cloth],
    [.23,.026,.98,wax],[.233,.014,.61,cloth],[.229,.002,.1,shade(cloth,.7)]
  ];
  sheet.grid(44,pad.length-1,(u,v,i,j)=>{
    const [y,r,ridges,c]=pad[j],a=tau*u;
    const pleat=sin(12*a+2*v)+.57*sin(7*a+1.12+4*v);
    const radius=r+.0055*ridges*pleat;
    return [cx+.015*v*v+radius*cos(a),y+.004*ridges*cos(7*a),
      cz-radius*sin(a),shade(c,.94+.21*pleat*ridges)];
  });
  const thread=rgb(0x9c7446);
  for(let k=0;k<5;k++)roll(sheet,Array.from({length:23},(_,i)=>{
    const a=i*PI/11,r=.0204+.0011*cos(k*1.3);
    return [cx+.006+r*cos(a),.186+k*.0035+.00061*sin(2*a),cz-r*sin(a),.00275];
  }),thread,6);
  roll(sheet,[[cx-.016,.194,cz,.002],[cx-.031,.183,cz+.005,.0022],
    [cx-.042,.162,cz+.02,.0019],[cx-.049,.151,cz+.018,.00094]],thread,6,10);
  blocks.mesh();sheet.mesh();


  const rim=new T.DirectionalLight(0xcdeaff,1.61);
  rim.position.set(-3,4,-4);
  root.add(rim);
  const edgeLight=new T.DirectionalLight(0xf2deba,.43);
  edgeLight.position.set(-4,1,3);
  root.add(edgeLight);

  const main=[tablet,roof,base];
  function see(visible,label,note,position,target,fov=36,mode='orbit') {
    views.push({label,note,position,target,fov,mode,
      hide:exhibits.filter(obj=>!visible.includes(obj)).map(o=>o.name)});
  }
  function passage(n,label,note) {
    const {panel,side,x,y,height}=passages[n];
    const d=height*.5/Math.tan(PI*34/360);
    see([...main,panel],label,note,[x*side,y+.014,d*side+side*.07],
      [x*side,y,.065*side],34,'look');
  }
  see(main,['김책에 돌아온 비','Back in Kimchaek'],
    ['임진왜란 때 함경도 의병의 승리를 기린 비입니다. 1905년 일본으로 옮겨졌다가 2005년 서울로 돌아와 이듬해 김책에 다시 섰습니다. 몸돌은 높이 187cm, 너비 66cm, 두께 13cm입니다.',
      'This Joseon stele commemorates volunteer fighters in Hamgyong during the 1592 invasion. Taken to Japan in 1905, it returned to Seoul in 2005 and to Kimchaek in 2006. The slab is 187 cm tall, 66 cm wide and 13 cm thick.'],
    [1.23,.23,5.34],[0,-.415,0],40.9);
  see(main,['머릿돌의 두 용','Dragons on the capstone'],
    ['2005년 귀환 뒤 복원한 머릿돌입니다. 두 용이 바깥을 보고 있고 그 아래로 짧은 홈과 긴 홈이 두 줄로 이어집니다. 등 뒤의 비늘과 발톱 모양은 일부 추정했습니다.',
      'The capstone was restored after the return in 2005. Two dragons face outwards above two rows of short and long flutes. Details of the scales and claws are inferred.'],
    [.26,1.489,1.544],[0,1.169,0],34);
  see(main,['전서로 새긴 제액','A title in seal script'],
    ['비의 맨 위를 가로지르는 제목을 제액이라 합니다. 오른쪽부터 북관대첩비(北關大捷碑)입니다. 가운데 큰 대(大) 자의 휜 획을 따라가 보세요.',
      'The five large characters run from right to left, 北關大捷碑, the Pukkwan Victory Monument. Trace the curves in 大, meaning great, at the centre.'],
    [.018,.831,.831],[0,.804,.065],40.5,'look');
  passage(0,['첫 줄의 마지막 다섯 자','Last five characters'],
    ['맨 오른쪽에는 有明朝鮮國咸鏡道壬辰義兵大捷碑라고 썼습니다. 끝 다섯 자 義兵大捷碑는 의병의 큰 승리를 기리는 비라는 뜻입니다.',
      'The first column reads 有明朝鮮國咸鏡道壬辰義兵大捷碑. Its last five characters, 義兵大捷碑, identify a monument to a great victory by volunteer fighters.']);
  passage(1,['비문 첫머리','The opening words'],
    ['在昔壬辰之難(재석임진지난)은 “지난 임진년의 난리에”라는 뜻입니다. 종이에 옮겨 읽어도 글자는 돌에서와 같이 위에서 아래로 이어집니다.',
      '在昔壬辰之難 opens the account with “during the troubles of the Imjin year”, 1592. Read downwards on both the stone and the paper.']);
  see([...main,leaves],['비 뒷면과 두 탁본','The back and two rubbings'],
    ['가운데가 몸돌 뒷면입니다. 국립중앙박물관 소장 탁본 두 장을 참고해 왼쪽에는 앞면, 오른쪽에는 뒷면의 글을 발췌했습니다. 첫 줄이 시작하는 높이를 비교해 보세요.',
      'The back of the stone stands between excerpts drawn from two National Museum of Korea rubbings. The front is on the left, the back on the right. Compare the starting heights.'],
    [0,-.08,-5.36],[0,-.415,0],40.9);
  passage(2,['돌을 캐고 나무를 모아','Stone and timber'],
    ['遂伐石鳩材(수벌석구재)는 “이에 돌을 캐고 재목을 모았다”는 뜻입니다. 뒷면에는 비를 세우려고 비문을 부탁한 일도 적혀 있습니다.',
      '遂伐石鳩材 means “so they quarried stone and gathered timber”. The account goes on to tell how the inscription was commissioned.']);
  passage(3,['누에치기와 농사','Silkworms and farming'],
    ['北土旣平(북토기평) 다음에 爾蚕我農(이잠아농)이 나옵니다. 북쪽이 평온해지니 너는 누에를 치고 나는 농사를 짓는다는 구절입니다.',
      '北土旣平, “the north was peaceful again”, leads into 爾蚕我農, “you raise silkworms and I tend the fields”.']);
  passage(4,['마지막 줄의 날짜','Dating the last column'],
    ['마지막 줄은 六十五年十月(육십오년 시월)에서 한 칸을 띄고 日立으로 끝납니다. 건립 연도를 1707년과 1708년으로 다르게 적은 자료가 있습니다.',
      '六十五年十月 gives the tenth month of the 65th year. The space before 日立, “erected on the day”, is blank in the rubbing. Accounts differ on the year of erection, 1707 or 1708.']);
  see([process],['먹이 닿지 않은 획','Where the ink cannot reach'],
    ['가운데 대(大) 자를 본뜬 설명용 단면입니다. 젖은 종이를 오목한 획에 눌러 넣고 탁봉으로 표면에 먹을 두드리면 글씨는 희게 남습니다. 홈의 깊이는 과장했습니다.',
      'A teaching model of 大 from the title. Damp paper is pressed into the cuts. A pad inks the raised surface and leaves the strokes white. The depth is exaggerated.'],
    [.11,.92,.735],[0,-.008,.032],40);
  see([comparison],['두 받침돌','Two different supports'],
    ['왼쪽은 2005년 서울 전시 사진에 보이는 연꽃무늬 받침입니다. 오른쪽은 김책 사진의 낮은 돌받침입니다. 두 받침의 깊이와 옆면 장식은 추정했습니다.',
      'At left is the lotus pedestal seen in a 2005 Seoul exhibition photograph. At right is the low support seen at Kimchaek. Depths and side ornament are inferred.'],
    [.19,1.44,3.36],[0,.021,0],38);
  return {root,views,caption:[
    '북관대첩비의 사진과 탁본, 장서각 판독문을 대조해 일부 글자를 다시 그렸습니다. 획의 모양과 깊이는 추정하고 읽기 쉽게 명암을 높였습니다.',
    'Selected characters redrawn from photographs, rubbings and the Jangseogak transcription. Stroke shapes and depths are approximate. Contrast is enhanced for reading.']};
}
