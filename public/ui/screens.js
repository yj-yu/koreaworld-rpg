import { watchKeyboard } from './kb-inset.js';
const $ = id => document.getElementById(id);
const titles = ['나의 생활','친구와 시민','퀘스트','장소 검색','설정','지도'];
const icons = ['life','people','quests','search','settings','map'];
const closeSelector = ['.lf-x','#ni-close','.qclose','#sw-x','.ui-x','.map-x'];

function button(parent, title, action, icon = '') {
  const b = document.createElement('button');
  b.type = 'button';
  b.innerHTML = icon;
  b.append(document.createTextNode(title));
  b.onclick = action;
  parent.append(b);
  return b;
}

function setActive(rail, selected) {
  for (const b of rail.children) b.setAttribute('aria-pressed', String(b === selected));
}

// 28차 비평: 장소판이 제목 옆 한 줄에 있어 가운데 아이콘 줄(My life, Friends, Quests, Search) 위에 겹쳤다.
//   제목 아래 작은 한 줄로 두고, 아이콘 줄 왼쪽 끝 앞까지만 쓴다 (넘치면 괄호 한국어부터 빼고 말줄임, 전체 글은 title)
const fitHere = e => {
  const head = e.closest('.world-head'), box = e.parentElement, nav = head?.querySelector('[role=navigation]');
  if (!head || !box.getClientRects().length) return;
  box.style.maxWidth = '';
  if (nav?.getClientRects().length) {
    const n = nav.getBoundingClientRect().left, l = box.getBoundingClientRect().left;
    let used = 0; // 제목 묶음과 아이콘 줄 사이에 끼는 것 (퀘스트의 진행 상황)
    for (let x = box.nextElementSibling; x; x = x.nextElementSibling) if (x !== nav && x.getClientRects().length) { const r = x.getBoundingClientRect(); if (r.left < n) used += r.width + (parseFloat(getComputedStyle(x).marginLeft) || 0); }
    box.style.maxWidth = Math.max(0, Math.floor(n - l - used - 10)) + 'px';
  }
  if (e.scrollWidth > e.clientWidth + 1 && / \([^()]*\)$/.test(e.textContent)) e.textContent = e.textContent.replace(/ \([^()]*\)$/, '');
};
const fillHere = () => {
  const t = (document.getElementById('where')?.textContent || '').replace(/\s+/g, ' ').trim();
  for (const e of document.querySelectorAll('.world-head .wh-here')) { if (e.textContent !== t) e.textContent = t; e.title = t; fitHere(e); }
};
addEventListener('resize', () => requestAnimationFrame(fillHere));

const watched = new WeakSet();
export function screens(game, ic) {
  watchKeyboard();
  function header(shell, index) {
    if (shell.querySelector('.world-head')) return;
    const exit = shell.querySelector(closeSelector[index]);
    const head = document.createElement('div');
    head.className = 'world-head';
    head.innerHTML = `<div class="wh-title"><strong>${titles[index]}</strong><small class="wh-here"></small></div><div role="navigation"></div><kbd>Esc</kbd>`;
    const rail = head.children[1];
    // 24차 비평: 큰 지도(M)와 가로 메뉴에는 지금 동, 구가 없었다. 창 머리 제목 아래에 장소판(#where) 글을 작게 옮겨 둔다 (창마다 하나)
    const box = shell.closest('dialog,[id]') || shell;
    queueMicrotask(fillHere);
    if (!watched.has(box)) { // the life window builds a new head on every redraw: one watcher per window is enough
      watched.add(box);
      new MutationObserver(fillHere).observe(box, { attributes: true, attributeFilter: ['open', 'class', 'hidden', 'style'] });
    }
    titles.forEach((title,i) => {
      const b = button(rail, '', e => {
        e.stopPropagation();
        if (i === index) return;
        exit.click();
        if (i === 4) game.ensureUi().then(ui => ui.open('set'));
        else if (i === 5) game.map.toggleBig();
        else $('topbar').querySelectorAll('.explore-tool')[i].click();
      }, ic(icons[i], 22));
      b.title = title;
      b.setAttribute('aria-label', title);
      if (i === index) b.setAttribute('aria-current', 'page');
    });
    if (index !== 4) head.append(exit);
    if (index === 2) {
      const stats = document.createElement('details');
      stats.className = 'job-stats';
      stats.innerHTML = '<summary>진행 상황</summary>';
      stats.append(shell.querySelector('.qhdr'));
      head.firstChild.after(stats);
    }
    if (index === 4) {
      head.querySelector('strong').textContent = '메뉴';
      const symbols = {
        KeyJ:'quests', vehicle:'car', KeyG:'suit', KeyV:'drive', freeGarage:'spark', KeyU:'train', 'race-btn':'route', KeyZ:'auto', KeyC:'view',
        'life-pill':'life', 'npc-pill':'people', gov:'work', social:'pulse', whatif:'spark', pop:'people',
        econ:'grid', news:'book', twin:'box', 'sim-btn':'monitor', photo:'camera', KeyT:'moon',
        KeyN:'umbrella', KeyK:'shirt', 'net-btn':'talk', save:'star', link:'share', unstuck:'route',
      };
      for (const b of shell.querySelectorAll('.ui-group button > span:first-child')) {
        const d = b.parentElement.dataset;
        const key = symbols[d.sim || d.c || d.k || d.a];
        if (key) b.innerHTML = ic(key,20);
      }
      for (const b of shell.querySelectorAll('[data-a=save],[data-a=link],[data-a=unstuck]')) {
        b.insertAdjacentHTML('afterbegin', ic(symbols[b.dataset.a],17));
      }
    }
    shell.prepend(head);
    shell.classList.add('world');
  }

  function footer(shell, signal) {
    const foot = document.createElement('div');
    foot.className = 'world-foot';
    const where = document.createElement('span');
    // 21차: 장소는 HUD처럼 쉼표로 ('Yeouido-dong, Yeongdeungpo-gu'), 시계는 창이 열린 동안 1초마다 맞춘다 (열 때 시각에 멈춰 있었다)
    const put = () => { const t = [$('ui-clock')?.textContent, game.place().filter(Boolean).join(', ')].filter(Boolean).join('   '); if (where.textContent !== t) where.textContent = t; };
    put(); const iv = setInterval(() => foot.isConnected ? put() : clearInterval(iv), 1000);
    // My Life keeps its shell connected while closed. Stop this page's clock
    // immediately on close or redraw, even when another tab takes its place.
    signal?.addEventListener('abort', () => clearInterval(iv), { once:true });
    foot.append(where);
    shell.append(foot);
    return foot;
  }

  const faces = new Map();
  // A still with no opaque pixel is a failed render, not a portrait. Keep it
  // out of the cache and fall back to the initial instead of an empty disc.
  const blank = c => {
    const d = c.width && c.getContext('2d').getImageData(0,0,c.width,c.height).data;
    if (!d) return true;
    for (let i = 3; i < d.length; i += 16) if (d[i]) return false;
    return true;
  };
  async function actor(host, person, thumbnail = false) {
    const canvas = document.createElement('canvas');
    canvas.className = 'world-actor';
    // Keep the initial visible until a real still is ready.
    canvas.hidden = true;
    host.prepend(canvas);
    const key = person?.uuid;
    try {
      const source = faces.get(key);
      if (!source || (!thumbnail && source.height < 600)) {
        const {portrait} = await import('./portrait.js');
        // One retry covers a frame where the shared renderer was not ready.
        for (let i = 0; i < 2 && canvas.isConnected; i++) {
          await portrait(game, canvas, person, thumbnail);
          if (!canvas.isConnected || !blank(canvas)) break;
          await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
        }
        if (!canvas.isConnected) return;
        if (blank(canvas)) throw Error('empty portrait ' + (key || 'me'));
        if (key) {
          if (faces.size >= 8) faces.delete(faces.keys().next().value);
          const copy = canvas.cloneNode();
          copy.getContext('2d').drawImage(canvas,0,0);
          faces.set(key, copy);
        }
      } else {
        canvas.width = source.width;
        canvas.height = source.height;
        canvas.getContext('2d').drawImage(source,0,0);
      }
      canvas.hidden = false;
    } catch (err) {
      canvas.remove();
      console.warn('[portrait]', err);
    }
  }

  function life(shell, person, signal) {
    header(shell, 0);
    const nav = shell.querySelector('nav');
    const main = shell.querySelector('.lf-bd');
    const foot = footer(shell, signal);
    button(foot, '일기 보기', () => nav.children[4].click(), ic('book'));
    button(foot, '인생 목표', () => nav.children[2].click(), ic('goal'));
    if (main.dataset.tab !== 'me') return;
    const hero = document.createElement('div');
    hero.className = 'lf-hero';
    hero.innerHTML = '<div class="orbit"></div><div class="lf-caption"><small></small><strong></strong><span></span></div>';
    const [level,name,detail] = hero.lastChild.children;
    level.textContent = $('life-pill')?.querySelector('.explore-name b')?.textContent || 'Lv.1';
    name.textContent = person?.displayName || '나'; if (person) name.dataset.pn = '';
    detail.textContent = person ? [person.age + '세', person.districtShort || person.region, person.occupation].filter(Boolean).join('   |   ') : '';
    main.before(hero);
    actor(hero,person);
  }

  let currentJob = '';
  // look(id): 열린 직업인지와 남은 경력(jobs/career.js), want: 먼저 보일 직업
  function jobs(body, items, done, won, look = () => ({ open: true }), want = '') {
    const cards = [...body.children];
    if (!cards.length) return;
    const rail = document.createElement('div');
    rail.className = 'job-list';
    body.prepend(rail);
    const LOOK = { taxi: ['car','택시'], delivery: ['box','배달'], police: ['siren','경찰'], amb: ['pulse','구급'], fire: ['drop','소방'], doctor: ['hand','의사'], bus: ['bus','버스'], metro: ['train','지하철'], pilot: ['fly','여객기'], ktx: ['train','KTX'], air: ['pulse','헬기'], snow: ['car','제설차'], sanitation: ['car','수거차'], tow: ['car','견인차'], fish: ['drop','어부'] };
    const photo = { police: 'vehicles/police_ev', amb: 'vehicles/ambulance', fire: 'vehicles/firetruck', pilot: 'vehicles/airliner' };
    const choose = i => {
      currentJob = items[i][0];
      setActive(rail, rail.children[i]);
      cards.forEach((c,j) => { c.hidden = i !== j; });
      rail.children[i].scrollIntoView?.({ block: 'nearest', inline: 'nearest' });
    };
    cards.forEach((card,i) => {
      const [id,label] = items[i];
      const title = label.replace(/^[^\p{L}\d]+/u, '');
      const b = button(rail, '', () => choose(i), ic(LOOK[id]?.[0] || 'work'));
      const s = look(id), status = s.open ? `완료 ${done[id] || 0}회` : s.ready ? '자격 시험 가능' : `경력 ${s.have}/${s.n}`;
      b.classList.toggle('locked', !s.open);
      b.insertAdjacentHTML('beforeend','<span><b></b><small></small></span><em></em>');
      b.querySelector('b').textContent = title;
      b.querySelector('small').textContent = status;
      b.lastChild.textContent = LOOK[id]?.[1] || title;
      card.querySelector('b').textContent = title;
      const kicker = document.createElement('div');
      kicker.className = 'job-kind';
      kicker.innerHTML = ic('work',17) + '<span>직업 퀘스트</span>';
      kicker.append(' / ' + status);
      card.prepend(kicker);
      if (LOOK[id]) {
        const image = new Image();
        image.src = new URL((photo[id] || 'job-' + id) + '.webp', import.meta.url);
        image.alt = '';
        if (['doctor','metro','ktx','air','tow','fish'].includes(id)) image.className = 'scene'; // a picture of the place, not a cut-out vehicle
        card.querySelector('.qbtn-row').before(image);
      }
      const wallet = document.createElement('span');
      wallet.className = 'wallet';
      wallet.textContent = won.toLocaleString() + '원';
      card.querySelector('.qbtn-row').prepend(wallet);
    });
    choose(Math.max(0, items.findIndex(x => x[0] === (want || currentJob))));
  }

  function settings(root, snap) {
    const shell = root.querySelector('.ui-card');
    const panel = shell.querySelector('[data-p=set]');
    let rail = panel.querySelector('.settings-rail');
    if (!rail) {
      rail = document.createElement('div');
      rail.className = 'settings-rail';
      panel.prepend(rail);
      const sections = [...panel.querySelectorAll('section')];
      sections.forEach((section,i) => {
        const b = button(rail,section.querySelector('h3').textContent, () => {
          setActive(rail,b);
          for (const other of sections) other.hidden = section !== other;
          panel.scrollTop = 0;
        },ic(['monitor','settings','pad','map'][i]));
      });
      sections[1].querySelector('h3').insertAdjacentHTML('afterend','<canvas class="scene-preview"></canvas>');
      rail.children[1].click();
      const foot = footer(shell);
      foot.append(panel.querySelector('[data-a=reset]'));
      button(foot, '게임으로', () => shell.querySelector('.ui-x').click());
    }
    const preview = panel.querySelector('canvas');
    const world = snap();
    preview.width = Math.min(world.width, 1440);
    preview.height = Math.round(preview.width * world.height / world.width);
    preview.getContext('2d').drawImage(world,0,0,preview.width,preview.height);
  }

  function friends(root, person, find, choose) {
    const shell = root.querySelector('.npc-shell');
    const pick = $('ni-pick'), tabs = shell.querySelector('.npc-switch');
    if (!shell.querySelector('.world-head')) {
      header(shell,1);
      const rail = document.createElement('div');
      rail.className = 'people-rail';
      shell.append(rail);
      const [chat,town] = tabs.children;
      const people = button(tabs,'주변 시민', () => switchTo('people',people));
      town.before(people);
      const switchTo = (key,b) => {
        shell.dataset.view = key;
        setActive(tabs,b);
        shell.querySelector('.npc-body').scrollTop = 0;
      };
      chat.onclick = () => switchTo('chat',chat);
      town.onclick = () => switchTo('town',town);
      shell.querySelector('.npc-body').onscroll = null;
      const foot = footer(shell);
      const layout = () => {
        const table = root.classList.contains('at-table');
        (table ? shell.querySelector('.npc-hdr-r') : shell.querySelector('.world-head')).append($('ni-close'));
        (table ? shell.querySelector('.npc-pane .npc-bar') : foot).insertBefore($('ni-live'), table ? $('ni-rel') : foot.querySelector('button:last-child'));
      };
      new MutationObserver(layout).observe(root,{ attributeFilter:['class'] });
      button(foot,'시민 정보', () => {
        town.click();
        $('ni-bio').scrollIntoView({ block:'start' });
      },ic('people'));
      layout();
    }

    tabs.firstElementChild.click();
    const rail = shell.querySelector('.people-rail');
    rail.replaceChildren();
    const list = [person];
    for (const o of pick.options) {
      if (o.value === person.uuid || o.value === '@all') continue;
      const n = find(o.value);
      if (n) list.push(n);
      if (list.length >= 4) break;
    }
    for (const n of list) {
      const b = button(rail,'', () => choose(n));
      b.innerHTML = '<i translate="no"></i><span><b></b><small></small></span>';
      // The initial stays one letter: in English the romanized name's first letter.
      b.firstChild.textContent = (window.__i18n?.person?.(n.displayName) || n.displayName).slice(0,1);
      b.querySelector('b').textContent = n.displayName; b.querySelector('b').dataset.pn = ''; // 21차: 사람 이름은 사람 로마자 규칙으로 ('구재구'가 'Gujae-gu'로 읽혔다)
      b.querySelector('small').textContent = n.districtShort || n.region || '';
      b.setAttribute('aria-pressed',String(n === person));
    }
    const hero = shell.querySelector('.npc-hdr');
    hero.querySelector('canvas')?.remove();
    const first = rail.firstChild;
    actor(hero,person).then(async () => {
      for (let i = 0; i < list.length; i++) {
        if (rail.firstChild !== first || !root.classList.contains('open')) return;
        await actor(rail.children[i].firstChild, list[i], true);
      }
    });
  }

  function mapTools(shell, action) {
    const bar = document.createElement('div');
    bar.className = 'map-tools';
    for (const [step, title] of [[0,'내 위치'],[1,'확대'],[-1,'축소']]) {
      const b = button(bar,step ? (step > 0 ? '+' : '−') : '',e => {
        e.stopPropagation();
        action(step);
      },step ? '' : ic('pin'));
      b.title = title;
      b.setAttribute('aria-label',title);
    }
    shell.append(bar);
  }

  const pos = () => game.st.mode === 'drive' ? game.st.car.pos : game.st.pos;
  let zoom = 1, anchor, panned, lastLeft, lastTop;
  function centerMap(step = 0) {
    if (game.map.regional) {
      if (step) game.map.zoomRegion(step);
      return;
    }
    const canvas = $('bigc'), view = canvas.parentElement;
    const w = view.clientWidth, h = view.clientHeight;
    if (!w || !h) return;
    // A short landscape window can have two rows of search controls. Leave
    // space for the whole location ring (35px radius at maximum zoom).
    const midY = h < 400 ? Math.max(h / 2, $('map-scopes').getBoundingClientRect().bottom + 40) : h / 2;
    if (!step || !anchor) {
      const { x, z } = pos();
      panned = false;
      anchor = game.map.mapPoint(x, z);
      if (anchor.some(n => n < 0 || n > 1)) anchor = [.5, .5];
    } else if (view.scrollLeft !== lastLeft || view.scrollTop !== lastTop) {
      // A drag chooses a new focus. Otherwise keep the same map point even
      // when the previous zoom had to stop at the edge of the canvas.
      panned = true;
      anchor = [(view.scrollLeft + w / 2 - canvas.offsetLeft) / canvas.clientWidth,
        (view.scrollTop + midY - canvas.offsetTop) / canvas.clientHeight];
    }
    zoom = step ? Math.max(.25, Math.min(4, zoom * 1.4 ** step)) : game.map.scope === 'seoul' ? 2 : 1;
    const scale = Math.max(w / canvas.width, h / canvas.height, .9 * 1520 / canvas.width) * zoom;
    canvas.style.width = Math.round(scale * canvas.width) + 'px';
    const offset = (point, size, viewport, center) => {
      const range = size - viewport;
      if (range <= 0) return range / 2;
      const delta = point * size - center;
      return panned ? delta : Math.max(0, Math.min(range, delta));
    };
    view.scrollLeft = canvas.offsetLeft + offset(anchor[0], canvas.clientWidth, w, w / 2);
    view.scrollTop = canvas.offsetTop + offset(anchor[1], canvas.clientHeight, h, midY);
    lastLeft = view.scrollLeft;
    lastTop = view.scrollTop;
  }
  function markPlace(x,z) {
    if (!game.map.bigOpen) return;
    const canvas = $('bigc'), view = canvas.parentElement;
    if (game.map.regional) game.map.centerRegion(x,z);
    const [px,pz] = game.map.mapPoint(x,z);
    const marker = document.createElement('span');
    marker.className = 'place-marker';
    marker.innerHTML = ic('pin',22);
    const left = px * canvas.clientWidth + canvas.offsetLeft, top = pz * canvas.clientHeight + canvas.offsetTop;
    marker.style.left = left + 'px';
    marker.style.top = top + 'px';
    view.append(marker);
    view.scrollLeft = left - view.clientWidth * .5;
    view.scrollTop = top - view.clientHeight * .43;
    $('ui-place').addEventListener('close', () => marker.remove(), {once:true});
  }

  // Bring a place picked from a list, or one that its own card would cover, into the open part of the map.
  function reveal(x,z,card) {
    if (!game.map.bigOpen) return;
    const canvas = $('bigc'), view = canvas.parentElement, box = view.getBoundingClientRect(), r = canvas.getBoundingClientRect();
    const [px,pz] = game.map.mapPoint(x,z), left = r.left + px*r.width, top = r.top + pz*r.height;
    const head = $('map-scopes').getBoundingClientRect().bottom + 44, foot = card.getBoundingClientRect().top - 14;
    if (left > box.left+30 && left < box.right-30 && top > head && top < foot) return;
    if (game.map.regional) return game.map.centerRegion(x,z);
    view.scrollLeft += left - (box.left + box.width/2);
    view.scrollTop += top - (head + foot)/2;
  }

  function mapScreen() {
    const shell = $('bigmap').querySelector('.map-panel');
    game.screens.place?.open();
    const here = () => queueMicrotask(fillHere); // 지금 장소는 창 머리 장소판 하나로 (28차: #map-here와 두 번 보이던 것)
    if (shell.classList.contains('world')) {
      here();
      shell.querySelector('.map-results').hidden = true;
      shell.querySelector('.map-shortcuts').setAttribute('aria-expanded','false');
      return;
    }
    header(shell,5);
    here();
    mapTools(shell,step => step ? centerMap(step) : game.map.locate());
    const bar = $('map-search-bar'), chips = $('map-chips');
    const results = document.createElement('div');
    results.className = 'map-results';
    bar.append(results);
    results.append(chips, bar.querySelector('.map-links'));
    const show = on => {
      results.hidden = !on;
      shortcuts.setAttribute('aria-expanded',String(on));
    };
    const shortcuts = button(bar,'명소와 링크', () => show(results.hidden),ic('pin',16));
    shortcuts.className = 'map-shortcuts';
    show(false);
    $('map-inp').addEventListener('input', () => show(true));
    chips.addEventListener('click', () => show(false));
    const canvas = $('bigc'), view = canvas.parentElement;
    let start, moved;
    canvas.addEventListener('pointerdown', e => {
      // Dismiss the open list with one tap without also travelling through it.
      moved = !results.hidden;
      show(false);
      if (game.map.regional || e.pointerType !== 'mouse' || e.button !== 0) return;
      start = { x:e.clientX, y:e.clientY, left:view.scrollLeft, top:view.scrollTop };
      canvas.setPointerCapture(e.pointerId);
    });
    canvas.addEventListener('pointermove', e => {
      if (!start) return;
      const dx = e.clientX - start.x, dy = e.clientY - start.y;
      if (Math.hypot(dx,dy) > 4) moved = true;
      if (moved) {
        view.scrollLeft = start.left - dx;
        view.scrollTop = start.top - dy;
      }
    });
    canvas.addEventListener('lostpointercapture', () => { start = null; });
    canvas.addEventListener('click', e => { if (moved) e.preventDefault(); },true);
    new ResizeObserver(() => { if (game.map.bigOpen) centerMap(); }).observe(view);
  }

  let focus, item, scale = 1;
  function search(row, index) {
    const shell = $('sw-srch').querySelector('.sw-card');
    if (!shell.classList.contains('world')) {
      header(shell,3);
      const pane = document.createElement('div');
      pane.className = 'results';
      pane.append(...[...shell.children].slice(1));
      shell.append(pane);
      const canvas = document.createElement('canvas');
      canvas.className = 'atlas';
      shell.append(canvas);
      const pin = button(shell, '', () => {}, ic('pin',18));
      pin.className = 'atlas-pin';
      pin.append(document.createElement('span'));
      mapTools(shell,step => {
        if (!step) focus = null;
        scale = step ? Math.max(.6, Math.min(3, scale * 1.35 ** step)) : 1;
        draw();
      });
      new ResizeObserver(() => { if (canvas.clientWidth) draw(); }).observe(canvas);
    }
    item = index;
    focus = row;
    draw();

    function draw() {
      const canvas = shell.querySelector('.atlas'), pin = shell.querySelector('.atlas-pin');
      const me = pos(), x = focus?.[3] ?? me.x, z = focus?.[4] ?? me.z;
      const picture = game.map.atlas(x,z,draw); // comes a moment later the first time
      if (!picture) return;
      const {cv,b,s} = picture;
      const w = canvas.width = canvas.clientWidth, h = canvas.height = canvas.clientHeight;
      const g = canvas.getContext('2d');
      const tx = w * (w > 760 || h <= 540 ? .65 : .5), ty = h <= 540 ? h*.55 : w > 760 ? h*.49 : 175 + h*.155;
      const k = Math.max(w / cv.width,h / cv.height,1) * scale;
      const left = tx - (x-b.x0)*s*k, top = ty - (z-b.z0)*s*k;
      g.fillStyle = '#192b3f';
      g.fillRect(0,0,w,h);
      g.drawImage(cv,left,top,cv.width*k,cv.height*k);
      // Filled whole from here on: while this screen is open the street behind it is not drawn (public/lib/panel-cover.js).
      game.st.placeMap = canvas;
      const mx = tx + (me.x-x)*s*k, my = ty + (me.z-z)*s*k;
      g.strokeStyle = '#ffdb7d';
      g.lineWidth = 2;
      g.setLineDash([5,5]);
      g.beginPath(); g.moveTo(mx,my); g.lineTo(tx,ty); g.stroke();
      g.setLineDash([]);
      g.beginPath(); g.arc(mx,my,10,0,Math.PI*2);
      g.fillStyle = '#549aff'; g.fill(); g.strokeStyle = 'white'; g.stroke();
      pin.lastChild.textContent = focus?.[0] || '내 위치';
      pin.style.left = tx + 'px'; pin.style.top = ty + 'px';
      pin.onclick = e => {
        e.stopPropagation();
        if (focus) $('sw-list').querySelector(`[data-i="${item}"]`)?.click();
      };
    }
  }
  return { header, life, friends, jobs, settings, mapScreen, centerMap, markPlace, reveal, search };
}
