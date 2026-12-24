(() => {
  'use strict';
  const root = document.documentElement;
  const lang = root.lang;
  const pick = (ko, en) => lang === 'ko' ? ko : en;
  const $ = selector => document.querySelector(selector);
  const all = selector => Array.from(document.querySelectorAll(selector));
  const two = n => String(n).padStart(2, '0');
  const number = n => n.toLocaleString('en-US');

  // Language links carry catalogue selections, never an unfinished search.
  const params = new URLSearchParams(location.search);
  function keepSelection(values, section) {
    for (const link of all('.switch')) {
      const url = new URL(link.href);
      for (const [key, value] of Object.entries(values)) {
        if (value == null) url.searchParams.delete(key);
        else url.searchParams.set(key, value);
      }
      if (section) url.hash = section;
      link.href = url.href;
    }
  }

  root.classList.add('ready');
  for (const el of all('[data-ko]')) {
    const attr = el.tagName === 'IMG' ? 'alt' : el.type === 'search' ? 'placeholder' : 'aria-label';
    el.setAttribute(attr, el.dataset[lang]);
  }

  // A link records public scene or research settings, never player data.
  function copyLink(button, status, fallback, link, confirmation) {
    let timer, generation = 0;
    function clear() {
      generation++;
      if (timer) clearTimeout(timer);
      timer = null;
      if (status.textContent) status.textContent = '';
      if (!fallback.hidden) fallback.hidden = true;
    }
    button.onclick = async () => {
      clear();
      const request = generation, href = link();
      try {
        await navigator.clipboard.writeText(href);
        if (request !== generation || href !== link()) return;
        status.textContent = confirmation;
        timer = setTimeout(clear, 4000);
      } catch {
        if (request !== generation || href !== link()) return;
        fallback.hidden = false;
        fallback.value = href;
        fallback.select();
        status.textContent = pick('선택한 내용을 직접 복사해 주세요.', 'Copy the selected text manually.');
      }
    };
    return clear;
  }

  function navigation() {
    const menu = $('#menu'), list = $('#sections');
    const sections = all('#sections a').map(link => [link, $(link.hash)]);
    function toggle(open) {
      list.classList.toggle('open', open);
      menu.setAttribute('aria-expanded', open);
    }
    menu.onclick = () => {
      const open = !list.classList.contains('open');
      toggle(open);
      if (open) list.querySelector('a').focus({preventScroll:true});
    };
    document.addEventListener('click', event => {
      if (!menu.contains(event.target)) toggle(false);
    });
    document.addEventListener('keydown', event => {
      if (event.key === 'Escape' && list.classList.contains('open')) {
        toggle(false);
        menu.focus();
      }
    });
    document.addEventListener('focusin', event => {
      if (!event.target.closest('.mast')) toggle(false);
    });
    matchMedia('(max-width:920px)').addEventListener('change', () => toggle(false));

    function target() {
      const el = document.getElementById(location.hash.slice(1));
      if (el instanceof HTMLDetailsElement) {
        el.open = true;
        // A collapsed disclosure near the document end may have scrolled only partway.
        el.scrollIntoView();
      }
      for (const link of all('.switch')) link.hash = location.hash;
    }
    target();
    addEventListener('hashchange', target);
    // An already-active fragment does not fire hashchange when a disclosure is closed.
    for (const link of all('[href="#data"]')) link.onclick = () => { $('#data').open = true; };

    let queued = false, current = null;
    function highlight() {
      queued = false;
      root.classList.toggle('at-cover', scrollY < 30);
      const edge = Math.max(110, innerHeight * .24);
      const active = scrollY + innerHeight >= root.scrollHeight - 5
        ? sections.at(-1) : sections.filter(([, part]) => part.getBoundingClientRect().top <= edge).at(-1);
      if (current === active) return;
      current = active;
      for (const [link] of sections) link.removeAttribute('aria-current');
      if (active) active[0].setAttribute('aria-current', 'location');
    }
    function schedule() {
      if (!queued) requestAnimationFrame(highlight);
      queued = true;
    }
    addEventListener('scroll', schedule, {passive:true});
    addEventListener('resize', schedule);
    addEventListener('load', schedule);
    schedule();
  }

  // Positions are relative to the image centre, in screen pixels.
  function magnifier(image, stage, move, changed) {
    const fit = $('#fit'), minus = $('#out'), plus = $('#in');
    const sphere = $('#sphere'), faces = $('#faces'), bearing = $('#bearing'), north = $('.compass svg');
    const percent = fit.querySelector('span');
    const pointers = new Map();
    let view = null, yaw = 0, pitch = 0, focal = 1;
    const limit = () => view ? 3 : 5;
    const rad = Math.PI/180;
    let scale = 1, x = 0, y = 0, start, pinch;
    const clamp = (v, bound) => Math.max(-bound, Math.min(bound, v));
    function paint() {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (view) {
        // The eye stays at the cube centre on both sides of an orientation change.
        focal = Math.max(w*.53, h*.77, 1) * scale;
        if (view.projector) view.projector.draw(w, h, focal, yaw, pitch);
        else {
          sphere.style.perspective = focal + 'px';
          faces.style.transform = 'translateZ('+focal+'px) rotateX('+pitch+'rad) rotateY('+yaw+'rad)';
        }
        const angle = view.heading + yaw/rad;
        bearing.textContent = String((Math.round(angle)%360+360)%360).padStart(3,'0') + '°';
        north.style.transform = 'rotate('+(-angle)+'deg)';
      } else {
        if (image.naturalWidth && w && h) {
          const ratio = Math.min(w / image.naturalWidth, h / image.naturalHeight);
          x = clamp(x, Math.max(0, (image.naturalWidth * ratio * scale - w) / 2));
          y = clamp(y, Math.max(0, (image.naturalHeight * ratio * scale - h) / 2));
        }
        image.style.transform = 'translate('+x+'px,'+y+'px) scale('+scale+')';
        image.classList.toggle('enlarged', scale > 1);
      }
      percent.textContent = Math.round(scale * 100) + '%';
      minus.disabled = scale === 1;
      fit.disabled = scale === 1 && (!view || yaw === 0 && pitch === view.tilt*rad);
      plus.disabled = scale === limit();
    }
    function shift(dx, dy) {
      changed();
      if (view) {
        yaw = (yaw - dx/focal) % (2*Math.PI);
        pitch = clamp(pitch + dy/focal, Math.PI/2);
      } else {
        x += dx;
        y += dy;
      }
      paint();
    }
    function zoom(next, cx = 0, cy = 0) {
      changed();
      next = Math.max(1, Math.min(limit(), next));
      if (view) {
        const after = focal * next / scale;
        yaw += Math.atan(cx/focal) - Math.atan(cx/after);
        pitch = clamp(pitch - Math.atan(cy/focal) + Math.atan(cy/after), Math.PI/2);
      } else {
        x = cx - (cx - x) * next / scale;
        y = cy - (cy - y) * next / scale;
      }
      scale = next;
      paint();
    }
    let startingFocus;
    function reset(focus, orientation = null, pose = null) {
      changed();
      view = orientation;
      fit.title = view ? pick('처음 시점으로', 'Reset view') : fit.dataset[lang];
      fit.setAttribute('aria-label', fit.title);
      yaw = 0;
      pitch = view ? view.tilt*rad : 0;
      pointers.clear();
      pinch = start = null;
      startingFocus = focus;
      scale = 1;
      x = y = 0;
      if (view && pose) {
        const read = (name, low, high, fallback) => {
          const value = pose.get(name);
          return value?.trim() && +value >= low && +value <= high ? +value : fallback;
        };
        const delta = read('heading', 0, 360, view.heading) - view.heading;
        yaw = ((delta + 540) % 360 - 180) * rad;
        pitch = read('tilt', -90, 90, view.tilt) * rad;
        scale = read('zoom', 100, 100 * limit(), 100) / 100;
      }
      paint();
    }
    function pose() {
      const heading = (view.heading + yaw/rad) % 360;
      return { heading:Math.round((heading + 360) * 10) % 3600 / 10,
        tilt:Math.round(pitch/rad * 10) / 10, zoom:Math.round(scale * 100) };
    }
    // A panorama fitted to the width of a portrait phone is only a narrow strip.
    // Start at its subject and let Fit reveal the complete frame.
    function frame() {
      const w = stage.clientWidth, h = stage.clientHeight;
      if (startingFocus != null && h > w && w && image.naturalWidth) {
        const ratio = image.naturalWidth / image.naturalHeight;
        scale = Math.min(5, Math.max(1, h * ratio / w));
        x = (0.5 - startingFocus / 100) * w * scale;
      }
      startingFocus = null;
      paint();
    }
    fit.onclick = () => reset(null, view);
    plus.onclick = () => zoom(scale + 0.5);
    minus.onclick = () => zoom(scale - 0.5);
    image.onload = frame;
    if ('ResizeObserver' in window) new ResizeObserver(paint).observe(stage);
    const point = e => {
      const box = stage.getBoundingClientRect();
      return { x:e.clientX-box.left-box.width/2, y:e.clientY-box.top-box.height/2 };
    };
    const distance = () => {
      const [a,b] = pointers.values();
      return Math.max(1, Math.hypot(a.x-b.x,a.y-b.y));
    };
    image.onpointerdown = sphere.onpointerdown = e => {
      if (e.button !== 0) return;
      e.currentTarget.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, point(e));
      if (pointers.size === 1) start = point(e);
      if (pointers.size === 2) {
        start = null;
        pinch = { distance:distance(), scale };
      }
    };
    image.onpointermove = sphere.onpointermove = e => {
      const prev = pointers.get(e.pointerId);
      if (!prev) return;
      const pt = point(e);
      pointers.set(e.pointerId, pt);
      if (pointers.size === 2 && pinch) {
        const [a,b] = pointers.values();
        zoom(pinch.scale * distance() / pinch.distance, (a.x+b.x)/2, (a.y+b.y)/2);
      } else if (pointers.size === 1 && (view || scale > 1)) {
        shift(pt.x-prev.x, pt.y-prev.y);
      }
    };
    image.onpointerup = sphere.onpointerup = e => {
      if (!pointers.delete(e.pointerId) || pointers.size || !start) return;
      const pt = point(e), dx = pt.x-start.x, dy = pt.y-start.y;
      start = null;
      if (Math.hypot(dx,dy) < 7) zoom(scale === 1 ? 2.5 : 1, pt.x, pt.y);
      else if (!view && scale === 1 && Math.abs(dx) > Math.max(45, Math.abs(dy)*1.5)) move(dx > 0 ? -1 : 1);
    };
    image.onlostpointercapture = sphere.onlostpointercapture = e => {
      if (pointers.delete(e.pointerId)) start = null;
    };
    for (const target of [image,sphere]) target.addEventListener('wheel', e => {
      if (e.ctrlKey || e.metaKey) return;
      e.preventDefault();
      const pt = point(e);
      zoom(scale + (e.deltaY > 0 ? -0.25 : 0.25), pt.x, pt.y);
    }, {passive:false});
    function key(e) {
      if (e.key === '+' || e.key === '=') plus.click();
      else if (e.key === '-') minus.click();
      else if (e.key === '0' || e.key === 'Home') reset(null, view);
      else if (e.key.startsWith('Arrow') && (view || scale > 1)) {
        shift(e.key === 'ArrowLeft' ? 60 : e.key === 'ArrowRight' ? -60 : 0,
          e.key === 'ArrowUp' ? 60 : e.key === 'ArrowDown' ? -60 : 0);
      } else return false;
      e.preventDefault();
      return true;
    }
    return {reset, key, frame, pose};
  }

  function gallery() {
    const views = [
      // Walkable approach and clockwise compass bearing. The aerial camera is separate.
      ['namsan', pick('서울, 남산', 'Namsan, Seoul'), pick('해질녘 남산서울타워와 서울 도심', 'Namsan Seoul Tower at sunset'),
        [37.5517865, 126.9884912, 193]],
      ['gwanghwamun', pick('서울, 광화문', 'Gwanghwamun, Seoul'), pick('경복궁 정문 광화문의 기와지붕과 돌담', 'Tiled roofs and stone walls of Gwanghwamun Gate'),
        [37.5754182, 126.9768116, 358]],
      ['gangnam', pick('서울, 강남역', 'Gangnam Station, Seoul'), pick('강남역 주변 오피스 빌딩 사이로 이어진 밤거리', 'A street at night between office towers near Gangnam Station'),
        [37.4988378, 127.0274934, 157]],
      ['yeouido', pick('서울, 여의도', 'Yeouido, Seoul'), pick('한강에서 바라본 여의도 빌딩과 다리', 'Towers and bridges of Yeouido seen from the Han River'),
        [37.5290759, 126.9314755, 155]],
      ['jamsil', pick('서울, 잠실', 'Jamsil, Seoul'), pick('잠실의 고층 빌딩과 한강에 비친 노을', 'A high-rise in Jamsil and the sunset reflected in the Han River'),
        [37.5231811, 127.0999102, 163]]
    ];
    const panorama = $('#panorama'), cover = $('#cover-zoom'), viewer = $('#viewer');
    const portrait = $('#portrait-view'), wide = $('#wide-view');
    let narrowSource = portrait.srcset;
    const full = $('#full'), caption = $('#view-description');
    const rail = $('#views'), compare = $('#compare'), study = $('#light-study');
    const around = $('#around'), sphere = $('#sphere'), faces = $('#faces');
    const zoomTools = viewer.querySelector('.magnify');
    const day = $('#day'), night = $('#night'), slider = $('#split-view');
    const share = $('#share-view'), fallback = $('#view-link');
    function linkToView() {
      const url = new URL(location.pathname, location.href);
      const settings = mode === 'compare' ? {mode:'light', split:slider.value} : {mode:'360', ...lens.pose()};
      url.search = new URLSearchParams({lang, view:views[slide][0], ...settings});
      return url.href;
    }
    const clearCopy = copyLink(share, $('#view-status'), fallback, linkToView,
      pick('풍경 링크를 복사했습니다.', 'View link copied.'));
    const lens = magnifier(full, $('#stage'), preview, clearCopy);
    // Compass heading of the front camera and the initial vertical angle, in degrees.
    const angles = {
      namsan: {heading:103, tilt:-7}, gwanghwamun: {heading:0, tilt:-3},
      gangnam: {heading:-16, tilt:-8}, yeouido: {heading:-99, tilt:-4},
      jamsil: {heading:166, tilt:3}
    };
    const crops = [[44,55,66],[5,43,50],[20,44,50],[92,35,30],[10,51,59]];
    let slide = Math.max(0, views.findIndex(([file]) => file === params.get('view')));
    let group = [], index = 0, mode = 'photo', revision = 0, origin;
    const turn = (i, step, length) => (i + step + length) % length;
    const modes = $('#view-modes'), choices = all('#view-modes button');
    const startHere = $('#view-visit');
    let lastLook;
    function selectMode(next) {
      mode = next;
      for (const button of choices) button.setAttribute('aria-pressed', button.dataset.mode === mode);
    }
    for (const button of choices) {
      button.title = button.getAttribute('aria-label');
      button.onclick = () => {
        const next = button.dataset.mode;
        if (next === mode) return;
        // Preserve the viewing angle and the divider while studying one location.
        if (mode === 'around' && !sphere.hidden) lastLook = new URLSearchParams(lens.pose());
        selectMode(next);
        preview(0, next === 'around' ? lastLook : null);
      };
    }
    const thumbnails = views.map(([file, place], i) => {
      const button = document.createElement('button'), img = new Image(), title = document.createElement('span');
      button.type = 'button';
      button.setAttribute('aria-label',place);
      img.alt = '';
      img.fetchPriority = 'low';
      img.decoding = 'async';
      img.onerror = () => {
        img.onerror = null;
        img.src = 'img/seoul-' + file + '.webp';
      };
      img.src = 'img/previews/seoul-' + file + '.webp';
      img.style.objectPosition = crops[i][2]+'% center';
      title.textContent = place;
      button.append(img,title);
      button.onclick = () => show(i-slide);
      rail.append(button);
      return button;
    });
    // On a partial download keep the selected location visible, even when offline.
    function recover(image) {
      if (!image.complete || image.naturalWidth) return;
      if (image === panorama && portrait.srcset && matchMedia(portrait.media).matches) {
        // Try the wide view before falling back to the thumbnail.
        narrowSource = '';
        portrait.removeAttribute('srcset');
        return;
      }
      if (image === panorama) {
        if (wide.srcset) wide.removeAttribute('srcset');
      } else if (image.src === cover.href) {
        const preview = thumbnails[slide].querySelector('img');
        if (preview.src !== image.src) image.src = preview.src;
      }
    }
    for (const image of [panorama, full]) image.addEventListener('error', () => recover(image));
    function show(step, initial = false) {
      slide = turn(slide, step, views.length);
      const [file, place, alt, [lat, lon, bearing]] = views[slide];
      const visit = $('#visit');
      visit.href = '../?' + new URLSearchParams({lang, lat, lon, bearing, label:place});
      visit.title = pick('이곳에서 시작하기', 'Start here');
      visit.setAttribute('aria-label', place + ', ' + visit.title);
      startHere.href = visit.href;
      startHere.title = visit.title;
      startHere.setAttribute('aria-label', visit.getAttribute('aria-label'));
      startHere.querySelector('span').textContent = place;
      const asset = 'seoul-' + file + '.webp';
      cover.href = 'img/' + asset;
      if (file === 'namsan' && narrowSource) {
        if (portrait.srcset !== narrowSource) portrait.srcset = narrowSource;
      } else if (portrait.srcset) portrait.removeAttribute('srcset');
      // A browser may also request the img fallback during rotation. Reuse the rail image.
      if (wide.srcset !== 'img/' + asset) wide.srcset = 'img/' + asset;
      if (panorama.getAttribute('src') !== 'img/previews/' + asset) panorama.src = 'img/previews/' + asset;
      panorama.alt = alt;
      for (const [i,key] of ['--focus','--tablet','--phone'].entries())
        panorama.style.setProperty(key,crops[slide][i]+'%');
      $('#location').textContent = place;
      $('#position').textContent = two(slide + 1) + ' / ' + two(views.length);
      thumbnails.forEach((button,i) => button.setAttribute('aria-pressed', i === slide));
      if (!initial || params.has('view')) keepSelection({view:file}, initial ? location.hash : 'street-ko');
    }
    function divide() {
      clearCopy();
      const percent = +slider.value;
      study.style.setProperty('--split', percent + '%');
      study.querySelector('.sun').hidden = percent < 20;
      study.querySelector('.moon').hidden = percent > 80;
      slider.setAttribute('aria-valuetext', pick('낮', 'Day') + ' ' + percent + '%, ' + pick('밤', 'Night') + ' ' + (100-percent) + '%');
    }
    slider.oninput = divide;
    divide();
    let depth, projector;
    function hasDepth(front) {
      if (depth != null) return depth;
      // Some browsers accept preserve-3d but draw the six images in one plane.
      // At a distance equal to the focal length the front should be half size.
      sphere.hidden = false;
      sphere.style.perspective = '766px';
      faces.style.transform = 'none';
      const width = front.getBoundingClientRect().width;
      depth = width > 0 && Math.abs(width - front.clientWidth/2) < 2;
      sphere.hidden = true;
      faces.hidden = !depth;
      return depth;
    }
    function originalView() {
      releaseViews();
      full.hidden = false;
      sphere.hidden = study.hidden = true;
      caption.textContent = mode === 'compare'
        ? pick('비교 이미지를 불러오지 못해 원래 풍경을 표시합니다.', 'Comparison unavailable. Showing the original view.')
        : pick('360도 풍경을 불러오지 못해 원래 풍경을 표시합니다.', 'Panorama unavailable. Showing the original view.');
      zoomTools.hidden = false;
      selectMode('photo');
      lens.reset(crops[slide][2]);
      lens.frame();
    }
    async function loadScene(rev, preset) {
      const [file] = views[slide];
      caption.textContent = pick('풍경을 불러오는 중입니다.', 'Loading views…');
      viewer.setAttribute('aria-busy','true');
      try {
        if (mode === 'compare') {
          // Keep the tower clear of the divider in the narrow portrait crop.
          study.style.setProperty('--sight', file === 'namsan' ? '41%' : '50%');
          day.src = 'img/light/' + file + '-noon.webp';
          night.src = 'img/light/' + file + '-night.webp';
          await Promise.all([day.decode(), night.decode()]);
          if (revision !== rev) return;
          full.hidden = true;
          study.hidden = false;
          caption.textContent = pick('같은 위치에서 본 낮과 밤입니다. 경계선을 움직여 보세요.', 'Day and night from the same viewpoint. Drag the divider.');
          if (document.activeElement === $('#close')) slider.focus({preventScroll:true});
        } else {
          const images = [...'frblud'].map(side => {
            const img = new Image();
            img.alt = '';
            img.draggable = false;
            img.src = 'img/around/' + file + '-' + side + '.webp';
            return img;
          });
          // Keep in-flight images reachable so a fast turn or close can cancel them.
          faces.replaceChildren(...images);
          await Promise.all(images.map(img => img.decode()));
          if (revision !== rev) return;
          if (!hasDepth(images[0])) {
            const { projectSphere } = await import('./panorama.js');
            if (revision !== rev) return;
            projector ??= projectSphere(sphere, active => {
              projector = null;
              if (active) originalView();
            });
            projector.set(images);
          }
          full.hidden = true;
          sphere.hidden = false;
          zoomTools.hidden = false;
          lens.reset(null, {...angles[file], projector}, preset);
          const hint = matchMedia('(pointer:coarse)').matches
            ? pick('밀어서 둘러보고 두 손가락으로 확대하세요.', 'Drag to look around. Pinch to zoom.')
            : pick('드래그하거나 방향키로 둘러보세요.', 'Drag or use the arrow keys to look around.');
          caption.textContent = hint;
        }
        share.hidden = false;
      } catch {
        if (revision === rev) originalView();
      } finally {
        if (revision === rev) viewer.removeAttribute('aria-busy');
      }
    }
    function releaseViews() {
      clearCopy();
      share.hidden = true;
      for (const image of [day, night, ...faces.children]) image.removeAttribute('src');
      projector?.clear();
      faces.replaceChildren();
    }
    function preview(step, preset = null) {
      const rev = ++revision;
      releaseViews();
      viewer.removeAttribute('aria-busy');
      if (group[0] === cover && step) {
        lastLook = null;
        show(step);
      }
      index = turn(index, step, group.length);
      const link = group[index], image = link.querySelector('img');
      viewer.querySelector('.turns').hidden = group.length === 1 && link !== cover;
      full.hidden = false;
      study.hidden = sphere.hidden = true;
      zoomTools.hidden = mode !== 'photo';
      lens.reset(mode === 'photo' && link === cover ? crops[slide][2] : null);
      full.src = link.href;
      full.alt = image.alt;
      if (mode !== 'photo') return loadScene(rev, preset);
      if (full.complete) requestAnimationFrame(lens.frame);
      caption.textContent = image.alt;
    }
    function open(link, kind = 'photo', preset = null) {
      origin = kind === 'compare' ? compare : kind === 'around' ? around : link;
      lastLook = null;
      modes.hidden = startHere.hidden = link !== cover;
      selectMode(kind);
      const split = preset?.get('split');
      slider.value = split?.trim() && +split >= 0 && +split <= 100 ? split : '38';
      divide();
      group = all('[data-view]').filter(el => el.dataset.view === link.dataset.view);
      index = group.indexOf(link);
      preview(0, preset);
      viewer.showModal();
    }
    function arrows(event, move) {
      if (event.altKey || event.ctrlKey || event.metaKey || event.target === slider) return;
      if (event.key === 'ArrowLeft' || event.key === 'ArrowRight') {
        event.preventDefault();
        move(event.key === 'ArrowLeft' ? -1 : 1);
        if (rail.contains(event.target)) thumbnails[slide].focus({preventScroll:true});
      }
    }
    let touch, moved = false;
    panorama.addEventListener('touchstart', e => {
      moved = false;
      touch = e.touches.length === 1 ? e.touches[0] : null;
    }, {passive:true});
    panorama.addEventListener('touchend', e => {
      if (!touch || e.touches.length) return;
      const dx = e.changedTouches[0].clientX - touch.clientX, dy = e.changedTouches[0].clientY - touch.clientY;
      if (Math.abs(dx) > Math.max(45, Math.abs(dy)*1.5)) {
        moved = true;
        show(dx > 0 ? -1 : 1);
        setTimeout(() => { moved = false; }, 300);
      }
    }, {passive:true});
    show(0,true);
    // The high-priority cover can finish before this deferred script runs.
    recover(panorama);
    for (const btn of all('[data-step]')) btn.onclick = () => show(+btn.dataset.step);
    $('#street').onkeydown = e => arrows(e, show);
    if (!viewer.showModal) return;
    compare.hidden = false;
    compare.onclick = () => open(cover,'compare');
    around.hidden = !CSS.supports('transform-style','preserve-3d');
    modes.querySelector('[data-mode=around]').hidden = around.hidden;
    share.title = share.getAttribute('aria-label');
    around.title = around.getAttribute('aria-label');
    around.onclick = () => open(cover,'around');
    for (const link of all('[data-view]')) {
      link.setAttribute('aria-haspopup', 'dialog');
      link.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
        event.preventDefault();
        if (link !== cover || !moved) open(link);
      };
    }
    for (const btn of all('[data-view-step]')) btn.onclick = () => preview(+btn.dataset.viewStep);
    $('#close').onclick = () => viewer.close();
    viewer.onclick = e => { if (e.target === viewer) viewer.close(); };
    viewer.onclose = () => {
      if (viewer.open) return;
      ++revision;
      releaseViews();
      viewer.removeAttribute('aria-busy');
      const url = new URL(location.href);
      if ((origin === compare || origin === around) && url.searchParams.has('mode')) {
        for (const key of ['mode','heading','tilt','zoom','split']) url.searchParams.delete(key);
        url.searchParams.set('view', views[slide][0]);
        history.replaceState(history.state, '', url.href);
      }
      origin?.focus({preventScroll:true});
    };
    // A pan can move focus to the document, as can Fit disabling itself.
    document.addEventListener('keydown', e => {
      if (!viewer.open || e.target === fallback || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
      if (mode === 'compare' || viewer.hasAttribute('aria-busy') || !lens.key(e)) arrows(e, preview);
    });
    if (!location.hash && params.get('view') === views[slide][0]) {
      if (params.get('mode') === 'light') open(cover, 'compare', params);
      if (params.get('mode') === '360' && !around.hidden) open(cover, 'around', params);
    }
  }

  function finder() {
    const atlas = $('landmark-atlas'), query = $('#find');
    if (!atlas.sites) return;
    const count = atlas.sites.length;
    for (const span of all('h2 [data-atlas-count]')) span.textContent = number(count);
    const normalize = s => s.normalize('NFC').toLowerCase().replace(/[\s'’-]/g, '');
    const buttons = all('[data-site]'), hint = $('#site-hint'), tile = $('#tile');
    const title = $('#site-title'), hit = $('#north-hit');
    // Reuse the mapped viewpoints. These scenes have no tile on the contact sheet.
    const north = all('.north-scenes figure').map(figure => {
      const scene = { image:figure.querySelector('img').src, link:figure.querySelector('a[lang="'+lang+'"]') };
      for (const code of ['ko','en']) {
        const city = figure.querySelector('small [lang="'+code+'"]').textContent;
        const name = figure.querySelector('a[lang="'+code+'"]').textContent.trim();
        scene[code] = { city, name, label:city+' '+name };
      }
      return scene;
    });
    const other = atlas.alternateSites?.() || atlas.sites;
    const english = lang === 'en' ? atlas.sites : other;
    const index = atlas.sites.map((name, i) => [normalize(name), normalize(other[i])]);
    for (const scene of north)
      index.push([normalize(scene.ko.label), normalize(scene.en.label), '북한', 'northkorea']);
    const key = id => id < count ? english[id] : north[id-count]?.en.label;
    let matches = [], active = -1;
    function describe(id, docked) {
      // Moving across the sheet must not displace a search result.
      if (!docked && id !== undefined && (query.value || !tile.hidden || !hit.hidden)) return;
      const scene = north[id-count];
      tile.hidden = !docked || !!scene;
      hit.hidden = !scene;
      if (scene) {
        hit.href = scene.link.href;
        hit.querySelector('img').src = scene.image;
        hit.querySelector('small').textContent = scene[lang].city;
        hit.querySelector('strong').textContent = scene[lang].name;
      }
      title.textContent = atlas.sites[id] || '';
      active = matches.indexOf(id);
      $('#matches').textContent = !matches.length ? pick('일치하는 장소가 없습니다.', 'No matching sites.')
        : active === -1 ? number(matches.length) + pick('곳', ' sites')
        : number(active + 1) + ' / ' + number(matches.length);
      for (const btn of buttons) btn.disabled = matches.length < 2;
      hint.hidden = id !== undefined || !matches.length;
      if (docked) keepSelection({site:key(id)}, 'landmarks');
    }
    function select(id) {
      if (id < count) atlas.selectSite(id, tile);
      else {
        atlas.selectSite(null);
        describe(id, true);
      }
    }
    function seek(delta) {
      if (matches.length < 2) return;
      const i = active < 0 ? (delta > 0 ? 0 : matches.length - 1)
        : (active + delta + matches.length) % matches.length;
      select(matches[i]);
    }
    function search(preferred) {
      const q = normalize(query.value);
      matches = [];
      index.forEach((names, i) => {
        if (q ? names.some(name => name.includes(q)) : i < count) matches.push(i);
      });
      // An individual tower and its block often share the same name.
      const exact = q ? matches.findIndex(i => index[i].slice(0, 2).includes(q)) : -1;
      if (exact > 0) matches.unshift(matches.splice(exact, 1)[0]);
      if (q && matches.length) select(matches.includes(preferred) ? preferred : matches[0]);
      else {
        atlas.selectSite(null);
        describe();
        keepSelection({site:null});
      }
    }
    atlas.onSiteChange = describe;
    atlas.containLens = true;
    for (const btn of buttons) btn.onclick = () => seek(+btn.dataset.site);
    query.oninput = () => search();
    query.onkeydown = e => {
      if (!e.isComposing && e.key === 'Enter') seek(e.shiftKey ? -1 : 1);
    };
    $('.finder').hidden = false;
    const preset = params.get('site');
    const id = preset ? index.findIndex((_,i) => key(i) === preset) : -1;
    if (id >= 0) query.value = atlas.sites[id] || north[id-count][lang].label;
    search(id);
  }

  // A small aggregate file keeps the simulation and individual records off the client.
  async function figure() {
    const plot = $('#plot'), svg = $('#curve'), district = $('#district'), hour = $('#hour');
    const days = all('[data-day]'), series = new Map();
    let day = 'wd';
    try {
      const response = await fetch('seoul-2025.csv');
      if (!response.ok) throw new Error(response.status);
      const rows = (await response.text()).trim().split(/\r?\n/).slice(1);
      for (const row of rows) {
        const [code, ko, en, kind, h, count, estimate] = row.split(',');
        if (!series.has(code)) series.set(code, { name:pick(ko, en), wd:[], we:[] });
        series.get(code)[kind][+h] = [+count, +estimate];
      }
      const complete = values => values.length === 24 && values.filter(pair => pair.every(Number.isFinite)).length === 24;
      if (series.size !== 25 || [...series.values()].some(d => !complete(d.wd) || !complete(d.we))) {
        throw new Error('Incomplete hourly data');
      }
    } catch {
      plot.textContent = pick('시간대별 자료를 불러오지 못했습니다. 아래 표에서 연구 결과를 확인하세요.', 'Hourly data could not load. The study results are in the table below.');
      plot.hidden = false;
      return;
    }
    for (const [code, {name}] of [...series].sort((a, b) => a[1].name.localeCompare(b[1].name, lang))) {
      district.add(new Option(name, code));
    }
    const requested = params.get('district'), requestedHour = params.get('hour');
    district.value = series.has(requested) ? requested : '11680';
    day = params.get('day') === 'we' ? 'we' : 'wd';
    hour.value = /^(?:[01]?\d|2[0-3])$/.test(requestedHour) ? requestedHour : '9';
    const copy = $('#share-chart');
    const choice = () => ({district:district.value, day, hour:hour.value});
    const link = () => {
      const url = new URL(location.pathname, location.href);
      url.search = new URLSearchParams({lang,...choice()});
      url.hash = 'seoulsim';
      return url.href;
    };
    function remember() {
      keepSelection(choice(), 'seoulsim');
      clearCopy();
      // A slider drag should not fill the Back stack with intermediate hours.
      history.replaceState(history.state, '', link());
    }
    const clearCopy = copyLink(copy, $('#chart-status'), $('#chart-link'), link,
      pick('그래프 링크를 복사했습니다.', 'Chart link copied.'));
    copy.hidden = false;
    if (params.has('district') || params.has('day') || params.has('hour')) keepSelection(choice(), location.hash);
    for (const btn of days) btn.setAttribute('aria-pressed', btn.dataset.day === day);
    plot.hidden = false;

    function draw() {
      const values = series.get(district.value)[day];
      const w = svg.clientWidth, h = svg.clientHeight;
      if (!w || !h) return;
      const bottom = h - 30, top = 16;
      const min = Math.min(...values.flat()), max = Math.max(...values.flat());
      const rawStep = Math.max(1, (max - min) / 4);
      const power = 10 ** Math.floor(Math.log10(rawStep));
      const step = [1, 2, 2.5, 5, 10].find(n => n * power >= rawStep) * power;
      const lo = Math.floor(min / step) * step, hi = Math.ceil(max / step) * step;
      const small = w < 500, left = number(hi).length * (small ? 6.5 : 8) + 11, right = w - 13;
      const x = i => left + i * (right - left) / 23;
      const y = value => bottom - (value - lo) * (bottom - top) / (hi - lo);
      svg.replaceChildren();
      function add(tag, attrs, content) {
        const el = document.createElementNS('http://www.w3.org/2000/svg', tag);
        for (const [key, value] of Object.entries(attrs)) el.setAttribute(key, value);
        if (content) el.textContent = content;
        svg.append(el);
        return el;
      }
      for (let v = lo; v <= hi; v += step) {
        add('line', {x1:left, x2:right, y1:y(v), y2:y(v), class:'grid'});
        add('text', {x:left - 10, y:y(v) + 4, 'text-anchor':'end'}, number(v));
      }
      for (const tick of small ? [0, 6, 12, 18, 23] : [0, 3, 6, 9, 12, 15, 18, 21, 23]) {
        add('text', {x:x(tick), y:h - 7, 'text-anchor':'middle'}, two(tick));
      }
      const cursor = add('line', {id:'cursor', y1:top, y2:bottom});
      const dots = ['measured', 'model'].map((name, j) => {
        const points = values.map((pair, i) => x(i) + ',' + y(pair[j])).join(' ');
        add('polyline', {points, class:name});
        return add('circle', {class:name, r:j === 0 ? 6 : 5});
      });
      // The native slider covers the plotting area and stays keyboard accessible.
      hour.style.left = left - 9 + 'px';
      hour.style.width = right - left + 18 + 'px';
      hour.oninput = () => {
        const t = +hour.value, [observed, simulated] = values[t];
        const time = two(t) + ':00';
        $('#clock').textContent = time;
        hour.setAttribute('aria-valuetext', time);
        $('#observed').textContent = number(observed);
        $('#simulated').textContent = number(simulated);
        $('#split').textContent = day === 'wd' && t === 14 ? pick('보정 자료', 'Calibration') : pick('검증 자료', 'Validation');
        cursor.setAttribute('x1', x(t));
        cursor.setAttribute('x2', x(t));
        dots.forEach((dot, j) => {
          dot.setAttribute('cx', x(t));
          dot.setAttribute('cy', y(values[t][j]));
        });
      };
      hour.oninput();
    }
    hour.onchange = remember;
    district.onchange = () => { draw(); remember(); };
    for (const btn of days) btn.onclick = () => {
      day = btn.dataset.day;
      for (const b of days) b.setAttribute('aria-pressed', b === btn);
      draw();
      remember();
    };
    draw();
    if ('ResizeObserver' in window) new ResizeObserver(draw).observe(svg);
    else addEventListener('resize', draw);
  }

  async function credits() {
    const body = $('#lb-rows'), tabs = all('[data-lb]');
    let data;
    try {
      const response = await fetch('../data/credits.json');
      if (!response.ok) return;
      data = await response.json();
    } catch {
      return; // The contributor list in the repository remains available.
    }
    function append(parent, tag, value, css) {
      const el = document.createElement(tag);
      if (value != null) el.textContent = value;
      if (css) el.className = css;
      parent.append(el);
      return el;
    }
    function draw(view) {
      const week = view === 'week', rows = week ? data.week : data.rows;
      for (const tab of tabs) tab.setAttribute('aria-pressed', tab.dataset.lb === view);
      $('#lb-asof').textContent = week ? data.weekFrom + ' ~ ' + data.asOf
        : pick(data.asOf + ' 기준 ' + data.people + '명', data.people + ' contributors as of ' + data.asOf);
      body.replaceChildren();
      if (!rows.length) {
        append(append(body, 'tr'), 'td', pick('이번 주에는 아직 반영된 기여가 없습니다.', 'No contributions merged this week.')).colSpan = 4;
      }
      for (const r of rows) {
        const tr = append(body, 'tr');
        append(tr, 'td', r.rank);
        const who = append(tr, 'td'), name = append(who, r.github ? 'a' : 'strong', r.name);
        if (r.github) name.href = 'https://github.com/' + encodeURIComponent(r.github);
        const tier = data.tiers.find(t => t.id === r.tier);
        if (!week && tier) append(who, 'span', tier[lang], 'tier');
        if (r.areas?.length) append(who, 'small', r.areas.slice(0, 2).join(', '));
        const share = append(append(tr, 'td'), 'div', null, 'share');
        append(append(share, 'i'), 'u').style.width = Math.max(0, Math.min(100, r.share)) + '%';
        append(share, 'span', r.share.toFixed(1) + '%');
        append(tr, 'td', r.pts.toFixed(1));
      }
    }
    draw('all');
    for (const tab of tabs) tab.onclick = () => draw(tab.dataset.lb);
    $('#period').hidden = false;
  }

  function citation() {
    const source = $('#bibtex'), feedback = $('#copied');
    let timer;
    $('#copy').onclick = async () => {
      clearTimeout(timer);
      try {
        await navigator.clipboard.writeText(source.textContent);
        feedback.textContent = pick('인용 정보를 복사했습니다.', 'Citation copied.');
      } catch {
        const range = document.createRange();
        range.selectNodeContents(source);
        const selection = getSelection();
        selection.removeAllRanges();
        selection.addRange(range);
        feedback.textContent = pick('선택한 인용 정보를 직접 복사하세요.', 'Copy the selected citation manually.');
      }
      timer = setTimeout(() => { feedback.textContent = ''; }, 4000);
    };
  }

  navigation();
  gallery();
  finder();
  citation();
  figure();
  credits();
})();
