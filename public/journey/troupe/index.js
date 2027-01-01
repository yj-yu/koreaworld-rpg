import { festivalArchive } from './festival-archive.js';
import { paradeLog } from './parade-log.js';
import { loomRegister } from './loom-register.js';
import { textileBook } from './cloth-book.js';
import { clothRoom } from './cloth-room.js';
import { floorAlbum } from './floor-album.js';
import { souvenirRack } from './souvenir-rack.js';
import { galleryNotebook } from './gallery-ticket.js';
import { printRoom } from './print-room.js';
import { printShop } from './stencils.js';
import { beadRoom } from './bead-room.js';
import { beadBook } from './bead-book.js';
import { loft } from './fly-loft.js';
import { workshop } from './workshop.js';
import { libraryOfLights } from './festival-desk.js';
import { lightDesk } from './light-desk.js';
import { cabinet } from './review.js';
import { cuttingRoom } from './cutting-room.js';
import { company } from './tour.js';
import { playhouse } from './playhouse.js';
import { button, element, openDirectory } from '../directory-controls.js';
import { acts } from './rehearsal.js';
import { studio } from './studio.js';

export function openTroupe({ parent, district, month, place, en }) {
  const view = openDirectory('shadow-troupe', '순회 그림자극단', '');
  if (!view) return;
  const { dialog, controller, status } = view;
  const t = (ko, english) => en ? english : ko;
  const style = element('link', dialog);
  style.rel = 'stylesheet';
  style.href = new URL('./stage.css', import.meta.url).href;
  parent.addEventListener('close', () => dialog.close(), { once: true, signal: controller.signal });
  status.hidden = true;
  const title = t('순회 그림자극단', 'Touring shadow theatre');
  dialog.querySelector('.md-header strong').textContent = title;
  dialog.setAttribute('aria-label', title);
  const room = element('div', dialog, null, 'st-room');
  const header = element('div', room, null, 'st-head');
  element('small', header, place(district) + ' / ' + month + t('월', ''));
  const tally = element('strong', header);
  const nav = element('div', room, null, 'st-tools st-nav');
  const practiceTab = button(nav, t('인형 연습', 'Practice'), () => switchTo(0));
  const seasonTab = button(nav, t('지역 공연', 'Regional plays'), () => switchTo(1));
  const tourTab = button(nav, t('순회 일정', 'On tour'), () => switchTo(2));
  const directorTab = button(nav, t('자유 연출', 'Direct'), () => switchTo(3));
  const lightTab = button(nav, t('무대 조명', 'Lighting'), () => switchTo(4));
  const mobileTab = button(nav, t('균형 장식', 'Mobiles'), () => switchTo(5));
  const beadTab = button(nav, t('구슬 상자', 'Beads'), () => switchTo(6));
  const paperTab = button(nav, t('한지 병풍', 'Paper screens'), () => switchTo(7));
  const clothTab = button(nav, t('조각보', 'Patchwork'), () => switchTo(8));
  const records = new Map();
  function count() {
    let stars = 0;
    for (const row of records.values()) stars += row.stats.stars;
    tally.textContent = t('연습실 ', 'Studio ') + records.size + ' / ' + acts.length + '   ★ ' + stars;
  }
  function finish(act, stats, code) {
    const old = records.get(act.index);
    if (!old || stats.stars > old.stats.stars ||
      (stats.stars === old.stats.stars && stats.moves < old.stats.moves)) {
      records.set(act.index, { stats, code });
      count();
      render();
    }
  }
  const stage = studio(room, t, controller.signal, finish);
  const book = element('details', room);
  element('summary', book, t('이번 연습의 장면별 기록', 'Scene records for this rehearsal'));
  const rows = element('div', book, null, 'st-deck');
  function render() {
    rows.replaceChildren();
    for (const act of acts) {
      const card = element('div', rows, null, 'st-record');
      const record = records.get(act.index);
      button(card, t(...act.title), () => {
        stage.open(act.index);
        stage.box.scrollIntoView({ block: 'start' });
      });
      if (!record) continue;
      element('strong', card, '★'.repeat(record.stats.stars) + ' / ' + record.stats.moves);
      const field = element('input', card);
      field.readOnly = true;
      field.value = record.code;
      field.setAttribute('aria-label', t(...act.title));
      field.onfocus = () => field.select();
    }
  }
  const season = playhouse(room, t, controller.signal, district);
  let storage;
  try { storage = window.localStorage; } catch { /* Session only. */ }
  const shelf = cabinet(storage);
  const festivals = libraryOfLights(storage);
  const beadStore = beadBook(storage);
  const prints = printShop(storage);
  const looms = loomRegister(storage);
  const bookOfCloth = textileBook(storage);
  const tour = company(room, t, district, month, season, () => switchTo(1), shelf, festivals, {
    signal: controller.signal, screenings: festivalArchive(storage),
    parades: paradeLog(storage), looms, cloth: bookOfCloth,
    weave(i) { switchTo(8); cloth.weave(i); },
    sew(i) { switchTo(8); cloth.choose(i); },
    beads: beadStore, prints, notebook: galleryNotebook(storage), rack: souvenirRack(storage), album: floorAlbum(storage),
    visit(kind, index) {
      const target = kind === 'bead' ? beads : paper;
      switchTo(kind === 'bead' ? 6 : 7);
      target.select(index);
    },
  });
  const editor = cuttingRoom(room, t, controller.signal, shelf);
  const lights = lightDesk(room, t, festivals);
  const mobiles = workshop(room, t, controller.signal, loft(storage), code => {
    editor.mount(code);
    switchTo(3);
    editor.root.scrollIntoView({ block: 'start' });
  });
  const beads = beadRoom(room, t, beadStore);
  const paper = printRoom(room, t, prints, code => {
    editor.illuminate(code);
    switchTo(3);
    editor.root.scrollIntoView({ block: 'start' });
  });
  const cloth = clothRoom(room, t, bookOfCloth, looms, i => {
    switchTo(2);
    tour.counter.open(i);
  }, code => {
    editor.drape(code);
    switchTo(3);
    editor.root.scrollIntoView({ block: 'start' });
  });
  function switchTo(index) {
    [practiceTab, seasonTab, tourTab, directorTab, lightTab, mobileTab, beadTab, paperTab, clothTab].forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
    stage.box.hidden = book.hidden = tally.hidden = index !== 0;
    if (index !== 0) stage.stop();
    if (index === 1) season.open();
    else season.hide();
    if (index === 2) tour.open();
    else tour.hide();
    if (index === 3) editor.open();
    else editor.hide();
    if (index === 4) lights.open();
    else lights.hide();
    if (index === 5) mobiles.open();
    else mobiles.hide();
    if (index === 6) beads.open();
    else beads.hide();
    if (index === 7) paper.open();
    else paper.hide();
    if (index === 8) cloth.open();
    else cloth.hide();
  }
  switchTo(0);
  render();
  count();
}
