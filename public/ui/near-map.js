// 실내에서 미니맵을 누르면 같은 그림을 크게 보여 준다. 큰 여행 지도는 누른 곳으로 순간이동하므로 방 안에서는 열지 않는다.
// 평면도 모듈(globalThis.__indoorMap)이 있으면 그것을, 없거나 그릴 것이 없으면 미니맵의 동네 그림을 옮겨 그린다.
export const INDOOR = '.hm-in,.ci-inside,.metro-inside';
const CSS = `#near-map{box-sizing:border-box;margin:auto;padding:0 14px 14px;border:1px solid #d1e6ff42;border-radius:18px;background:#0b1a2bf5;color:#f6f9fd;box-shadow:0 18px 60px #000a;font:700 16px/1.35 "Pretendard Variable",system-ui,sans-serif;max-width:none;max-height:none;overflow:hidden}
#near-map::backdrop{background:#07142499}
#near-map .nm-head{width:0;min-width:100%;display:flex;align-items:center;gap:8px;min-height:52px}
#near-map .nm-head strong{flex:1;min-width:0;line-height:1.25;padding-block:6px;overflow-wrap:anywhere;text-wrap:balance}
#near-map .nm-x{width:44px;height:44px;margin-right:-8px;border:0;border-radius:10px;background:transparent;color:inherit;font:400 26px/1 system-ui;cursor:pointer}
#near-map .nm-x:hover{background:#ffffff20}#near-map .nm-x:active{filter:brightness(.8)}
#near-map .nm-x:focus-visible{outline:2px solid #8fdafa;outline-offset:-2px}
#near-map canvas{display:block;width:min(640px,calc(100vw - 54px),calc(100dvh - 100px));aspect-ratio:1;border-radius:12px}`;

let dialog, canvas, title, timer, state;

function draw() {
  if (!document.body.matches(INDOOR)) return dialog.close();
  title.textContent = document.getElementById('where')?.textContent.trim() || '';
  const size = Math.round(canvas.clientWidth * Math.min(devicePixelRatio || 1, 2));
  if (!size) return;
  if (canvas.width !== size) canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  if (globalThis.__indoorMap?.(ctx, size, state)) return;
  ctx.setTransform(1, 0, 0, 1, 0, 0);
  const mini = document.getElementById('minic');
  if (mini?.width) ctx.drawImage(mini, 0, 0, size, size);
}

function build() {
  const style = document.createElement('style');
  style.textContent = CSS;
  document.head.append(style);
  dialog = document.createElement('dialog');
  dialog.id = 'near-map';
  dialog.setAttribute('aria-labelledby', 'nm-title');
  dialog.innerHTML = '<div class="nm-head"><strong id="nm-title"></strong><button type="button" class="nm-x">×</button></div><canvas></canvas>';
  document.body.append(dialog);
  canvas = dialog.querySelector('canvas');
  title = dialog.querySelector('strong');
  const x = dialog.querySelector('.nm-x');
  x.setAttribute('aria-label', globalThis.__i18n?.tr?.('지도 닫기') ?? '지도 닫기');
  x.onclick = () => dialog.close();
  // 바깥(배경)을 눌러도 닫힌다
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  // 지도를 보는 동안 게임 키(걷기, 상호작용)가 함께 눌리지 않게 한다
  dialog.onkeydown = e => {
    e.stopPropagation();
    if (e.code === 'Escape') { e.preventDefault(); dialog.close(); }
  };
  dialog.onclose = () => {
    clearInterval(timer);
    document.getElementById('mini')?.setAttribute('aria-expanded', 'false');
  };
  // Esc가 메뉴를 함께 열지 않게 한다
  globalThis.__game?.ensureUi?.().then(ui => ui.addBusy(() => dialog.open), () => {});
}

export function openNearMap(st) {
  if (!dialog) build();
  if (dialog.open) return;
  state = st;
  document.exitPointerLock?.();
  dialog.showModal();
  document.getElementById('mini')?.setAttribute('aria-expanded', 'true');
  draw();
  timer = setInterval(draw, 100);
}
