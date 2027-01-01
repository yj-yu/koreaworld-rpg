// The project page can be served as static files. Keep the renderer, catalogue
// and model bytes out of ordinary page visits, including atlas searches.
const $ = s => document.querySelector(s);
const en = document.documentElement.lang === 'en';
const t = (ko, english) => en ? english : ko;
const icon = id => '<svg class="ic" aria-hidden="true"><use href="#ic-' + id + '"/></svg>';
const cube = '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="m12 2 9 5v10l-9 5-9-5V7zM3 7l9 5 9-5m-9 5v10"/></svg>';
const northern = {
  ryugyong: ['평양 류경호텔', 'Ryugyong Hotel, Pyongyang'],
  namdae: ['개성 남대문', 'Namdaemun, Kaesong'],
  puyong: ['해주 부용당', 'Puyong Pavilion, Haeju'],
};
const room = document.createElement('dialog');
room.id = 'model-room';
room.setAttribute('aria-labelledby', 'model-title');

function button(action, label, face) {
  return '<button type="button" data-model-action="' + action + '" aria-label="' + label + '" title="' + label + '">' + face + '</button>';
}
const day = t('낮','Day'), night = t('밤','Night');
const rotate = t('드래그하거나 방향키로 회전하세요.', 'Drag or use the arrow keys to rotate.');
const notice = t('게임 모델입니다. 일부 높이와 외관은 추정입니다.', 'Game model. Some heights and facades are estimates.');
room.innerHTML = [
  '<div class="model-head"><div><small>' + cube + ' KO-OP / 3D</small>',
  '<h3><button type="button" data-model-action="choose" aria-controls="model-finder" aria-expanded="false" title="' +
    t('다른 모델 찾기','Find another model') + '"><span id="model-title"></span>' + '<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="m9 6 6 6-6 6"/></svg>' + '</button></h3></div>',
  '<div class="model-light">',
  button('locate',t('지도에서 보기','Show on map'), icon('pin') + t('지도','Map')),
  button('day', day, '<svg aria-hidden="true" class="ic" viewBox="0 0 24 24"><circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.5 1.5m11 11L19 19M5 19l1.5-1.5m11-11L19 5"/></svg>' + day),
  button('night', night, '<svg aria-hidden="true" class="ic" viewBox="0 0 24 24"><path d="M21 14A9.5 9.5 0 0 1 10 3 9.3 9.3 0 1 0 21 14Z"/></svg>' + night), '</div>',
  button('close', t('닫기','Close'),icon('close')), '</div>',
  '<div id="model-finder" hidden><label>' + icon('search') + '<input id="model-search" type="search" autocomplete="off" aria-label="' +
    t('모델 검색','Search models') + '" placeholder="' + t('한글 또는 영어로 찾기','Search in Korean or English') + '"></label>',
  '<span id="model-count" role="status"></span><div id="model-choices"></div></div>',
  '<div class="model-stage"><div class="model-status"><p role="status"></p>',
  button('retry',t('다시 시도','Retry'),t('다시 시도','Retry')), '</div></div>',
  '<div class="model-foot"><div class="model-controls">',
  button('left', t('왼쪽으로 회전','Rotate left'), icon('back')),
  button('right', t('오른쪽으로 회전','Rotate right'), icon('right')),
  button('out', t('축소','Zoom out'),'−'),
  button('in', t('확대','Zoom in'),'+'),
  button('reset', t('전체 보기','Fit model'),'<svg class="ic" aria-hidden="true" viewBox="0 0 24 24"><path d="M4 11a8 8 0 1 1 2 6M4 4v7h7"/></svg>'),
  button('share', t('모델 링크 복사','Copy model link'),icon('copy')),
  '</div><p class="model-help" aria-live="polite"></p><p class="model-source">' + notice + '</p></div>',
].join('');
document.body.append(room);
const title = $('#model-title'), frame = $('#model-room .model-stage');
const panel = $('#model-room .model-status'), info = $('#model-room .model-help');
const control = name => room.querySelector('[data-model-action="' + name + '"]');
const labels = (name, entry) => entry?.[en ? 1 : 0] || name;
let request, stage, site, catalogue, opener, flash, selection;
let dark = false, locateAfterClose = '';

function setLight(value) {
  dark = value;
  room.classList.toggle('night', dark);
  control('day').setAttribute('aria-pressed', String(!dark));
  control('night').setAttribute('aria-pressed', String(dark));
  stage?.light(dark);
}
function stop() {
  clearTimeout(flash);
  request?.abort();
  stage?.dispose();
  stage = request = null;
}
async function openModel(choice, source, atNight = false) {
  stop();
  hideChoices(false);
  opener = source;
  selection = choice;
  const abort = request = new AbortController();
  const {signal} = abort;
  site = choice.id;
  title.textContent = choice.name || labels(t('3D 모델','3D model'), Object.hasOwn(northern, site) && northern[site]);
  control('locate').disabled = true;
  room.setAttribute('aria-busy', 'true');
  panel.hidden = false;
  panel.querySelector('p').textContent = t('모델을 불러오는 중입니다.', 'Loading the model.');
  control('retry').hidden = true;
  info.textContent = rotate;
  room.querySelectorAll('.model-controls button').forEach(b => b.disabled = true);
  setLight(atNight);
  if (!room.open) room.showModal();
  control('close').focus({preventScroll:true});
  try {
    await readCatalogue(signal);
    if (signal.aborted) return;
    if (!site) site = Object.keys(catalogue).find(id => {
      const [ko,english] = catalogue[id];
      return choice.name === ko || choice.name === english;
    });
    if (!Object.hasOwn(catalogue, site)) throw Error('unknown model');
    const entry = catalogue[site];
    control('locate').disabled = false;
    title.textContent = labels('',northern[site] || entry);
    const { createStage } = await import('./model-stage.js');
    if (signal.aborted) return;
    const view = await createStage(frame, site, entry, signal, () => fail(true));
    if (signal.aborted) { view?.dispose(); return; }
    stage = view;
    view.restore(choice.pose);
    view.light(dark);
    panel.hidden = true;
    room.setAttribute('aria-busy','false');
    room.querySelectorAll('.model-controls button').forEach(b => b.disabled = false);
  } catch (err) {
    if (signal.aborted) return;
    if (err.message === 'unknown model') {
      room.setAttribute('aria-busy','false');
      panel.querySelector('p').textContent = t('이 이름은 현재 도감에 없습니다. 다른 모델을 선택하세요.', 'This name is not in the current atlas. Choose another model.');
      choose();
    } else fail(err.message === 'WebGL');
  }
  function fail(graphics) {
    if (signal.aborted) return;
    stop();
    room.setAttribute('aria-busy','false');
    room.querySelectorAll('.model-controls button').forEach(b => b.disabled = true);
    panel.hidden = control('retry').hidden = false;
    panel.querySelector('p').textContent = graphics
      ? t('3D 화면을 열 수 없습니다. 브라우저의 그래픽 가속 설정을 확인하세요.', 'The 3D view could not start. Check graphics acceleration in your browser.')
      : t('모델을 불러오지 못했습니다. 도감의 그림은 계속 볼 수 있습니다.', 'Model unavailable. The atlas image is still available.');
  }
}
function closeModel() {
  stop();
  if (!locateAfterClose) opener?.focus({preventScroll:true});
  const url = new URL(location.href);
  if (url.searchParams.has('model')) {
    url.searchParams.delete('model');
    url.searchParams.delete('studio');
    url.searchParams.delete('look');
    history.replaceState(history.state, '', url);
  }
  if (locateAfterClose) {
    // Finish closing the dialog before moving focus or scrolling the document.
    const name = locateAfterClose;
    locateAfterClose = '';
    const jump = new CustomEvent('koop:locate-model', {cancelable:true, detail:name});
    if ($('#kr')?.dispatchEvent(jump) !== false) {
      // The static map can also be reached by a direct link if its script is still loading.
      const target = new URL(location.pathname, location.href);
      target.searchParams.set('lang', en ? 'en' : 'ko');
      target.searchParams.set('mark', name);
      target.hash = 'peninsula';
      location.assign(target.href);
    }
  }
}
async function share() {
  const active = request;
  const url = new URL(location.pathname, location.href);
  url.searchParams.set('lang', en ? 'en' : 'ko');
  url.searchParams.set('model', site);
  url.searchParams.set('look', stage.pose());
  if (dark) url.searchParams.set('studio', 'night');
  url.hash = catalogue[site][2]?.pack ? 'north' : 'landmarks';
  try {
    await navigator.clipboard.writeText(url.href);
    if (request !== active) return;
    info.textContent = t('모델 링크를 복사했습니다.', 'Model link copied.');
    clearTimeout(flash);
    flash = setTimeout(() => info.textContent = rotate, 2200);
  } catch {
    if (request === active) window.prompt(t('모델 링크','Model link'), url.href);
  }
}
room.addEventListener('close', closeModel);
room.addEventListener('click', e => {
  const action = e.target.closest('[data-model-action]')?.dataset.modelAction;
  if (action === 'choose') choose();
  else if (action === 'close') room.close();
  else if (action === 'day' || action === 'night') setLight(action === 'night');
  else if (action === 'retry') openModel(selection, opener, dark);
  else if (action === 'share') share();
  else if (action === 'locate' && catalogue?.[site]) {
    locateAfterClose = labels('', catalogue[site]);
    room.close();
  }
  else if (action) stage?.move(action);
  else if (e.target === room) {
    const r = room.getBoundingClientRect();
    if (e.clientX < r.left || e.clientX > r.right || e.clientY < r.top || e.clientY > r.bottom) room.close();
  }
});
room.addEventListener('keydown', e => {
  if (!finder.hidden || e.defaultPrevented || e.isComposing) return;
  const actions = {ArrowLeft:'left', ArrowRight:'right', ArrowUp:'up', ArrowDown:'down', '+':'in', '=':'in', '-':'out', '0':'reset'};
  if (stage && !e.ctrlKey && !e.metaKey && !e.altKey && Object.hasOwn(actions,e.key)) {
    e.preventDefault();
    e.stopPropagation();
    stage.move(actions[e.key]);
  }
});


const finder = $('#model-finder'), search = $('#model-search'), results = $('#model-choices');
const heading = control('choose');
const recommended = ['gwanghwamun','namsan-tower','ddp','gangnam-monaco','63-building','lotte-tower','dokripmun','ryugyong','namdae','puyong'];
const normalize = value => value.toLowerCase().normalize('NFKC').replace(/[\s,()'-]+/g,'');
let words;
async function readCatalogue(signal) {
  if (catalogue) return;
  const version = new URL($('script[src*="atlas.js"]').src).search;
  const response = await fetch('models.json' + version, {signal});
  if (!response.ok) throw Error('catalogue');
  const entries = await response.json();
  signal?.throwIfAborted();
  catalogue = entries;
}
function showChoices() {
  const query = normalize(search.value);
  const name = id => labels('',northern[id] || catalogue[id]);
  const matches = query ? [] : recommended;
  if (query) {
    const partial = [];
    for (const [id,ko,en] of words) {
      if (ko === query || en === query) matches.push(id);
      else if (ko.includes(query) || en.includes(query)) partial.push(id);
    }
    matches.push(...partial);
  }
  const buttons = matches.slice(0,32).map(id => {
    const item = document.createElement('button');
    item.type = 'button';
    item.textContent = name(id);
    if (id === site) item.setAttribute('aria-current','true');
    item.onclick = () => openModel({id, name:item.textContent},opener,dark);
    return item;
  });
  results.replaceChildren(...buttons);
  const count = $('#model-count');
  count.textContent = !query ? t('추천 장소','Featured sites') : !matches.length ? t('일치하는 장소가 없습니다.', 'No matching sites.')
    : matches.length > buttons.length ? t('앞 32곳입니다. 검색어를 더 입력하세요.','First 32 sites. Type more to narrow the list.')
    : t('검색 결과','Results') + ' ' + buttons.length;
  results.scrollTop = 0;
}
function hideChoices(focus) {
  finder.hidden = true;
  heading.setAttribute('aria-expanded','false');
  if (focus) heading.focus();
}
async function choose() {
  if (!finder.hidden) return hideChoices(true);
  heading.setAttribute('aria-expanded','true');
  finder.hidden = false;
  search.value = '';
  search.focus({preventScroll:true});
  results.replaceChildren();
  const count = $('#model-count');
  count.textContent = t('목록을 불러오는 중입니다.', 'Loading places.');
  const active = request;
  try {
    await readCatalogue(request?.signal);
    if (finder.hidden || request !== active) return;
    words ||= Object.entries({...catalogue,...northern}).map(([id,[ko,english]]) => [id,normalize(ko),normalize(english)]);
    showChoices();
  } catch {
    if (request === active) count.textContent = t('목록을 불러오지 못했습니다. 다시 열어 주세요.', 'Could not load the list. Reopen it to retry.');
  }
}
search.oninput = () => { if (words) showChoices(); };
finder.addEventListener('keydown', event => {
  if (event.isComposing) return;
  if (event.key === 'Escape') { event.preventDefault(); hideChoices(true); return; }
  if (event.key === 'Enter' && event.target === search) { event.preventDefault(); results.firstElementChild?.click(); return; }
  if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
  event.preventDefault();
  const next = event.key === 'ArrowDown';
  const target = event.target === search ? (next ? results.firstElementChild : results.lastElementChild)
    : next ? event.target.nextElementSibling : event.target.previousElementSibling;
  (target || search).focus();
});
room.addEventListener('pointerdown', event => {
  if (!finder.hidden && !finder.contains(event.target) && !heading.contains(event.target)) hideChoices(false);
});
room.addEventListener('focusin', event => {
  if (!finder.hidden && !finder.contains(event.target) && !heading.contains(event.target)) hideChoices(false);
});

function addLaunch(parent, choose) {
  const btn = document.createElement('button');
  btn.type = 'button';
  btn.className = 'model-launch';
  btn.setAttribute('aria-haspopup','dialog');
  btn.innerHTML = cube + '<span></span>';
  btn.onclick = () => openModel(choose(),btn);
  parent.append(btn);
  return btn;
}
// The peninsula figure is optional on static editions. Look up the
// current label only on activation. Panning must never request geometry.
const mapLink = $('#kr-go');
if (mapLink && $('#kr-name')) {
  const actions = document.createElement('div');
  actions.className = 'model-actions';
  mapLink.closest('.kr-pick').append(actions);
  actions.append(mapLink);
  const model = addLaunch(actions, () => ({name:$('#kr-name').textContent.trim()}));
  model.title = t('3D로 보기', 'View in 3D');
  model.querySelector('span').textContent = model.title;
  model.id = 'kr-view-model';
  model.setAttribute('aria-labelledby','kr-name kr-view-model');
}
const northButtons = new Map();
for (const figure of document.querySelectorAll('.north-scenes figure')) {
  const id = ({'ryugyong.webp':'ryugyong','namdaemun.webp':'namdae','puyong.webp':'puyong'})[figure.querySelector('img').getAttribute('src').split('/').pop()];
  if (!id) continue;
  const button = addLaunch(figure.querySelector('figcaption'), () => ({id}));
  button.querySelector('span').textContent = t('3D로 보기', 'View in 3D');
  button.setAttribute('aria-label', labels('',northern[id]) + ', ' + button.textContent);
  northButtons.set(id, button);
}

const caption = $('.atlas .figure-credit');
const credit = document.createElement('span');
credit.append(...caption.childNodes);
caption.append(credit);
const current = $('#site-title');
const atlasButton = addLaunch(caption, () => {
  const hit = $('#north-hit:not([hidden])');
  const id = hit && Object.keys(northern).find(key => hit.href === northButtons.get(key)?.parentElement.querySelector('a[lang="' + document.documentElement.lang + '"]')?.href);
  return id ? {id} : current.textContent ? {name:current.textContent} : {id:'gwanghwamun'};
});
function describe() {
  const empty = !current.textContent && !$('#north-hit:not([hidden])');
  atlasButton.querySelector('span').textContent = empty ? t('광화문 3D','Gwanghwamun 3D') : t('3D로 보기','View in 3D');
  atlasButton.setAttribute('aria-label', [current.textContent, atlasButton.textContent].filter(Boolean).join(', '));
}
const observer = new MutationObserver(describe);
observer.observe(current,{childList:true,characterData:true,subtree:true});
if ($('#north-hit')) observer.observe($('#north-hit'),{attributes:true,attributeFilter:['hidden','href']});
describe();

// Lock a chosen tile before the pointer crosses neighbouring sites on the
// way to the button. A drag still previews the sheet without locking it.
const atlas = $('landmark-atlas');
function pin() {
  const sheet = atlas.shadowRoot?.querySelector('#sheet');
  const index = Number(sheet?.getAttribute('aria-valuenow')) - 1;
  if (!atlas.sites?.[index]) return;
  const field = $('#find');
  field.value = atlas.sites[index];
  field.dispatchEvent(new Event('input',{bubbles:true}));
  atlas.selectSite(index, $('#tile'));
}
// The host also sees events from the full image link beside the sheet.
const fromSheet = e => e.composedPath().includes(atlas.shadowRoot?.querySelector('#sheet'));
// Over a spare cell the slider retains its last value for keyboard navigation.
// The sheet updates the mark before its pointer events reach this listener.
const onTile = e => fromSheet(e) && atlas.shadowRoot.querySelector('#mark')?.hidden === false;
let down;
atlas.addEventListener('pointerdown', e => {
  if (e.isPrimary && e.button === 0) down = onTile(e) ? [e.clientX,e.clientY] : null;
});
const moved = e => Math.hypot(e.clientX-down[0],e.clientY-down[1])>7;
atlas.addEventListener('pointermove', e => {
  if (down && moved(e)) down = null;
});
atlas.addEventListener('pointercancel', () => down = null);
atlas.addEventListener('pointerup', e => {
  if (down && e.isPrimary && e.button === 0 && !moved(e) && onTile(e)) pin();
  down = null;
});
atlas.addEventListener('keydown', e => {
  if (fromSheet(e) && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); pin(); }
});

const query = new URLSearchParams(location.search);
const id = query.get('model');
if (id && /^[\w-]{1,100}$/.test(id)) {
  openModel({id, pose:query.get('look')}, northButtons.get(id) || atlasButton, query.get('studio') === 'night');
}
