// Vite dev server only. Add ?lighting=1 to compare against the original sky.
import GUI from 'three/addons/libs/lil-gui.module.min.js';

const KEY = 'koreaworld.lighting.v1';
const controls = [
  ['sun', '직사광 배율', 0, 2],
  ['warmth', '햇빛 온기', -1, 1, 0],
  ['sky', '하늘광 배율', 0, 3],
  ['reflection', '환경 반사 배율', 0, 3],
  ['exposure', '노출 배율', .25, 2],
  ['shadow', '그림자 농도 배율', 0, 1.5],
  ['radius', '그림자 반경 배율', .25, 3],
  ['distance', '안개 거리 배율', .25, 2],
];

export function lightingPanel(lock, radius, refresh) {
  const gui = new GUI({ title: '조명 실험실', width: 268 });
  const root = gui.domElement;
  root.id = 'lighting-panel';
  Object.assign(root.style, {
    top: 'max(86px, 12vh)', right: '12px', maxWidth: 'calc(100vw - 24px)',
    maxHeight: 'calc(85dvh - 88px)', overflowY: 'auto', zIndex: 12000,
    borderRadius: '10px', boxShadow: '0 6px 30px #0005',
  });
  for (const [token, value] of Object.entries({
    'background-color': '#101a27f5', 'widget-color': '#26374c', 'number-color': '#88defc',
    'title-background-color': '#15273b', 'widget-height': '25px', 'font-size': '12px',
  })) root.style.setProperty('--' + token, value);
  for (const event of ['keydown', 'wheel', 'pointerdown']) root.addEventListener(event, e => e.stopPropagation());
  const state = { before: false, time: lock.pinnedTod };
  const values = Object.fromEntries(controls.map(([key, , , , initial = 1]) => [key, initial]));
  const status = document.createElement('div');
  status.setAttribute('role', 'status');
  status.style.cssText = 'padding:4px 10px;color:#a9d9ed';
  const note = text => { status.textContent = text; };
  const time = gui.add(state, 'time', { '게임 시각': '', '아침': 'morning', '정오': 'noon', '노을': 'sunset', '밤': 'night' })
    .name('하늘 시각').onChange(id => {
      lock.pinTod(id);
      state.time = lock.pinnedTod;
      time.updateDisplay();
      note(id === state.time ? '' : '혼자 하기에서 시각 고정 가능');
    });
  const compare = gui.add(state, 'before').name('수정 전 조명').onChange(() => sync(true));
  const sliders = controls.map(([key, name, min, max]) =>
    gui.add(values, key, min, max, .01).name(name).onChange(() => { note(''); refresh(false); }));
  function sync(rebake) {
    compare.updateDisplay();
    for (const slider of sliders) slider.disable(state.before).updateDisplay();
    note('');
    refresh(rebake);
  }
  function restore(snapshot) {
    const rebake = state.before;
    state.before = false;
    for (const [key, , min, max, initial = 1] of controls) {
      const v = snapshot?.[key];
      values[key] = Number.isFinite(v) ? Math.max(min, Math.min(max, v)) : initial;
    }
    sync(rebake);
  }
  const actions = {
    reset() { restore(); },
    save() {
      try { localStorage.setItem(KEY, JSON.stringify(values)); note('이 기기에 저장했습니다'); }
      catch { note('저장할 수 없습니다'); }
    },
    load() {
      try {
        const data = JSON.parse(localStorage.getItem(KEY));
        if (!data) return note('저장된 조명 없음');
        restore(data);
        note('조명을 불러왔습니다');
      } catch { note('불러올 수 없습니다'); }
    },
  };
  gui.add(actions, 'reset').name('조명 기본값 복원');
  gui.add(actions, 'save').name('현재 조명 저장');
  gui.add(actions, 'load').name('저장한 조명 불러오기');
  gui.$children.append(status);

  return {
    get before() { return state.before; },
    get distance() { return state.before ? 1 : values.distance; },
    apply(sun, hemi, scene, renderer, sunColor) {
      sun.color.setHex(sunColor);
      sun.shadow.radius = radius;
      if (state.before) return;
      // A relative warm/cool tint, not a calibrated Kelvin scale.
      sun.color.r *= 1 + values.warmth * .25;
      sun.color.b *= 1 - values.warmth * .4;
      sun.intensity *= values.sun;
      hemi.intensity *= values.sky;
      scene.environmentIntensity *= values.reflection;
      renderer.toneMappingExposure *= values.exposure;
      sun.shadow.intensity = Math.min(1, sun.shadow.intensity * values.shadow);
      sun.shadow.radius *= values.radius;
    },
    dispose() { gui.destroy(); },
  };
}
