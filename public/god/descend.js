// 강림 연출 (docs/STORY.md): 신이 시민에게 깃드는 순간. 하늘에서 빛기둥이 내리꽂히고, 빛 덩어리가 내려와 그 사람에게 스며들고,
// 땅에 빛의 고리가 퍼진다. 카메라는 높은 하늘에서 그 사람 어깨 뒤로 내려오고, 소리는 Web Audio로 그때그때 만든다(파일 없음).
// 번들 밖 모듈, 깃드는 순간에만 불러온다. 약 3초 동안만 rAF가 돌고, 끝나면 메시와 텍스처를 모두 dispose 한다.
// 아무 키나 누르기로 바로 건너뛴다. 움직임 줄이기 설정이면 카메라는 그대로 두고 빛만 짧게.
const D = document, esc = s => String(s ?? '').replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const CSS = `#god-dn{position:fixed;inset:0;z-index:44;pointer-events:none;display:grid;place-items:center;
background:radial-gradient(circle at 50% 58%,#fff7d6cc 0,#fde68a55 18%,#0000 55%);opacity:0;transition:opacity .5s}
#god-dn.on{opacity:1}#god-dn.fl{background:radial-gradient(circle at 50% 58%,#fffef5 0,#fff7d6ee 30%,#fde68a66 70%);transition:opacity .9s}
#god-dn div{margin-top:-18vh;text-align:center;color:#fff;text-shadow:0 2px 18px #b4530988,0 0 2px #0006;font:600 13px/1.5 system-ui,-apple-system,'Apple SD Gothic Neo','Malgun Gothic',sans-serif;letter-spacing:.3em;opacity:0;transform:translateY(8px);transition:opacity .7s .2s,transform .9s .2s}
#god-dn.on div{opacity:1;transform:none}#god-dn b{display:block;margin-top:6px;font:500 clamp(20px,3.2vw,30px)/1.3 'Nanum Myeongjo','Noto Serif KR',serif;letter-spacing:.08em}
body.photo-mode #god-dn{display:none}`;

function sound() {
  const rec = globalThis.__koopSfx?.cue?.('descend', .6, undefined, undefined, { own: true }); // 녹음(public/sfx), 없으면 아래 합성음
  if (rec) return { stop() { try { rec.stop?.(); } catch {} } };
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC) return null;
  // 오디오 문맥은 게임 전체가 하나를 함께 쓴다 (부를 때마다 새로 만들면 만들 때 멈추고 브라우저 문맥 수 한도에 걸린다)
  let a; try { a = globalThis.__koopAC ||= new AC(); if (a.state !== 'running') a.resume?.().catch?.(() => {}); } catch { return null; }
  const t0 = a.currentTime, out = a.createGain(); out.gain.value = .55; out.connect(a.destination);
  // 1) 내려오는 동안 차오르는 맑은 화음
  for (const [i, f] of [523.25, 659.25, 783.99, 987.77, 1318.5].entries()) {
    const o = a.createOscillator(), g = a.createGain(), v = a.createOscillator(), vg = a.createGain();
    o.type = 'sine'; o.frequency.value = f; v.frequency.value = 4 + i * .7; vg.gain.value = f * .004; v.connect(vg).connect(o.frequency);
    g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.05 / (1 + i * .4), t0 + 1.4); g.gain.exponentialRampToValueAtTime(.0008, t0 + 3.2);
    o.connect(g).connect(out); o.start(t0 + i * .08); v.start(t0); o.stop(t0 + 3.3); v.stop(t0 + 3.3);
  }
  // 2) 스며드는 순간 낮은 울림과 바람
  const ti = t0 + 1.55, b = a.createOscillator(), bg = a.createGain();
  b.frequency.setValueAtTime(110, ti); b.frequency.exponentialRampToValueAtTime(38, ti + 1.2);
  bg.gain.setValueAtTime(0, t0); bg.gain.setValueAtTime(.0001, ti); bg.gain.exponentialRampToValueAtTime(.35, ti + .03); bg.gain.exponentialRampToValueAtTime(.0008, ti + 1.4);
  b.connect(bg).connect(out); b.start(ti); b.stop(ti + 1.5);
  const n = a.createBufferSource(), buf = a.createBuffer(1, a.sampleRate | 0, a.sampleRate), d = buf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length) ** 2;
  const lp = a.createBiquadFilter(), ng = a.createGain(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(2400, ti); lp.frequency.exponentialRampToValueAtTime(300, ti + .9); ng.gain.value = .12;
  n.buffer = buf; n.connect(lp).connect(ng).connect(out); n.start(ti);
  // 3) 남는 종소리 한 번
  for (const f of [1046.5, 1568]) { const o = a.createOscillator(), g = a.createGain(); o.frequency.value = f; g.gain.setValueAtTime(.0001, ti + .25); g.gain.exponentialRampToValueAtTime(.06, ti + .27); g.gain.exponentialRampToValueAtTime(.0005, ti + 2.4); o.connect(g).connect(out); o.start(ti + .25); o.stop(ti + 2.5); }
  const stop = () => { try { out.disconnect(); } catch {} };
  setTimeout(stop, 4500);
  return { stop };
}

function glowTex(THREE) {
  const c = D.createElement('canvas'); c.width = c.height = 64; const x = c.getContext('2d'), g = x.createRadialGradient(32, 32, 0, 32, 32, 32);
  g.addColorStop(0, '#ffffff'); g.addColorStop(.25, '#fff4c2'); g.addColorStop(.6, '#fcd34d55'); g.addColorStop(1, '#fcd34d00'); x.fillStyle = g; x.fillRect(0, 0, 64, 64);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}

/** 깃드는 순간 연출. G: __game, name: 깃드는 사람 이름. 끝나면 resolve (약 3초, 건너뛰면 바로) */
export function play(G, name, active = () => true) {
  return new Promise(done => {
    const THREE = G?.THREE, scene = G?.scene, st = G?.st;
    if (!THREE || !scene || !st?.pos || D.hidden) return done();
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches, P = st.pos, base = P.y - 1;
    if (!D.getElementById('god-dn-css')) { const s = D.createElement('style'); s.id = 'god-dn-css'; s.textContent = CSS; D.head.appendChild(s); }
    const ov = D.createElement('div'); ov.id = 'god-dn'; ov.innerHTML = name ? `<div><span>당신이 깃듭니다</span><b data-pn>${esc(name)}</b></div>` : '';
    D.body.appendChild(ov);

    // 빛기둥: 위로 갈수록 넓고 옅어지는 원통, 세로로 흐르는 결
    const H = 520, pillarM = new THREE.ShaderMaterial({
      transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, fog: false,
      uniforms: { uT: { value: 0 }, uA: { value: 0 } },
      vertexShader: 'varying vec2 vU;void main(){vU=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}',
      fragmentShader: 'uniform float uT,uA;varying vec2 vU;void main(){float e=pow(1.-abs(vU.x*2.-1.),2.);float s=.65+.35*sin(vU.y*90.-uT*14.+vU.x*25.);float a=2.*uA*(1.-vU.y*.85)*(.35+.65*e)*s;gl_FragColor=vec4(vec3(1.,.93,.7)*a,a);}',
    });
    const pillarG = new THREE.CylinderGeometry(9, 1.6, H, 24, 1, true); pillarG.translate(0, H / 2, 0);
    const pillar = new THREE.Mesh(pillarG, pillarM); pillar.position.set(P.x, base, P.z); pillar.renderOrder = 999; pillar.frustumCulled = false;
    const tex = glowTex(THREE), orbM = new THREE.SpriteMaterial({ map: tex, blending: THREE.AdditiveBlending, depthWrite: false, transparent: true, fog: false });
    const orb = new THREE.Sprite(orbM); orb.renderOrder = 1000; orb.raycast = () => {};
    const ringG = new THREE.CylinderGeometry(1, 1, .7, 64, 1, true); // 게임 THREE 묶음에 RingGeometry가 없어 낮은 빛의 띠로 퍼진다
    const ringM = new THREE.MeshBasicMaterial({ color: 0xffe9a8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false, fog: false, side: THREE.DoubleSide });
    const ring = new THREE.Mesh(ringG, ringM); ring.position.set(P.x, base + 1.35, P.z); ring.renderOrder = 1000;
    scene.add(pillar, orb, ring);
    const loading = D.getElementById('loading');

    const cam0 = { d: st.camDist, p: st.camPitch }, T = still ? 1.6 : 3, HIT = still ? .5 : 1.55;
    const ease = x => x < .5 ? 4 * x * x * x : 1 - (-2 * x + 2) ** 3 / 2;
    let t = 0, last, snd, hit = false, end = false;
    const pause = () => { last = undefined; };
    const finish = () => {
      if (end) return; end = true; removeEventListener('keydown', skip, true); removeEventListener('pointerdown', skip, true);
      D.removeEventListener?.('visibilitychange', pause);
      scene.remove(pillar, orb, ring); pillarG.dispose(); pillarM.dispose(); orbM.dispose(); tex.dispose(); ringG.dispose(); ringM.dispose();
      st.camDist = cam0.d; st.camPitch = cam0.p;
      ov.classList.remove('on'); setTimeout(() => ov.remove(), 900);
      if (t < T) snd?.stop();
      done();
    };
    const skip = () => { if (t > .3) finish(); };
    addEventListener('keydown', skip, true); addEventListener('pointerdown', skip, true);
    const step = now => {
      if (end) return;
      if (!active()) return finish();
      if (D.hidden) { pause(); return requestAnimationFrame(step); }
      // 실제 재생 시간에 맞춘다. 효과음은 실시간이므로 느린 GPU에서
      // 0.2초씩만 더하면 3초짜리 연출이 끝난 뒤에도 카메라가 남는다.
      t += (now - (last ?? now)) / 1000; last = now;
      if (t >= T) return finish();
      const px = st.pos.x, pz = st.pos.z, by = st.pos.y - 1;
      pillar.position.set(px, by, pz); ring.position.set(px, by + 1.35, pz);
      pillarM.uniforms.uT.value = t;
      pillarM.uniforms.uA.value = t < HIT ? Math.min(1, t / .5) : Math.max(0, 1 - (t - HIT) / .9);
      // 빛 덩어리: 하늘에서 그 사람 가슴 높이로 내려온다
      const k = Math.min(1, t / HIT), oy = by + 1.3 + (1 - ease(k)) * (still ? 40 : 260);
      orb.position.set(px, oy, pz); const os = t < HIT ? 5 + 9 * (1 - k) : 5 + 30 * (t - HIT); orb.scale.set(os, os, 1);
      orbM.opacity = t < HIT ? 1 : Math.max(0, 1 - (t - HIT) * 2.2);
      if (!hit && t >= HIT) { hit = true; ov.classList.add('fl'); setTimeout(() => ov.classList.remove('on'), 120); }
      if (hit) { const r = (t - HIT), s = 1 + r * 26; ring.scale.set(s, 1, s); ringM.opacity = Math.max(0, .9 - r * .75); }
      // 카메라: 높은 하늘에서 내려다보다가 어깨 뒤로 내려온다
      if (!still) { const c = ease(Math.min(1, t / T)); st.camDist = 150 + (cam0.d - 150) * c; st.camPitch = 1.05 + (cam0.p - 1.05) * c; }
      requestAnimationFrame(step);
    };
    // 첫 화면에서 카메라와 재질은 예열하되, 로딩창이 걷힌 뒤에만
    // 강림 시간과 효과음을 시작한다. 느린 GPU에서도 첫 장면을 건너뛰지 않는다.
    if (!still) { st.camDist = 150; st.camPitch = 1.05; }
    orb.position.set(P.x, base + 1.3 + (still ? 40 : 260), P.z);
    const begin = now => {
      if (!active()) return finish();
      if (D.hidden || loading?.isConnected && loading.style.display !== 'none' || D.getElementById('room-transition')) return requestAnimationFrame(begin);
      D.addEventListener?.('visibilitychange', pause);
      last = now; ov.classList.add('on'); snd = sound(); step(now);
    };
    requestAnimationFrame(begin);
  });
}
