// An open tab may have already loaded an earlier hours module. Keep the
// room usable even if the new sign classifier is not in that module yet.
import * as shopHours from '../lib/shop-hours.js';
// 가게 실내는 레이어 5만 그린다. 카페와 식당의 정적 가구는 입장 후에만 받아 간이 모형을 교체한다.
// 치수,배치는 서울 일반 편의점(약 8 x 11m),동네 카페를 참고한 예시이며 특정 가게의 실제 내부가 아닙니다. 식당과 카페의 간접광만 미리 구웠고 글자는 캔버스로 그립니다.
export const LAYER = 5;

// 상차림은 실제 가게 실측이 아닌 주문별 예시. 건물 밖에서는 로드하지 않는다.
// pack당 메시 3개, 메뉴당 한 메시. 일반 접시로 그리던 손님 한 명당 280삼각형 이내.
const packs = new Map();
function modelPack(key) {
  const lib = globalThis.__koopLib;
  if (!lib?.assetUrl || !lib.loadGlbGeometries) return;
  if (!packs.has(key)) {
    const url = lib.assetUrl(key + '.glb');
    packs.set(key, lib.loadGlbGeometries(url).catch(() => { packs.delete(key); }));
  }
  return packs.get(key);
}
function plateKind(name) {
  if (!name) return;
  return /와플/.test(name) ? 'waffle' : /만두$/.test(name) ? 'mandu' : /초밥/.test(name) ? 'sushi'
    : /버거/.test(name) ? 'burger' : /피자/.test(name) ? 'pizza' : /삼겹|목살|갈비(?!탕)|족발|보쌈|곱창|돈가스/.test(name) ? 'grill'
    : /김밥/.test(name) ? 'roll' : /면|국수|짬뽕|우동|라멘|파스타/.test(name) ? 'noodle' : 'rice';
}
function plateFor(id) {
  const pack = ['waffle', 'mandu', 'sushi'].includes(id) ? 'special' : ['burger', 'pizza', 'grill'].includes(id) ? 'grill' : 'counter';
  return modelPack('models/plates-' + pack)?.then(set => set?.[id]);
}

// Illustrative fit-outs. Use the storefront, never the player's entry position.
function fitOut(kind, sk, name, shop) {
  let seed = 2166136261;
  const key = [sk, name, Math.round(shop?.x || 0), Math.round(shop?.z || 0)].join('|');
  for (let i = 0; i < key.length; i++) seed = Math.imul(seed ^ key.charCodeAt(i), 16777619);
  seed = (seed ^ (seed >>> 16)) >>> 0;
  const palette = [
    ['#deb57d', '#684633', '#355449', '#d8ad6e', '#f3ead9', '#866349'],
    ['#bb7950', '#45332b', '#843f32', '#e6b578', '#ead7c0', '#905d3e'],
    ['#d7c3a6', '#413d3a', '#264358', '#c49d63', '#eae8e1', '#b6a28e'],
    ['#a67551', '#402b23', '#58413a', '#d0a770', '#d8be99', '#745443'],
  ];
  const [oak, trim, accent, brass, plaster, floor] = palette[(seed >>> 5) % palette.length];
  return { seed, oak, trim, accent, brass, plaster, floor, layout: seed % 3, booth: !!(seed & 256) };
}

// Bake contact shadows and lamp pools once per visit. One small linear texture
// reused by the single active room, no shadow maps or extra render passes.
function floorLight(tex, W, D, solid, seats, lamps, seed, wood) {
  const cv = tex.image, ctx = cv.getContext('2d'), n = cv.width, k = n / W, l = n / D;
  if (!ctx) return;
  ctx.fillStyle = '#dadada';
  ctx.fillRect(0, 0, n, n);
  if (wood) {
    for (let i = 0; i < n * 2; i++) {
      seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
      ctx.fillStyle = seed & 8 ? '#59290825' : '#fff8eb40';
      ctx.fillRect((seed >>> 8) % n, (seed >>> 19) % n, 5 + seed % 27, .75);
    }
  }
  for (const [x, , z] of lamps) {
    const u = n / 2 + x * k, v = n / 2 + z * l;
    const light = ctx.createRadialGradient?.(u, v, 0, u, v, k * 2.3);
    if (!light) continue;
    light.addColorStop(0, '#fff8e6df'); light.addColorStop(1, '#fff5d900');
    ctx.fillStyle = light; ctx.fillRect(u - k * 2.3, v - k * 2.3, k * 4.6, k * 4.6);
  }
  // Draw only the penumbra onto the map, keeping the hard rectangle off canvas.
  ctx.shadowOffsetX = n * 2; ctx.fillStyle = '#000';
  function shade(x, z, w, d, blur, color) {
    ctx.shadowColor = color; ctx.shadowBlur = blur * k;
    ctx.fillRect(x * k - n * 1.5, z * l + n / 2, w * k, d * l);
  }
  for (const [a, b, c, d] of solid) {
    shade(a, b, c-a, d-b, .42, '#190f067a');
    shade(a, b, c-a, d-b, .11, '#120d0938');
  }
  for (const [x, z] of seats) shade(x-.23, z-.23, .46, .46, .21, '#1a100b92');
  ctx.shadowOffsetX = ctx.shadowBlur = 0; ctx.shadowColor = 'transparent';
  tex.needsUpdate = true;
}

// One indexed mesh for the baked goods. The cross-section changes along
// the loaf, with folded dough on crescents and pale scoring on baguettes.
function bakedGoods(T, pieces, low) {
  const p=[], colors=[], indices=[], color=new T.Color();
  const circle = n => Array.from({length:n}, (_,i) => [Math.sin(i*2*Math.PI/n), Math.cos(i*2*Math.PI/n)]);
  const full=circle(low?6:8), small=circle(low?4:6);
  for(const [x,y,z,w,h,d,col,form] of pieces) {
    const folded=form===2 || form===3, long=form===4;
    const section=w<.1?small:full, sides=section.length;
    const rings=w<.1 ? (low?3:4) : folded || long ? (low?8:14) : (low?4:6);
    color.set(col);
    let prev;
    for(let j=0;j<=rings;j++) {
      const start=p.length/3, t=2*j/rings-1, end=j===0 || j===rings;
      const fold=folded ? Math.cos(t*Math.PI*(form===2?4:3)) : 0;
      const radius=Math.sqrt(1-t*t)*(folded?.91+.09*fold-.25*t*t:1);
      for(let k=0;k<(end?1:sides);k++) {
        const [up,front]=section[k];
        const cut=long && up>.32 && Math.cos((t+.1*front)*Math.PI*4)>.47;
        const rise=Math.max(0,.38+radius*up*.62-(cut?.045:0));
        p.push(x+w*t*.5,y+h*rise,z+d*(radius*front*.5+(form===2?t*t*.56:0)));
        const brown=(.94+.18*up+.17*fold)*(1-.14*t*t);
        if(cut) colors.push(.94,.57,.22);
        else colors.push(color.r*brown,color.g*brown,color.b*brown);
      }
      if (j) for(let k=0;k<sides;k++) {
        const next=(k+1)%sides;
        if(j===1) indices.push(prev,start+k,start+next);
        else if(end) indices.push(prev+k,start,prev+next);
        else indices.push(prev+k,start+k,prev+next,prev+next,start+k,start+next);
      }
      prev=start;
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(p,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(colors,3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

let SHR = null;
// Florist stock is a single indexed mesh. Each cup has a closed underside,
// folded leaves and a stem that ends inside its bucket, even on low detail.
function cutFlowers(T, bunches, low) {
  const pos=[], rgb=[], idx=[], tint=new T.Color();
  function vertex(x,y,z,k=1) {
    rgb.push(tint.r*k,tint.g*k,tint.b*k);
    return pos.push(x,y,z)/3-1;
  }
  const tau=2*Math.PI;
  for (const [x,y,z,type,color,phase,size,shell,h] of bunches) {
    // One turned profile per vase, including the dark mouth and foot.
    // Bake the cooler falloff into the vertex colours, no extra lights.
    const count=low?8:12;
    const start=pos.length/3;
    let row=0;
    for(const [radius,offset,shade] of [[.122,-h,.48],[.09,-h+.012,.57],[.121,-.03,.86],
        [.132,-.022,1.1],[.132,0,1.13],[.116,0,.77],[.107,-.024,.27]]) {
      tint.set(shell);
      for(let i=0;i<count;i++) {
        const f=i*tau/count;
        vertex(x+size*radius*Math.cos(f),y+offset,z+size*radius*Math.sin(f),shade);
        if(row) {
          const u=start+count*(row-1)+i, v=start+count*(row-1)+(i+1)%count;
          idx.push(u,u+count,v,v,u+count,v+count);
        }
      }
      row++;
    }
    tint.set('#1d3328');
    const cap=vertex(x,y-.024,z,1);
    for(let i=0;i<count;i++) idx.push(cap,cap-count+(i+1)%count,cap-count+i);

    const n=low?5:7;
    for (let j=0;j<n;j++) {
      const angle=phase+j*2.39996, a=Math.cos(angle), b=Math.sin(angle);
      const spread=Math.sqrt(j/(n-1)), reach=.154*spread*size;
      const X=x+a*reach, Z=z+b*reach;
      const Y=y+(.39-.116*spread+.044*Math.sin(angle*3))*size;
      tint.set(j%2?'#447349':'#5e8744');
      const stem=pos.length/3;
      for (const t of [0,1]) for(let i=0;i<3;i++) {
        const f=i*tau/3;
        vertex(x+(X-x)*t+.005*Math.cos(f),y-.065+(Y-y+.065)*t,z+(Z-z)*t+.005*Math.sin(f),.54+t*.46);
      }
      for(let i=0;i<3;i++) {
        const u=stem+i, v=stem+(i+1)%3;
        idx.push(u,u+3,v,v,u+3,v+3);
      }
      for(const side of (low?[1]:[1,-1])) {
        const t=side>0 ? .32 : .51, h=y+(Y-y)*t, u=x+a*reach*t, v=z+b*reach*t;
        const dx=side*(a*.085-b*.064)*size, dz=side*(b*.085+a*.064)*size;
        const p=vertex(u,h,v,.55);
        vertex(u+dx*.48-dz*.24,h+.088*size,v+dz*.48+dx*.24,.9);
        vertex(u+dx,h+.143*size,v+dz,1.12);
        vertex(u+dx*.48+dz*.24,h+.088*size,v+dz*.48-dx*.24,.77);
        vertex(u+dx*.54,h+.065*size,v+dz*.54,.64);
        idx.push(p,p+1,p+2,p,p+2,p+3);
        for(let i=0;i<4;i++) idx.push(p+4,p+(i+1)%4,p+i);
      }
      // Alternating lip heights separate pointed tulips, open daisies
      // and layered rosettes. Tilt outer flowers toward the aisle.
      tint.set(color).multiplyScalar((.97+.14*Math.cos(j+phase))*(z<-2.65?1.36:1));
      const daisy=type===1, rose=type===2, sides=daisy?(low?12:18):(low?8:12);
      const radius=(daisy ? .073 : .059)*size, depth=(daisy ? .031 : rose ? .074 : .105)*size;
      const base=vertex(X,Y,Z,.43);
      const ring=(r,h,shade,lobes)=>{
        for(let i=0;i<sides;i++) {
          const f=angle+tau*i/sides, peak=lobes && i%2;
          const R=radius*(r+(peak?(daisy ? .44 : .105):0));
          vertex(X+R*Math.cos(f),Y+depth*(h+(peak ? .22 : 0))-R*spread*.62*Math.cos(f-angle),Z+R*Math.sin(f),shade+(peak ? .15 : 0));
        }
      };
      ring(daisy ? .28 : .85,daisy ? .38 : .45,.77,false);
      ring(daisy ? .57 : rose ? .98 : .58,.91,1,true);
      if(daisy) tint.set('#f8bb39');
      ring(daisy ? .28 : .44,rose?1.04:.74,rose ? .73 : .93,rose);
      const center=vertex(X,Y+depth*(daisy ? .98 : .63),Z,daisy?1.16:.41);
      for(let i=0;i<sides;i++) {
        const u=base+1+i, v=base+1+(i+1)%sides;
        idx.push(base,u,v,center,v+sides*2,u+sides*2);
        for(let k=0;k<2;k++) {
          const p=u+k*sides,q=v+k*sides;
          idx.push(p,p+sides,q,q,p+sides,q+sides);
        }
      }
    }
  }
  const geo=new T.BufferGeometry();
  geo.setAttribute('position',new T.Float32BufferAttribute(pos,3));
  geo.setAttribute('color',new T.Float32BufferAttribute(rgb,3));
  geo.setIndex(idx);
  geo.computeVertexNormals();
  return geo;
}

// One indexed batch for curved goods. Profiles run from the base to the
// crown of a garment, or from the outer bezel into a front-loader window.
function laundryStock(T, low) {
  const p=[], colors=[], idx=[], tint=new T.Color();
  function profile(x,y,z,rows,front=false) {
    const n=front ? (low?16:32) : (low?8:16);
    let prev;
    for (const [h,w,d,col,dx=0,dz=0,pleat=0] of rows) {
      const start=p.length/3;
      tint.set(col);
      for(let i=0;i<(w?n:1);i++) {
        const a=i*2*Math.PI/n, u=Math.cos(a), v=Math.sin(a);
        if(front) p.push(x+w*u,y+d*v,z+h);
        else p.push(x+dx+w*v,y+h,z+dz+d*u+pleat*Math.sin(5*a));
        const f=front ? .8+.2*v : .93+.07*u;
        colors.push(tint.r*f,tint.g*f,tint.b*f);
      }
      if(prev!=null) for(let i=0;i<n;i++) {
        const j=(i+1)%n;
        idx.push(prev+i,prev+j,start+(w?i:0));
        if(w) idx.push(start+i,prev+j,start+j);
      }
      prev=start;
    }
  }
  function mesh() {
    const g=new T.BufferGeometry();
    g.setAttribute('position',new T.Float32BufferAttribute(p,3));
    g.setAttribute('color',new T.Float32BufferAttribute(colors,3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }
  return {profile,mesh};
}

function shared(THREE) {
  if (SHR?.THREE === THREE) return SHR;
  const floorMap = document.createElement('canvas');
  floorMap.width = floorMap.height = 256;
  const U = { uFloor: { value: new THREE.CanvasTexture(floorMap) }, uHS: { value: new THREE.Vector3(4, 5, 3) }, uTL: { value: new THREE.Vector2(0, 0) } };
  const mat = new THREE.MeshStandardMaterial({ roughness: 0.75, metalness: 0.02 });
  // 가짜 조명: 바닥 가까이와 벽 구석은 어둡게, 바닥에는 타일,마루 줄눈(조명 개수를 늘리지 않아 바깥 셰이더 재컴파일 없음). 방 크기와 줄눈은 공용 uniform
  U.uMoved = {value: 0};
  U.uSheet = {value: null}; U.uDay = {value: -1}; U.uClear = {value: 1}; U.uBack = {value: 0};
  U.uPane = {value: new THREE.Vector2()};
  mat.onBeforeCompile = s => {
    const {uHS, uTL, uFloor, uMoved, uSheet, uDay, uClear, uBack} = U;
    Object.assign(s.uniforms, {uHS, uTL, uFloor, uMoved, uSheet, uDay, uClear, uBack});
    s.vertexShader = 'varying vec3 vRP;\n' + s.vertexShader.replace('#include <worldpos_vertex>', '#include <worldpos_vertex>\nvRP = (instanceMatrix * vec4(transformed, 1.)).xyz;');
    s.fragmentShader = 'varying vec3 vRP;\nuniform vec3 uHS;\nuniform vec2 uTL;\nuniform float uDay, uClear, uBack;\nuniform sampler2D uSheet, uFloor;\nuniform float uMoved;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      float ed = min(uHS.x - abs(vRP.x), uHS.y - abs(vRP.z));
      float ao = mix(.7, 1., smoothstep(0., 1.2, vRP.y)) * mix(.8, 1., smoothstep(0., 1.3, ed)) * mix(1., .88, smoothstep(uHS.z - .6, uHS.z, vRP.y));
      if (abs(vRP.y) < .004) {
        diffuseColor.rgb *= texture2D(uFloor, .5 + vec2(vRP.x, -vRP.z) / (2. * uHS.xy)).rgb * 1.14;
        if (uTL.x > 0.) {
          vec2 q = vRP.xz / uTL;
          vec2 px = max(fwidth(q), vec2(.0001));
          q.x += step(uTL.y, uTL.x * .5) * mod(floor(q.y), 2.) * .5;
          vec2 edge = .5 - abs(fract(q) - .5);
          vec2 grout = 1. - smoothstep(vec2(0.), .003 / uTL + px, edge);
          ao *= (1. - .23 * max(grout.x, grout.y)) * (.94 + .12 * fract(sin(dot(floor(q), vec2(12.9898, 78.233))) * 43758.5453));
        }
      }

      // The atlas is local to this room. Clamp to half a texel inside each
      // strip so the ceiling cannot leak through the skirting board.
      if (uDay >= 0.) {
        vec2 uv;
        float zone = -1.;
        if (vRP.y < .021 || vRP.y > 3.17) {
          zone = step(3., vRP.y) * 4.;
          uv = vRP.xz / vec2(9.,10.) + .5;
        } else if (abs(vRP.x) > 4.35) {
          zone = 1. + step(0., vRP.x);
          uv = vec2(vRP.z * .1 + .5, vRP.y / 3.2);
        } else if (abs(vRP.z - uBack) < .09) {
          zone = 3.;
          uv = vec2(vRP.x / 9. + .5, vRP.y / 3.2);
        }
        if (zone >= 0.) {
          uv.x = clamp(uv.x, .001,.999);
          uv.y = zone < .5 ? clamp(uv.y*.5, .001, .499) :
            .375 + .125 * (zone + clamp(uv.y,.008,.992));
          vec3 light = texture2D(uSheet, uv).rgb;
          // Only the moving pool and contact channels belong to the old tables.
          // Window light and the static trim remain in the same coordinates.
          if (uMoved > .5 && zone < .5) light.rg = vec2(1., .09);
          vec3 cool = mix(vec3(.58,.62,.77),vec3(1.13,1.16,1.2),uDay);
          vec3 warm = vec3(1.55,.94,.45) * light.g * (1.56 - .56*uDay);
          vec3 sun = vec3(4.16,3.49,2.56) * (uDay * uClear * light.b);
          diffuseColor.rgb *= light.r * (cool + warm + sun);
        }
      }
      diffuseColor.rgb *= ao;`).replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * 0.42;');
  };
  const glow = new THREE.MeshBasicMaterial({ toneMapped: false }), cone = new THREE.MeshStandardMaterial({ roughness: 0.45, metalness: 0.35, side: THREE.DoubleSide });
  const plate = new THREE.MeshLambertMaterial({ vertexColors: true });
  // Contact shading and colors are baked in Blender, including on low settings.
  const furniture = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .75, metalness: .02});
  furniture.onBeforeCompile = shader => {
    shader.uniforms.uDay = U.uDay;
    shader.uniforms.uClear = U.uClear;
    // Match the shopfront openings in bake_shop_light.py. The street beyond
    // the frame already carries its own dusk masks. Work in room coordinates,
    // including the seven translated dining tables, with no extra light pass.
    shader.vertexShader = 'uniform float uDay, uClear;\n' + shader.vertexShader.replace('#include <color_vertex>', `#include <color_vertex>
      vec3 seat = position;
      #ifdef USE_INSTANCING
        seat = (instanceMatrix * vec4(seat, 1.)).xyz;
      #endif
      if (uDay >= 0. && seat.z < 5.05) {
        float dist = 4.992 - seat.z;
        vec2 q = seat.xy + vec2(.4,.533) * dist;
        float x = abs(q.x);
        float pane = max(1.11 - x, 1.397 - abs(x - 2.85));
        float cover = smoothstep(-.035, .035, pane) * (1.-smoothstep(2.25,2.38,q.y));
        float beam = smoothstep(0.,.13,dist) * cover * uDay * uClear;
        float facing = clamp(dot(normal,vec3(.33,.44,.83)),0.,1.);
        float lamp = smoothstep(1.97,2.49,seat.y);
        vec3 fill = mix(vec3(.72,.57,.47),vec3(.97,.96,.96),uDay);
        float falloff = smoothstep(2.47,3.21,seat.y) * smoothstep(4.7,4.97,seat.z);
        vColor.rgb *= (mix(fill, vec3(1.03,1.,.92),lamp) + vec3(1.82,1.48,1.04) * beam * facing)
           * (1. - .26 * falloff);
      }`);
    shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>',
      '#include <emissivemap_fragment>\ntotalEmissiveRadiance += diffuseColor.rgb * .42;');
  };
  return SHR = { THREE, U, mat, glow, cone, plate, furniture, keep: new Set([mat, glow, cone, plate, furniture]) };
}
// Use the top 128 pixels for the shop name, the next 192 for original
// jacket illustrations and the bottom strip for shelf markers. One draw.
function bookSigns(THREE, ctx, jackets, paper, style, height) {
  const names = ['한강의 밤','산책','서울의 숲','골목길','노을','여름날','달과 별','낮은 산'];
  const colors = ['#213650','#c55842','#20685f','#eed9a9','#db8349','#8abfbc','#493e59','#cad2ab'];
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  for (let i = 0; i < 8; i++) {
    const x = i*128;
    ctx.fillStyle = colors[i];
    ctx.fillRect(x,128,128,192);
    ctx.fillStyle = i===3 || i===5 || i===7 ? '#263b44' : paper;
    ctx.font = 'bold 22px sans-serif';
    ctx.fillText(names[i], x+64, 166, 116);
    ctx.fillRect(x+48, 189, 32, 2);
    ctx.beginPath();
    ctx.arc(x+37+i%3*25, 235, style===2 ? 28 : 18, 0, 2*Math.PI);
    ctx.fill();
    if (i===0 || i===3) {
      ctx.fillStyle = colors[i+2];
      for (let k=0; k<8; k++) ctx.fillRect(x+16*k,238+(k*17)%42,15,82);
      ctx.fillStyle = paper;
      for (let k=0; k<16; k++) ctx.fillRect(x+8*k+2,283+(k%2)*9,4,5);
      continue;
    }
    if (i===2 || i===5) {
      for (let k=0; k<5; k++) {
        ctx.fillStyle = colors[(i+k+1)%8];
        ctx.beginPath();
        ctx.moveTo(x+23*k,320);
        ctx.lineTo(x+23*k+16,230+(k*31)%43);
        ctx.lineTo(x+23*k+32,320);
        ctx.fill();
      }
      continue;
    }
    for (let j=0; j<2; j++) {
      ctx.fillStyle = colors[(i+2+j*3)%8];
      ctx.beginPath();
      ctx.moveTo(x,320);
      for (let k=0; k<=8; k++) ctx.lineTo(x+k*16, 259+j*33+14*Math.sin(k*.76+i+j*3));
      ctx.lineTo(x+128,320);
      ctx.fill();
    }
  }
  ctx.font = 'bold 33px sans-serif';
  ctx.fillStyle = paper;
  ['소설  에세이', '인문  역사', '예술  문화', '여행  취미'].forEach((label,i) => ctx.fillText(label,i*256+128,416,240));
  const { quad, geo } = signSheet(THREE);
  quad(0,height-.49,-5.43,4.2,.525,0,0,0,1024,128);
  for (const [x,y,z,w,h,id,side] of jackets) {
    if (side) quad(x,y,z,w,h,side,(id-8)*256,384,256,64);
    else quad(x,y,z,w,h,0,id*128,128,128,192);
  }
  return geo();
}

function pharmacySigns(THREE, ctx, rx) {
  rx.draw(ctx);
  const { quad, geo } = signSheet(THREE);
  quad(0,2.76,-3.91,3.8,.475,0,0,0,1024,128);
  for (const [x,y,z,w,h,side,id] of rx.labels) {
    if (id<8) quad(x,y,z,w,h,side,id*128,128,128,128);
    else quad(x,y,z,w,h,side,id%2*512,256+Math.floor((id-8)/2)*128,512,128);
  }
  return geo();
}

function signSheet(THREE) {
  const pos = [], uv = [], idx = [];
  function quad(x, y, z, w, h, side, px, py, pw, ph) {
    const i = pos.length/3;
    for (const [a,b] of [[0,0],[1,0],[1,1],[0,1]]) {
      const u = (a-.5)*w;
      pos.push(x+(side ? 0 : u), y+(b-.5)*h, z-side*u);
      uv.push((px+2+(pw-4)*a)/1024, 1-(py+2+(ph-4)*(1-b))/512);
    }
    idx.push(i,i+1,i+2,i,i+2,i+3);
  }
  return { quad, geo() {
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(pos,3));
    geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));
    geometry.setIndex(idx);
    return geometry;
  } };
}

// opt.real: 손님과 직원을 여기서 그리지 않고 cast 목록으로 넘긴다 (거리 시민과 같은 모델로 그리는 public/interact/shop-people.js).
// opt.board: 식당 메뉴판 [[이름, 가격], ...] (city-interact.json board, specialties와 지역 물가로 추정).
export function buildInterior(THREE, kind, name, menu, sk, opt = {}) {
  const real = !!opt.real;
  // 종류별 [폭, 깊이, 바닥색, 천장색, 벽색, 기본 색1, 기본 색2]
  const ST = {
    conv: [8, 11, '#e8e6e0', '#f4f4f2', '#f7f7f5', '#2f7d5b', '#9bd36a'], cafe: [9, 10, '#ad8059', '#b69c82', '#efe4d2', '#5b3a29', '#d9a066'],
    rest: [9, 10, '#b9a58a', '#5a4636', '#f1e7d6', '#7a2e1f', '#e0b062'], pc: [10, 11, '#22242b', '#121318', '#2c2f38', '#5b2bd6', '#16d1f0'],
    kara: [5.5, 5.5, '#3a2a4a', '#140f1d', '#2a1f3a', '#c026d3', '#22d3ee'],
    pharm: [7, 8, '#eef2f1', '#ffffff', '#ffffff', '#12b886', '#d3f9ec'], hair: [8, 9, '#d8d4cf', '#f5f3f0', '#f3efe9', '#2b2b2b', '#c9a77c'],
    bank: [9, 9, '#cfd6dc', '#f2f4f6', '#eef1f4', '#0b4ea2', '#8fb8e8'], hosp: [9, 9, '#dfe7e4', '#fafafa', '#f6f8f7', '#2a9d8f', '#bfe7e1'],
    gym: [10, 11, '#2b2d31', '#1b1c1f', '#3a3d44', '#e63946', '#f1c40f'],
    bakery: [8, 9, '#d9c4a5', '#f6efe4', '#f3e6d0', '#8b5a2b', '#f2c14e'], book: [10, 11, '#7a5a40', '#efe9df', '#f2ede4', '#2f4f3f', '#c9a77c'],
    flower: [6, 7, '#cfd8c6', '#f7f5ef', '#f4f1ea', '#3f7d3a', '#f4a6c0'], photo: [7, 7, '#2a2a33', '#16161d', '#1f1f29', '#ff5fa2', '#7de2ff'],
    laundry: [7, 8, '#e6e9ec', '#fbfcfd', '#ffffff', '#1e88e5', '#90caf9'], cloth: [9, 10, '#e8e2da', '#faf8f5', '#faf8f5', '#222222', '#c9a77c'],
  }[kind] || [9, 10, '#ad8059', '#b69c82', '#efe4d2', '#5b3a29', '#d9a066'];
  // 식당 천장: 동네 밥집은 밝은 천장, 고깃집과 술집은 덕트가 드러난 어두운 천장, 고깃집 바닥은 회색 타일
  if (kind === 'rest') { const dk = sk === 'meat' || sk === 'pub'; ST[3] = dk ? '#36302b' : '#ece6dc'; if (sk === 'meat') ST[2] = '#8a847c'; }
  const fit = fitOut(kind, sk, name, opt.shop);
  const { oak, trim, accent, brass } = fit;
  const variant = opt.shop ? fit.layout : 0;
  // Estimated fit-out from the public storefront name. It does not claim a surveyed interior.
  const hairPlan = kind === 'hair' ? (/이발|바버|barber/i.test(name) ? 2 : variant === 2 ? (fit.seed & 4 ? 0 : 1) : variant) : -1;
  const pcPlan = kind === 'pc' ? (/24|심야/.test(name) ? 2 : /e스포츠|게임/.test(name) ? 1 : variant) : -1;
  const karaPlan = kind === 'kara' ? (/코인|혼코노/.test(name) ? 1 : /단체|파티|노래바|노래빠|가요/.test(name) ? 2 : variant) : -1;
  const gymPlan = kind === 'gym' ? (/생활체육|동네헬스/.test(name) ? 0 : /필라테스|요가|스트레칭/.test(name) ? 1 : /크로스핏|역도|웨이트|파워/.test(name) ? 2 : variant) : -1;
  const hospPlan = kind === 'hosp' ? (/치과/.test(name) ? 1 : /한의원|한방/.test(name) ? 2 : /대학병원|대학교병원|종합병원|의료원|응급/.test(name) ? 3 : 0) : -1;
  if (hairPlan >= 0) {
    ST[2] = hairPlan === 0 ? '#d6d0c6' : hairPlan === 1 ? fit.floor : '#765f4d';
    ST[3] = hairPlan === 1 ? '#ece9e2' : hairPlan === 2 ? '#3d3732' : '#f3efe8';
    ST[4] = hairPlan === 2 ? '#dfd3c2' : fit.plaster;
    ST[5] = hairPlan === 2 ? '#4b382e' : accent;
    ST[6] = hairPlan === 1 ? brass : '#c6a87c';
  }
  if (pcPlan >= 0) {
    ST[2] = ['#25292e','#191c25','#262127'][pcPlan];
    ST[3] = ['#171a1e','#11131a','#1a151b'][pcPlan];
    ST[4] = ['#30353b','#242938','#302630'][pcPlan];
    ST[5] = ['#296d73','#4f4bb5','#8a405f'][pcPlan];
    ST[6] = ['#52c7cd','#35c5df','#e4a259'][pcPlan];
  }
  if (karaPlan >= 0) {
    ST[2] = ['#34283d','#22252d','#3b272d'][karaPlan];
    ST[3] = ['#16111b','#14171d','#201419'][karaPlan];
    ST[4] = ['#2b2232','#292d34','#402b31'][karaPlan];
    ST[5] = ['#783d89','#2f6575','#9a4f5b'][karaPlan];
    ST[6] = ['#37a9bd','#d59b3f','#e2a15f'][karaPlan];
  }
  if (gymPlan >= 0) {
    ST[2] = ['#303236','#c8bfae','#24262a'][gymPlan];
    ST[3] = ['#202226','#eee9df','#181a1d'][gymPlan];
    ST[4] = ['#3a3e43','#e7e1d7','#34373c'][gymPlan];
    ST[5] = ['#b9443f','#557a70','#b66c35'][gymPlan];
    ST[6] = ['#d2a52c','#b88f65','#7fb3bd'][gymPlan];
  }
  if (hospPlan >= 0) {
    ST[2] = ['#d9e2df','#dbe4e8','#c9bba7','#cfd9de'][hospPlan];
    ST[3] = ['#fbfbf8','#f6f8f8','#eee7dc','#f3f6f7'][hospPlan];
    ST[4] = ['#f1f5f2','#edf3f5','#e9dfd1','#e8eef1'][hospPlan];
    ST[5] = ['#397a71','#4a7890','#755d47','#356a83'][hospPlan];
    ST[6] = ['#b9ded7','#b9d8e3','#c9aa78','#a8d6df'][hospPlan];
  }
  if (kind === 'cafe' || kind === 'rest') {
    ST[4] = fit.plaster; ST[5] = accent; ST[6] = brass;
    if (kind === 'cafe') { ST[2] = fit.floor; ST[3] = variant === 1 ? fit.plaster : trim; }
    else if (sk !== 'meat') ST[2] = ['#baac98', '#bfb8aa', '#ad9b87'][variant];
  }
  // Estimated from storefront name and a rough Myeongdong shopping area in world metres.
  // Retail mix reference only. https://korean.visitseoul.net/shopping/OWM-Myeongdong-Central-Pharmacy/KOPbl7tau
  const site = opt.shop;
  const pharmacy = kind !== 'pharm' ? null : /대학|병원|의원|메디컬|문전/.test(name) ? 'clinic'
    : /명동|뷰티|코스메/.test(name) || (site?.x>360 && site.x<970 && site.z>210 && site.z<640) ? 'travel' : 'local';
  const rx = pharmacy ? { labels: [], lights: [] } : null;
  if (rx) {
    ST[2] = pharmacy==='local' ? fit.floor : pharmacy==='clinic' ? '#bbcbd0' : '#d7cbbd';
    ST[3] = pharmacy==='local' ? fit.plaster : '#f5f5f0';
    ST[4] = pharmacy==='clinic' ? '#e0eaed' : '#f1ede3';
    ST[5] = pharmacy==='clinic' ? '#235876' : pharmacy==='travel' ? '#12695a' : ['#31574e','#3e595d','#395b43'][variant];
    ST[6] = pharmacy==='clinic' ? '#b0d9dc' : brass;
  }
  const jackets = kind === 'book' ? [] : null;
  const bookStyle = !jackets ? -1 : /헌책|중고|고서/.test(name) ? 0 : /그림책|어린이|아동/.test(name) ? 2
    : /독립|예술|사진/.test(name) ? 1 : variant;
  if (jackets) {
    ST[2] = bookStyle===1 ? '#bfbbb2' : fit.floor;
    ST[3] = bookStyle===1 ? '#524f4b' : fit.plaster;
    ST[4] = bookStyle===2 ? '#f8ebcb' : fit.plaster;
    ST[5] = ['#395449', '#253847', '#31766e'][bookStyle];
  }
  const service=kind==='laundry' ? (shopHours.laundryService?.(name) || 'laundry') : null;
  const laundry=service ? laundryStock(THREE,opt.low) : null;
  const washLights=laundry ? [] : null;
  if (laundry) {
    if (service==='cobbler') { ST[0]=4.4; ST[1]=5.4; }
    ST[2]=service==='coin' ? '#aebfca' : service==='laundry' ? '#bfbab0' : fit.floor;
    ST[3]=service==='coin' ? '#f3f7f8' : fit.plaster;
    ST[4]=service==='coin' ? '#dfedf1' : fit.plaster;
    ST[5]=service==='coin' ? ['#225677','#346660','#31517e'][variant] : accent;
  }
  const flowerLights = kind === 'flower' ? [] : null;
  const hairLights = kind === 'hair' ? [] : null;
  const pcLights = kind === 'pc' ? [] : null;
  const karaLights = kind === 'kara' ? [] : null;
  const gymLights = kind === 'gym' ? [] : null;
  const hospLights = kind === 'hosp' ? [] : null;
  const blooms = flowerLights ? [] : null;
  if (blooms) {
    ST[2] = [fit.floor, '#c7c2b5', '#d5c6ae'][variant];
    ST[3] = variant===1 ? trim : fit.plaster;
    ST[4] = ['#ece8de','#dedad1','#dee2d7'][variant];
    ST[5] = ['#355449','#6f433b','#404d60'][variant];
    ST[6] = brass;
  }
  const pastry = kind === 'bakery' ? [] : null;
  if (pastry) {
    ST[2] = variant===1 ? fit.floor : variant===2 ? '#bcb7ae' : '#d8c6ae';
    ST[3] = variant===0 ? trim : fit.plaster;
    ST[4] = fit.plaster;
    ST[5] = accent;
  }
  if (kind === 'conv') ST[5] = ['#276354', '#275978', '#9d432a'][variant];
  const cafe = kind !== 'conv', W = ST[0], Dp = ST[1], H = kind === 'kara' ? 2.8 : 3.2;
  // 실제 체인 상호가 같아도 그 브랜드 색과 실내 디자인(트레이드 드레스)은 흉내 내지 않고 업종 기본 색만 씁니다.
  const c1 = ST[5], c2 = ST[6];
  const boxes = [], glow = [], cyl = [], solid = [], cone = [], glowC = [], lights = [], cast = [];
  const B = (arr, x, y, z, sx, sy, sz, col, block) => { arr.push([x, y, z, sx, sy, sz, col]); if (block) solid.push([x - sx / 2, z - sz / 2, x + sx / 2, z + sz / 2]); };
  const fixtures = new Map(), lists = [boxes, glow, cyl, cone, glowC];
  // Only the visual instances belong to the fallback. Collision, customers,
  // interactions and lights keep their original handles on slow or offline loads.
  function fixture(id, build, key = id.replace('cafe-', ''), anchors) {
    const start = lists.map(a => a.length);
    build();
    if (!fixtures.has(id)) fixtures.set(id, {key, anchors, fallback: []});
    const parts = fixtures.get(id).fallback;
    lists.forEach((a,i) => { for (let j = start[i]; j < a.length; j++) parts.push(a[j]); });
  }
  const rnd = (s => () => (s = (s * 16807) % 2147483647) / 2147483647)(1 + fit.seed % 2147483646);
  // 방: 바닥, 천장, 벽 4면(앞벽은 문 자리 비움). 문은 +z 쪽 벽 가운데.
  B(boxes, 0, -0.05, 0, W, 0.1, Dp, ST[2]);
  B(boxes, 0, H + 0.05, 0, W, 0.1, Dp, ST[3]);
  const wall = ST[4], dark = kind === 'pc' || kind === 'kara' || kind === 'photo';
  B(boxes, 0, H / 2, -Dp / 2, W, H, 0.1, wall); B(boxes, -W / 2, H / 2, 0, 0.1, H, Dp, wall); B(boxes, W / 2, H / 2, 0, 0.1, H, Dp, wall);
  const dw = kind === 'kara' ? 0.9 : 1.2, sideW = W / 2 - dw;
  if (kind === 'cafe' || kind === 'rest') {
    // Clear openings remain covered by the simple panes until both meshes arrive.
    B(boxes, 0, 2.8, 5, 9, .8, .1, wall);
    for (const side of [-1, 1]) {
      B(boxes, side*2.85, .30, 5, 3.3, .6, .1, wall);
      for (const x of [1.30, 4.40]) B(boxes, side*x, 1.5, 5, .2, 1.8, .1, wall);
    }
    fixture('shopfront', () => {
      B(glow, 0, 1.2, 5.02, 2.4, 2.4, .04, '#bfe3ff');
      for (const x of [-2.85, 2.85]) B(glow, x, 1.5, 5.02, 2.9, 1.8, .02, '#cfe8ff');
    }, 'frame');
  } else {
    B(boxes, -W / 2 + sideW / 2, H / 2, Dp / 2, sideW, H, 0.1, wall); B(boxes, W / 2 - sideW / 2, H / 2, Dp / 2, sideW, H, 0.1, wall);
    B(boxes, 0, H - 0.4, Dp / 2, dw * 2, 0.8, 0.1, wall);
    B(glow, 0, 1.2, Dp / 2 + 0.02, dw * 2 - 0.1, 2.4, 0.04, dark ? '#3b3f52' : '#bfe3ff'); // 문(바깥 빛, 지하,방이면 어두운 복도)
    if (!dark) for (const x of [-W / 2 + sideW / 2, W / 2 - sideW / 2]) B(glow, x, 1.5, Dp / 2 - 0.06, sideW - 0.4, 1.8, 0.02, '#cfe8ff'); // 앞 유리창
  }
  B(boxes, 0, 0.005, Dp / 2 - 0.8, 2, 0.02, 1.2, '#6b6b6b'); // 발판
  // 좌석은 [x, z, 바라보는 각도, 실내 바닥에서 좌판 윗면까지의 높이]다.
  const seats = [], counter = [], spots = [], seatTables = [];
  // Keep the original [x,z,yaw,height] for saved seats. Adjacent chair backs
  // can be much closer than two seats facing one another across a table.
  function tableSeat(id, seat) { seatTables.push(id); seats.push(seat); }
  let rest = null;
  const wainscot = (z0, col) => { // 옆벽 아래 1m 나무 판, 위 몰딩, 앞벽 걸레받이
    const L = Dp / 2 - z0, zc = (z0 + Dp / 2) / 2;
    for (const s of [-1, 1]) { B(boxes, s * (W / 2 - 0.07), 0.5, zc, 0.04, 1, L, col); B(boxes, s * (W / 2 - 0.085), 1.01, zc, 0.06, 0.04, L, '#3b2a1e'); B(boxes, s * (W / 2 - sideW / 2), 0.06, Dp / 2 - 0.07, sideW, 0.12, 0.04, '#3b2a1e'); }
  };
  // 사람(점원, 손님): 구 하나를 늘이고 줄여서 다리,몸,팔,머리,머리카락,눈을 만들고 매 프레임 숨쉬기,걷기,고개 돌리기
  const ppl = [], TOP = ['#3b5b8c', '#8c3b3b', '#e8e4da', '#2f2f33', '#5b7c4a', '#c98a3a', '#7a5c9e', '#d6c7b0', '#f0f0f0'], PANT = ['#2a2d35', '#3a4a6a', '#4b3a2e', '#1e1e22', '#6b6f76'];
  const SKIN = ['#f1c9a5', '#e8b48e', '#d9a27a'], HAIR = ['#1d1b1a', '#2b211b', '#4a3426', '#16161a', '#6b4a32'];
  const pick = a => a[Math.floor(rnd() * a.length)];
  function person(x, z, yaw, m, top, y0 = 0, path, role) {
    if (real && m !== 'manq') { cast.push({ x, z, yaw, m, path, y0, top, role: role || (m === 'staff' ? 'staff' : 'cust') }); return; }
    const mq = m === 'manq', sit = m === 'sit' || m === 'eat' || m === 'type', T = top || pick(TOP), S = mq ? '#e6ddd0' : pick(SKIN), P = mq ? S : pick(PANT), Hc = pick(HAIR), hy = sit ? 1.2 : 1.53, ty = sit ? 0.8 : 1.1;
    const parts = sit
      ? [['L', -0.09, 0.5, 0.2, 0.14, 0.14, 0.46, P], ['R', 0.09, 0.5, 0.2, 0.14, 0.14, 0.46, P], ['', -0.09, 0.24, 0.4, 0.12, 0.48, 0.12, P], ['', 0.09, 0.24, 0.4, 0.12, 0.48, 0.12, P]]
      : [['L', -0.09, 0.43, 0, 0.14, 0.88, 0.14, P], ['R', 0.09, 0.43, 0, 0.14, 0.88, 0.14, P]];
    parts.push(['t', 0, ty, 0, 0.38, 0.64, 0.24, T], ['aL', -0.235, ty - 0.03, m === 'type' || m === 'eat' ? 0.12 : 0, 0.1, 0.58, 0.11, T], ['aR', 0.235, ty - 0.03, m === 'type' || m === 'eat' ? 0.12 : 0, 0.1, 0.58, 0.11, T],
      ['h', 0, hy, 0, 0.21, 0.26, 0.22, S]);
    if (!mq) parts.push(['h', 0, hy + 0.07, -0.02, 0.225, 0.2, 0.23, Hc], ['h', -0.045, hy + 0.01, 0.105, 0.03, 0.03, 0.015, '#111'], ['h', 0.045, hy + 0.01, 0.105, 0.03, 0.03, 0.015, '#111']); // 마네킹은 얼굴, 머리카락 없이 한 색
    if (m === 'staff') parts.push(['', 0, ty - 0.12, 0.11, 0.3, 0.42, 0.04, c2]); // 앞치마,조끼
    ppl.push({ x, z, yaw, y0, base: yaw, m, parts, path, ph: rnd() * 6.28, u: rnd() });
  }
  const rowSeats = (x0, z, n, yaw, col) => { for (let k = 0; k < n; k++) { const x = x0 + k * 0.6; B(boxes, x, 0.42, z, 0.5, 0.06, 0.45, col); B(boxes, x, 0.72, z + (yaw ? 0.22 : -0.22), 0.5, 0.55, 0.05, col); seats.push([x, z, yaw, .45]); } solid.push([x0 - 0.3, z - 0.3, x0 + n * 0.6 - 0.3, z + 0.3]); };
  if (kind === 'rest') {
    // 동네 식당: 안쪽 1.7m는 주방(배식 창구, 천 가림막 출입구), 홀에 4인 테이블 7개, 입구 오른쪽 계산대, 왼쪽 벽 셀프 물 코너, 스탠드 에어컨, 벽걸이 TV.
    //   테이블마다 수저통, 호출벨, 휴지. 고깃집은 불판과 은색 배기 덕트, 둥근 의자. 술집, 치킨집은 초록 병과 갈색 병, 유리 냉장고.
    //   서울 동네 식당에서 흔한 배치를 따른 예시이며 특정 가게의 실제 내부가 아니다.
    const grill = sk === 'meat', drink = sk === 'pub' || sk === 'chicken' || grill, KZ = -Dp / 2 + 1.7;
    const wood = grill ? trim : oak, wood2 = trim, steel = '#c3c8cd';
    wainscot(KZ, trim);
    // Lit lattice panels above the left dado, with either fine or wide mullions.
    for (const z of [-1.92, .65, 3.22]) {
      const x = -W / 2;
      B(boxes, x+.08, 1.93, z, .05, 1.53, 1.94, trim);
      B(glow, x+.11, 1.93, z, .012, 1.39, 1.8, ['#f2d39f', '#ffebb9', '#d6ded6'][variant]);
      for (let i = -3; i <= 3; i++) B(boxes, x+.14, 1.93, z+i*.24, .048, 1.4, .035, trim);
      for (const h of [1.44, 1.56, 2.31, 2.43]) B(boxes, x+.15, h, z, .04, .035, 1.82, trim);
    }
    for (const z of [-2.85, -.45, 2.1, 4.55]) B(boxes, 0, H-.08, z, W-.1, .16, .16, trim);
    // 주방 칸막이: 배식 창구(x -2.6..0.4, 높이 1.05..2.0), 오른쪽 출입구(x 2.5..3.5, 위에 천 가림막)
    const PW0 = -2.6, PW1 = 0.4, KD0 = 2.5, KD1 = 3.5;
    B(boxes, (-W / 2 + PW0) / 2, H / 2, KZ, PW0 + W / 2, H, 0.12, wall); B(boxes, (PW1 + KD0) / 2, H / 2, KZ, KD0 - PW1, H, 0.12, wall); B(boxes, (KD1 + W / 2) / 2, H / 2, KZ, W / 2 - KD1, H, 0.12, wall);
    B(boxes, (PW0 + PW1) / 2, 0.5, KZ, PW1 - PW0, 1, 0.12, wood2); B(boxes, (PW0 + PW1) / 2, 2.6, KZ, PW1 - PW0, 1.2, 0.12, wall); B(boxes, (KD0 + KD1) / 2, 2.65, KZ, KD1 - KD0, 1.1, 0.12, wall);
    fixture('kitchen', () => {
      B(boxes, (PW0 + PW1) / 2, 1.03, KZ, PW1 - PW0 + 0.1, 0.04, 0.55, steel); // 스테인리스 배식 선반
      for (let i = 0; i < 4; i++) cyl.push([PW0 + 0.45 + i * 0.7, 1.09, KZ + 0.05, 0.1, 0.07, i % 2 ? '#3a2a22' : '#f4f1ea'], [PW0 + 0.45 + i * 0.7, 1.125, KZ + 0.05, 0.085, 0.005, i % 2 ? '#c0632f' : '#fafafa']);
      for (let i = 0; i < 3; i++) B(boxes, KD0 + 0.17 + i * 0.33, 1.82, KZ + 0.08, 0.31, 0.56, 0.01, c1); // 주방 출입구 천 가림막
    });
    B(boxes, (KD0 + KD1) / 2, 0.003, KZ + 0.4, 1, 0.006, 0.6, '#3b3b3b'); // 고무 매트
    solid.push([-W / 2, -Dp / 2, W / 2, KZ + 0.1]);
    // 주방 안 (창구로 보인다): 흰 타일 벽, 조리대와 화구 셋(냄비, 뚝배기, 웍), 큰 후드, 그릇 선반, 업소용 냉장고, 밥솥, 개수대
    const kz = -Dp / 2;
    fixture('kitchen', () => {
      B(boxes, 0, 1.3, kz + 0.07, W - 0.2, 2.2, 0.02, '#d9e0dc'); B(boxes, -1.3, 1.25, kz + 0.09, 5.4, 0.7, 0.02, '#b9bec3'); // 타일 벽과 조리대 뒤 스테인리스 판
      B(boxes, 0.2, 1.5, kz + 0.2, 1.6, 0.03, 0.3, '#c9ced3'); for (let i = 0; i < 7; i++) cyl.push([-0.4 + i * 0.2, 1.6, kz + 0.2, 0.06, 0.17, ['#c23b22', '#e9c46a', '#6b3a1e', '#f4f1ea', '#2a9d8f', '#c23b22', '#8d6e63'][i]]); // 양념통 선반
      B(boxes, -1.3, 0.43, kz + 0.42, 5.4, 0.86, 0.7, '#b6bbc1'); B(boxes, -1.3, 0.88, kz + 0.42, 5.5, 0.04, 0.74, '#d7dbdf');
      for (const x of [-3.3, -2.4, -1.5]) cyl.push([x, 0.915, kz + 0.42, 0.17, 0.03, '#1e1e1e']);
      cyl.push([-3.3, 1.07, kz + 0.42, 0.2, 0.28, steel], [-2.4, 0.99, kz + 0.42, 0.13, 0.11, '#2e2622'], [-2.4, 1.05, kz + 0.42, 0.11, 0.01, '#b8432a'], [-1.5, 0.98, kz + 0.42, 0.24, 0.1, '#3a3a3a']);
      B(boxes, -2.4, 2.45, kz + 0.5, 2.9, 0.45, 0.95, '#aab0b6'); B(boxes, -2.4, 2.95, kz + 0.25, 0.4, 0.6, 0.4, '#aab0b6'); B(glow, -2.4, 2.22, kz + 0.5, 2.6, 0.01, 0.7, '#fff4dc');
      B(boxes, 0.3, 0.98, kz + 0.42, 0.9, 0.12, 0.6, '#9ea4aa'); cyl.push([0.65, 1.12, kz + 0.2, 0.015, 0.3, '#888']); // 개수대와 수도꼭지
      cyl.push([1.25, 1.03, kz + 0.42, 0.19, 0.26, '#ececec'], [1.25, 1.17, kz + 0.42, 0.12, 0.02, '#c9c9c9']); // 업소용 밥솥
      B(boxes, 0.2, 1.9, kz + 0.22, 2.2, 0.03, 0.34, steel); for (let i = 0; i < 9; i++) for (let j = 0; j < 3; j++) cyl.push([-0.75 + i * 0.24, 1.93 + j * 0.03, kz + 0.22, 0.09, 0.025, '#f2efe8']); // 그릇 선반
      B(boxes, 3.75, 1, kz + 0.48, 1.2, 2, 0.8, '#c9ced3'); for (const x of [3.45, 4.05]) B(boxes, x, 1.05, kz + 0.89, 0.02, 0.6, 0.02, '#7d838a');
    });
    B(glow, -0.8, H - 0.03, kz + 0.9, 4.5, 0.02, 0.12, '#ffffff');
    person(-2.4, kz + 1.02, Math.PI, 'staff', '#f4f4f4', 0, null, 'cook'); // 주방장: 화구를 본다
    // 홀 테이블
    const pitch = [2.75, 2.52, 2.86][variant], stagger = [0, .46, -.35][variant];
    // Vary the door-side row laterally. A longitudinal shift here would
    // move arrivals into a chair prompt or out of reach of the exit.
    const T7 = [[-pitch, -1.85], [0, -1.85 + Math.max(0, stagger)], [pitch, -1.85],
      [-pitch, 1], [stagger * .45, 1], [pitch, 1], [-2.9, 3.45]];
    fixture('dining', () => {
      for (const [tx, tz] of T7) {
        B(boxes, tx, 0.73, tz, 1.3, 0.04, 0.8, wood); B(boxes, tx, 0.705, tz, 1.26, 0.03, 0.76, wood2);
        if (grill) { cyl.push([tx, 0.36, tz, 0.09, 0.7, '#2b2b2b']); B(boxes, tx, 0.02, tz, 0.6, 0.04, 0.5, '#2b2b2b'); }
        else for (const a of [-1, 1]) for (const b of [-1, 1]) B(boxes, tx + a * 0.58, 0.355, tz + b * 0.33, 0.045, 0.71, 0.045, '#2b2b2b');
        // 상차림 29.4 x 28cm 네 자리를 비우고 수저통, 벨, 컵은 양 끝, 휴지는 가운데에 둔다.
        B(boxes, tx + .57, .81, tz - .22, .1, .12, .26, '#d0d4d8'); B(boxes, tx + .57, .875, tz - .22, .11, .012, .27, '#aeb4ba');
        cyl.push([tx + .57, .7625, tz + .18, .04, .025, '#1f1f1f'], [tx + .57, .781, tz + .18, .018, .012, '#e03131']);
        B(boxes, tx - .52, .795, tz, .2, .09, .11, '#f7f7f7');
        cyl.push([tx - .57, .795, tz + .2, .035, .09, '#c9ced3'], [tx - .57, .795, tz - .2, .035, .09, '#c9ced3']);
        if (grill) { cyl.push([tx, 0.77, tz, 0.21, 0.03, '#2a2a2a'], [tx, 0.79, tz, 0.18, 0.01, '#6a6a6a'], [tx, (H + 1.5) / 2, tz, 0.13, H - 1.5, '#8f979e']); cone.push([tx, 1.38, tz, 0.3, 0.26, '#a3aab0']); }
        if (drink) { cyl.push([tx + .27, .87, tz, 0.035, 0.24, '#2e8b57'], [tx - .27, .87, tz, 0.035, 0.24, sk === 'chicken' ? '#6b3a1e' : '#2e8b57']); cyl.push([tx + .35, .785, tz, 0.025, 0.07, '#e8f4ee']); }
        for (const sd of [-1, 1]) for (const u of [-0.35, 0.35]) {
          const cx = tx + u, cz = tz + sd * 0.65;
          if (drink) { cyl.push([cx, 0.22, cz, 0.17, 0.44, grill ? '#7f878e' : '#7a2e1f'], [cx, 0.445, cz, 0.175, 0.02, '#2b2b2b']); } // 고깃집 둥근 의자(뚜껑 안에 옷 넣는)
          else { B(boxes, cx, 0.45, cz, 0.42, 0.04, 0.4, wood2); B(boxes, cx, 0.76, cz + sd * 0.19, 0.42, 0.5, 0.035, wood2); for (const a of [-1, 1]) for (const b of [-1, 1]) B(boxes, cx + a * 0.18, 0.22, cz + b * 0.17, 0.03, 0.44, 0.03, '#2a2a2a'); }
        }
      }
    }, grill ? 'grill' : drink ? sk : 'bap', T7);
    for (const [tx, tz] of T7) {
      const booth = !drink && Math.abs(tx) > 1 && (fit.booth || sk === 'burger');
      if (booth) for (const sd of [-1, 1]) {
        const z = tz + sd * .65;
        B(boxes, tx, .185, z, 1.31, .37, .44, trim);
        B(boxes, tx, .397, z, 1.33, .054, .46, accent);
        B(boxes, tx, .76, z+sd*.30, 1.33, .69, .1, accent);
        B(boxes, tx, 1.12, z+sd*.30, 1.35, .035, .12, oak);
        for (let i = -3; i <= 3; i++) B(boxes, tx+i*.17, .8, z+sd*.30, .012, .57, .106, trim);
      }
      const id = seats.length;
      solid.push([tx - 0.7, tz - 0.45, tx + 0.7, tz + 0.45]);
      if (grill) glowC.push([tx, 0.786, tz, 0.15, 0.004, '#ff7a2f']);
      else { cone.push([tx, H - 0.72, tz, 0.26, 0.24, variant === 1 ? brass : accent]); glowC.push([tx, H - 0.82, tz, 0.08, 0.04, '#ffe2b0']); cyl.push([tx, H - 0.3, tz, 0.006, 0.6, '#222']); }
      for (const sd of [-1, 1]) for (const u of [-0.35, 0.35]) {
        const cx = tx + u, cz = tz + sd * 0.65;
        tableSeat(id, [cx, cz, sd > 0 ? Math.PI : 0, drink ? .455 : .47]);
      }
    }
    // 계산대(입구 오른쪽, 포스기, 카드 단말기, 사탕 그릇)와 계산하는 사람
    B(boxes, 3.6, 0.52, 3.3, 0.6, 1.04, 1.5, c1, 1); B(boxes, 3.6, 1.06, 3.3, 0.66, 0.04, 1.56, '#e9e4da');
    B(boxes, 3.75, 1.25, 3.05, 0.05, 0.3, 0.38, '#222'); B(glow, 3.72, 1.25, 3.05, 0.01, 0.25, 0.33, '#9fc4ff'); B(boxes, 3.45, 1.12, 3.55, 0.08, 0.06, 0.14, '#333'); cyl.push([3.5, 1.11, 3.85, 0.08, 0.05, '#f2d16b']);
    counter.push(2.75, 3.3); person(4.15, 3.3, -Math.PI / 2, 'staff', c1, 0, null, 'staff');
    solid.push([3.9, 2.5, W / 2, 4.1]);
    // 셀프 물 코너(정수기, 컵 소독기 보라빛)와 스탠드 에어컨
    B(boxes, -4.22, 0.6, -0.4, 0.4, 1.2, 0.36, '#f0f0f0', 1); B(glow, -4.02, 1.0, -0.4, 0.01, 0.06, 0.1, '#4dabf7'); B(boxes, -4.0, 0.62, -0.4, 0.06, 0.04, 0.2, '#888');
    B(boxes, -4.27, 1.45, -0.4, 0.3, 0.45, 0.6, '#e4e6e8'); B(glow, -4.115, 1.45, -0.4, 0.01, 0.2, 0.4, '#b9a6f2'); for (let i = 0; i < 4; i++) cyl.push([-4.2, 1.4, -0.58 + i * 0.12, 0.035, 0.09, '#c9ced3']); // 컵 소독기 (보라빛 살균등)
    B(boxes, -4.18, 0.9, 4.5, 0.45, 1.8, 0.36, '#f5f5f5', 1); B(glow, -3.95, 1.55, 4.5, 0.01, 0.05, 0.16, '#69db7c');
    // 벽걸이 TV(오른쪽 벽), 원산지 표시판, 벽 시계 자리 판
    B(boxes, W / 2 - 0.08, 2.35, -0.4, 0.06, 0.6, 1.05, '#121212'); B(glow, W / 2 - 0.115, 2.35, -0.4, 0.005, 0.54, 0.98, '#3c5a78');
    for (const x of [-1.6, 1.6]) for (const z of [-0.4, 2.6]) if (!grill && sk !== 'pub') glowC.push([x * 1.5, H - 0.005, z, 0.07, 0.01, '#fff6e0']);
    lights.push([-1.4, 2.6, -0.5, '#ffdcae', 5, 9], [1.4, 2.6, 2.3, '#ffdcae', 5, 9], [-1.2, 2.8, kz + 1, '#f5f8ff', 1.5, 4]);
    rest = { KZ, PW0, PW1 };
  } else if (kind === 'pc') {
    // Illustrative fit-outs inferred from the storefront name, not surveyed interiors.
    const screen = id => `hsl(${(fit.seed + id * 47) % 360},42%,${25 + id % 3 * 5}%)`;
    const chair = (x, z, yaw, id) => {
      const sx = Math.sin(yaw), cz = Math.cos(yaw);
      cyl.push([x, .25, z, .23, .5, '#111318']);
      B(boxes, x - sx*.3, .85, z - cz*.3, Math.abs(sx)>.5 ? .08 : .5, .72, Math.abs(sx)>.5 ? .5 : .08, id%2 ? ST[5] : '#20232a');
      seats.push([x, z, yaw, .5]);
    };
    const stationZ = (x, z, front, id) => {
      B(boxes, x, 1.05, z, .74, .46, .045, '#090b0e');
      B(glow, x, 1.05, z + front*.026, .68, .38, .008, screen(id));
      B(glow, x, .95, z + front*.032, .62, .055, .009, id%2 ? ST[6] : ST[5]);
      B(boxes, x+.2, .77, z + front*.27, .44, .025, .16, '#1b1e25');
      cyl.push([x-.48, .79, z+front*.13, .07, .05, '#0b0c10']);
    };
    const stationX = (x, z, front, id) => {
      B(boxes, x, 1.05, z, .045, .46, .74, '#090b0e');
      B(glow, x + front*.026, 1.05, z, .008, .38, .68, screen(id));
      B(glow, x + front*.032, .95, z, .009, .055, .62, id%2 ? ST[6] : ST[5]);
      B(boxes, x + front*.27, .77, z+.2, .16, .025, .44, '#1b1e25');
      cyl.push([x+front*.13, .79, z-.48, .07, .05, '#0b0c10']);
    };
    let id = 0;
    if (pcPlan === 0) {
      // Wall banks leave a broad central aisle and a quieter rear row.
      for (const side of [-1,1]) for (const z of [-3.45,-1.65,.15,1.95]) {
        const x = side*4.15, face = side>0 ? 1 : -1, yaw = face>0 ? Math.PI/2 : -Math.PI/2;
        B(boxes,x,.74,z,.7,.05,1.48,'#101217'); stationX(x-side*.22,z,-side,id);
        chair(side*3.35,z,yaw,id++); solid.push([x-.38,z-.78,x+.38,z+.78]);
      }
      for (const x of [-2.4,-.8,.8,2.4]) {
        B(boxes,x,.74,-4.55,1.48,.05,.72,'#101217'); stationZ(x,-4.3,1,id);
        chair(x,-3.55,Math.PI,id++); solid.push([x-.74,-4.95,x+.74,-4.18]);
      }
      for (const z of [-2.3,.4,2.5]) pcLights.push([0,H,z]);
    } else if (pcPlan === 1) {
      // A paired competition island keeps both outer aisles open.
      for (const z of [-3.15,-1.35,.45,2.25]) {
        B(boxes,0,.74,z,1.22,.05,1.42,'#0d1017');
        for (const side of [-1,1]) { stationX(side*.28,z,-side,id); chair(side*1.03,z,side>0 ? -Math.PI/2 : Math.PI/2,id++); }
        solid.push([-.64,z-.74,.64,z+.74]);
      }
      for (const x of [-2.4,-.8,.8,2.4]) {
        B(boxes,x,.74,-4.55,1.48,.05,.72,'#101217'); stationZ(x,-4.3,1,id);
        chair(x,-3.55,Math.PI,id++); solid.push([x-.74,-4.95,x+.74,-4.18]);
      }
      for (const z of [-2.5,0,2.5]) pcLights.push([0,H,z]);
    } else {
      // Compact late-night rows stop short of the right wall for a continuous aisle.
      for (const z of [-3,-.5,2]) {
        for (const x of [-3.55,-2.05,-.55,.95,2.45]) {
          B(boxes,x,.74,z,1.42,.05,.7,'#111217'); stationZ(x,z-.25,1,id);
          chair(x,z+.66,Math.PI,id++);
        }
        solid.push([-4.3,z-.4,3.18,z+.1]);
      }
      for (const z of [-2.3,.2,2.7]) pcLights.push([-.55,H,z]);
    }
    for (const [x,z] of pcLights) { B(glow,x,H-.025,z,pcPlan===1 ? 1.4 : 2.4,.05,.18,ST[6]); }
    for (const side of [-1,1]) B(glow,side*(W/2-.05),H-.15,0,.03,.05,Dp-.4,ST[5]);
    // Counter, self-order kiosk, drinks and snacks give the entrance a distinct service zone.
    B(boxes,-3.75,.56,3.75,1.72,1.12,.66,'#1b1e26',1); B(glow,-3.75,1.13,4.09,1.66,.04,.018,ST[6]);
    counter.push(-3.75,4.45); clerk(-3.75,2.95,0);
    solid.push([-4.65,3.4,-2.85,4.12]);
    B(boxes,-2.35,.75,4.05,.45,1.5,.35,'#17191f',1); B(glow,-2.35,1.15,4.23,.36,.5,.01,ST[6]);
    B(boxes,4.5,1,3.95,.62,2,1.02,'#1b1e24',1); B(glow,4.18,1.05,3.95,.01,1.7,.9,'#d5efff');
    for (let r=0;r<4;r++) for (let q=0;q<5;q++) B(boxes,4.16,.45+r*.42,3.62+q*.16,.02,.19,.075,`hsl(${q*67+r*29},68%,55%)`);
    for (const y of [.55,1.05,1.55]) { B(boxes,4.62,y,1.65,.42,.035,1.2,'#282b31'); for (let q=0;q<5;q++) B(boxes,4.4+q%2*.13,y+.1,1.22+q*.2,.12,.19,.12,q%2 ? '#d59a46' : '#b94f56'); }
    solid.push([4.18,1.0,4.9,2.3],[4.15,3.4,4.9,4.55]);
  } else if (kind === 'pharm') {
    const clinic = pharmacy === 'clinic', travel = pharmacy === 'travel', side = fit.booth ? -1 : 1;
    const milk = '#f3f1e8', rail = '#47565c', lamp = clinic ? '#f3fbff' : travel ? '#fff9ef' : '#ffe9bf';
    const panel = clinic ? '#c4d7da' : travel ? '#eddfce' : oak;
    const inks = ['#26887c','#bd574e','#396898','#dc943b','#855780','#549494','#5d7348','#bf7965'];
    const label = (x,y,z,w,h,normal,id) => rx.labels.push([x,y,z,w,h,normal,id]);
    // Print many carton fronts and department strips on the existing name sheet.
    rx.draw = ctx => {
      for (let i=0; i<8; i++) {
        const x = i*128;
        ctx.fillStyle = i%3 ? '#faf8ee' : '#dbeff2';
        ctx.fillRect(x,128,128,128);
        ctx.fillStyle = inks[i];
        ctx.fillRect(x,212-i%3*8,128,44+i%3*8);
        ctx.fillRect(x+10,141,24,10);
        ctx.fillRect(x+10,161,69,12);
        ctx.fillStyle = rail;
        ctx.fillRect(x+10,181,52,4);
        ctx.fillStyle = '#fff';
        ctx.fillRect(x+82,229,34,7);
      }
      ctx.font = 'bold 65px Pretendard Variable, sans-serif';
      const titles = ['상비약','건강과 위생',clinic ? '처방전 접수' : '계산대',clinic ? '약 받는 곳' : travel ? '여행용품' : '복약 상담'];
      titles.forEach((title,i) => {
        const x = i%2*512, y = 256+128*Math.floor(i/2);
        ctx.fillStyle = i<2 ? c1 : milk;
        ctx.fillRect(x,y,512,128);
        ctx.fillStyle = i<2 ? milk : c1;
        ctx.fillText(title,x+256,y+68,470);
      });
    };
    // Wall bays with recessed stock, shelf lips and an illuminated header.
    for (const d of [-1,1]) {
      const rows = clinic ? 3 : 4, top = .46+rows*.38;
      B(boxes,d*3.22,.22,.34,.5,.44,4.56,panel,1);
      B(boxes,d*3.425,top/2,.34,.06,top,4.56,rail);
      for (const z of [-1.91,.34,2.59]) B(boxes,d*3.2,top/2,z,.47,top,.06,milk);
      for (let r=0; r<rows; r++) {
        const y = .46+.38*r;
        B(boxes,d*3.2,y,.34,.49,.04,4.56,milk);
        B(boxes,d*2.948,y,.34,.018,.04,4.56,c1);
        for (let j=0; j<18; j++) {
          const z = -1.76+.24*j+(j>=9 ? .12 : 0);
          const id = (Math.floor(j/3)+r*3+variant+((fit.seed >>> (r*3+(d>0 ? 12 : 0))) & 7))%8;
          const h = .16+.044*(id%4), w = .19+.014*(id%3);
          B(boxes,d*3.16,y+.02+h/2,z,.27,h,w,milk);
          label(d*3.022,y+.02+h/2,z,w,h,-d,id);
        }
      }
      B(boxes,d*3.2,top+.12,.34,.49,.24,4.56,panel);
      B(glow,d*3.04,top-.01,.34,.09,.025,4.5,lamp);
      for (const z of [-.78,1.46]) label(d*2.95,top+.12,z,.94,.23,-d,d<0 ? 8 : 9);
    }
    const aisle = travel ? -.86 : -.3;
    spots.push([-2.35,aisle,'shelf','💊',0],[2.35,aisle,'shelf','🧴',1]);
    person(-side*2.39,1.72,-side*Math.PI/2,'stand');

    // Translucent dispensing screen, framed pass-through and storage drawers.
    B(boxes,0,1.22,-3.84,5.96,2.44,.22,panel,1);
    B(glow,0,1.77,-3.716,4.6,1.12,.02,clinic ? '#d6f2f5' : '#f4eddb');
    for (let j=-2;j<=2;j++) B(boxes,j*1.14,1.77,-3.69,.042,1.14,.04,rail);
    B(boxes,0,1.2,-3.65,4.68,.07,.27,milk);
    for (const d of [-1,1]) {
      for (let i=0;i<6;i++) {
        B(boxes,d*2.63,.4+i*.29,-3.68,.56,.27,.09,milk);
        B(boxes,d*2.63,.42+i*.29,-3.625,.2,.035,.026,rail);
      }
      B(glow,d*2.43,2.76,-3.85,.58,.18,.06,'#09946a');
      B(glow,d*2.43,2.76,-3.86,.18,.58,.06,'#09946a');
    }
    const cx = clinic ? 0 : side*(travel ? .43 : .68), span = clinic ? 4.9 : travel ? 3.8 : 3.22;
    B(boxes,cx,.5,-2.26,span,1,.66,panel,1);
    B(boxes,cx,1.035,-2.26,span+.1,.07,.75,milk);
    B(boxes,cx,.13,-1.92,span,.24,.03,c1);
    B(glow,cx,.97,-1.91,span,.025,.03,lamp);
    for (let i=0;i<2;i++) label(cx+(i-.5)*span*.48,.64,-1.92,1.12,.28,0,10+i);
    const posX = clinic ? -1.44 : cx-.74*side;
    B(boxes,posX,1.2,-2.24,.08,.26,.09,rail);
    B(boxes,posX,1.39,-2.24,.46,.29,.07,rail);
    B(glow,posX,1.39,-2.2,.398,.21,.015,'#8fd6cb');
    for (let i=0;i<3;i++) B(boxes,posX-.03,1.44-i*.05,-2.19,.25-.04*i,.019,.008,rail);
    B(boxes,posX,1.11,-2.01,.22,.08,.19,rail);
    const trayX = clinic ? .84 : cx+.62*side;
    B(boxes,trayX,1.112,-2.22,.44,.085,.34,c1);
    B(boxes,trayX,1.16,-2.22,.38,.015,.27,milk);
    counter.push(clinic ? -1.06 : 0,-1.42);
    clerk(clinic ? -.78 : cx+.18*side,-3.06,0);

    const bench = (x,z) => {
      B(boxes,x,.34,z,1.15,.10,.34,rail);
      for (const d of [-1,1]) {
        B(boxes,x+d*.44,.145,z,.08,.29,.18,rail);
        B(boxes,x+d*.44,.035,z,.13,.07,.47,rail);
        B(boxes,x+d*.57,.5,z,.045,.3,.07,rail);
        B(boxes,x+d*.57,.67,z,.06,.05,.42,panel);
      }
      rowSeats(x-.3,z,2,Math.PI,c1);
    };
    if (clinic) {
      for (const d of [-1,1]) bench(1.27*d,1.02);
      B(boxes,0,1.37,-2.28,.05,.6,.6,'#a2c2c8');
      B(boxes,1.71,1.28,-2.24,.32,.42,.24,rail);
      B(glow,1.71,1.37,-2.11,.26,.14,.03,'#9bd1e4');
      B(boxes,1.71,1.2,-2.07,.15,.025,.13,milk);
    } else {
      if (!travel) {
        bench(-1.23*side,1.48);
        B(boxes,2.01*side,.45,-1.43,.55,.9,1,panel,1);
        B(boxes,2.01*side,.93,-1.43,.59,.06,1,milk);
      }
      for (const d of travel ? [-1,1] : [side]) {
        const x = d*1.21, z = travel ? .44 : 1.25, depth = travel ? 1.68 : .84;
        B(boxes,x,.41,z,.65,.82,depth,panel,1);
        B(boxes,x,.12,z,.66,.16,depth+.01,c1);
        B(boxes,x,.85,z,.69,.06,depth+.04,milk);
        B(boxes,x,.97,z-depth*.21,.64,.18,depth*.56,c1);
        for (let i=0;i<4;i++) {
          const u = x-.225+.15*i, v = z+.24*depth, id = (variant+i+(d>0?3:0))%8;
          B(boxes,u,1.21,z-depth*.3,.134,.3,.16,milk);
          label(u,1.21,z-depth*.3+.082,.134,.3,0,id);
          cyl.push([u,.99,v,.059,.22,i%2 ? milk : inks[id]], [u,1.13,v,.034,.06,rail]);
          if (!opt.low) {
            cyl.push([u,.98,v,.061,.091,i%2 ? inks[id] : milk]);
            B(boxes,u,1.169,v+.025,.038,.018,.11,rail);
          }
        }
        label(x,.53,z+depth/2+.006,.61,.15,0,travel ? 11 : 9);
      }
    }
    for (const x of [-1.8,1.8]) for (const z of [-1.65,1.52]) {
      B(glow,x,H-.028,z,clinic ? 1.84 : .42,.05,clinic ? .42 : travel ? 2.58 : .42,lamp);
      rx.lights.push([x,H,z]);
    }
  } else if (kind === 'hair') {
    // Illustrative Seoul salon plans. Storefront names choose the type, while coordinates vary unnamed salons.
    const chair = (x, z, yaw, tone = '#292725') => {
      cyl.push([x, .24, z, .23, .48, '#77736d'], [x, .55, z, .32, .12, tone]);
      B(boxes, x + Math.sin(yaw) * .24, .89, z + Math.cos(yaw) * .24, .12, .68, .55, tone);
      seats.push([x, z, yaw, .61]);
    };
    const trolley = (x, z) => { B(boxes, x, .45, z, .3, .86, .3, '#292929'); B(boxes, x, .9, z, .32, .025, .32, '#92908c'); };
    const wash = x => { B(boxes, x, .45, -Dp / 2 + .5, .88, .9, .68, '#373533', 1); cyl.push([x, .94, -Dp / 2 + .38, .27, .12, '#f0eeea']); };
    const bottles = (x, z, alongZ) => {
      for (let q = 0; q < 10; q++) for (const y of [1.4, 1.82]) {
        const p = -.9 + q * .2, col = `hsl(${(q * 31 + hairPlan * 47) % 360},35%,${48 + (q % 3) * 11}%)`;
        cyl.push([x + (alongZ ? 0 : p), y, z + (alongZ ? p : 0), .038, .13, col]);
      }
    };
    if (hairPlan === 0) {
      // Compact neighborhood salon with a clear central aisle and wall stations.
      for (let k = 0; k < 3; k++) {
        const z = -2.35 + k * 1.85;
        B(glow, -W / 2 + .055, 1.55, z, .025, 1.2, .92, '#dfe8eb');
        B(boxes, -W / 2 + .34, .82, z, .52, .06, 1.02, '#e8e1d8');
        chair(-W / 2 + 1.2, z, -Math.PI / 2); trolley(-W / 2 + 1.92, z + .52);
        solid.push([-W / 2, z - .5, -W / 2 + .62, z + .5]);
      }
      for (const x of [1.25, 2.62]) wash(x);
      B(boxes, W / 2 - .18, 1.42, -1.05, .28, .035, 2.3, '#d6cbbd');
      B(boxes, W / 2 - .18, 1.84, -1.05, .28, .035, 2.3, '#d6cbbd'); bottles(W / 2 - .2, -1.05, true);
      B(boxes, -W / 2 + .48, .22, Dp / 2 - 1.12, .72, .44, 1.45, oak, 1);
      seats.push([-W / 2 + .56, Dp / 2 - 1.5, Math.PI / 2, .44], [-W / 2 + .56, Dp / 2 - .78, Math.PI / 2, .44]);
      cyl.push([-W / 2 + 1.45, .22, Dp / 2 - 1.12, .27, .44, '#e9e4dc']);
      B(boxes, -W / 2 + 1.45, .46, Dp / 2 - 1.12, .3, .02, .22, '#6d857b');
      for (const z of [-1.7, .9]) { B(glow, -.3, H - .025, z, 2.8, .05, .22, '#fff0d4'); hairLights.push([-.3, H, z]); }
    } else if (hairPlan === 1) {
      // Open studio with a double-sided island and a rear color mixing bar.
      B(boxes, 0, .82, -.7, .5, .09, 3.7, '#b8a486', 1);
      for (const z of [-1.75, .35]) {
        B(glow, 0, 1.58, z, .06, 1.28, 1.08, '#e4edf0');
        for (const side of [-1, 1]) { chair(side * 1.03, z, side > 0 ? -Math.PI / 2 : Math.PI / 2, '#34302c'); trolley(side * 1.72, z + .5); }
      }
      for (const x of [-1.45, 1.45]) wash(x);
      B(boxes, W / 2 - .18, 1.4, -.9, .3, .04, 2.5, '#cabda8');
      B(boxes, W / 2 - .18, 1.82, -.9, .3, .04, 2.5, '#cabda8'); bottles(W / 2 - .2, -.9, true);
      B(boxes, -W / 2 + .52, .225, Dp / 2 - 1.15, .76, .45, 1.5, '#72706a', 1);
      seats.push([-W / 2 + .58, Dp / 2 - 1.52, Math.PI / 2, .45], [-W / 2 + .58, Dp / 2 - .8, Math.PI / 2, .45]);
      for (const z of [-2.1, -.2, 1.7]) { B(glow, 0, H - .025, z, .3, .05, 2.8, '#fff4df'); hairLights.push([0, H, z]); }
    } else {
      // Warm barbershop plan selected only by an explicit barber or haircut cue.
      for (let k = 0; k < 3; k++) {
        const z = -2.25 + k * 2.05;
        B(boxes, -W / 2 + .07, 1.55, z, .05, 1.35, 1.05, '#5d4433');
        B(glow, -W / 2 + .105, 1.55, z, .018, 1.12, .84, '#d9e2e2');
        B(boxes, -W / 2 + .38, .78, z, .58, .08, 1.05, '#9a754d');
        chair(-W / 2 + 1.25, z, -Math.PI / 2, '#332a24'); trolley(-W / 2 + 1.95, z + .56);
        solid.push([-W / 2, z - .55, -W / 2 + .68, z + .55]);
      }
      wash(1.3);
      B(boxes, W / 2 - .22, 1.15, -1.25, .38, 2.2, 2.15, '#5a4738', 1);
      for (const y of [.55, 1.15, 1.75]) B(boxes, W / 2 - .45, y, -1.25, .42, .04, 1.9, '#c49a68');
      bottles(W / 2 - .47, -1.25, true);
      B(boxes, -W / 2 + .48, .225, Dp / 2 - 1.15, .75, .45, 1.5, '#59483d', 1);
      seats.push([-W / 2 + .55, Dp / 2 - 1.52, Math.PI / 2, .45], [-W / 2 + .55, Dp / 2 - .8, Math.PI / 2, .45]);
      for (const z of [-2.1, .1, 2.25]) { B(glow, -.4, H - .025, z, 2.5, .05, .24, '#ffdca8'); hairLights.push([-.4, H, z]); }
    }
    B(boxes, W / 2 - 1.18, .55, Dp / 2 - 1.95, 1.55, 1.1, .62, c1, 1);
    counter.push(W / 2 - 1.18, Dp / 2 - 1.08);
    clerk(W / 2 - 1.18, Dp / 2 - 2.65, 0);
    clerk(hairPlan === 1 ? 2.3 : -W / 2 + 2.05, -1.1, 0);
  } else if (kind === 'bank') {
    // 은행: 왼쪽 ATM 코너 3대, 번호표 기계, 대기 의자, 안쪽 창구(유리 칸막이)
    for (let k = 0; k < 3; k++) { const z = 1.6 - k * 1.2; B(boxes, -W / 2 + 0.45, 0.85, z, 0.7, 1.7, 0.9, '#c9d1d9', 1); B(glow, -W / 2 + 0.81, 1.2, z, 0.02, 0.35, 0.45, '#7fb7ff'); B(boxes, -W / 2 + 0.85, 0.95, z, 0.15, 0.04, 0.5, '#555'); spots.push([-W / 2 + 1.3, z, 'atm', '🏧']); }
    B(glow, -W / 2 + 0.06, 2.4, 0.4, 0.02, 0.4, 3.4, c1);
    B(boxes, 1.6, 0.6, Dp / 2 - 1.6, 0.4, 1.2, 0.35, '#e5e7eb', 1); B(glow, 1.6, 1.05, Dp / 2 - 1.42, 0.25, 0.15, 0.01, '#ef4444'); spots.push([1.6, Dp / 2 - 1.0, 'ticket', '🎫']);
    rowSeats(0, 0.6, 5, Math.PI, '#5b6b7b'); rowSeats(0, 1.8, 5, Math.PI, '#5b6b7b');
    B(boxes, 0.6, 0.55, -Dp / 2 + 1.4, W - 2.6, 1.1, 0.5, c1, 1); for (let k = 0; k < 4; k++) { B(glow, -1.5 + k * 1.4, 1.5, -Dp / 2 + 1.4, 1.2, 0.8, 0.02, '#e8f1fb'); clerk(-1.5 + k * 1.4, -Dp / 2 + 0.8, 0); }
    for (let i = -1; i <= 1; i++) B(glow, i * 2.5, H - 0.02, 0, 0.3, 0.04, Dp - 2, '#ffffff');
    counter.push(-W / 2 + 1.3, 0.4);
    // 창구 위 번호 표시기(빨간 숫자), 창구 앞 손님 의자, 오른쪽 벽 상품 안내 꽂이, 화분
    for (let k = 0; k < 4; k++) { const x = -1.5 + k * 1.4; B(boxes, x, 2.45, -Dp / 2 + 1.45, 0.55, 0.26, 0.05, '#111'); B(glow, x, 2.45, -Dp / 2 + 1.48, 0.38, 0.12, 0.005, '#ff3b30'); cyl.push([x, 0.25, -Dp / 2 + 2.05, 0.2, 0.5, '#5b6b7b']); seats.push([x, -Dp / 2 + 2.05, Math.PI, .5]); }
    B(boxes, W / 2 - 0.2, 0.9, 1.4, 0.25, 1.8, 0.9, '#d0d6dc', 1); for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) B(boxes, W / 2 - 0.34, 0.5 + r * 0.38, 1.07 + q * 0.22, 0.02, 0.28, 0.18, `hsl(${(q * 70 + r * 40) % 360},55%,62%)`);
    for (const [x, z] of [[W / 2 - 0.5, -Dp / 2 + 2.4], [-W / 2 + 1.4, Dp / 2 - 0.5]]) { cyl.push([x, 0.25, z, 0.25, 0.5, '#d9d9d9'], [x, 0.95, z, 0.35, 0.9, '#3f7d3a']); solid.push([x - 0.3, z - 0.3, x + 0.3, z + 0.3]); }
  } else if (kind === 'hosp') {
    // Illustrative outpatient interiors inferred only from the public-facing specialty name.
    // They do not claim a surveyed floor plan. A 1.2 m entrance route stays open in every plan.
    const steel='#aab4b8', vinyl='#dce6e6', screen='#8fd4e8';
    const ceiling=(warm=false) => {
      for(const x of [-2.5,0,2.5]) for(const z of [-2.6,.1,2.8]) {
        B(boxes,x,H-.06,z,1.55,.12,.28,'#e7eceb');
        B(glow,x,H-.125,z,1.42,.025,.2,warm?'#ffe8c5':'#edf9ff');
        hospLights.push([x,H-.15,z]);
      }
    };
    const reception=(x,z,w,side=0) => {
      B(boxes,x,.56,z,w,1.12,.64,c1,1);
      B(boxes,x,1.145,z,w+.1,.05,.74,'#f7faf9');
      const mx=x+(side||-.22)*w*.24;
      B(boxes,mx,1.34,z-.12,.08,.32,.38,'#26333a');
      B(glow,mx,1.36,z-.315,.3,.2,.01,screen);
      clerk(x,z-.72,0);
      counter.push(x,z+.78);
    };
    const kiosk=(x,z) => {
      B(boxes,x,.61,z,.42,1.22,.4,'#e8edef',1);
      B(glow,x,1.02,z+.205,.29,.28,.01,screen);
      spots.push([x,z+.62,'ticket','🎫']);
    };
    const clinicDoor=(z,col='#c9b89f') => {
      B(boxes,-W/2+.065,1.05,z,.035,2.1,1.02,col);
      B(boxes,-W/2+.09,1.08,z+.38,.025,.055,.13,steel);
      B(glow,-W/2+.105,2.27,z,.01,.16,.56,'#e5faf6');
    };
    const water=(x,z) => {
      B(boxes,x,.62,z,.38,1.24,.4,'#edf2f2',1);
      B(glow,x+(x<0?.205:-.205),1.03,z,.01,.07,.12,'#5aaee0');
    };
    if(hospPlan===0) {
      // Neighbourhood clinic: rear reception, two compact waiting banks and a vitals corner.
      reception(0,-3.18,4.15);
      rowSeats(-3.45,1.42,4,Math.PI,'#739b94');
      rowSeats(1.65,1.42,4,Math.PI,'#739b94');
      for(const z of [-1.45,.65]) clinicDoor(z);
      B(boxes,W/2-.34,.56,-1.75,.52,1.12,.58,'#e7ecee',1);
      B(glow,W/2-.615,.95,-1.75,.01,.2,.29,screen);
      cyl.push([W/2-.6,.75,-1.58,.07,.13,'#3d5870']);
      kiosk(2.5,3.02); water(-3.85,3.02); ceiling(false);
    } else if(hospPlan===1) {
      // Dental clinic: reception and waiting stay in front, two treatment chairs sit behind a glazed divider.
      reception(-2.65,2.35,2.5,1);
      rowSeats(1.45,2.35,5,Math.PI,'#779cad');
      B(boxes,-2.55,1.6,-.18,3.9,3.2,.1,wall,1);
      B(boxes,2.55,1.6,-.18,3.9,3.2,.1,wall,1);
      for(const x of [-2.15,2.15]) {
        B(boxes,x,.52,-2.3,.72,.16,1.75,'#94b6bd',1);
        B(boxes,x,.82,-3.0,.72,.54,.42,'#a8c7cc');
        B(boxes,x,.24,-2.3,.34,.5,.8,steel);
        B(boxes,x,.12,-1.55,.72,.12,.28,'#c4cdd0');
        B(boxes,x+(x<0?.55:-.55),1.72,-2.48,.07,1.55,.07,steel);
        B(boxes,x,2.16,-2.48,1.12,.06,.06,steel);
        cyl.push([x,2.03,-2.48,.23,.08,'#f4f4ef']);
      }
      B(boxes,W/2-.26,1.05,-2.35,.46,2.1,2.55,'#d6e0e2',1);
      for(const y of [.48,1.02,1.56]) B(boxes,W/2-.51,y,-2.35,.48,.04,2.3,steel);
      kiosk(-.9,2.7); water(-3.9,.85); ceiling(false);
    } else if(hospPlan===2) {
      // Korean medicine clinic: warm waiting area, curtained treatment beds and a shallow herb cabinet.
      reception(2.75,2.35,2.35,-1);
      rowSeats(-3.55,2.2,5,Math.PI,'#8b765f');
      for(const x of [-2.7,0,2.7]) {
        B(boxes,x,.48,-2.35,.92,.18,1.86,'#d7c6aa',1);
        B(boxes,x,.68,-3.05,.84,.24,.42,'#b99168');
        for(const s of [-1,1]) B(boxes,x+s*.66,1.48,-2.35,.045,2.9,2.35,trim);
        B(boxes,x,2.83,-2.35,1.36,.05,2.35,trim);
        B(glow,x+(x===2.7?-.68:.68),1.55,-2.35,.018,2.3,2.2,x===0?'#dbc6ad':'#ead8bd');
      }
      B(boxes,W/2-.22,1.18,-.15,.4,2.36,2.45,'#765f48',1);
      for(let r=0;r<5;r++) for(let q=0;q<3;q++) B(boxes,W/2-.45,.42+r*.39,-.9+q*.72,.43,.31,.58,(r+q)%2?'#b99769':'#ccb184');
      kiosk(-1.15,2.8); water(-3.9,.65); ceiling(true);
    } else {
      // General hospital outpatient and emergency lobby: triage desk, wheelchair bay and a clear stretcher route.
      reception(-2.7,-2.65,2.65,1);
      rowSeats(1.4,1.65,5,Math.PI,'#668a9a');
      rowSeats(1.4,.55,5,Math.PI,'#668a9a');
      for(let i=0;i<2;i++) {
        const z=1.4-i*1.25;
        cyl.push([-3.55,.38,z,.28,.06,'#28363d'],[-3.55,.78,z,.25,.06,'#28363d']);
        B(boxes,-3.55,.54,z,.54,.08,.55,steel,1);
        B(boxes,-3.88,.82,z,.06,.62,.56,steel);
      }
      B(boxes,2.6,.48,-2.4,.74,.14,1.95,vinyl,1);
      B(boxes,2.6,.76,-3.2,.72,.46,.34,'#b6cbd1');
      for(const s of [-1,1]) cyl.push([2.6+s*.29,.18,-2.4,.14,.08,'#30383c']);
      for(const x of [-1.05,1.05]) {
        B(boxes,x,1.15,-Dp/2+.07,1.9,2.3,.04,'#b8d2db');
        B(glow,x,1.15,-Dp/2+.045,1.72,2.12,.012,'#d9eef2');
      }
      B(glow,0,2.52,-Dp/2+.02,1.1,.3,.01,'#d25755');
      kiosk(-1.05,2.85); water(-3.9,3.05); ceiling(false);
    }
    cyl.push([-W/2+1.55,.55,Dp/2-.85,.032,1.1,steel],[-W/2+1.55,1.14,Dp/2-.85,.07,.16,'#edf8ff']);
  } else if (kind === 'gym') {
    // Illustrative layouts inferred from a public-facing category or storefront name, not surveyed interiors.
    // The entrance aisle stays open in every plan and equipment keeps its real working side clear.
    const metal = '#7c858b', rubber = '#202226', screen = '#79c7d2';
    const tread = (x, z, id) => {
      B(boxes, x, .14, z, .82, .28, 1.72, '#15171a', 1);
      B(boxes, x, .305, z+.07, .57, .025, 1.42, '#34383c');
      B(boxes, x, 1.18, z-.76, .67, .09, .16, '#24272a');
      B(glow, x, 1.185, z-.845, .39, .06, .012, id%2 ? screen : c2);
      for (const s of [-1,1]) B(boxes, x+s*.34, .72, z-.45, .045, .84, .045, metal);
      spots.push([x, z+1.23, 'run', '🏃']);
    };
    const bench = (x, z, yaw=0) => {
      const turn = Math.abs(yaw)>.5, w = turn ? 1.28 : .42, d = turn ? .42 : 1.28;
      B(boxes, x, .43, z, w, .11, d, c1, 1);
      for (const s of [-1,1]) B(boxes, x+(turn?s*.49:0), .22, z+(turn?0:s*.49), .055, .42, .055, metal);
      spots.push([x+(turn?0:.72), z+(turn?.72:0), 'lift', '🏋️']);
    };
    const rack = (x, z) => {
      for (const s of [-1,1]) B(boxes, x+s*.62, 1.08, z, .075, 2.16, .075, metal);
      B(boxes, x, 1.83, z, 1.32, .07, .07, metal);
      B(boxes, x, .055, z, 1.5, .11, 1.34, rubber);
      cyl.push([x,1.5,z,.052,1.45,'#aab0b4']);
      for (const s of [-1,1]) cyl.push([x+s*.53,1.5,z,.18,.08,'#17191b']);
      solid.push([x-.76,z-.68,x+.76,z+.68]);
      spots.push([x,z+1.05,'lift','🏋️']);
    };
    const lockers = (x, z, side) => {
      B(boxes,x,1,z,side?.48:1.7,2,side?1.7:.48,'#818b92',1);
      for(let i=0;i<8;i++) {
        const a=(i%2-.5)*.82, b=(Math.floor(i/2)-1.5)*.4;
        B(boxes,x+(side?0:a),.56+(i%2)*.86,z+(side?b:0),side?.012:.37,.7,side?.32:.012,'#596269');
      }
    };
    const reception = () => {
      B(boxes,-3.45,.54,2.75,1.65,1.08,.68,trim,1);
      B(boxes,-3.45,1.105,2.75,1.72,.05,.75,c1);
      B(boxes,-3.2,1.29,2.6,.08,.31,.38,'#1d2227');
      B(glow,-3.15,1.3,2.385,.3,.2,.008,screen);
      counter.push(-3.45,3.55); clerk(-3.45,2.02,0);
    };
    const ceiling = (warm=false) => {
      const col = warm ? '#ffe4bd' : '#e4f3ff';
      for (const x of [-2.5,0,2.5]) for (const z of [-2.3,.5,3.0]) {
        B(boxes,x,H-.06,z,1.45,.12,.34,trim);
        B(glow,x,H-.128,z,1.34,.025,.25,col);
        gymLights.push([x,H-.14,z]);
      }
    };
    reception();
    if (gymPlan === 0) {
      // Mixed neighbourhood gym: cardio at the rear, free weights on both side walls.
      for (let k=0;k<4;k++) tread(-2.4+k*1.6,-3.55,k);
      B(glow,0,1.42,-Dp/2+.07,W-.42,1.82,.02,'#aebcc5');
      rack(-2.95,.15); bench(-.9,.55); bench(1.05,1.65,Math.PI/2);
      B(boxes,W/2-.34,.48,.1,.5,.96,3.2,'#202327',1);
      for(let k=0;k<10;k++) for(const y of [.31,.7]) cyl.push([W/2-.61,y,-1.25+k*.28,.075,.14,'#4f565c']);
      lockers(W/2-.29,3.18,true);
      B(boxes,-W/2+.28,.62,-1.9,.34,1.24,.38,'#edf1f2',1);
      B(glow,-W/2+.46,1.03,-1.9,.012,.065,.11,'#62a8de');
      ceiling(false);
    } else if (gymPlan === 1) {
      // Pilates and stretching studio: reformers around an open mat lane, warm timber and softer light.
      B(glow,0,1.38,-Dp/2+.065,W-.42,1.9,.018,'#d9e5e2');
      for (const [x,z] of [[-2.1,-2.7],[2.1,-2.7],[-2.1,-.15],[2.1,-.15]]) {
        B(boxes,x,.26,z,1.16,.16,2.08,oak,1);
        B(boxes,x,.39,z+.12,.92,.13,1.18,'#8ba49c');
        B(boxes,x,.56,z-.72,.96,.36,.25,c1);
        for (const s of [-1,1]) cyl.push([x+s*.43,.7,z-.82,.025,.65,metal]);
        spots.push([x+(x<0?.98:-.98),z,'stretch','🧘']);
      }
      for (const x of [-2,0,2]) {
        B(boxes,x,.015,2.05,1.25,.03,1.95,['#7f9d93','#ad8f74','#6f8790'][(x+2)/2]);
        B(boxes,x,.035,2.82,1.05,.04,.16,'#ded6c8');
      }
      B(boxes,W/2-.28,1.08,2.2,.42,2.16,2.25,trim,1);
      for(let i=0;i<9;i++) cyl.push([W/2-.52,.35+(i%3)*.52,1.45+Math.floor(i/3)*.7,.16,.26,['#789b8f','#bd986d','#8295ae'][i%3]]);
      lockers(-W/2+.28,3.62,true);
      ceiling(true);
    } else {
      // Strength room: two racks, lifting platforms and a compact cable zone with a clear central route.
      for (const x of [-2.7,2.7]) rack(x,-2.05);
      for (const x of [-2.7,0,2.7]) {
        B(boxes,x,.018,.45,1.72,.036,1.72,'#2b2d30');
        B(boxes,x,.04,.45,1.34,.025,1.34,oak);
        spots.push([x,.45,'lift','🏋️']);
      }
      for (const x of [-1.2,1.2]) tread(x,-4.02,x>0?1:0);
      for (const x of [-W/2+.38,W/2-.38]) {
        B(boxes,x,1.2,-.05,.62,2.4,1.15,'#25282b',1);
        for (const y of [.42,.83,1.24,1.65]) cyl.push([x,y,-.05,.055,.4,metal]);
        B(glow,x+(x<0?.32:-.32),1.48,-.05,.012,.18,.34,screen);
      }
      bench(-1.25,2.02,Math.PI/2); bench(1.25,2.02,Math.PI/2);
      lockers(W/2-.28,3.54,true);
      ceiling(false);
    }
    // Towels and bottle filling remain beside the door in all three plans.
    B(boxes,W/2-.23,1.42,2.02,.38,.04,.92,metal);
    for(let q=0;q<5;q++) B(boxes,W/2-.23,1.5,1.68+q*.17,.29,.12,.14,q%2?'#f4f3ef':'#c8dde0');
    B(boxes,-W/2+.26,.62,-3.05,.34,1.24,.38,'#edf1f2',1);
    B(glow,-W/2+.445,1.03,-3.05,.012,.065,.11,'#62a8de');
  } else if (kind === 'bakery') {
    // Illustrative neighbourhood bakery. Three selling floors share the same
    // shelf IDs as city-interact.json, with room for a 60 cm player capsule.
    const cream = '#fff1d8', steel = '#9ca3a5', paper = '#f1dbac';
    const box = (...a) => B(boxes, ...a);
    const strip = (...a) => B(glow, ...a);
    const crust = ['#bd5a1c','#c47328','#a24719','#d38a39'];
    // Forms 0 and 1 are round buns, 2 a crescent, 3 a salt roll, 4 a scored loaf.
    const bun = (x,y,z,w,h,d,col,form) => pastry.push([x,y,z,w,h,d,col,form]);
    const side = variant === 1 ? -1 : 1;
    const tables = [
      [[0,-.42,4,2]],
      [[-1.05,-.52,1,3],[1.05,-.52,1,3]],
      [[0,.05,3,1],[0,-1.83,4,1]],
    ][variant];
    const light = ['#ffe3af','#fff0ce','#ffdaa0'][variant];
    wainscot(-Dp/2, oak);
    for (const [tx,tz,n,m] of tables) {
      const width = n*.69+.1, depth = m*.52+.1;
      box(tx,.44,tz,width-.1,.78,depth-.1,accent);
      box(tx,.08,tz,width-.2,.16,depth-.2,trim);
      box(tx,.85,tz,width,.09,depth,oak,1);
      box(tx,.788,tz,width-.06,.03,depth-.06,brass);
      for (let i=0; i<n*5; i++) box(tx+(i-(n*5-1)/2)*.135,.45,tz+depth/2-.04,.036,.63,.025,trim);
      for (let a=0; a<n; a++) for (let b=0; b<m; b++) {
        const x=tx+(a-(n-1)/2)*.69, z=tz+(b-(m-1)/2)*.52;
        const type=(a+b*2+variant+(tx>0?1:0)+(fit.seed>>>9))%4;
        box(x,.91,z,.65,.03,.48,trim);
        box(x,.928,z,.61,.008,.44,paper);
        box(x,.948,z+.224,.65,.046,.023,oak);
        box(x,.961,z+.238,.129,.071,.009,cream);
        box(x,.967,z+.244,.078,.01,.004,trim);
        box(x,.946,z+.244,.045,.006,.004,brass);
        const cols=type<2?3:2;
        for (let i=0; i<cols; i++) for (let j=0; j<2; j++) {
          if (i===0 && j===0 && rnd()<.26) continue;
          const u=x+(i-(cols-1)/2)*.56/cols, v=z+(j-.5)*.193+(rnd()-.5)*.013;
          const col=crust[(type+Math.floor(rnd()*2))%4];
          const height=.096+rnd()*.018;
          bun(u,.932,v,type<2?.161:.246,height,type<2?.15:.129,col,type);
          if (type===0) { // streusel
            for (let k=0; k<5; k++) {
              const angle=k*2.4, r=.022+.026*rnd();
              const crumb=.018+rnd()*.013;
              if (!opt.low || k<3) box(u+r*Math.cos(angle),.932+height*(1-56*r*r),v+r*Math.sin(angle),.025,crumb,.024,'#efac53');
            }
          } else if (type===1) box(u,.932+height,v,.026,.008,.017,'#512c20');
        }
      }
      const reach = tz < -1 ? 1.14 : .72;
      for (const dx of (n>2?[-reach,reach]:[0])) {
        cyl.push([tx+dx,H-.32,tz,.009,.64,trim]);
        cone.push([tx+dx,H-.74,tz,.235,.24,variant===2?brass:accent]);
        strip(tx+dx,H-.865,tz,.22,.02,.22,light);
      }
    }
    // The backboard sits behind the loaves. Light strips tuck under each lip.
    box(0,1.19,-4.37,6.86,2.38,.12,trim);
    box(0,.28,-4.08,6.86,.56,.68,oak,1);
    for (let i=-2;i<=2;i++) box(i*1.7,1.46,-4.05,.055,1.82,.59,oak);
    for (let row=0;row<4;row++) {
      const y=.59+row*.59;
      box(0,y,-4.04,6.86,.06,.64,oak);
      box(0,y,-3.713,6.86,.026,.018,brass);
      if (row) strip(0,y-.037,-3.85,6.78,.013,.05,light);
      if (row===3) break;
      for(let bay=0;bay<4;bay++) {
        const x=(bay-1.5)*1.7;
        box(x,y,-3.696,.19,.085,.012,cream);
        if ((row+bay+variant)%3===0) {
          for(let i=-1;i<=1;i++) {
            const u=x+i*.46;
            box(u,y+.134,-4.02,.38,.208,.32,'#c77b3c');
            for(let k=-1;k<=1;k++) bun(u+k*.12,y+.143,-4.02,.174,.173,.33,'#de9344',1);
          }
        } else {
          for(let j=0;j<2;j++) if(j===0||rnd()>.26)
            bun(x+(j-.5)*.752,y+.03,-3.92,.689,.152,.22,crust[(bay+row+j)%4],4);
        }
      }
    }
    // Two open serving shelves with layered sponge, cream and berries.
    const cx=3.53*side, cz=variant===2?.13:-.62;
    box(cx,.268,cz,.82,.536,2.58,accent,1);
    box(cx+.35*side,1,cz,.09,.94,2.58,trim);
    for (const s of [-1,1]) box(cx-.38*side,1,cz+s*1.27,.035,.94,.04,brass);
    for (let j=0;j<=2;j++) {
      const y=.56+j*.455;
      box(cx,y,cz,.82,.048,2.58,cream);
      if(j) strip(cx-.26*side,y-.031,cz,.06,.014,2.49,light);
      if(j===2) break;
      for(let i=0;i<4;i++) {
        const x=cx-.075*side,z=cz+(i-1.5)*.595,flavour=(i+variant+2*j)%4;
        const icing=[cream,'#663223','#ffb4ac','#c8d89d'][flavour];
        if (flavour===1 || flavour===3) {
          box(x,y+.036,z,.4,.024,.475,brass);
          for (const offset of [-.105,.105]) {
            const v=z+offset;
            box(x,y+.119,v,.316,.142,.173,flavour===1?'#633325':'#ebba76');
            box(x,y+.118,v,.32,.025,.176,cream);
            box(x,y+.204,v,.322,.028,.18,icing);
            bun(x,y+.218,v,.063,.065,.07,flavour===1?'#d22d39':cream,1);
          }
        } else {
          const r=flavour===0?.19:.158;
          cyl.push([x,y+.034,z,r+.04,.02,brass],[x,y+.13,z,r,.172,'#db9552'],
            [x,y+.132,z,r+.003,.028,cream],[x,y+.229,z,r+.008,.042,icing]);
          for(let k=0;k<6;k++) {
            const a=k*Math.PI/3;
            bun(x+r*.69*Math.sin(a),y+.25,z+r*.69*Math.cos(a),.068,.065,.068,k%2?cream:'#ce2835',1);
          }
        }
        box(cx-.409*side,y+.024,z,.017,.07,.148,paper);
      }
    }
    // Entry trays, tongs, till, paper sleeves and a recessed double oven.
    const ex=1.69*side, pay=-2.65*side;
    box(ex,.45,3.08,.78,.9,.64,oak,1);
    for(let i=0;i<6;i++) box(ex,.916+i*.029,3.08,.6,.022,.49,trim);
    for (const dx of [-.053,.053]) {
      box(ex+dx,1.085,3.08,.022,.022,.32,steel);
      box(ex+dx,1.086,3.24,.055,.024,.066,steel);
    }
    box(ex,1.085,2.92,.121,.02,.024,steel);
    box(pay,.48,2.05,2.33,.96,.75,accent,1);
    box(pay,.989,2.05,2.4,.058,.81,cream);
    box(pay,1.08,2.05,.36,.124,.25,trim);
    box(pay,1.224,2.05,.41,.24,.06,trim);
    strip(pay,1.224,2.083,.35,.17,.01,'#7caaa5');
    for(let k=0;k<4;k++) box(pay+.81*side,1.027+k*.017,2.05,.28,.013,.33,paper);
    counter.push(pay,2.96);
    clerk(pay,1.06,0);
    const oven=-3.49*side;
    // Illustrative compact deck oven. The packed model adds recessed doors,
    // racks, controls and handles, while these boxes remain the offline and
    // slow-network fallback. Its face always points into the selling floor.
    fixture('bakery-oven', () => {
      box(oven,.88,-1.64,.82,1.76,1.36,steel,1);
      for(const y of [.62,1.29]) {
        box(oven+side*.42,y,-1.64,.04,.53,1.18,trim);
        strip(oven+side*.444,y,-1.64,.01,.31,.95,'#da7634');
        box(oven+side*.473,y+.202,-1.64,.066,.04,1.02,steel);
      }
    }, side > 0 ? 'right' : 'left');
    fixtures.get('bakery-oven').fit = ({attributes: {position: p}}) => {
      for(let i=0;i<p.count;i++) p.setX(i,p.getX(i)+oven);
    };
    for(const x of [-2.54,0,2.54]) strip(x,H-.024,-2.83,1.25,.035,.16,light);
    const [x,z,,rows]=tables[0];
    spots.push([x,z+rows*.26+.53,'shelf','🥐',0],[0,-3.08,'shelf','🍞',1],[2.53*side,cz,'shelf','🍰',2]);
    if(tables[1]) {
      const [u,v,,m]=tables[1];
      spots.push([u,v+m*.26+.53,'shelf','🥐',0]);
    }
  } else if (kind === 'book') {
    // Cheonggye used books and Bangsan independent shops (context only):
    // https://mediahub.seoul.go.kr/archives/2018455 . Layouts and jackets are illustrative.
    const used = bookStyle === 0, kids = bookStyle === 2;
    const frame = used ? '#73472f' : kids ? '#deb87f' : trim;
    const board = used ? '#aa7350' : kids ? '#f6d294' : '#e0dacf';
    const paper = used ? '#dcc9a4' : '#f2e9d6';
    const palette = used ? ['#433737','#d8c29b','#8b4839','#485e53','#b49167','#344459','#ebdfbe']
      : kids ? ['#efa954','#4c8276','#cb6453','#f6d99e','#659ab0','#e5b499']
      : ['#294755','#f4eede','#b75138','#a9b6b2','#303337','#c79658'];
    const rows = used ? 6 : kids ? 3 : 5, step = kids ? .42 : .36;
    const top = .15 + rows * step;
    for (const s of [-1, 1]) {
      // Recessed backs, uprights, overhanging nosings and uneven runs of spines.
      const side = (depth, y, z, d, h, w, color) => B(boxes, s * (4.9 - depth), y, z, d, h, w, color);
      side(.045, top / 2, -.9, .08, top, 6.6, trim);
      solid.push([s*4.62-.28,-4.2,s*4.62+.28,2.4]);
      for (let j = 0; j <= 5; j++) side(.29, top/2, -4.18 + j*1.312, .5, top, .04, frame);
      for (let r = 0; r <= rows; r++) {
        const y = .15 + r*step;
        side(.3, y-.025, -.9, .52, .05, 6.6, board);
        if (r === rows) break;
        for (let j = 0; j < 5; j++) {
          const count = (opt.low ? 6 : 9) + (used ? 1 : 0);
          let z = -4.15 + j*1.312;
          for (let n = 0; n < count; n++) {
            const w = (1.12 + .13*rnd())/count, h = step * (.57 + .29*rnd()), face = .42 + .08*rnd();
            side(face-.14, y+h/2, z+w/2, .28, h, w-.008, pick(palette));
            if (n%4 === 0) side(face+.003, y+h*.68, z+w/2, .008, .044, w-.017, paper);
            z += w;
          }
        }
      }
      for (let j = 0; j < 2; j++) {
        const z = -2.65 + 3.35*j;
        side(.49, top+.122, z, .06, .25, 1.08, c1);
        jackets.push([s*4.374, top+.122, z, 1, .22, 8 + (s>0 ? 2 : 0) + j, -s]);
      }
      B(glow, s*3.68, H-.025, -.9, .13, .04, 6.6, used ? '#fff2cf' : '#fffaf1');
    }
    // Aesthetics and reach vary together. Each tier has a supporting step,
    // paper block, front jacket and rail. All covers share the room sign draw.
    function display(x, z, count, tiers, base, pitch, offset) {
      const width = count*pitch+.12, depth = .48 + .23*tiers, h = pitch*1.04;
      B(boxes, x, .045, z, width-.2, .09, depth-.18, trim);
      B(boxes, x, base/2+.045, z, width-.1, base-.09, depth-.1, frame);
      solid.push([x-width/2,z-depth/2,x+width/2,z+depth/2]);
      for (const dir of [-1,1]) {
        const dx = x + dir*(width-.1)/4;
        B(boxes, dx, base*.53, z+depth/2-.04, width/2-.08, base-.22, .026, used ? '#905c3b' : board);
        B(boxes, dx, base-.17, z+depth/2-.012, .18, .026, .038, used ? brass : trim);
      }
      B(boxes, x, base-.032, z, width, .064, depth, board);
      for (let r = 0; r < tiers; r++) {
        const y = base + r*(h+.042), front = z + depth/2 - .4 - r*.23;
        B(boxes, x, y+h/2, front-.16, width-.06, h, .22, frame);
        B(boxes, x, y+h+.018, front-.14, width, .036, .3, board);
        B(boxes, x, y+.019, front+.034, width, .038, .036, brass);
        for (let j = 0; j < count; j++) {
          const bx = x + (j - (count-1)/2)*pitch, w = .74*pitch;
          B(boxes, bx, y+h/2, front-.018, w, h, .063, paper);
          jackets.push([bx, y+h/2, front+.016, w+.01, h, (fit.seed+offset+j+3*r)%8, 0]);
          if (r) continue;
          const pile = 1+Math.floor(rnd()*(used ? 5 : 3));
          for (let k = 0; k < pile; k++) {
            const off = bx + (rnd()-.5)*.035;
            B(boxes, off, y+.023+k*.046, front+.22, w, .04, .273, paper);
            B(boxes, off, y+.043+k*.046, front+.22, w+.01, .006, .284, pick(palette));
          }
        }
      }
    }
    const displays = used ? [[-1.58, .72, 5, 3, .64, .295], [1.58, -1.32, 5, 3, .64, .295]]
      : kids ? [[0, .84, 5, 1, .42, .39], [-2.04, -1.34, 4, 1, .42, .39], [2.04, -1.34, 4, 1, .42, .39]]
      : [[0, -.56, 7, 2, .71, .435]];
    for (const [i,[x,z,n,t,y,p]] of displays.entries()) {
      display(x,z,n,t,y,p,i*3);
      for (const d of (n>5 ? [-.86,.86] : [0])) {
        cone.push([x+d, H-.76, z, kids ? .29 : .22, .24, kids ? pick(palette) : c1]);
        glowC.push([x+d, H-.88, z, .112, .036, used ? '#ffe2a6' : '#fff4df']);
        cyl.push([x+d, H-.32, z, .009, .64, trim]);
      }
    }
    const [fx, fz] = displays[0];
    spots.push([-3.68,-2.65,'shelf','📕',0], [3.68,.7,'shelf','🗺️',1], [fx,fz+1.06,'shelf','⭐',2]);
    rowSeats(-1.5, -4.6, 6, 0, c1);
    B(boxes, 0, .196, -4.6, 3.52, .392, .41, frame);
    B(boxes, 0, .64, -5.36, 4.14, 1.28, .1, frame);
    B(boxes, 0, 1.3, -5.24, 4.25, .05, .34, board);
    for (let i=0; i<6; i++) {
      const bx = -.9 + .36*i;
      B(boxes, bx, 1.51, -5.235, .266, .37, .06, paper);
      jackets.push([bx,1.51,-5.202,.27,.37,(fit.seed+i+4)%8,0]);
    }
    B(boxes, 0, .006, -4.24, 4.6, .012, 1.92, kids ? '#dc9962' : accent);
    B(boxes, 0, .014, -4.24, 4.37, .006, 1.71, kids ? '#f6d696' : '#b69a78');
    const cx = (used ? 1 : kids ? -1 : fit.booth ? 1 : -1) * 3.25;
    B(boxes, cx, .46, 3.55, 1.76, .92, .64, c1, 1);
    B(boxes, cx, .95, 3.55, 1.86, .06, .72, board);
    B(boxes, cx, 1.09, 3.55, .06, .22, .06, trim);
    B(boxes, cx, 1.24, 3.55, .4, .26, .06, '#353839');
    counter.push(cx, 4.42);
    clerk(cx, 2.86, 0);
  } else if (kind === 'flower') {
    // Illustrative fit-outs, not surveys. A florist can wrap behind the
    // counter without blocking the entry, cooler or cut-flower stand.
    const side=variant===1 ? -1 : 1;
    const cx=variant===2 ? 0 : -.62*side, cw=variant===2 ? 3.26 : 2.86;
    const tx=side*(variant===2 ? 1.74 : 1.56), tz=[.48,-.62,.86][variant];
    const palette=[
      ['#ed8396','#ffe4c4','#ce3757','#fff7e9','#e7a5c7'],
      ['#ffbf49','#faf4cb','#ed7851','#fffaf2','#e15b41'],
      ['#b595de','#fff8f0','#86519b','#ec97bf','#f3cfdf'],
    ][(fit.seed>>>9)%3];
    const steel=['#364849','#c4bbae','#384334'][variant];
    const box=(...a)=>B(boxes,...a);
    function vase(x,y,z,i,scale=1) {
      const h=(.26+.045*(i%3))*scale;
      const shell=i%3===0 ? steel : i%3===1 ? '#9ea9a2' : '#e6dac6';
      blooms.push([x,y+h,z,(i+variant)%3,palette[i%5],rnd()*6.28,scale,shell,h]);
    }
    // Recess the two banks of flowers behind the posts, not behind an
    // opaque glowing slab. A kick grille and narrow lights frame each bay.
    solid.push([cx-cw/2,-3.46,cx+cw/2,-2.67]);
    box(cx,1.22,-3.4,cw,2.44,.1,'#586862');
    box(cx,.16,-3.06,cw,.32,.75,steel);
    for(let i=0;i<4;i++) box(cx,.07+i*.052,-2.679,cw-.16,.021,.02,'#242d2b');
    for(const dx of [-1,1]) {
      box(cx+dx*(cw/2-.04),1.35,-3.06,.08,2.2,.76,steel);
      box(cx+dx*.026,1.36,-2.69,.04,2.08,.046,steel);
      box(cx+dx*.068,1.4,-2.645,.024,.36,.046,brass);
    }
    for (const y of [.34,1.36,2.4]) {
      box(cx,y,-3.06,cw,.068,.76,steel);
      if(y>.5) B(glow,cx,y-.055,-2.79,cw-.18,.035,.06,'#e3f8ef');
    }
    for(let j=0;j<2;j++) for(let k=0;k<6;k++)
      vase(cx+(k-2.5)*(cw-.22)/6,.374+j*1.02,-3.02,k+3*j,.99);
    spots.push([cx,-2,'shelf','💐',0]);

    // Wall steps, a crosswise island, or two staggered window plinths.
    const runs=[
      [[-2.34,.28,5,0]],
      [[1.56,1.03,4,1]],
      [[-2.38,-1.22,3,0],[-1.8,1.32,3,1]],
    ][variant];
    for (const [x,z,n,across] of runs) {
      const len=n*.52;
      for(let row=0;row<2;row++) {
        const a=x+(across?0:.25*side*(1-2*row)), b=z+(across ? .25*(1-2*row) : 0);
        const y=.32+row*.43;
        box(a,y/2,b,across?len:.5,y,across ? .5 : len,trim,1);
        box(a,y,b,across?len+.04:.51,.05,across ? .51 : len+.04,oak);
        for(let k=0;k<n;k++) {
          const off=(k-(n-1)*.5)*.52;
          vase(a+(across?off:0),y+.025,b+(across?0:off),k+row*n,1.08);
        }
      }
      spots.push([across?x:x+1.13*side,across?z+1.12:z,'shelf','🌷',1]);
    }
    // Kraft paper, ribbon spools, cutting mat, till and a finished arrangement.
    box(tx,.44,tz,1.78,.88,.78,c1,1);
    box(tx,.91,tz,1.88,.075,.86,oak);
    for(let k=-7;k<=7;k++) box(tx+.11*k,.45,tz+.397,.051,.77,.025,trim);
    box(tx,.95,tz,.63,.008,.46,'#47655c');
    for(let k=0;k<3;k++) {
      const x=tx+side*(.38+k*.114);
      cyl.push([x,1.19,tz-.19,.052,.48,['#e6b589','#ece1ca','#c4cfb4'][k]],
        [x,1.432,tz-.19,.031,.006,trim],[x,.979,tz+.05,.049,.063,palette[k]]);
    }
    vase(tx+side*.76,.948,tz+.19,2,.83);
    box(tx-side*.59,.989,tz,.33,.08,.28,'#282829');
    box(tx-side*.59,1.119,tz,.3,.19,.047,'#353938');
    B(glow,tx-side*.59,1.13,tz+.026,.24,.094,.008,'#97bec1');
    counter.push(tx,tz+.96);
    clerk(tx,tz-.85,Math.PI);
    // Shallow stock shelves over closed drawers behind the workbench.
    const wx=side*(variant===2?2.24:1.96), width=variant===2?1.04:1.44;
    box(wx,.43,-3.18,width,.86,.54,trim,1);
    box(wx,1.61,-3.413,width,1.48,.055,fit.plaster);
    for (let row=0;row<3;row++) {
      box(wx,.17+row*.265,-2.897,width-.06,.23,.03,oak);
      box(wx,.195+row*.265,-2.866,.27,.023,.042,brass);
      const y=.88+row*.49;
      box(wx,y,-3.17,width,.05,.54,oak);
      for(let i=0;i<4;i++) {
        const x=wx+width*(i-1.5)*.229, h=.14+((i+row)%3)*.068;
        box(x,y+.025+h/2,-3.17,width*.2,h,.31,(i+row)%2?c1:'#d3b68e');
        box(x,y+.025+h,-3.17,width*.21,.029,.33,trim);
        box(x,y+.025+h/2,-3.008,.1,.041,.012,'#fff0d9');
      }
    }
    for(const [x,z] of [[tx,tz],[runs[0][0],runs[0][1]]]) {
      const drop=variant===1 ? .47 : .69;
      cyl.push([x,H-drop/2,z,.009,drop,trim]);
      flowerLights.push([x,H-drop,z]);
      cyl.push([x,H-drop,z,.205,.2,variant===2?brass:c1],
        [x,H-drop-.091,z,.21,.024,brass]);
      B(glow,x,H-drop-.112,z,.26,.026,.26,'#ffedca');
    }
  } else if (kind === 'photo') {
    // 무인 사진관: 커튼 친 부스 4개(안에 화면 빛), 소품 걸이(머리띠,모자), 거울 벽, 결제 키오스크
    const booths = [[-W / 2 + 1, -Dp / 2 + 1, 0], [-W / 2 + 2.9, -Dp / 2 + 1, 0], [W / 2 - 2.9, -Dp / 2 + 1, 0], [W / 2 - 1, -Dp / 2 + 1, 0]];
    booths.forEach(([x, z], i) => { B(boxes, x, 1.1, z, 1.7, 2.2, 1.7, '#111118', 1); B(boxes, x, 1.3, z + 0.86, 1.5, 1.8, 0.02, i % 2 ? c1 : c2); B(glow, x, 2.3, z + 0.86, 1.5, 0.12, 0.03, '#ffffff'); spots.push([x, z + 1.5, 'booth', '📸']); });
    for (let k = 0; k < 12; k++) cyl.push([W / 2 - 0.25, 1.0 + (k % 3) * 0.35, 0.3 + Math.floor(k / 3) * 0.35, 0.1, 0.06, `hsl(${k * 31},80%,62%)`]);
    B(boxes, W / 2 - 0.15, 1.3, 0.8, 0.1, 1.4, 1.6, '#2b2b35', 1);
    B(glow, -W / 2 + 0.06, 1.4, 0.8, 0.02, 1.8, 2.4, '#e9eef5');
    for (let k = 0; k < 10; k++) glow.push([-W / 2 + 0.07, 0.45 + (k % 2) * 1.95, -0.3 + (k >> 1) * 0.55, 0.03, 0.08, 0.08, '#fff6d5']); // 거울 전구
    B(boxes, 1.6, 0.75, Dp / 2 - 1.5, 0.5, 1.5, 0.4, '#24242e', 1); B(glow, 1.6, 1.15, Dp / 2 - 1.29, 0.36, 0.5, 0.01, c2); counter.push(1.6, Dp / 2 - 0.9);
    glow.push([0, H - 0.04, 0, W - 1, 0.03, 0.06, c1]);
    // 오른쪽 벽 예시 사진 판(색 칸), 가운데 가위와 쓰레기통 탁자, 부스 번호 빛
    B(boxes, W / 2 - 0.06, 2.25, 0.8, 0.02, 0.5, 1.5, '#ffffff'); for (let q = 0; q < 8; q++) B(boxes, W / 2 - 0.075, 2.12 + (q % 2) * 0.25, 0.25 + (q >> 1) * 0.36, 0.01, 0.2, 0.3, `hsl(${q * 45},55%,70%)`);
    B(boxes, 0, 0.45, 0.6, 0.8, 0.9, 0.5, '#24242e', 1); cyl.push([0.25, 0.98, 0.6, 0.12, 0.06, '#ff5fa2'], [-0.6, 0.25, 0.95, 0.18, 0.5, '#3a3a46']);
    for (let i = 0; i < 4; i++) B(glow, [-W / 2 + 1, -W / 2 + 2.9, W / 2 - 2.9, W / 2 - 1][i], 2.12, -Dp / 2 + 1.87, 0.2, 0.15, 0.01, '#ffffff');
  } else if (kind === 'laundry') {
    // Illustrative plans, not surveyed shop interiors. A sign describes the
    // service. The existing location seed selects the working side and stock.
    const coin=service==='coin', shoe=service==='cobbler', tailor=service==='tailor';
    const side=fit.booth ? -1 : 1, metal='#9da9b0', ink='#27323b', paper='#efece5';
    const fabric=[accent,'#d6d3c8','#647995','#a95248','#b59a73','#536859',ink];
    const box=(...args)=>B(boxes,...args);
    const desk=(x,z,w,d,h,col) => {
      box(x,h-.045,z,w,.09,d,col);
      for(const a of [-1,1]) for(const b of [-1,1])
        box(x+a*(w/2-.09),(h-.09)/2,z+b*(d/2-.09),.07,h-.09,.07,trim);
      solid.push([x-w/2,z-d/2,x+w/2,z+d/2]);
    };
    const benchX=-side*(shoe ? 1.48:2.22), benchZ=Dp/2-1.13;
    rowSeats(benchX-(shoe ? .3:.6),benchZ,shoe ? 2:3,Math.PI,c1);
    box(benchX,.24,benchZ,shoe ? 1.12:1.72,.30,.39,trim);
    for(const s of [-1,1]) {
      box(benchX+s*(shoe ? .43:.68),.05,benchZ,.12,.1,.32,ink);
      box(s*(W/2-.08),1.14,0,.04,.1,Dp-.14,c1);
    }
    const washer = (x,y,dryer) => {
      const z=-2.94;
      box(x,y+.56,z-.495,1.13,1.1,.99,dryer?metal:paper);
      box(x,y+.925,z+.012,1.08,.217,.036,ink);
      B(glow,x-.29,y+.925,z+.038,.3,.098,.016,dryer?'#ffc47c':'#a2e1da');
      for(let i=0;i<4;i++) box(x+.1+i*.09,y+.927,z+.04,.056,.055,.023,i===3?c2:metal);
      box(x,y+.06,z+.012,1.04,.082,.033,ink);
      const glass=dryer?'#493a38':'#173348';
      laundry.profile(x,y+.464,z,[
        [0,.349,.349,ink],[.07,.35,.35,metal],[.104,.323,.323,'#edf2f5'],
        [.11,.294,.294,metal],[.105,.272,.272,ink],[.05,.25,.25,glass],
        [.08,.195,.195,dryer?'#966240':'#507997'],[.096,0,0,glass]
      ],true);
      box(x+.301,y+.47,z+.12,.055,.17,.042,ink);
      box(x+.3,y+.47,z+.147,.039,.15,.014,metal);
    };
    const folded=(x,y,z,n)=>{
      for(let i=0;i<n;i++) {
        const col=fabric[Math.floor(rnd()*fabric.length)];
        box(x+.025*rnd(),y+.037+i*.075,z,.43,.073,.335,col);
        box(x+.02,y+.04+i*.075,z+.17,.388,.035,.031,col);
      }
    };
    if(coin) {
      for(let k=-2;k<=2;k++) {
        const x=k*1.22;
        washer(x,0,false);
        washer(x,1.12,true);
        spots.push([x,-2,'wash','🧺']);
      }
      solid.push([-3.02,-3.94,3.02,-2.78]);
      box(0,2.32,-3.43,6.18,.16,1.02,c1);
      const x=-side*(variant===1?1.42:.51), z=variant===2 ? .3:.74;
      desk(x,z,2.16,.82,.91,oak);
      folded(x-.61,.91,z,4);
      // Open slatted basket and folded linen.
      box(x+.48,.941,z,.72,.062,.51,c1);
      for(const s of [-1,1]) {
        for(let k=-4;k<=4;k++) box(x+.48+k*.08,1.10,z+s*.25,.038,.30,.028,c1);
        box(x+.48,1.25,z+s*.25,.76,.054,.047,c1);
        box(x+.48+s*.358,1.11,z,.038,.31,.51,c1);
      }
      folded(x+.48,.972,z,5);
      // Payment column and detergent dispenser face the aisle.
      box(side*3.04,.93,1.46,.61,1.86,.8,ink,1);
      B(glow,side*2.72,1.29,1.46,.026,.61,.57,'#a5d8da');
      box(side*2.70,.84,1.46,.11,.13,.33,metal);
      box(side*3.04,.92,.21,.61,1.84,1.28,paper,1);
      box(side*2.728,1.14,.21,.021,.96,1.12,ink);
      for(let i=0;i<12;i++) box(side*2.70,.84+.29*(i%3),-.19+.259*Math.floor(i/3),.07,.22,.19,fabric[i%7]);
      box(side*2.72,.4,.21,.06,.2,.8,ink);
      counter.push(side*2.1,1.46);
    } else {
      const cx=side*(shoe ? .8:tailor ? 1.24:.65), cz=shoe ? -.98:tailor ? -.58:-.16;
      desk(cx,cz,2.26,.8,.98,oak);
      box(cx,.48,cz+.337,2.13,.85,.064,c1);
      for(let i=-9;i<=9;i++) box(cx+i*.11,.48,cz+.38,.027,.83,.027,trim);
      box(cx,.998,cz,.36,.036,.30,paper);
      box(cx-.12,1.02,cz,.029,.012,.23,ink);
      box(cx+side*.82,1.09,cz,.28,.22,.26,ink);
      B(glow,cx+side*.82,1.115,cz+.136,.21,.104,.018,'#97c9bf');
      counter.push(cx,cz+.98);
      clerk(cx,cz-(shoe ? .74:.93),0);
      if (shoe) {
        // A small repair bench with polish tins and a paired shoe display.
        box(0,1.44,-2.57,3.94,2.05,.14,trim);
        for(let j=0;j<4;j++) {
          const y=.66+j*.45;
          box(0,y,-2.32,3.86,.064,.46,oak);
          for(let i=-2;i<=2;i++) {
            const col=[ink,'#a6633f','#693f36','#c2976e'][(i+j+4+variant)%4];
            for(const q of [-1,1]) laundry.profile(i*.74+q*.113,y+.033,-2.34,[
              [0,.102,.205,ink],[.038,.106,.213,ink],[.054,.103,.208,col],
              [.115,.094,.194,col],[.169,.085,.115,col,0,-.066],[.20,.077,.083,col,0,-.082],
              [.172,0,0,ink,0,-.082]
            ]);
          }
        }
        solid.push([-1.96,-2.65,1.96,-2.09]);
        desk(-side*1.27,-.74,1.41,.78,.84,trim);
        for(let i=0;i<5;i++) {
          const x=-side*1.27+(i-2)*.255;
          cyl.push([x,.89,-.497,.119,.10,ink],[x,.954,-.497,.122,.03,i%2?brass:metal]);
        }
        box(-side*1.27,1.01,-.916,.65,.33,.36,'#814930');
        box(-side*1.27,1.19,-.916,.75,.046,.4,ink);
      } else {
        const rail=(x,w,n) => {
          box(x,2.23,-3.47,w,.047,.05,metal);
          for(const s of [-1,1]) box(x+s*w/2,1.12,-3.47,.06,2.24,.06,ink);
          solid.push([x-w/2-.04,-3.91,x+w/2+.04,-3.04]);
          for(let i=0;i<n;i++) {
            const u=x+w*((i+.5)/n-.5), col=fabric[Math.floor(rnd()*fabric.length)];
            const hem=.58+.52*rnd();
            box(u,2.15,-3.47,.024,.2,.028,metal);
            laundry.profile(u,0,-3.47,[
              [hem,.14,.143,col,0,0,.015],[hem+.04,.142,.146,col,0,0,.014],
              [1.67,.121,.144,col,0,0,.009],[1.93,.174,.16,col],
              [2.024,.072,.089,col],[2.08,.064,.07,paper],[2.08,0,0,ink]
            ]);
            for(const s of [-1,1]) laundry.profile(u+s*.144,0,-3.47,[
              [1.22,.041,.076,col,s*.018],[1.64,.05,.091,col,s*.013],
              [1.9,.052,.088,col],[1.94,0,0,col,-s*.021]
            ]);
            box(u,1.72,-3.309,.019,.46,.015,paper);
            box(u+.067,1.85,-3.307,.069,.087,.013,brass);
          }
        };
        rail(-side*1.47,2.99,7);
        if(tailor) {
          rail(side*1.63,2.67,6);
          // Thread board, upright bolts, sewing machine with open arm and foot.
          const sx=-side*2.04;
          desk(sx,.14,2.07,.91,.82,oak);
          box(sx,.866,.12,.91,.086,.38,paper);
          box(sx+.31,1.096,.12,.209,.41,.32,paper);
          box(sx,1.306,.12,.82,.19,.32,paper);
          box(sx-.31,1.16,.12,.20,.25,.29,paper);
          box(sx-.31,.974,.12,.023,.146,.024,ink);
          box(sx-.31,.915,.12,.087,.017,.086,metal);
          box(sx,1.31,.29,.30,.056,.019,c1);
          box(side*3.19,1.56,-.16,.42,1.65,2.48,trim);
          solid.push([side*3.05-.35,-1.4,side*3.05+.35,1.08]);
          for(let j=0;j<4;j++) {
            box(side*2.87,.83+j*.346,-.16,.34,.047,2.42,oak);
            for(let i=0;i<8;i++) {
              const z=-1.19+i*.29;
              cyl.push([side*2.864,.969+j*.346,z,.087,.21,fabric[(i+j)%7]],[side*2.864,1.089+j*.346,z,.055,.03,paper]);
            }
          }
          for(let i=0;i<6;i++) {
            const h=1+.58*rnd();
            cyl.push([-side*3.13,h/2,-2.52+i*.31,.145,h,fabric[i]],[-side*3.13,h+.015,-2.52+i*.31,.068,.03,paper]);
          }
          solid.push([-side*3.13-.18,-2.7,-side*3.13+.18,-.78]);
        } else {
          for(const x of [side*.86,side*2.08]) washer(x,0,false);
          box(side*1.47,1.17,-3.43,2.54,.105,1.02,oak,1);
          folded(side*1.06,1.224,-3.4,4);
          folded(side*1.91,1.224,-3.4,6);
          desk(-side*2.17,-1.13,1.58,.82,.9,metal);
          folded(-side*2.5,.9,-1.14,4);
          box(-side*1.83,.956,-1.13,.48,.11,.22,ink);
          box(-side*1.83,1.05,-1.13,.31,.12,.19,paper);
        }
        folded(cx-side*.69,.98,cz,3);
      }
    }
    // The shade and light pool share the panel centre. No extra point light
    // or specular hotspot on the ceiling between fixtures.
    const lightColor=coin ? '#d7ebff':tailor ? '#ffe3b7':shoe ? '#ffd394':'#fff2dc';
    for(const x of [-W*.24,W*.24]) for(const z of [-Dp*.23,Dp*.17]) {
      box(x,H-.061,z,coin ? .41:1.28,.12,coin ? 2.6:.38,trim);
      B(glow,x,H-.134,z,coin ? .35:1.2,.035,coin ? 2.54:.32,lightColor);
      washLights.push([x,H-.134,z]);
    }

  } else if (kind === 'cloth') {
    // 옷가게: 옷걸이 봉 4개(걸린 옷), 마네킹 두 명, 안쪽 탈의실 두 칸(커튼), 전신 거울, 계산대
    for (const [x, z] of [[-2.4, -1.4], [-2.4, 1.0], [2.4, -1.4], [2.4, 1.0]]) {
      B(boxes, x, 1.45, z, 1.8, 0.03, 0.03, '#888'); B(boxes, x - 0.9, 0.72, z, 0.04, 1.45, 0.04, '#888'); B(boxes, x + 0.9, 0.72, z, 0.04, 1.45, 0.04, '#888');
      for (let k = 0; k < 11; k++) B(boxes, x - 0.75 + k * 0.15, 1.05, z, 0.05, 0.75, 0.42, `hsl(${Math.floor(rnd() * 360)},${20 + rnd() * 50}%,${30 + rnd() * 45}%)`);
      solid.push([x - 1, z - 0.3, x + 1, z + 0.3]);
    }
    B(boxes, 0, 0.1, -0.2, 1.6, 0.2, 0.8, '#ddd', 1); person(-0.4, -0.2, 0, 'manq', '#c9a77c', 0.2); person(0.4, -0.2, 0, 'manq', '#2b2b2b', 0.2); // 마네킹
    for (const x of [-1.2, 1.2]) { B(boxes, x, 1.2, -Dp / 2 + 0.6, 1.4, 2.4, 1.1, '#efe9e1', 1); B(boxes, x, 1.2, -Dp / 2 + 1.16, 1.1, 2, 0.03, '#7a6a58'); spots.push([x, -Dp / 2 + 1.8, 'fit', '👗']); }
    B(glow, W / 2 - 0.06, 1.2, -Dp / 2 + 1.5, 0.02, 1.9, 0.7, '#e9eef5');
    B(boxes, -W / 2 + 1.4, 0.5, Dp / 2 - 2.4, 2, 1, 0.7, c1, 1); counter.push(-W / 2 + 1.4, Dp / 2 - 1.6); clerk(-W / 2 + 1.0, Dp / 2 - 3.2, 0);
    for (let i = -1; i <= 1; i++) glow.push([i * 2.4, H - 0.04, -0.3, 0.6, 0.04, 0.6, '#fff4e0']);
    // 오른쪽 벽 개어 둔 옷 선반(색 더미), 왼쪽 신발 진열대, 계산대 쇼핑백
    B(boxes, W / 2 - 0.25, 1.0, 2.4, 0.45, 2.0, 1.8, '#efe9e1', 1); for (let r = 0; r < 4; r++) for (let q = 0; q < 4; q++) B(boxes, W / 2 - 0.3, 0.3 + r * 0.48 + 0.06, 1.7 + q * 0.42, 0.34, 0.12 + (q % 2) * 0.05, 0.34, `hsl(${(r * 60 + q * 35) % 360},${25 + q * 10}%,${35 + r * 10}%)`);
    B(boxes, -W / 2 + 0.25, 0.8, 0.2, 0.4, 1.6, 1.4, '#d8d0c4', 1); for (let r = 0; r < 4; r++) for (let q = 0; q < 3; q++) B(boxes, -W / 2 + 0.32, 0.3 + r * 0.4, -0.25 + q * 0.42, 0.26, 0.1, 0.12, ['#f5f5f5', '#222', '#8b5a2b', '#c9a77c'][(r + q) % 4]);
    for (let q = 0; q < 3; q++) B(boxes, -W / 2 + 0.75 + q * 0.18, 1.18, Dp / 2 - 2.4, 0.15, 0.3, 0.06, ['#f3efe8', '#222', '#c9a77c'][q]);
  } else if (kind === 'kara') {
    // Illustrative room plans inferred from the storefront name, not surveyed interiors.
    const sofaX = (side, zs, tone) => {
      const lo = Math.min(...zs)-.46, hi = Math.max(...zs)+.46, z = (lo+hi)/2;
      B(boxes,side*(W/2-.43),.25,z,.72,.5,hi-lo,tone,1);
      B(boxes,side*(W/2-.13),.76,z,.13,.64,hi-lo,tone);
      for (const p of zs) seats.push([side*(W/2-.55),p,side<0 ? Math.PI/2 : -Math.PI/2,.5]);
    };
    const mic = (x,z,col) => { B(boxes,x,.49,z,.48,.045,.065,'#101114'); cyl.push([x-.2,.51,z,.045,.13,col]); };
    const panel = (side,z,id) => {
      const wall = side*(W/2-.05), col = id%2 ? '#24242a' : ST[5];
      // Flush with the inner wall above the backrest. The inlay faces the room.
      B(boxes,wall-side*.0275,1.76,z,.055,1.16,.5,col);
      B(boxes,wall-side*.058,1.76,z,.006,.98,.38,ST[6]);
    };
    // Shared screen wall, paired speakers and song controller.
    B(boxes,0,.45,-Dp/2+.25,3.8,.9,.4,'#101115',1);
    for (const s of [-1,1]) {
      B(boxes,s*(W/2-.27),1.83,-Dp/2+.27,.34,.62,.31,'#111317');
      cyl.push([s*(W/2-.27),1.96,-Dp/2+.445,.1,.035,'#3a3d43'],[s*(W/2-.27),1.7,-Dp/2+.445,.075,.03,'#3a3d43']);
    }
    B(boxes,-1.48,.9,-Dp/2+.58,.54,1.18,.5,'#1a1c22',1);
    B(glow,-1.48,1.16,-Dp/2+.845,.42,.38,.012,ST[6]);
    for (let i=0;i<4;i++) B(glow,-1.64+i*.105,.84,-Dp/2+.848,.07,.045,.01,i%2 ? '#efb250' : ST[6]);
    counter.push(0,-Dp/2+1.1);
    for (const side of [-1,1]) [-1.05,.2,1.45].forEach((z,i)=>panel(side,z,i));

    if (karaPlan === 0) {
      // Regular room with side sofas and a clear entrance around the central table.
      sofaX(-1,[-1,.2,1.4],'#63366f'); sofaX(1,[-1,.2,1.4],'#63366f');
      B(boxes,0,.22,.3,1,.44,2,'#202229',1);
      mic(-.18,.05,'#e09b36'); mic(.18,.55,'#4bafca');
      cyl.push([-.25,.47,.83,.11,.04,'#e09b36']);
      B(boxes,.28,.455,.87,.07,.025,.18,'#d8dde2');
      for (let i=0;i<8;i++) { const x=Math.cos(i)*1.35,z=.25+Math.sin(i)*1.45; B(glow,x,H-.04,z,.13,.035,.13,`hsl(${i*45},70%,58%)`); karaLights.push([x,H,z]); }
      glowC.push([0,H-.3,.3,.16,.24,'#d9d9ff']); cyl.push([0,H-.1,.3,.01,.2,'#222']);
    } else if (karaPlan === 1) {
      // Compact coin booth keeps the left half open for a solo singer.
      sofaX(1,[-.75,.1,.95],'#3e6972');
      B(boxes,.25,.22,.15,.76,.44,1.35,'#20242a',1); mic(.17,-.05,'#d3a04e');
      B(boxes,-W/2+.32,.72,.45,.48,1.44,.84,'#22262d',1);
      for (let y=.25;y<1.3;y+=.28) B(glow,-W/2+.575,y,.45,.012,.045,.62,y<.8 ? ST[6] : '#81c8d5');
      for (const z of [-1.35,.05,1.45]) { B(glow,-.45,H-.035,z,2.8,.04,.11,z>.8 ? '#d9aa58' : '#7ac9d4'); karaLights.push([-.45,H,z]); }
      cyl.push([-.58,.08,1.68,.14,.16,'#25282e'],[-.58,.21,1.68,.08,.1,ST[6]]);
    } else {
      // Group lounge uses longer side sofas and two shared tables.
      sofaX(-1,[-.78,.08,.94,1.7],'#824954'); sofaX(1,[-.78,.08,.94,1.7],'#824954');
      for (const x of [-.35,.35]) {
        cyl.push([x,.21,.42,.28,.42,'#242126']); solid.push([x-.28,.14,x+.28,.7]);
        mic(x-.08,.35,x<0 ? '#e3a25d' : '#d16c76');
        cyl.push([x+.12,.45,.54,.08,.035,'#e3a25d']);
      }
      for (const x of [-1.25,0,1.25]) { B(glow,x,H-.04,.35,.16,.035,2.55,x ? '#e1a55f' : '#c66773'); karaLights.push([x,H,.35]); }
      B(glow,0,H-.03,-1.5,3.8,.04,.12,'#f1c586');
    }
  } else if (!cafe) {
    // 천장 조명 줄, 진열대 3줄, 뒤쪽 냉장고, 계산대(입구 왼쪽), 담배 진열장
    for (let i = -1; i <= 1; i++) B(glow, i * 2.6, H - 0.02, -0.5, 0.25, 0.04, Dp - 2, '#ffffff');
    // Shelf ends face the entrance. Shorten one bay to break up the aisles.
    const packColors = ['#ae3929', '#efb43b', '#f6e9c4', '#366969', '#536e8d', '#804125', '#719a56'];
    for (const gx of [-2.4, 0, 2.4]) {
      const end = 1.4 - (gx === (variant-1)*2.4 ? .72 : 0), length = end+3.8;
      const z = end - length/2;
      B(boxes, gx, .75, z, .52, 1.5, length, '#b5afa2');
      solid.push([gx-.45,-3.8,gx+.45,end+.18]);
      for (let tier = 0; tier <= 4; tier++) {
        const y = .18+tier*.335;
        B(boxes, gx, y, z, .9, .035, length, '#efebe3');
        if (tier === 4) break;
        for (const side of [-1,1]) {
          B(boxes, gx+side*.45, y, z, .01, .035, length, tier%2 ? '#f9d679' : '#edebdd');
          for (let k = 0; k < 13; k++) {
            const pos = -3.56+k*.38;
            if (pos+.15 > end) break;
            const h = .18+rnd()*.11, col = packColors[(variant+tier+Math.floor(k/3)+Math.round(gx)+4)%7];
            B(boxes, gx+side*.35, y+.02+h/2, pos, .16, h, .31, col);
            B(boxes, gx+side*.433, y+.13, pos, .008, .058, .19, '#fff0cb');
          }
        }
        B(boxes, gx, y, end+.088, .9, .04, .176, '#e4e0d9');
        for (let j = -2; j <= 2; j++) {
          const x = gx+j*.166, h = .19+.035*(tier%3);
          const col = packColors[(tier+variant+Math.round(gx)+4)%7];
          B(boxes, x, y+.02+h/2, end+.08, .142,h,.125,col);
          B(boxes, x, y+.13, end+.145, .098,.068,.007, '#f8e8bf');
          B(boxes, x, y+.08, end+.145, .064,.012,.007, accent);
        }
      }
      B(boxes, gx, 1.55, end+.07, .9, .15, .12, c1);
      B(boxes, gx, .08, z+.08, .85, .16, length+.16, '#676561');
    }
    // Place the products in front of the luminous back panel, behind the door rails.
    B(boxes, 0, 1.1, -Dp/2+.29, W-.4, 2.2, .56, '#676c70');
    solid.push([-W/2+.2, -Dp/2, W/2-.2, -Dp/2+.89]);
    for (let k = 0; k < 7; k++) {
      const x = (k-3)*1.07;
      B(glow, x, 1.15, -4.92, 1.015, 1.87, .016, '#d5eafa');
      for (let r = 0; r < 5; r++) {
        const y = .27+r*.36;
        B(boxes, x, y, -4.76, 1.035,.032,.31,'#f5f5f1');
        for (let q = 0; q < 6; q++) {
          const bx = x-.4+q*.16, col = packColors[(r+k+variant+Math.floor(q/3))%7];
          B(boxes, bx, y+.128,-4.75, .112,.222,.115,col);
          B(boxes, bx, y+.13,-4.69, .103,.056,.01,'#f8f4e3');
          if (r%2) B(boxes,bx,y+.264,-4.75,.069,.052,.07,col);
        }
      }
      B(boxes, x+.43, 1.15,-4.59,.033,.64,.055,'#35383d');
    }
    B(boxes, -W / 2 + 1.4, 0.5, Dp / 2 - 2.6, 2.4, 1, 0.7, c1, 1); B(boxes, -W / 2 + 1.4, 1.02, Dp / 2 - 2.6, 2.5, 0.05, 0.8, '#eeeeee');
    B(boxes, -W / 2 + 1.0, 1.25, Dp / 2 - 2.55, 0.35, 0.4, 0.05, '#222'); // 포스기
    B(boxes, -W / 2 + 0.3, 1.5, Dp / 2 - 2.6, 0.5, 1.6, 2.4, '#444', 1);
    for (let r = 0; r < 5; r++) for (let q = 0; q < 10; q++) B(boxes, -W / 2 + 0.58, 0.95 + r * 0.26, Dp / 2 - 3.65 + q * 0.22, 0.04, 0.16, 0.16, `hsl(${Math.floor(rnd() * 360)},30%,${40 + rnd() * 40}%)`);
    counter.push(-W / 2 + 1.4, Dp / 2 - 1.8);
    clerk(-W / 2 + 1.0, Dp / 2 - 3.4, 0);
    // 라면 코너: 창가 바 테이블과 의자, 오른쪽 벽 온수기와 전자레인지
    B(boxes, 2.5, 1.0, Dp / 2 - 0.4, 2.6, 0.05, 0.45, '#d8d2c4', 1); for (let k = 0; k < 4; k++) { const x = 1.6 + k * 0.6; cyl.push([x, 0.35, Dp / 2 - 0.95, 0.03, 0.7, '#555'], [x, 0.72, Dp / 2 - 0.95, 0.17, 0.05, '#e0b04a']); seats.push([x, Dp / 2 - 0.95, 0, .745]); }
    B(boxes, W / 2 - 0.35, 0.5, Dp / 2 - 2.2, 0.6, 1, 1.4, '#cfd3d6', 1); B(boxes, W / 2 - 0.4, 1.25, Dp / 2 - 2.55, 0.4, 0.5, 0.4, '#e8e8e8'); B(glow, W / 2 - 0.61, 1.3, Dp / 2 - 2.55, 0.01, 0.12, 0.12, '#ff4d4d');
    B(boxes, W / 2 - 0.4, 1.17, Dp / 2 - 1.9, 0.45, 0.32, 0.5, '#2b2b2b'); B(glow, W / 2 - 0.63, 1.17, Dp / 2 - 1.95, 0.01, 0.22, 0.3, '#ffcf7a');
    spots.push([W / 2 - 1.2, Dp / 2 - 2.2, 'water', '♨️']);
    spots.push([-1.2, -2.6, 'shelf', '🍪', 0], [1.2, -2.6, 'shelf', '🍜', 1], [0, -Dp / 2 + 1.6, 'shelf', '🥤', 2]); // 진열대 둘러보기
    // 진열대 가격표 띠, 아이스크림 냉동고(위 유리 빛), 계산대 셀프 커피 기계와 컵, 통로 위 분류 표지, 입구 우산꽂이
    B(boxes, W / 2 - 0.45, 0.42, 2.1, 0.75, 0.84, 0.8, '#f2f4f7', 1); B(glow, W / 2 - 0.45, 0.85, 2.1, 0.68, 0.01, 0.72, '#cfeaff');
    for (let q = 0; q < 6; q++) B(boxes, W / 2 - 0.65 + (q % 3) * 0.2, 0.8, 1.9 + (q >> 1 & 1) * 0.35, 0.16, 0.05, 0.1, `hsl(${q * 55},70%,62%)`);
    B(boxes, -W / 2 + 2.1, 1.25, Dp / 2 - 2.6, 0.38, 0.42, 0.38, '#1f1f1f'); B(glow, -W / 2 + 2.1, 1.32, Dp / 2 - 2.4, 0.12, 0.08, 0.005, '#ffcf7a'); cyl.push([-W / 2 + 2.45, 1.12, Dp / 2 - 2.6, 0.04, 0.16, '#f3efe8']);
    for (const gx of [-2.4, 0, 2.4]) { B(boxes, gx, H - 0.5, 1.2, 0.7, 0.2, 0.03, c1); B(boxes, gx, H - 0.25, 1.2, 0.01, 0.3, 0.01, '#666'); }
    cyl.push([1.6, 0.3, Dp / 2 - 0.35, 0.14, 0.6, '#5c6b73']);
  } else {
    fixture('cafe-bar', () => {
      // Fluted counter, brass toe kick and back bar. Keep the menu unobstructed.
      const zBar = -Dp/2 + 1.6;
      B(boxes, 0, .5, zBar, W-2, 1, .7, trim, 1);
      B(boxes, 0, 1.03, zBar, W-1.9, .06, .8, '#e6dccb');
      B(boxes, 0, .12, zBar+.36, 7, .05, .04, brass);
      for (let i = -28; i <= 28; i++) B(boxes, i*.122, .56, zBar+.37, .092, .82, .04, variant === 1 ? oak : accent);
      B(glow, 0, .968, zBar+.389, 6.96, .014, .008, '#ffdfa1');
      B(boxes, 0, .51, -4.7, W-.4, 1.02, .5, trim, 1);
      B(boxes, 0, 1.035, -4.7, W-.4, .03, .55, oak);
      for (const side of [-1, 1]) for (const y of [1.55, 2.07, 2.59]) {
        B(boxes, side*2.92, y, -4.79, 2.2, .044, .3, trim);
        B(glow, side*2.92, y-.029, -4.68, 2.12, .012, .06, '#ffd190');
        for (let i = 0; i < 8; i++) {
          const x = side*(2.04+i*.25), h = .18 + rnd()*.12;
          const bag = [accent, '#e8d4ac', trim, '#b2734c'][Math.floor(rnd()*4)];
          B(boxes, x, y+.022+h/2, -4.77, .16, h, .12, bag);
          B(boxes, x, y+.04+h*.45, -4.707, .09, .07, .008, '#f7e9cb');
        }
      }
      // Twin group espresso machine with a recessed work area, portafilters and cups.
      const steel = '#a7afb2', china = '#fff6e9';
      B(boxes, -1.12, 1.28, zBar-.14, .85, .44, .16, trim);
      B(boxes, -1.12, 1.1, zBar, .87, .08, .5, steel);
      B(boxes, -1.12, 1.46, zBar, .9, .17, .48, accent);
      for (const x of [-1.33, -.91]) {
        cyl.push([x, 1.35, zBar+.12, .066, .056, steel], [x, 1.188, zBar+.12, .052, .096, china]);
        B(boxes, x, 1.34, zBar+.23, .032, .029, .2, '#221e1a');
        for (let j = -1; j <= 1; j++) {
          B(glow, x+j*.047, 1.47, zBar+.245, .022, .02, .008, '#ffdfaa');
          cyl.push([x+j*.12, 1.59, zBar, .047, .09, china]);
        }
      }
      B(boxes, .38, 1.17, zBar, .08, .22, .08, trim);
      B(boxes, .38, 1.35, zBar, .41, .27, .06, '#242326');
      B(glow, .38, 1.35, zBar+.033, .37, .22, .01, '#a7c9bc');
      for (let i = 0; i < 4; i++) {
        const x = 1.38+i*.32;
        cyl.push([x, 1.22, zBar, .103, .32, '#634335'], [x, 1.39, zBar, .11, .035, brass]);
        B(boxes, x, 1.21, zBar+.102, .114, .09, .008, china);
      }
      // Open-front two-tier pastry case. No transparent sorting or extra material.
      for (const y of [1.07, 1.29, 1.51]) {
        B(boxes, -2.6, y, zBar, 1.4, .02, .59, trim);
        B(glow, -2.6, y-.012, zBar+.26, 1.34, .008, .028, '#ffe8b6');
      }
      for (const x of [-3.28, -1.92]) for (const z of [zBar-.27, zBar+.27]) B(boxes, x, 1.29, z, .027, .46, .027, brass);
      for (const y of [1.08, 1.3]) for (let i = 0; i < 5; i++) {
        const x = -3.12+i*.26, z = zBar+.05;
        const icing = ['#fedfa7', '#7b432a', '#e79da0', '#b1c288', china][(i+variant)%5];
        cyl.push([x,y+.008,z,.112,.016,china], [x,y+.06,z,.086,.088,icing],
          [x,y+.11,z,.09,.018,china], [x+.022,y+.14,z,.027,.042,'#ce473e']);
      }
      wainscot(-3.02, trim);
    });
    counter.push(0, -Dp / 2 + 2.6);
    clerk(0.9, -Dp / 2 + 0.95, 0);
    const layouts = [
      [[-2.6,-.6], [2,-.6], [-2.6,2.2], [2,2.2]],
      [[-2.9,-.65], [1.85,-.5], [-2.9,2.14], [1.85,2.27]],
      [[-2.15,-.90], [2.0,-.38], [-2.7,1.93], [2.0,2.48]],
    ];
    const T = layouts[variant], rotated = x => variant === 1 || (variant === 2 && x < 0);
    fixture('cafe-floor', () => {
      for (const [z, col] of [[-1.6, '#7c9a8e'], [0.4, '#c9a77c'], [2.2, '#a26b5a']]) { B(boxes, -W / 2 + 0.07, 1.75, z, 0.03, 0.62, 0.48, '#2b2b2b'); B(boxes, -W / 2 + 0.09, 1.75, z, 0.01, 0.54, 0.4, col); }
      B(boxes, W / 2 - 0.3, 1.0, 0.8, 0.45, 0.04, 2.4, '#b88b5a'); for (let k = 0; k < 3; k++) { cyl.push([W / 2 - 0.75, 0.36, -0.1 + k * 0.85, 0.03, 0.72, '#2b2b2b'], [W / 2 - 0.75, 0.73, -0.1 + k * 0.85, 0.18, 0.04, '#3b3b3b']); tableSeat(seats.length, [W / 2 - 0.75, -0.1 + k * 0.85, Math.PI / 2, .75]); }
      solid.push([W / 2 - 0.55, -0.4, W / 2, 2.0]);
      // Leave a walkable aisle between the dining chairs and the high stools.
      for (const [tx, tz] of T) {
        const id = seats.length;
        cyl.push([tx, 0.37, tz, 0.05, 0.74, '#2b2b2b'], [tx, 0.75, tz, 0.45, 0.04, '#b88b5a']);
        for (const side of [-1, 1]) {
          const along = rotated(tx), dx = along ? 0 : side, dz = along ? side : 0;
          const x = tx + .85*dx, z = tz + .85*dz;
          cyl.push([x, .22, z, .2, .45, accent]);
          tableSeat(id, [x, z, along ? (dz > 0 ? Math.PI : 0) : -dx * Math.PI / 2, .445]);
        }
        cone.push([tx, H - 0.58, tz, 0.24, 0.26, '#1c1c1c']); cyl.push([tx, H - 0.25, tz, 0.01, 0.5, '#111']);
        solid.push([tx - 0.5, tz - 0.5, tx + 0.5, tz + 0.5]);
      }
      for (const [px, pz] of [[-W / 2 + 0.5, Dp / 2 - 0.6], [W / 2 - 0.5, Dp / 2 - 0.6]]) { cyl.push([px, 0.25, pz, 0.25, 0.5, '#a0522d'], [px, 0.85, pz, 0.38, 0.8, '#3f7d3a']); solid.push([px - 0.35, pz - 0.35, px + 0.35, pz + 0.35]); }
    });
    // Each baked cafe island includes the lights, tabletop and chairs.
    // Fit the isolated vertices on the room clone once, never in the render loop.
    if (variant) fixtures.get('cafe-floor').fit = ({attributes: {position: p, normal: n}}) => {
      layouts[0].forEach(([x,z], k) => {
        const [tx,tz] = T[k], turn = rotated(tx);
        for (let i = 0; i < p.count; i++) {
          const dx = p.getX(i)-x, dz = p.getZ(i)-z;
          if (Math.abs(dx) > 1.25 || Math.abs(dz) > .6) continue;
          p.setXYZ(i, tx + (turn ? -dz : dx), p.getY(i), tz + (turn ? dx : dz));
          if (turn) n.setXYZ(i, -n.getZ(i), n.getY(i), n.getX(i));
        }
      });
    };
    for (const [x,z] of T) glowC.push([x, H-.7, z, .068, .04, '#ffd58a']);
    for (let i = -1; i <= 1; i += 2) B(glow, i * 2.2, H - 0.02, -2.5, 1.4, 0.03, 0.3, '#ffe2b0');
  }
  // 걸레받이: 밝은 방의 세 벽 아래 띠 (식당은 허리 판이 있다)
  if (!dark && kind !== 'rest' && kind !== 'kara') { B(boxes, 0, 0.05, -Dp / 2 + 0.07, W - 0.2, 0.1, 0.03, '#8f8a84'); for (const sd of [-1, 1]) B(boxes, sd * (W / 2 - 0.07), 0.05, 0, 0.03, 0.1, Dp - 0.2, '#8f8a84'); }
  function clerk(x, z, yaw) { person(x, z, yaw, 'staff', c1); solid.push([x - 0.3, z - 0.3, x + 0.3, z + 0.3]); }

  // 손님: 좌석 일부에 앉은 사람(자리는 비워 둔 것만 플레이어가 앉음), 종류별로 걷거나 뛰거나 ATM 앞에 선 사람
  const fill = { rest: 0.45, cafe: 0.4, pc: 0.45, bank: 0.3, hosp: 0.35, hair: 0, book: 0.3, laundry: 0.35 }[kind] || 0;
  if (!real) for (let i = seats.length - 1; i >= 0; i--) if (rnd() < fill) { const [sx, sz, yaw] = seats.splice(i, 1)[0]; seatTables.splice(i, 1); person(sx, sz, yaw, kind === 'pc' ? 'type' : kind === 'rest' ? 'eat' : 'sit'); }
  if (kind === 'hair' && seats[1]) { const [sx, sz, yaw] = seats.splice(1, 1)[0]; person(sx, sz, yaw, 'sit', '#f5f5f5', 0.12); }
  if (kind === 'conv') { person(-1.2, -2, 0, 'walk', 0, 0, [-1.2, -3.4, -1.2, 1.2]); person(1.2, 0, 0, 'walk', 0, 0, [1.2, 1.2, 1.2, -3.4]); }
  if (kind === 'cafe') person(-0.6, -Dp / 2 + 2.6, Math.PI, 'stand');
  if (kind === 'gym') {
    const k = spots.findIndex(s => s[2] === 'run');
    if (k >= 0) { const [x,z] = spots[k]; person(x,z,Math.PI,'run',c1,.3); spots.splice(k,1); }
  }
  if (kind === 'bank') { const k = spots.findIndex(s => s[2] === 'atm'); if (k >= 0) { const [sx, sz] = spots.splice(k + 1, 1)[0] || []; if (sx != null) person(sx - 0.3, sz, -Math.PI / 2, 'stand'); } }

  // 재질: 인스턴스 색 + 실내라 낮밤 관계없이 밝게(자기 색 일부를 자체발광으로)
  // 재질은 모듈에 하나씩 두고 가게를 바꿔도 다시 쓴다: 나갈 때 재질을 버리면 셰이더 프로그램도 풀려서 다음 가게에 들어갈 때마다 다시 컴파일됐다(폰에서 들어갈 때 끊김)
  const SH = shared(THREE), g = new THREE.Group();
  const layout = kind === 'cafe' ? 'cafe' : kind === 'rest' ? (sk === 'meat' ? 'grill' : 'bap') : '';
  const mat = SH.mat;
  const TL = { book: bookStyle===1 ? [.6,.6] : [1.2,.18], laundry: service==='tailor' || service==='cobbler' ? [1.2,.18] : [.52,.52], flower: variant===0 ? [1.2,.18] : [.55,.55], bakery: variant===1 ? [1.2,.18] : [.6,.6], conv: [0.6, 0.6], pharm: pharmacy==='local' ? [1.2,.18] : [.6,.6], hosp: hospPlan===2 ? [1.2,.18] : [.6,.6], bank: [0.8, 0.8], hair: [0.6, 0.6], pc: [.52,.52], kara: [.52,.52], gym: gymPlan===1 ? [1.2,.18] : [.8,.8], rest: [0.5, 0.5], cafe: [1.2, 0.18] }[kind] || [0, 0];
  // Every room draws with the same program. Only the visible room binds its
  // atlas. A delayed texture from a previous shop cannot tint the next one.
  let atlas = null, daylight = -1, clear = 1, rain = 0;
  function bindRoom() {
    const U = SH.U;
    if (U.uSheet.value === atlas && U.uDay.value === daylight && U.uClear.value === clear && U.uPane.value.x === rain && U.room === g) return;
    if (U.room !== g) floorLight(U.uFloor.value, W, Dp, solid, seats, rx?.lights || washLights || flowerLights || hairLights || pcLights || karaLights || gymLights || hospLights || cone, fit.seed, pharmacy==='local' || (jackets && bookStyle!==1) || kind === 'cafe' || (pastry && variant===1) || (blooms && variant===0) || hairPlan===2 || gymPlan===1 || hospPlan===2 || service==='tailor' || service==='cobbler');
    U.room = g;
    U.uMoved.value = variant;
    U.uHS.value.set(W / 2, Dp / 2, H);
    U.uTL.value.set(...TL);
    U.uSheet.value = atlas;
    U.uBack.value = layout === 'cafe' ? -4.95 : -3.24;
    U.uDay.value = daylight;
    U.uClear.value = clear;
    U.uPane.value.set(rain, layout === 'cafe' ? 2.5 : layout === 'grill' ? .786 : 2.38);
  }
  const C = new THREE.Color(), M = new THREE.Matrix4(), Q = new THREE.Quaternion(), V = new THREE.Vector3(), S = new THREE.Vector3();
  const retired = new Set(), batches = [];
  const inst = (geo, m, list, cy) => {
    const im = new THREE.InstancedMesh(geo, m, Math.max(1, list.length));
    function pack() {
      let i = 0;
      for (const r of list) {
        if (retired.has(r)) continue;
        V.set(r[0], r[1], r[2]); S.set(r[3], r[4], cy ? r[3] : r[5]);
        im.setMatrixAt(i, M.compose(V, Q, S)); im.setColorAt(i++, C.set(r[cy ? 5 : 6]));
      }
      im.count = i; im.visible = i > 0; im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
    }
    pack();
    if (m === mat) im.onBeforeRender = bindRoom;
    if (fixtures.size) batches.push(pack);
    im.frustumCulled = false; im.layers.set(LAYER); g.add(im); return im;
  };
  inst(new THREE.BoxGeometry(1, 1, 1), mat, boxes);
  const gMat = SH.glow;
  inst(new THREE.BoxGeometry(1, 1, 1), gMat, glow);
  if (cone.length) inst(new THREE.CylinderGeometry(0.3, 1, 1, 18, 1, true), SH.cone, cone, 1); // 펜던트 갓
  if (glowC.length) inst(new THREE.CylinderGeometry(1, 1, 1, 16), gMat, glowC, 1); // 전구, 매입등, 불판 불
  if (!opt.low) for (const [x, y, z, col, it, ds] of lights) { const L = new THREE.PointLight(col, it, ds, 2); L.position.set(x, y, z); L.layers.set(LAYER); g.add(L); } // 실내 장면에만 있는 조명
  inst(new THREE.CylinderGeometry(1, 1, 1, 14), mat, cyl, 1);
  if (pastry || blooms || laundry) {
    const stock = laundry ? laundry.mesh() : blooms ? cutFlowers(THREE, blooms, opt.low) : bakedGoods(THREE, pastry, opt.low);
    const goods = new THREE.Mesh(stock, SH.plate);
    goods.layers.set(LAYER);
    g.add(goods);
  }
  // 간판 띠(뒤쪽 벽 위): 상호와 카페 메뉴판
  const big = kind === 'cafe' || kind === 'kara', cv = document.createElement('canvas'); cv.width = 1024; cv.height = big || jackets || rx ? 512 : 128;
  const x2 = cv.getContext('2d');
  if (kind === 'kara') { const gr = x2.createLinearGradient(0, 0, 1024, 512); gr.addColorStop(0, '#1e1b4b'); gr.addColorStop(1, '#831843'); x2.fillStyle = gr; } else x2.fillStyle = kind === 'cafe' ? '#1f1a17' : c1;
  x2.fillRect(0, 0, cv.width, cv.height);
  x2.fillStyle = kind === 'cafe' ? '#f5e6c8' : '#fff'; x2.font = `bold ${big ? 64 : 80}px Pretendard Variable, sans-serif`; x2.textAlign = 'center'; x2.textBaseline = 'middle';
  for (let fs = big ? 64 : 80; fs > 24 && x2.measureText(name).width > 940; fs -= 4) x2.font = `bold ${fs}px Pretendard Variable, sans-serif`; // 긴 상호는 줄여서 맞춤
  x2.fillText(name, 512, kind === 'kara' ? 110 : big ? 70 : 66);
  if (kind === 'kara') { x2.font = 'bold 54px Pretendard Variable, sans-serif'; x2.fillStyle = '#fde047'; x2.fillText('노래 고르기', 512, 300); x2.font = '40px Pretendard Variable, sans-serif'; x2.fillStyle = '#e9d5ff'; x2.fillText('노래를 고르면 리듬게임이 시작돼요', 512, 400); }
  else if (kind === 'cafe') { x2.font = '44px Pretendard Variable, sans-serif'; (menu || []).slice(0, 5).forEach(([n, p], i) => { x2.textAlign = 'left'; x2.fillText(n, 120, 170 + i * 64); x2.textAlign = 'right'; x2.fillText(p.toLocaleString(), 900, 170 + i * 64); }); }
  else { x2.fillStyle = c2; x2.fillRect(0, 118, 1024, 10); }
  const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace;
  const sw = kind === 'kara' ? 3.6 : big ? 3.2 : pastry ? 3.6 : rest ? 2.9 : W - 1, sh = big ? sw / 2 : sw / 8;
  const signGeo = rx ? pharmacySigns(THREE, x2, rx) : jackets ? bookSigns(THREE, x2, jackets, '#fff2d6', bookStyle, H) : new THREE.PlaneGeometry(sw, sh);
  const sign = new THREE.Mesh(signGeo, new THREE.MeshBasicMaterial({ map: tex, toneMapped: false }));
  // 간판,화면은 안쪽 벽 위(노래방은 반주기 위 큰 화면)
  if (kind === 'kara') sign.position.set(0, 1.75, -Dp / 2 + 0.07);
  else if (rest) sign.position.set((rest.PW0 + rest.PW1) / 2, 2.62, rest.KZ + 0.07);
  else if (!jackets && !rx) sign.position.set(0, big ? 2.3 : pastry ? 2.79 : kind === 'conv' ? H - 0.45 : H - 0.3, -Dp / 2 + (kind === 'conv' ? 0.9 : 0.07));
  sign.layers.set(LAYER); g.add(sign);
  // 판 하나 (캔버스 글자): 메뉴판, 원산지 표시판. 조명을 받는 재질
  const board = (w, h, cw, ch, draw, x, y, z, ry) => {
    const c = document.createElement('canvas'); c.width = cw; c.height = ch; draw(c.getContext('2d'), cw, ch);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshStandardMaterial({ map: t, roughness: 0.8 })); m.position.set(x, y, z); m.rotation.y = ry; m.layers.set(LAYER); g.add(m);
  };
  const F = 'Pretendard Variable, sans-serif';
  if (rest) {
    // 두세 가지가 적힌 전문점도 판을 채우고 긴 메뉴명은 가격과 겹치지 않게 한다.
    const items = (opt.board || []).slice(0, 6);
    board(1.9, 1.15, 760, 460, (x, w, h) => {
      x.fillStyle = '#2b211b'; x.fillRect(0, 0, w, h); x.strokeStyle = '#c9a77c'; x.lineWidth = 10; x.strokeRect(5, 5, w - 10, h - 10);
      x.fillStyle = '#f5e6c8'; x.font = `bold 52px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('메 뉴', w / 2, 52);
      const gap = Math.min(94, 312 / Math.max(1, items.length));
      x.font = `${items.length < 5 ? 46 : 38}px ${F}`;
      items.forEach(([n, p], i) => { const y = 250 + (i - (items.length - 1) / 2) * gap, pr = p.toLocaleString('ko-KR') + '원'; x.textAlign = 'left'; x.fillText(n, 46, y, w - 120 - x.measureText(pr).width); x.textAlign = 'right'; x.fillText(pr, w - 46, y);
        const a = 60 + x.measureText(n).width, b = w - 60 - x.measureText(pr).width; x.fillStyle = '#8c7560'; for (let d = a; d < b; d += 14) x.fillRect(d, y + 10, 4, 4); x.fillStyle = '#f5e6c8'; }); // 점선 이음
      x.font = `20px ${F}`; x.fillStyle = '#b8a48c'; x.textAlign = 'center'; x.fillText('게임 속 메뉴와 가격은 추정치입니다. 실제 메뉴는 가게 정보에서 확인하세요', w / 2, h - 26, w - 48);
    }, (rest.PW1 + 2.5) / 2, 1.62, rest.KZ + 0.07, 0);
    board(0.42, 0.56, 252, 336, (x, w, h) => {
      x.fillStyle = '#fbfbf8'; x.fillRect(0, 0, w, h); x.strokeStyle = '#2f6f4f'; x.lineWidth = 8; x.strokeRect(4, 4, w - 8, h - 8);
      x.fillStyle = '#2f6f4f'; x.fillRect(4, 4, w - 8, 56); x.fillStyle = '#fff'; x.font = `bold 30px ${F}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('원산지 표시', w / 2, 33);
      x.fillStyle = '#b9bdb8'; for (let i = 0; i < 7; i++) x.fillRect(26, 90 + i * 34, 120 + ((i * 53) % 70), 12); // 글자 자리만 (가게마다 다른 내용이라 지어내지 않음)
    }, W / 2 - 0.06, 1.75, 1.9, -Math.PI / 2);
  }
  // 사람 인스턴스(Draw Call 1): 부위마다 [역할, x, y, z, 폭, 높이, 깊이, 색]
  const nP = ppl.reduce((a, p) => a + p.parts.length, 0), pm = nP ? new THREE.InstancedMesh(new THREE.SphereGeometry(0.5, 12, 8), mat, nP) : null;
  const E = new THREE.Vector3(0, 1, 0), O = new THREE.Vector3(), Y = new THREE.Quaternion();
  function update(t, px, pz) {
    if (!pm) return; let i = 0;
    for (const p of ppl) {
      let sw = 0, nod = 0, bob = 0;
      if (p.path) { // 진열대 사이를 천천히 오가며 가끔 멈춰서 물건 보기
        const [ax, az, bx, bz] = p.path, L = Math.hypot(bx - ax, bz - az), cyc = (t * 0.45 + p.ph * 3) % (2 * L + 6), s = cyc < L ? cyc : cyc < L + 3 ? L : cyc < 2 * L + 3 ? 2 * L + 3 - cyc : 0, mv = cyc < L || (cyc > L + 3 && cyc < 2 * L + 3);
        p.x = ax + (bx - ax) * s / L; p.z = az + (bz - az) * s / L; p.yaw = mv ? Math.atan2((bx - ax) * (cyc < L ? 1 : -1), (bz - az) * (cyc < L ? 1 : -1)) : p.yaw + ((p.u < 0.5 ? -1 : 1) * Math.PI / 2 - p.yaw) * 0.05;
        if (mv) sw = Math.sin(t * 6 + p.ph);
      } else if (p.m === 'run') { sw = Math.sin(t * 11 + p.ph) * 1.6; bob = Math.abs(Math.sin(t * 11 + p.ph)) * 0.06; }
      else if (p.m === 'staff') { // 점원은 가까이 온 손님 쪽으로 몸을 돌림
        const want = Math.hypot(px - p.x, pz - p.z) < 5 ? Math.atan2(px - p.x, pz - p.z) : p.base + Math.sin(t * 0.3 + p.ph) * 0.4;
        let d = want - p.base; d = Math.max(-1.2, Math.min(1.2, Math.atan2(Math.sin(d), Math.cos(d))));
        const e = p.base + d - p.yaw; p.yaw += Math.atan2(Math.sin(e), Math.cos(e)) * 0.06;
      } else if (p.m === 'eat') nod = Math.pow(Math.max(0, Math.sin(t * 1.3 + p.ph)), 6);
      else if (p.m === 'type') nod = Math.sin(t * 9 + p.ph) * 0.15;
      const br = p.m === 'manq' ? 1 : 1 + Math.sin(t * 1.8 + p.ph) * 0.015;
      Y.setFromAxisAngle(E, p.yaw);
      for (const [r, x, y, z, sx, sy, sz, col] of p.parts) {
        let ox = x, oy = y + p.y0 + bob, oz = z, ky = sy;
        if (r === 'L' || r === 'R') { const k = (r === 'L' ? 1 : -1) * sw; oz += k * 0.08; oy += Math.max(0, k) * 0.04; }
        else if (r === 'aL' || r === 'aR') { oz += (r === 'aL' ? -1 : 1) * sw * 0.07 + (p.m === 'type' ? (r === 'aL' ? 1 : -1) * nod * 0.1 : 0); }
        else if (r === 't') ky *= br;
        else if (r === 'h') { oy -= (p.m === 'eat' ? nod * 0.05 : 0); oz += (p.m === 'eat' ? nod * 0.05 : 0); }
        O.set(ox, oy, oz).applyQuaternion(Y).add(V.set(p.x, 0, p.z));
        pm.setMatrixAt(i, M.compose(O, Y, S.set(sx, ky, sz)));
        if (t === 0) pm.setColorAt(i, C.set(col));
        i++;
      }
    }
    pm.instanceMatrix.needsUpdate = true;
  }
  if (pm) { update(0, 0, Dp); pm.frustumCulled = false; pm.layers.set(LAYER); g.add(pm); }
  // 손님들은 대표 메뉴 한 묶음, 플레이어는 실제로 주문한 메뉴 한 묶음.
  // 손님이 바뀔 때만 행렬을 쓴다. 늦게 도착한 접시는 닫힌 방이나 다음 주문에 올리지 않는다.
  // Read from the cached day mesh each time to avoid accumulating tint.
  // Apply on entry and on game time changes, never in the frame loop.
  function lightShopfront(mesh, glass, source, hour = 13) {
    const { color, uv } = source.attributes, out = mesh.geometry.attributes.color;
    const night = Math.max(0, Math.min(1, Math.abs(hour-12.5)-5.25));
    glass.material.color.set(0xffffff).lerp(new THREE.Color('#25435d'), night);
    glass.material.opacity = .245-.035*night;
    if (!uv) return;
    const lights = [0, 1, hour<21 && hour>7 ? 1 : .04,
      hour>7 && hour<23.5 ? 1 : .07, hour>=20 || hour<2 ? 1 : 0];
    for (let i=0; i<uv.count; i++) {
      const group = Math.round(4*uv.getX(i));
      if (!group) continue;
      const glow = night*lights[group]*uv.getY(i);
      out.setXYZ(i, color.getX(i)*(1-.897*night)+2.52*glow,
        color.getY(i)*(1-.835*night)+1.18*glow, color.getZ(i)*(1-.71*night)+.33*glow);
    }
    out.needsUpdate = true;
  }
  let food, lightWindow, closed = false, hour = opt.hour ?? 13, slot = -1;
  function setStreetHour(value, weather) {
    if (closed || !Number.isFinite(value)) return;
    if (weather) {
      rain = Math.max(0, Math.min(1, weather.wet || 0));
      const cover = Math.max(weather.cloudO || 0, rain, weather.snow || 0);
      clear = 1 - Math.min(1,cover * 1.36);
    }
    if (slot === Math.floor(value*12)) return;
    hour = value;
    slot = Math.floor(value*12);
    if (atlas) daylight = Math.max(0,Math.min(1,6.25-Math.abs(hour-12.5)));
    lightWindow?.(hour);
  }
  if (layout) setStreetHour(hour, opt.weather);
  // Static lights and the silhouette of the counter are baked into alpha.
  // Project along the reflected eye ray in local metres. No offscreen render.
  function paneShader(shader) {
    const { uSheet, uDay, uPane } = SH.U;
    Object.assign(shader.uniforms, { uSheet, uDay, uPane });
    const v = 'varying vec3 vPane, vBeam;\n';
    shader.vertexShader = v + shader.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      vPane = position;
      vBeam = position - (cameraPosition - modelMatrix[3].xyz);
      vBeam.z = -vBeam.z;`);
    shader.fragmentShader = v + 'uniform sampler2D uSheet;\nuniform float uDay;\nuniform vec2 uPane;\n' +
      shader.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
        if (uDay >= 0.) {
          vec2 at = vPane.xy + vBeam.xy * ((vPane.z + 3.52) / max(.02,-vBeam.z));
          vec2 wall = at / vec2(9.,3.2) + vec2(.5,0.);
          float farLight = texture2D(uSheet,vec2(clamp(wall.x,.002,.998),.5+.25*clamp(wall.y,.01,.99))).a;
          vec2 border = min(wall,1.-wall);
          float counter = max(0.,farLight-.376) * smoothstep(.0,.08,min(border.x,border.y));
          float t = (uPane.y-vPane.y)/(abs(vBeam.y)<.001 ? .001 : vBeam.y);
          vec2 p = (vPane.xz + t*vBeam.xz)/vec2(9.,10.);
          vec2 lampUv = clamp(p+.5,.01,.99);
          float lamp = texture2D(uSheet,vec2(lampUv.x,.75+lampUv.y*.25)).a;
          float glow = max(0.,lamp-.376) * step(0.,t) * (1.-smoothstep(.445,.497,max(abs(p.x),abs(p.y))));
          float fade = 1.-abs(normalize(vBeam).z);
          float reflectance = (.40+.65*fade*fade) * (1.-.75*uDay);
          diffuseColor.rgb += vec3(1.,.57,.26)*reflectance*(counter+2.6*glow);
          diffuseColor.a += reflectance*(.31*glow + .13*counter);
          if (uPane.x>.005) {
            vec2 st = vPane.xy * vec2(.66,.605);
            st.x += .083*st.y;
            vec2 d = vec2(.994,.494);
            float bead = textureGrad(uSheet, .003+fract(st)*d, dFdx(st)*d, dFdy(st)*d).a-.69;
            diffuseColor.a += uPane.x * (.07 + abs(bead)*1.65);
            diffuseColor.rgb = max(vec3(0.), diffuseColor.rgb + uPane.x * (bead*vec3(2.,2.3,2.6)-.11*uDay));
          }
        }`);
  }
  // Never cast shadows from absent furniture. Commit this layer last, and
  // keep the ordinary material if the room closes or an asset is offline.
  let pending = fixtures.size, sheetImage;
  function releaseSheet() {
    if (!sheetImage) return;
    sheetImage.onload = sheetImage.onerror = null;
    sheetImage = null;
  }
  function installSheet() {
    if (!layout || typeof Image === 'undefined') return;
    const image = new Image();
    sheetImage = image;
    image.crossOrigin = 'anonymous';
    image.onerror = releaseSheet;
    image.onload = () => {
      releaseSheet();
      if (closed || image.width !== 512 || image.height !== 1024) return;
      const map = new THREE.Texture(image);
      map.flipY = false;
      map.needsUpdate = true;
      atlas = map;
      slot = -1;
      setStreetHour(hour);
    };
    image.src = globalThis.__koopLib.assetUrl('textures/interior-' + layout + '-light.webp');
  }
  for (const [id, {key, anchors, fallback}] of fixtures) {
    const path = 'zones/interior-' + id, request = modelPack(path);
    request?.then(parts => {
      const source = parts?.[key], front = id === 'shopfront';
      const complete = geo => geo?.index?.count && geo.attributes?.position?.count &&
        geo.attributes.color?.count === geo.attributes.position.count &&
        geo.attributes.normal?.count === geo.attributes.position.count;
      if (!complete(source) || (front && (source.attributes.uv?.count !== source.attributes.position.count || !complete(parts.glass)))) {
        // A decoded but incomplete pack must not poison the next visit.
        if (packs.get(path) === request) packs.delete(path);
        return;
      }
      if (closed) return;
      // Rooms own their GPU buffers. The cached source stays on the CPU.
      const geo = source.clone();
      if (fixtures.get(id).fit) {
        fixtures.get(id).fit(geo);
        geo.computeBoundingBox();
        geo.computeBoundingSphere();
      }
      const mesh = anchors ? new THREE.InstancedMesh(geo, SH.furniture, anchors.length)
        : new THREE.Mesh(geo, SH.furniture);
      if (anchors) anchors.forEach(([x,z], i) => mesh.setMatrixAt(i, M.makeTranslation(x, 0, z)));
      if (front) {
        const glass = new THREE.Mesh(parts.glass.clone(), new THREE.MeshBasicMaterial({
          vertexColors: true, toneMapped: false, transparent: true, depthWrite: false
        }));
        glass.onBeforeRender = bindRoom;
        glass.material.onBeforeCompile = paneShader;
        geo.deleteAttribute('uv'); // Lighting masks stay in the CPU cache.
        lightWindow = h => lightShopfront(mesh, glass, source, h);
        lightWindow(hour);
        glass.name = 'glass';
        glass.layers.set(LAYER);
        g.add(glass);
      }
      mesh.onBeforeRender = bindRoom;
      mesh.layers.set(LAYER); mesh.name = id;
      for (const row of fallback) retired.add(row);
      for (const repack of batches) repack();
      g.add(mesh);
      if (!--pending) installSheet();
    });
  }
  function trays(count, dish = opt.board?.[0]?.[0]) {
    const drink = /소주|맥주|콜라/.test(dish), riceOnly = dish === '공깃밥';
    const rows = kind === 'conv'
      ? [[0, .05, .09, .1, '#f4f1ea'], [0, .103, .092, .006, '#d62828'], [.13, .01, .02, .02, '#c8a165']]
      : drink ? [[0, .07, .035, .14, /맥주/.test(dish) ? '#dd9a29' : /콜라/.test(dish) ? '#632918' : '#bcd7dd'], [0, .145, .036, .01, '#f6ecd4']]
      : riceOnly ? [[0, .03, .058, .06, '#aab5bb'], [0, .065, .053, .01, '#fffaf0']]
      : kind === 'cafe'
      ? [[0, .006, .08, .012, '#f3efe8'], [0, .057, .042, .09, '#f8f6f2'], [0, .104, .037, .004, '#5a3a22']]
      : [[0, .006, .14, .012, '#8a5a3a'], [-.065, .038, .05, .052, '#f4f1ea'], [.058, .042, .065, .06, '#3a2a22'], [.058, .074, .056, .004, '#c0632f']];
    let mesh, seats = [], plated = false; const TQ = new THREE.Quaternion(), TX = new THREE.Vector3();
    function reset(geo, material, pieces) {
      mesh = new THREE.InstancedMesh(geo, material, Math.max(1, count * pieces));
      mesh.count = 0; mesh.frustumCulled = false; mesh.layers.set(LAYER); g.add(mesh);
    }
    function place(occupied) {
      seats = occupied;
      let k = 0;
      for (const { x, z, yaw } of seats) {
        const bar = kind === 'cafe' && x > W / 2 - .9, sx = Math.sin(yaw), sz = Math.cos(yaw);
        const d = rest ? .43 : kind === 'conv' ? .55 : bar ? .45 : .54;
        const y = rest ? .75 : kind === 'conv' ? 1.025 : bar ? 1.02 : .77;
        const fx = x + sx * d, fz = z + sz * d;
        if (plated) mesh.setMatrixAt(k++, M.makeRotationY(yaw).setPosition(fx, y, fz));
        else for (const [u, v, r, h, col] of rows) {
          V.set(fx + sz * u, y + v, fz - sx * u);
          mesh.setMatrixAt(k, M.compose(V, Q, S.set(r, h, r))); mesh.setColorAt(k++, C.set(col));
        }
      }
      mesh.count = k; mesh.instanceMatrix.needsUpdate = true;
      if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    }
    // A cup in somebody's hand (realistic people): the saucer stays, the cup and the coffee go along. at: room space, tilt in radians.
    function lift(seat, at, tilt = 0) {
      const i = seats.indexOf(seat); if (kind !== 'cafe' || plated || !mesh || i < 0) return;
      TQ.setFromAxisAngle(TX.set(Math.cos(seat.yaw), 0, -Math.sin(seat.yaw)), -tilt);
      for (let r = 1; r < rows.length; r++) {
        V.set(0, rows[r][1] - .057, 0).applyQuaternion(TQ).add(at);
        mesh.setMatrixAt(i * rows.length + r, M.compose(V, TQ, S.set(rows[r][2], rows[r][3], rows[r][2])));
      }
      mesh.instanceMatrix.needsUpdate = true;
    }
    function dispose() {
      if (!mesh) return;
      g.remove(mesh); mesh.dispose(); mesh.geometry.dispose(); mesh = null;
    }
    // 로드가 늦거나 오프라인이면 같은 자리에 간이 그릇을 쓴다. 입장이나 배식은 기다리지 않는다.
    reset(new THREE.CylinderGeometry(1, 1, 1, 14), mat, rows.length);
    const id = rest && !drink && !riceOnly && plateKind(dish);
    if (id) plateFor(id)?.then(geo => {
      if (!geo || !mesh || closed) return;
      dispose(); plated = true;
      reset(geo.clone(), SH.plate, 1); place(seats);
    });
    // Nominal utensil tip on each food, in seat coordinates [right, forward, up].
    // Use the simple bowls until the detailed tray actually replaces them.
    function bite(side) {
      if (drink || id==='burger' || id==='pizza' || id==='waffle') return;
      if (riceOnly) return [0,.43,.82];
      if (!plated) return [-side*.04,.43,side > 0 ? .816 : .826];
      if (id==='noodle') return [0,.43,.826];
      if (id==='roll') return [-side*.024,.385,.782];
      if (id==='sushi') return [-side*.024,.392,.789];
      if (id==='grill') return [-side*.024,.39,.777];
      if (id==='mandu') return [side > 0 ? -.08 : .036,.43,.79];
      return [-side*.04,.401,side > 0 ? .808 : .821];
    }
    return { place, lift, dispose, bite, chop: ['roll','sushi','grill','mandu'].includes(id), get plated() { return plated; } };
  }
  function serve(x, z, yaw, dish) {
    food?.dispose(); food = trays(1, dish);
    food.place([{ x, z, yaw }]);
  }
  return {
    group: g, W, D: Dp, H, update, serve, trays, kind, door: [0, Dp / 2 - 0.6], counter, seats, seatTables, spots, solid, cast, c1,
    setStreetHour: layout ? setStreetHour : undefined,
    dispose() {
      if (closed) return;
      closed = true;
      if (SH.U.room === g) { SH.U.room = null; SH.U.uSheet.value = null; SH.U.uDay.value = -1; }
      releaseSheet();
      atlas?.dispose();
      const owned = new Set();
      g.traverse(o => {
        if (o.isInstancedMesh) o.dispose();
        o.geometry?.dispose();
        if (o.material && !SH.keep.has(o.material)) owned.add(o.material);
      });
      for (const m of owned) { m.map?.dispose(); m.dispose(); }
    },
  };
}
