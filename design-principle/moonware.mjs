import { match as replayMatch } from '../public/journey/kiln/draft/record.js';
import { readTicket, ticket } from '../public/journey/kiln/light/exchange.js';
import { readFileSync } from 'node:fs';
import { toWorld } from '../scripts/heritage-kr/ground.mjs';
import { museumRows } from '../public/journey/museum-directory-core.js';
import { catalogue } from '../public/journey/kiln/province/selection.js';
import { commissions, location } from '../public/journey/kiln/commissions.js';
import { cylinder, stroke, suggestion, distance } from '../public/journey/kiln/wheel.js';
import { steps, offsets } from '../public/journey/kiln/ornament.js';
import { hearth } from '../public/journey/kiln/firing.js';

const data = JSON.parse(readFileSync(new URL('../public/data/museum-local/dj.json', import.meta.url)));
const localRows = museumRows(data, '대전', { x: 0, z: 0 }, toWorld);
const venue = localRows[0];
const order = commissions(venue)[2];

export async function enter(page, en) {
  await page.evaluate(async ({ en, key, anchor }) => {
    localStorage.removeItem('seoulworld-rpg.kiln.v1.practice.shows.' + anchor);
    localStorage.removeItem(key);
    // The comparison harness visits both languages at one test origin.
    // Start both tours with identical saves, including independent benches.
    for (const id of Object.keys(localStorage)) {
      if (id.startsWith('moonware.')) localStorage.removeItem(id);
    }
    localStorage.removeItem('seoulworld-rpg.kiln.v1.survey.대전');
    for (const section of ['village', 'light', 'duet', 'bead-studio', 'beads', 'marbling', 'tea', 'gallery', 'mural', 'cart', 'parcel', 'letters', 'relay', 'cases', 'festival']) {
      localStorage.removeItem('seoulworld-rpg.kiln.v1.practice.' + section + '.' + key.slice('seoulworld-rpg.kiln.v1.'.length));
    }
    localStorage.removeItem('seoulworld-rpg.kiln.v1.album');
    if (en) await window.__i18n.enable();
    const { openMuseumDirectory } = await import('/journey/museum-directory.js');
    const { origin: o } = await (await fetch('/chunks/manifest.json')).json();
    await openMuseumDirectory({
      position: { x: 0, z: 0 }, cities: [],
      toXZ: (lat, lon) => [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz],
    }, { core: { cityAt: () => ({ id: '대전' }) } });
  }, { en, anchor: location(catalogue(localRows)[0].row), key: 'seoulworld-rpg.kiln.v1.' + location(venue) });
  await page.locator('#museum-directory article').first().waitFor();
}

export async function makePiece(page, after, shot) {
  await shot('directory');
  if (after) {
    await page.locator('.kc-door').click();
    await page.locator('.kc-orders button').nth(2).click();
  }
  await shot('studio', '.kc-brief');
  if (after) {
    await page.locator('.kc-survey > summary').click();
    await page.locator('.kc-trail-start').click();
    const actions = page.locator('.kc-measure button');
    await actions.nth(1).click();
    await actions.first().click();
  }
  await shot('survey', '.kc-probes canvas');
  if (after) await page.locator('.kc-survey > summary').click();
  await shot('wheel', '.kc-wheel');
  if (after) {
    let shape = cylinder();
    while (distance(shape, order.form.shape)) {
      const { from, to } = suggestion(shape, order.form.shape);
      await page.locator('.kc-course').nth(from).locator('button').nth(to > from ? 0 : 1).click();
      shape = stroke(shape, from, to);
    }
    await page.locator('.kc-pigments button').nth(order.glaze).click();
  }
  await shot('bands', '.kc-tape');
  if (after) {
    for (const id of steps(order, offsets(order))) await page.locator('.kc-tape button').nth(id).click();
  }
  await shot('kiln', '.kc-fire');
  if (after) {
    for (const id of hearth(order).optimum.moves) await page.locator('.kc-options button').nth(id).click();
  }
  await shot('delivery', '.kc-result');
  if (after) {
    await page.locator('.kc-nav button').nth(1).click();
    await page.locator('.kc-stack .kc-course').nth(1).locator('button').last().click();
    await page.locator('.kc-brush button').last().click();
    await page.locator('.kc-cells button').nth(0).click();
    await page.locator('.kc-colors button').nth(4).click();
  }
  await shot('artist', '.kc-maker canvas');
  await shot('stamps', '.kc-cells');
  if (after) await page.locator('.kc-save button').nth(1).click();
  await shot('shelf', '.kc-shelf');
  if (after) {
    await page.locator('.kc-nav button').first().click();
    await page.locator('.kc-nav button').nth(2).click();
    await page.locator('.kc-mosaic').waitFor();
  }
  await shot('repair', '.kc-sample');
  if (after) {
    const hint = page.locator('.kc-mend button').last();
    for (let i = 0; i < 8 && await hint.isEnabled(); i++) {
      await hint.click();
      await page.locator('.kc-mosaic .kc-outline:focus').click();
    }
    await page.locator('.kc-restored').waitFor();
  }
  await shot('restored', '.kc-restored');
  if (after) {
    await page.locator(".kc-nav button").nth(3).click();
    await page.locator(".kc-plan button").last().waitFor();
    for (let i = 0; i < 3; i++) {
      await page.locator(".kc-plan button").last().click();
      await page.locator(".kc-guide").click();
    }
  }
  await shot("route", ".kc-gifts canvas");
  await shot("gifts", ".kc-delivery");
  if (after) {
    await page.locator('.kc-nav button').nth(4).click();
    await page.locator('.kc-courses button').last().click();
    await page.emulateMedia({ reducedMotion: 'reduce' });
  }
  await shot('cart', '.kc-roads canvas');
  if (after) {
    for (let i = 0; i < 14; i++) {
      await page.locator('.kc-road-tools button').nth(1).click();
      await page.locator('.kc-drives .kc-guide').click();
    }
    await page.locator('.kc-arrival').waitFor();
  }
  await shot('arrival', '.kc-arrival');
  if (after) {
    await page.locator('.kc-coach summary').click();
    await page.locator('.kc-split-nav button').first().click();
  }
  await shot('splits', '.kc-coach canvas');
  if (after) {
    await page.locator('.kc-nav button').nth(5).click();
    await page.locator('.kc-teas button').last().click();
    await page.locator('.kc-tea-tools button').nth(2).click();
  }
  await shot('tea', '.kc-tea canvas');
  if (after) {
    for (let i = 0; i < 16; i++) {
      await page.locator('.kc-pours .kc-guide').click();
      if (await page.locator('.kc-tea-tools button').nth(2).isDisabled()) break;
      await page.locator('.kc-tea-tools button').nth(2).click();
    }
    await page.locator('.kc-served').filter({ hasText: '★★★' }).waitFor();
  }
  await shot('served', '.kc-served');
  if (after) {
    await page.locator('.kc-nav button').nth(6).click();
    await page.locator('.kc-halls button').last().click();
    await page.locator('.kc-lights button').nth(2).click();
  }
  await shot('gallery', '.kc-floor');
  if (after) {
    for (let i = 0; i < 9; i++) {
      await page.locator('.kc-floor .kc-guide').click();
      if (await page.locator('.kc-lights button').nth(2).isDisabled()) break;
      await page.locator('.kc-lights button').nth(2).click();
    }
    await page.locator('.kc-opened').filter({ hasText: '★★★' }).waitFor();
    await page.locator('.kc-tour button').last().click();
  }
  await shot('opening', '.kc-tour canvas');
  if (after) {
    await page.locator('.kc-nav button').nth(7).click();
    await page.locator('.kc-inlay-tools button').last().click();
  }
  await shot('mural', '.kc-squares');
  if (after) {
    for (let i = 0; i < 12; i++) {
      await page.locator('.kc-apply').click();
      if (await page.locator('.kc-inlay-tools button').last().isDisabled()) break;
      await page.locator('.kc-inlay-tools button').last().click();
    }
    await page.locator('.kc-tile-end').filter({ hasText: /./ }).waitFor();
    await page.locator('.kc-panels button').last().click();
  }
  await shot('wall', '.kc-wall canvas');
  if (after) {
    await page.locator('.kc-nav button').nth(8).click();
    await page.locator('.kc-journal .kc-register').waitFor();
  }
  await shot('journal', '.kc-journal .kc-resume');
  if (after) {
    const lamps = page.locator('.kc-register details').nth(1);
    if (!await lamps.evaluate(el => el.open)) await lamps.locator('summary').click();
    await lamps.locator('.kc-watch').first().click();
    await page.locator('.kc-playback .kc-tools button').last().click();
  }
  await shot('history', '.kc-playback canvas');
  if (after) {
    await page.locator('.kc-cases > summary').click();
    await page.locator('.kc-interview button').first().click();
    await page.locator('.kc-attribution select').first().selectOption('0');
  }
  await shot('testimony', '.kc-reader canvas');
  if (after) {
    await page.locator('.kc-festival > summary').click();
    await page.locator('.kc-canals button').last().click();
    await page.locator('.kc-tide button').nth(2).click();
  }
  await shot('festival', '.kc-harbour canvas');
  if (after) {
    await page.locator('.kc-wind .kc-guide').click();
    await page.locator('.kc-fair > summary').click();
  }
  await shot('lanterns', '.kc-fair .kc-entry');
  if (after) await page.locator('.kc-fair .kc-entry button').last().click();
  if (after) {
    await page.locator('.kc-files button').last().click();
    await page.locator('.kc-interview button').last().click();
    await page.locator('.kc-evidence > summary').click();
  }
  await shot('evidence', '.kc-quote');
  if (after) {
    await page.locator('.kc-nav button').nth(9).click();
    const dispatch = page.locator('.kc-dispatch');
    await dispatch.locator('input').press('End');
  }
  await shot('relay', '.kc-dispatch canvas');
  if (after) {
    const actions = page.locator('.kc-dispatch .kc-tools').last().locator('button');
    for (let i = 0; i < 3; i++) {
      await actions.last().click();
      await actions.first().click();
    }
  }
  await shot('shift-report', '.kc-report');
  if (after) await page.locator('.kc-nav button').first().click();
}

// Capture the path from the completed Daejeon order to the first letter.
// Keep the ordinary practice run intact for the subsequent cart captures.
async function mailScenes(page, after, shot) {
  const cloth = page.locator('.kc-cloth');
  if (after) await cloth.locator('summary').click();
  await shot('patchwork', '.kc-cloth .kc-patches');
  if (after) {
    const hint = cloth.getByText(/^(접는 순서 힌트|Folding hint)$/);
    for (let turn = 0; turn < 4; turn++) {
      await hint.click();
      const answer = await cloth.locator('[role=status]').innerText();
      await cloth.locator('.kc-flaps button').filter({ hasText: answer }).click();
    }
    await cloth.getByText(/^(포장한 그릇 싣기|Load wrapped piece)$/).click();
    await page.locator('.kc-shipments').waitFor();
  }
  await shot('parcel', '.kc-roads canvas');
  const letters = page.locator('.kc-letters');
  if (after) {
    const brake = page.locator('.kc-drives button').first();
    for (let n = 0; n < 14 && await brake.isEnabled(); n++) await brake.click();
    await letters.locator('summary').first().click();
    await letters.locator('.kc-letter-actions').waitFor();
  }
  await shot('recipient', '.kc-letter-scene');
  if (after) for (let n = 0; n < 4; n++) await letters.locator('.kc-letter-actions button').first().click();
  await shot('letter-box', '.kc-letter-box');
  if (after) {
    await page.locator('.kc-nav button').first().click();
    await cloth.locator('summary').click();
  }
}

// Drive the actual navigation callbacks in a small Daejeon world. These
// coordinates live in the fixture, never in a real player save.
export async function walkPrint(page, after, shot) {
  const panel = page.locator('.kc-woodcut');
  const target = panel.locator('.kc-print-destination');
  const hint = panel.locator('.kc-tools button').filter({ hasText: /최단 동선 힌트|Route hint/ });
  async function reopen() {
    await page.locator('#museum-directory').waitFor({ state: 'detached' });
    await page.evaluate(() => window.reopenPrint());
    await page.locator('.kc-door').click();
    await panel.locator('summary').first().click();
    await panel.locator('.kc-print-counter > select').waitFor();
  }
  if (after) {
    await page.locator('#kiln-court .md-header button').click();
    await page.locator('#kiln-court').waitFor({ state: 'detached' });
    await page.locator('#museum-directory .md-header button').click();
    await page.evaluate(async () => {
      localStorage.removeItem('seoulworld-rpg.kiln.v1.prints.대전');
      const { origin: o } = await (await fetch('/chunks/manifest.json')).json();
      const { openMuseumDirectory } = await import('/journey/museum-directory.js');
      const position = { x: 0, z: 0 };
      window.printVisits = [];
      window.reopenPrint = () => openMuseumDirectory({
        position, cities: [],
        toXZ: (lat, lon) => [(lon - o.lon) * o.kx, (o.lat - lat) * o.kz],
        mark: (x, z, name) => window.printVisits.push(['mark', name, x, z]),
        travel(x, z, name) {
          Object.assign(position, { x, z });
          window.printVisits.push(['travel', name, x, z]);
        },
      }, { core: { cityAt: () => ({ id: '대전' }) } });
    });
    await reopen();
    await panel.locator('.kc-print-counter > select').selectOption('1');
    await panel.locator('.kc-print-counter > button').click();
  }
  await shot('print-blocks', '.kc-prints');
  if (after) {
    for (let step = 0; step < 5; step++) {
      if (step < 4) await hint.click();
      const travel = target.locator('.md-actions button');
      if (!step) {
        await travel.first().click();
        await reopen();
      }
      if (await travel.count()) {
        await travel.last().click();
        await reopen();
      }
      await target.locator(':scope > button').click();
      if (step === 1) await shot('print-route', '.kc-print-destination');
    }
  } else await shot('print-route');
  await shot('print-seal', '.kc-woodcut a');
}

export async function foldPrint(page, after, shot) {
  const screen = page.locator('.kc-screen');
  const hall = screen.locator('.kc-screen-prize');
  if (after) {
    await screen.locator('summary').click();
    await screen.locator('.kc-bindings button').last().click();
  }
  await shot('hinges', '.kc-screen canvas');
  if (after) {
    const hints = screen.getByText(/^(구간 추천|Suggest span)$/);
    const turn = screen.getByText(/^(묶어 돌리기|Turn span)$/);
    for (let i = 0; i < 15 && await hall.isHidden(); i++) {
      await hints.click();
      await turn.click();
    }
    await hall.waitFor();
  }
  await shot('folding-screen', '.kc-screen canvas');
  await shot('transfer', '.kc-screen-prize canvas');
}

// The prior directory is the closest available comparison for these new scenes.
export async function planShow(page, after, shot) {
  const room = page.locator('.kc-regional');
  const enter = () => page.locator('.kc-nav button').nth(10).click();
  if (after) {
    await enter();
    await room.locator('.kc-tags button').first().click();
    await room.locator('.kc-candidate button').click();
  }
  await shot('show-labels', '.kc-tags');
  if (after) {
    const controls = room.locator('.kc-tools button');
    await controls.nth(3).click();
    for (let i = 0; i < 9 && await room.locator('.kc-candidate button').isVisible(); i++) {
      await controls.nth(4).click();
      await room.locator('.kc-candidate button').click();
    }
    if (await controls.nth(4).isEnabled()) throw Error('Unfinished exhibition');
  }
  await shot('show-stands', '.kc-stands .kc-card');
  const hall = room.locator('.kc-hall');
  const hints = hall.locator('.kc-edits button').last();
  if (after) {
    await hall.locator('summary').click();
    await hall.locator('.kc-tools').first().locator('button').nth(2).click();
    await hall.locator('.kc-adjust').nth(5).click();
    await hall.locator('.kc-heights button').nth(2).click();
    await hall.locator('.kc-ray').nth(6).click();
    await hall.locator('.kc-edits button').first().click();
    await hall.locator('.kc-edits button').nth(1).click();
    for (let i = 0; i < 6; i++) await hints.click();
  }
  await shot('show-sightlines', '.kc-ray-grid');
  if (after) {
    for (let i = 0; i < 12 && await hints.isEnabled(); i++) await hints.click();
    await hall.locator('.kc-viewpoint button').click();
    await hall.locator('a').waitFor();
  }
  await shot('show-hall', '.kc-viewpoint');
  const review = hall.locator('.kc-timeline');
  if (after) {
    const slider = review.locator('input');
    await slider.focus();
    await slider.press('Home');
    for (let i = 0; i < 7; i++) await slider.press('ArrowRight');
    await review.locator('canvas').waitFor();
  }
  await shot('show-history', '.kc-timeline canvas');
  if (after) await review.locator('button').nth(2).click();
  if (after) await hall.locator('summary').click();
  if (after) await page.locator('.kc-nav button').first().click();
}

export async function marble(page, after, shot) {
  const studio = page.locator('#kiln-court');
  const panel = studio.locator('.kc-marbling');
  const nav = studio.locator('.kc-nav button');
  const controls = panel.locator('.kc-clay-controls button');
  if (after) {
    await nav.first().click();
    await studio.locator('.kiln-studio > select').first().selectOption('0');
    await nav.nth(1).click();
    await panel.locator(':scope > summary').click();
    await panel.locator('.kc-clay-tabs button').last().click();
    await controls.nth(1).click();
  }
  await shot('clay-rods', '.kc-marbling-table > canvas');
  if (after) {
    await controls.first().click();
    await controls.nth(2).click();
    await controls.nth(3).click();
    for (let i = 0; i < 8 && await controls.nth(1).isEnabled(); i++) {
      await controls.nth(1).click();
      await controls.first().click();
    }
    await panel.locator('a').waitFor();
    await panel.locator('input').press('End');
  }
  await shot('clay-slice', '.kc-clay-slice a');
  if (after) {
    await controls.last().click();
    await controls.first().click();
    await controls.last().click();
    await panel.locator('.kc-clay-slice > button').click();
  }
  await shot('clay-design', '.kc-maker canvas');
  if (after) await nav.first().click();
}

export async function beadGarden(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const panel = page.locator('.kc-marbling');
  const garden = panel.locator('.kc-beads');
  const tilt = garden.locator('.kc-tilt button');
  const edits = garden.locator('.kc-bead-edits button');
  async function step() {
    await tilt.last().click();
    await garden.locator('.kc-guided').click();
  }
  if (after) {
    await nav.nth(1).click();
    await panel.locator(':scope > summary').click();
    await garden.locator(':scope > summary').click();
    await step();
    await edits.first().click();
    await edits.nth(1).click();
    await tilt.last().click();
  }
  await shot('bead-rails', '.kc-bead-game > canvas');
  if (after) {
    for (let i = 0; i < 36 && await tilt.last().isEnabled(); i++) await step();
    await garden.locator('.kc-bead-prize button').waitFor();
  }
  await shot('bead-trail', '.kc-bead-prize canvas');
  if (after) {
    const watch = edits.last();
    await watch.click();
    if (await watch.getAttribute('aria-pressed') !== 'true') throw Error('Replay did not start');
    await watch.click();
    if (await watch.getAttribute('aria-pressed') !== 'false') throw Error('Replay did not stop');
    await garden.locator('.kc-bead-prize button').click();
    await nav.first().click();
  }
}

export async function designBeads(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const garden = page.locator('.kc-beads');
  const editor = garden.locator('.kc-plan');
  const tools = editor.locator('.kc-plan-tools button');
  const delivery = editor.locator('.kc-plan-delivery');
  const input = editor.locator('.kc-bead-exchange textarea');
  const load = editor.locator('.kc-bead-exchange button').first();
  if (after) {
    await nav.nth(1).click();
    await page.locator('.kc-marbling > summary').click();
    await garden.locator(':scope > summary').click();
    await editor.locator('summary').click();
    await delivery.locator('textarea').waitFor();
    const original = await delivery.locator('textarea').inputValue();
    await editor.locator('.kc-plan-desk > select').selectOption('0');
    // Toggle a real rail while keeping both legs solvable.
    for (let i = 0; i < 8; i++) {
      await editor.locator('.kc-plan-desk > select').selectOption(String(i));
      await editor.locator('.kc-plan-rails button').nth(2).click();
      if (await delivery.isVisible()) break;
      await tools.first().click();
    }
    const custom = await delivery.locator('textarea').inputValue();
    if (!custom.startsWith('BG1-') || custom === original) throw Error('No edited course');
    await tools.first().click();
    await tools.nth(1).click();
    await tools.last().click();
    await input.fill('BG1-0');
    await load.click();
    if (await delivery.locator('textarea').inputValue() !== custom) throw Error('Draft replaced on invalid input');
    await input.fill(custom);
    await load.click();
  }
  await shot('bead-editor', '.kc-plan-desk > canvas');
  if (after) {
    await tools.last().click();
    await delivery.locator('button').last().click();
    const guide = garden.locator('.kc-tilt button').last();
    await guide.click();
    await garden.locator('.kc-guided').click();
  }
  await shot('bead-challenge', '.kc-bead-game > canvas');
  const stand = garden.locator('.kc-duet');
  const history = stand.locator('.kc-duet-history button');
  async function next() {
    await history.nth(3).click();
    await stand.locator('.kc-next-tilt').click();
  }
  if (after) {
    await stand.locator('summary').click();
    await stand.locator('.kc-tools select').nth(1).selectOption('1');
    await next();
    await history.first().click();
    await history.nth(1).click();
  }
  await shot('twin-beads', '.kc-duet-boards');
  if (after) {
    const gift = stand.locator('.kc-duet-art button');
    for (let i = 0; i < 48 && !await gift.isVisible(); i++) await next();
    await gift.waitFor();
    await history.nth(2).click();
    await history.last().click();
    await gift.waitFor();
  }
  await shot('twin-print', '.kc-duet-art canvas');
  if (after) {
    const code = page.locator('.kc-code');
    const original = await code.inputValue();
    await stand.locator('.kc-duet-art button').click();
    if (await code.inputValue() === original) throw Error('Twin trails were not transferred');
    await page.locator('.kc-edit button').first().click();
    if (await code.inputValue() !== original) throw Error('Original design not restored');
    await nav.first().click();
  }
}

export async function lightWindows(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const pane = page.locator('.kc-light');
  const actions = pane.locator('.kc-light-actions button');
  const share = pane.locator('.kc-light-share');
  const preview = share.locator('.kc-light-diff');
  const gift = pane.locator('.kc-light-gift');
  const code = page.locator('.kc-code');
  let original;
  if (after) {
    await nav.nth(1).click();
    original = await code.inputValue();
    await pane.locator(':scope > summary').click();
    await actions.last().click();
  }
  await shot('glass-deduction', '.kc-light-board');
  if (after) {
    await pane.locator('.kc-light-accept').click();
    await share.locator('summary').click();
    const incoming = share.locator('textarea').last();
    const check = share.locator(':scope > button');
    await incoming.fill('LC1-invalid');
    await check.click();
    if (!await share.locator('output').innerText()) throw Error('Missing code error');
    const packet = readTicket(await share.locator('textarea').first().inputValue());
    const { game, marks } = packet;
    const first = [...marks].findIndex((v, i) => v !== game.initial[i]);
    const last = marks.lastIndexOf('?');
    await pane.locator('.kc-light-brush button').nth(marks[first] === '1' ? 1 : 0).click();
    const almost = [...game.solution];
    almost[last] = '?';
    await incoming.fill(ticket(game, almost.join('')));
    await check.click();
    if (!await preview.locator('button').isDisabled()) throw Error('Unresolved panes must block merge');
    await preview.locator('select').selectOption('theirs');
  }
  await shot('glass-friend', '.kc-light-diff');
  if (after) {
    await preview.locator('button').click();
    await actions.first().click();
    await actions.nth(1).click();
    await actions.last().click();
    await pane.locator('.kc-light-accept').click();
    await gift.locator('select').first().selectOption('1');
  }
  await shot('glass-card', '.kc-light-gift canvas');
  if (after) await gift.locator('select').last().selectOption('3');
  await shot('glass-seam', '.kc-light-gift canvas:last-of-type');
  if (after) {
    await gift.locator('button').click();
    if (await code.inputValue() === original) throw Error('Window design missing');
    await page.locator('.kc-edit button').first().click();
    if (await code.inputValue() !== original) throw Error('Could not restore the previous design');
    await nav.first().click();
  }
}

async function tradeRound(page, after, shot) {
  const panel = page.locator('.kc-trade');
  const buttons = panel.locator('.kc-merchant-drive > button');
  const submit = panel.locator('.kc-market-submit');
  const log = panel.locator('.kc-trade-past');
  const inventory = page.locator('.kc-year-grid tbody');
  const commit = page.locator('.kc-year-plan .kc-tools button').last();
  let stock;
  if (after) {
    stock = await inventory.innerText();
    await panel.locator(':scope > summary').click();
    await panel.locator('.kc-convoy summary').click();
    await panel.locator('.kc-convoy .kc-clash').first().waitFor();
    await panel.locator('.kc-convoy .kc-signal > button').click();
  }
  await shot('cart-conflict', '.kc-convoy .kc-tick');
  if (after) {
    const schedule = panel.locator('.kc-convoy');
    await schedule.locator('.kc-tools button').first().click();
    await schedule.locator('.kc-carts select').nth(2).selectOption('2');
    if (await schedule.locator('.kc-clash').count()) throw Error('Detour still blocked');
    if (!(await schedule.locator('summary').innerText()).includes('3/36')) throw Error('Dispatch medal');
    await schedule.locator('.kc-tools button').last().click();
    await schedule.locator(':scope > div > select').selectOption('0');
    if (await schedule.locator('.kc-carts select').nth(2).inputValue() !== '2') throw Error('Lost detour');
  }
  await shot('cart-detour', '.kc-carts canvas');
  if (after) {
    await panel.locator('.kc-convoy summary').click();
    if (stock !== await inventory.innerText()) throw Error('Practice changed the workshop');
    await panel.locator('.kc-cargo-load > select').selectOption('coins');
    await panel.locator('.kc-load-list summary').click();
    await panel.locator('.kc-load-list button').click();
    await buttons.first().click();
  }
  await shot('market-load', '.kc-rack');
  if (after) {
    await panel.locator('.kc-road-hint').click();
    const edits = panel.locator('.kc-merchant-edits button');
    await edits.first().click();
    await edits.nth(1).click();
    if (await submit.isEnabled()) throw Error('Unfinished trip accepted');
  }
  await shot('market-map', '.kc-trade-map canvas');
  if (after) {
    for (let i = 0; i < 22 && !await submit.isEnabled(); i++) {
      await buttons.first().click();
      await panel.locator('.kc-road-hint').click();
    }
    await submit.click();
    if (stock === await inventory.innerText()) throw Error('Missing stock preview');
    if (await log.isVisible()) throw Error('Preview paid out before commit');
    await commit.click();
    await log.locator('summary').click();
    await log.locator('input:enabled').waitFor();
    const progress = log.locator('output');
    await log.locator('input').press('Home');
    if (!(await progress.innerText()).startsWith('0/')) throw Error('Ledger did not rewind');
    await log.locator('input').press('End');
    if ((await progress.innerText()).startsWith('0/')) throw Error('Ledger did not play');
  }
  await shot('market-ledger', '.kc-trade-past canvas');
  if (after) {
    await page.locator('.kc-year-rewind button').first().click();
    if (await log.isVisible() || stock !== await inventory.innerText()) throw Error('Trade did not rewind');
    await panel.locator(':scope > summary').click();
  }
}

export async function villageYear(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const village = page.locator('.kc-village');
  const panel = village.locator('.kc-year-plan');
  const choose = panel.locator('select');
  const add = panel.locator(':scope > button').last();
  const commit = panel.locator('.kc-tools button').last();
  const log = village.locator('.kc-year-history');
  const towns = village.locator(':scope > select');
  if (after) {
    await nav.nth(11).click();
    await towns.selectOption('3');
    await panel.locator(':scope > button').first().click();
  }
  await shot('winter-village', '.kc-year-scene');
  if (after) {
    const shape = await choose.inputValue();
    if (!/^shape[0-2]$/.test(shape)) throw Error('Missing first batch suggestion');
    await add.click();
    await choose.selectOption('fire' + shape.at(-1));
    if (!await add.isDisabled()) throw Error('Damp clay was allowed in the kiln');
    await choose.selectOption('dry');
    await add.click();
    await choose.selectOption('fire' + shape.at(-1));
    await add.click();
    if (!await choose.isDisabled()) throw Error('Fourth shift enabled');
    await towns.selectOption('0');
    if (await panel.locator('li').count()) throw Error('Shared work between villages');
    await towns.selectOption('3');
  }
  await shot('month-plan', '.kc-year-plan ol');
  if (after) await commit.click();
  await tradeRound(page, after, shot);
  if (after) {
    await choose.selectOption('deliver');
    await add.click();
    await commit.click();
    await log.locator('summary').click();
    await log.locator('button').first().click();
    await log.locator('input').press('Home');
    await log.locator('button').last().click();
    await log.locator('select').selectOption('bookmark');
    if (await log.locator('input').inputValue() !== '4') throw Error('Incomplete year bookmark');
  }
  await shot('year-bookmark', '.kc-year-history canvas');
  if (after) {
    await log.locator('button').last().click();
    await log.locator('summary').click();
    await village.locator('.kc-year-guide summary').click();
  }
  await shot('season-contracts', '.kc-year-guide article');
  if (after) await nav.first().click();
}

export async function draftGame(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const game = page.locator('.kc-draft-room');
  const start = game.locator('.kc-draft-start');
  const submit = game.locator('.kc-draft-confirm');
  const suggest = game.locator('.kc-draft-arena > .kc-tools:not(.kc-bids) button').first();
  const lot = game.locator('.kc-draft-pool button');
  const grid = game.locator('.kc-draft-display button');
  const replay = game.locator('.kc-draft-replay');
  if (after) {
    await nav.nth(12).click();
    await start.click();
    if (await submit.isEnabled()) throw Error('Missing ticket');
    await game.locator('.kc-bids button').last().click();
  }
  await shot('draft-tickets', '.kc-bids');
  if (after) {
    await submit.click();
    await grid.first().click();
    if (await submit.isEnabled()) throw Error('Missing pottery');
    await lot.first().click();
    await nav.first().click();
    await nav.nth(12).click();
    if (await submit.isDisabled()) throw Error('Lost shelf preview');
  }
  await shot('draft-preview', '.kc-draft-display');
  if (after) {
    await submit.click();
    await game.evaluate(root => {
      for (let i = 0; i < 16; i++) {
        const confirm = root.querySelector('.kc-draft-confirm');
        confirm.previousElementSibling.click();
        if (confirm.disabled) throw Error('Invalid suggested move');
        confirm.click();
      }
    });
    await replay.locator('details[open] canvas').first().waitFor();
  }
  await shot('draft-finals', '.kc-draft-replay details[open] canvas');
  if (after) {
    const code = await replay.locator('textarea').inputValue();
    await replay.locator('input').fill('1');
    await replay.locator('.kc-tools button').first().click();
    if (await replay.locator('input').inputValue() !== '0') throw Error('Missing first move');
    await replay.locator(':scope > select').selectOption('8');
    await replay.locator(':scope > button').last().click();
    await suggest.click();
    await submit.click();
    await suggest.click();
    await submit.click();
    if (await replay.locator('textarea').inputValue() !== code) throw Error('Replay divergence');
    await game.locator('.kc-leave-match summary').click();
    await game.locator('.kc-leave-match button').click();
    const load = game.locator('.kc-match-load');
    await load.locator('summary').click();
    await load.locator('textarea').fill(code.slice(1));
    await load.locator('button').click();
    if (!(await game.locator('.kc-draft-lobby > output').innerText())) throw Error('Missing invalid match message');
    await load.locator('textarea').fill(code);
    await load.locator('button').click();
    if (await replay.locator('textarea').inputValue() !== code) throw Error('Import failed');
    await game.evaluate(root => {
      const click = selector => root.querySelector(selector).click();
      click('.kc-leave-match summary');
      click('.kc-leave-match button');
      click('.kc-endgame summary');
      click('.kc-endgame button');
      const move = () => {
        const lock = root.querySelector('.kc-draft-confirm');
        lock.previousElementSibling.click();
        lock.click();
      };
      move();
      click('.kc-endgame-panel button');
      for (let i = 0; i < 4; i++) move();
      if (!root.querySelector('.kc-endgame-panel output')?.textContent.includes('★')) throw Error('Missing gold comeback');
    });
  }
  await shot('draft-comeback', '.kc-endgame-panel');
  if (after) {
    await nav.first().click();
  }
}

export async function championship(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const game = page.locator('.kc-draft-room');
  const cup = game.locator('.kc-cup');
  const view = cup.locator('.kc-cup-view');
  const action = game.locator('.kc-cup-actions button');
  const next = cup.locator('.kc-cup-next button');
  if (after) {
    await nav.nth(12).click();
    await game.locator('.kc-draft-start').waitFor({ state: 'attached' });
    if (await game.locator('.kc-leave-match').isVisible()) {
      await game.locator('.kc-leave-match summary').click();
      await game.locator('.kc-leave-match button').click();
    }
    await cup.locator(':scope > summary').click();
    await cup.locator('.kc-cup-create').click();
    await next.click();
    await game.locator('.kc-bids button').last().click();
    await game.locator('.kc-draft-confirm').click();
    await action.click();
    await next.click();
    await game.locator('.kc-draft-pool button').first().waitFor();
    await game.evaluate(root => {
      for (let i = 0; i < 17; i++) {
        const lock = root.querySelector('.kc-draft-confirm');
        lock.previousElementSibling.click();
        lock.click();
      }
    });
    if (await game.locator('.kc-draft-replay > select').count()) throw Error('Ranked branch enabled');
    await action.click();
    await next.click();
    await cup.locator('.kc-cup-forecast summary').click();
    await cup.locator('.kc-cup-forecast input').first().fill('45');
    await cup.locator('.kc-cup-forecast input').nth(1).fill('23');
    if (await cup.locator('.kc-cup-forecast tbody tr').count() !== 4) throw Error('Missing forecast');
  }
  await shot('cup-forecast', '.kc-cup-forecast table');
  if (after) {
    await view.locator('.kc-scout summary').click();
    await view.locator('.kc-scout tbody tr').first().waitFor();
    if (await view.locator('.kc-scout tbody tr').count() !== 9) throw Error('Missing ticket history');
  }
  await shot('cup-tickets', '.kc-scout table');
  if (after) {
    await cup.evaluate(root => {
      const setup = root.querySelector(':scope > details:nth-of-type(2)');
      setup.open = true;
      const host = setup.querySelector('label select');
      host.value = 'collector';
      root.querySelector('.kc-cup-create').click();
      setup.querySelector('.kc-tools button').click();
      for (let i = 0; i < 9; i++) root.querySelector('.kc-cup-next button').click();
    });
    if (await view.locator('.kc-cup-tree article').count() !== 3) throw Error('Missing final');
    const save = view.locator('.kc-cup-save textarea');
    const code = await save.inputValue();
    if (code.split('/').length !== 15) throw Error('Incomplete championship code');
    await cup.evaluate((root, code) => {
      const setup = root.querySelector(':scope > details:nth-of-type(2)');
      setup.open = true;
      setup.querySelector('textarea').value = code;
      setup.querySelector('textarea + button').click();
      setup.querySelector('.kc-tools button').click();
    }, code);
    if (await save.inputValue() !== code) throw Error('Changed championship');
  }
  await shot('cup-final', '.kc-cup-tree article:last-child');
  const lab = game.locator('.kc-layout');
  const notes = lab.locator('.kc-ceilings');
  const edits = lab.locator('.kc-layout-play > .kc-tools button');
  let saved;
  if (after) {
    saved = await view.locator('.kc-cup-save textarea').inputValue();
    await view.locator('.kc-cup-tree button').last().click();
    await game.locator('.kc-draft-replay textarea').waitFor();
    await lab.locator(':scope > summary').click();
    await notes.locator(':scope > summary').click();
    await notes.locator('.kc-layout-turns button').last().waitFor();
  }
  await shot('shelf-ceiling', '.kc-ceilings .kc-layout-distribution');
  if (after) {
    await notes.locator('.kc-layout-turns button').nth(5).click();
    const compare = lab.locator('.kc-layout-options');
    await compare.locator('summary').click();
    await compare.locator('.kc-optimal').first().waitFor();
    if (await compare.locator('button').count() !== 4) throw Error('Missing comparison');
  }
  await shot('shelf-options', '.kc-layout-options .kc-optimal');
  if (after) {
    for (let i = 0; i < 4; i++) {
      await edits.last().click();
      await lab.locator('.kc-layout-current button.kc-spot').click();
    }
    if (await lab.locator('.kc-layout-current canvas').count() !== 9) throw Error('Incomplete shelf');
    await edits.first().click();
    if (await lab.locator('.kc-layout-current button:enabled').count() !== 1) throw Error('Lost prefix');
    await edits.nth(1).click();
    const player = lab.locator(':scope > select');
    await player.selectOption('1');
    await player.selectOption('0');
    if (await lab.locator('.kc-layout-current canvas').count() !== 9) throw Error('Lost practice');
  }
  await shot('shelf-result', '.kc-layout-current canvas');
  if (after) {
    await action.click();
    if (await view.locator('.kc-cup-save textarea').inputValue() !== saved) throw Error('Changed tournament during practice');
    await nav.first().click();
  }
}

export async function ticketTrial(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const game = page.locator('.kc-draft-room');
  const original = game.locator('.kc-draft-replay textarea');
  const lab = game.locator('.kc-variation');
  const editor = lab.locator('.kc-variation-editor');
  const score = lab.locator('.kc-alternate-board > strong');
  const swaps = lab.locator('.kc-swap-field').first();
  const pages = lab.locator('.kc-experiments button');
  const codes = lab.locator('.kc-variation-share textarea');
  const scan = lab.locator('.kc-swap-scan');
  let code, altered;
  if (after) {
    await nav.nth(12).click();
    await game.locator('.kc-draft-start').waitFor({ state: 'attached' });
    if (await game.locator('.kc-leave-match').isVisible()) {
      await game.locator('.kc-leave-match summary').click();
      await game.locator('.kc-leave-match button').click();
    }
    const load = game.locator('.kc-match-load');
    if (!await load.evaluate(node => node.open)) await load.locator('summary').click();
    code = replayMatch({ seed: 1, theme: 1, players: ['collector', 'weaver', 'rival'] }).code;
    await load.locator('textarea').fill(code);
    await load.locator('button').click();
    await lab.locator(':scope > summary').click();
    await editor.locator(':scope > select').first().selectOption('8');
    if (!(await score.innerText()).includes('41')) throw Error('Expected 41 before swap');
    await pages.first().click();
    await scan.locator('summary').click();
    await scan.locator('.kc-taken button').first().waitFor();
  }
  await shot('ticket-claims', '.kc-taken button');
  if (after) {
    await scan.locator('summary').click();
    await lab.locator('[data-piece="7"]').click();
    await swaps.locator('select').selectOption('4');
    await swaps.locator('button').click();
    if (!(await score.innerText()).includes('46')) throw Error('Lost winning exchange');
    await pages.nth(2).click();
    altered = await codes.first().inputValue();
    if (await codes.nth(1).inputValue() === code) throw Error('Missing alternate match');
  }
  await shot('ticket-swap', '.kc-alternate-bars');
  if (after) {
    await pages.nth(1).click();
    if (await codes.nth(1).inputValue() !== code) throw Error('Original bookmark changed');
    await pages.nth(3).click();
    if (await codes.first().inputValue() !== altered) throw Error('Lost alternate bookmark');
    await lab.locator('.kc-split-shelves summary').click();
    await lab.locator('.kc-shelf-pair canvas').first().waitFor();
  }
  await shot('ticket-shelves', '.kc-shelf-pair');
  if (after) {
    await lab.locator('.kc-ripple summary').click();
    if (!await lab.locator('.kc-ripple-list button').count()) throw Error('Missing indirect effects');
    await editor.locator('.kc-tools button').last().click();
    const share = lab.locator('.kc-variation-share');
    await share.locator('summary').click();
    await codes.last().fill(altered);
    await share.locator('button').last().click();
    if (await codes.first().inputValue() !== altered || await original.inputValue() !== code) {
      throw Error('Wrong trial or mutated original');
    }
    await nav.first().click();
  }
}

export async function depotTrial(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const depot = page.locator('.kc-depot');
  const map = depot.locator('.kc-depot-map');
  const picker = depot.locator('select');
  const guide = depot.locator('.kc-depot-guide');
  const share = depot.locator('.kc-shipping:not(.kc-depot-table)');
  const current = share.locator('textarea').first();
  const keys = depot.locator(':scope > .kc-tools:not(.kc-depot-pad) button');
  const tap = async (x, y) => {
    await map.scrollIntoViewIfNeeded();
    const box = await map.boundingBox();
    await map.click({ position: { x: (x + 0.5) * box.width / 5, y: (y + 0.5) * box.height / 5 } });
  };
  if (after) {
    await nav.nth(13).click();
    await picker.selectOption('0');
    await keys.last().click();
    await tap(1, 2);
    await tap(2, 2);
    if (await current.inputValue() !== 'DEP1/0/R') throw Error('First push failed');
    await map.press('ArrowRight');
    await depot.locator('.kc-depot-next').waitFor();
    await keys.first().click();
    if (await current.inputValue() !== 'DEP1/0/R') throw Error('Undo failed');
    await keys.nth(1).click();
    await depot.locator('.kc-depot-next').click();
    await picker.selectOption('6');
    await keys.last().click();
    await guide.locator('button').nth(1).click();
    await guide.locator('button').last().waitFor();
    if (!(await guide.locator('output').innerText()).includes('14')) throw Error('Gate hint failed');
  }
  await shot('depot-gate', '.kc-depot-map');
  if (after) {
    await guide.locator('button').last().click();
    const prefix = await current.inputValue();
    await picker.selectOption('0');
    if (await current.inputValue() !== 'DEP1/0/RR') throw Error('Lost first floor');
    await picker.selectOption('6');
    if (await current.inputValue() !== prefix) throw Error('Lost gate');
    await share.locator('summary').click();
    const entry = share.locator('textarea').last();
    await entry.fill('DEP1/0/RRL');
    const load = share.locator(':scope > button').last();
    await load.click();
    if (await share.locator('.kc-depot-film').isVisible()) throw Error('Accepted invalid path');
    await entry.fill('DEP1/0/RR');
    await load.click();
    await share.locator('.kc-tools button').last().click();
    if (await current.inputValue() !== prefix) throw Error('Preview changed live floor');
  }
  await shot('depot-route', '.kc-depot-film canvas');
  if (after) {
    await share.locator('.kc-depot-film > button').click();
    if (await current.inputValue() !== 'DEP1/0/R') throw Error('Lost prefix');
    await depot.locator('.kc-depot-pad button').nth(1).click();
    await picker.selectOption('11');
    await keys.last().click();
  }
  await shot('depot-ferry', '.kc-depot-map');
  const table = depot.locator('.kc-depot-table');
  const test = table.locator('.kc-depot-test');
  if (after) {
    await picker.selectOption('0');
    await table.locator(':scope > summary').click();
    const edit = table.locator(':scope > canvas');
    await edit.press('ArrowDown');
    await edit.press('ArrowDown');
    await edit.press('Enter');
    const validate = table.locator(':scope > button');
    if (!await validate.isDisabled()) throw Error('No porter');
    const tools = table.locator(':scope > .kc-tools').last().locator('button');
    await tools.first().click();
    await tools.nth(2).click();
    await validate.click();
    await test.waitFor();
    if (!(await test.locator('textarea').inputValue()).startsWith('KDP1/')) throw Error('Missing design');
    await test.locator('canvas').press('ArrowDown');
    await test.locator('summary').click();
    await test.locator('details button').first().click();
    await test.locator('details button').first().click();
    if (!(await test.locator('output').innerText()).includes('2 / 2')) throw Error('Short demonstration');
    await test.locator('details button').last().click();
    await test.locator('canvas').press('ArrowDown');
    if (!(await test.locator('output').innerText()).includes('★')) throw Error('Changed test during demo');
  }
  await shot('depot-design', '.kc-depot-test canvas');
  if (after) {
    await table.locator(':scope > .kc-tools').last().locator('button').first().click();
    if (await test.isVisible()) throw Error('Stale solution after edit');
    await table.locator(':scope > summary').click();
  }
  if (after) await nav.first().click();
}

export async function dailyTrial(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const daily = page.locator('.kc-daily');
  const date = daily.locator(':scope > input');
  const tier = daily.locator(':scope > select');
  const help = daily.locator('.kc-rally-push');
  const scores = daily.locator('.kc-rally-scores');
  const race = scores.locator('.kc-race');
  const week = daily.locator('.kc-rally-week');
  const entry = scores.locator('textarea').last();
  const invite = scores.locator(':scope > .kc-tools').first().locator('button').first();
  const game = 'KDR1/2027-01-01/1/';
  const run = 'DRURDDRDLLLUUUUULURRR';
  if (after) {
    await nav.nth(14).click();
    await date.fill('2027-01-01');
    await date.press('Tab');
    await tier.selectOption('1');
    if (!(await daily.locator(':scope > strong').innerText()).includes('2027-01-01')) throw Error('Wrong date');
    await daily.locator(':scope > .kc-tools').last().locator('button').last().click();
    await help.locator('summary').click();
    const aid = help.locator(':scope > button');
    for (let i = 0; i < 18 && !await aid.isDisabled(); i++) await aid.click();
    if (!(await daily.locator('.kc-depot-message').innerText()).includes('★')) throw Error('Cannot finish');
    await help.locator('summary').click();
  }
  await shot('rally-finish', '.kc-daily canvas');
  if (after) {
    await scores.locator(':scope > summary').click();
    const ranking = scores.locator('.kc-rally-ranks > div');
    await entry.fill(game + run + 'U');
    await invite.click();
    if (await ranking.count() !== 1) throw Error('Accepted invalid replay');
    await entry.fill(game + run);
    await invite.click();
    if (await ranking.count() !== 2) throw Error('Missing challenger');
    await scores.locator(':scope > select').selectOption('steps');
    if (!(await ranking.first().innerText()).includes('21')) throw Error('Not ranked by steps');
  }
  await shot('rally-ranking', '.kc-rally-ranks');
  if (after) {
    await scores.locator(':scope > .kc-tools').last().locator('button').click();
    await race.locator('select').selectOption('steps');
    await race.locator('.kc-tools').first().locator('button').nth(2).click();
    const bar = race.locator('input');
    if (await bar.inputValue() !== '1') throw Error('Lost frame');
    await scores.locator(':scope > button').last().click();
    await race.waitFor();
    await race.locator('.kc-tools').first().locator('button').last().click();
    if (await bar.inputValue() === '0') throw Error('Lost divergence');
  }
  await shot('rally-replay', '.kc-race-grids');
  if (after) {
    await scores.locator(':scope > summary').click();
    await week.locator('summary').click();
    const cells = week.locator('button');
    await cells.nth(20).waitFor();
    if (await cells.count() !== 21 || !(await cells.nth(19).innerText()).includes('★')) throw Error('Missing week');
  }
  await shot('rally-week', '.kc-week-grid');
  if (after) {
    await week.locator('button').nth(20).click();
    if (await tier.inputValue() !== '2') throw Error('Lost tier');
    await tier.selectOption('1');
    if (!(await daily.locator('.kc-depot-message').innerText()).includes('★')) throw Error('Progress lost');
    await nav.first().click();
  }
}

export async function auctionTrial(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const auction = page.locator('.kc-solo-auction');
  const lobby = auction.locator('.kc-sale-lobby');
  const stage = auction.locator('.kc-sale-stage');
  const bids = stage.locator('.kc-bid');
  const submit = stage.locator('.kc-open-bids');
  const code = auction.locator('.kc-sale-transfer textarea');
  let completed;
  if (after) {
    await nav.nth(15).click();
    await lobby.waitFor();
    if (!await lobby.evaluate(node => node.open)) await lobby.locator(':scope > summary').click();
    await lobby.locator('.kc-sale-start').first().click();
    await bids.first().selectOption('42');
    await bids.nth(1).selectOption('42');
    if (!await submit.isDisabled()) throw Error('Over budget');
    await stage.locator('.kc-tools button').nth(1).click();
  }
  await shot('auction-lots', '.kc-auction-lots');
  if (after) {
    await submit.click();
    if (await code.inputValue() !== 'KAC1/0/1/7.5.7/_') throw Error('Unexpected opening bids');
    await stage.locator('.kc-sale-receipt').first().waitFor();
  }
  await shot('auction-receipt', '.kc-sale-receipt');
  if (after) {
    for (let i = 1; i < 6; i++) {
      await stage.locator('.kc-tools button').nth(1).click();
      await submit.click();
    }
    const order = stage.locator('.kc-auction-line button');
    const tools = stage.locator('.kc-tools button');
    await order.first().click();
    await order.last().click();
    await tools.first().click();
    await stage.locator('.kc-sale-stock button:enabled').first().click();
    if (!await stage.locator('.kc-auction-open').isDisabled()) throw Error('Incomplete exhibition');
    await tools.first().click();
    await tools.nth(2).click();
    await stage.locator('output').filter({ hasText: '120' }).waitFor();
    if (!(await stage.locator('.kc-sale-header strong').innerText()).includes('53')) throw Error('Wrong exhibit');
  }
  await shot('auction-hang', '.kc-auction-line');
  if (after) {
    await stage.locator('.kc-auction-open').click();
    if (!(await stage.locator('.kc-auction-verdict').innerText()).includes('★★★')) throw Error('Missing tour stars');
    completed = await code.inputValue();
    await lobby.locator(':scope > summary').click();
    await lobby.locator('.kc-sale-start').nth(1).click();
    await lobby.locator(':scope > summary').click();
    await lobby.locator('textarea').fill(completed + '9');
    await lobby.locator(':scope > button').click();
    if (await code.inputValue() !== 'KAC1/1/0//_') throw Error('Invalid replay changed live game');
    await lobby.locator('textarea').fill(completed);
    await lobby.locator(':scope > button').click();
    if (await code.inputValue() !== completed) throw Error('Cannot restore exhibition');
  }
  await shot('auction-verdict', '.kc-auction-verdict');
  if (after) await nav.first().click();
}

export async function sharedTrial(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const root = page.locator('.kc-shared');
  const setup = root.locator('.kc-table-setup');
  const stage = root.locator('.kc-table-stage');
  const open = stage.locator('.kc-table-unlock');
  const reveal = stage.locator('.kc-table-reveal');
  const next = stage.locator('.kc-table-next');
  const submit = stage.locator('.kc-open-bids');
  const code = root.locator('.kc-table-export textarea');
  const bids = stage.locator('.kc-bid');
  let before;
  if (after) {
    await nav.nth(16).click();
    await setup.waitFor({ state: 'attached' });
    if (!await setup.evaluate(el => el.open)) await setup.locator('summary').click();
    await setup.locator('select').first().selectOption('2');
    await setup.locator('.kc-table-begin').click();
    before = await code.inputValue();
    await open.click();
    await bids.first().selectOption('17');
    await nav.first().click();
    await nav.nth(16).click();
    await open.click();
    if (await bids.first().inputValue() !== '0') throw Error('Retained private edit after hiding');
    if (await stage.locator('.kc-tools button').count() !== 1) throw Error('Manual suggestions');
    await bids.first().selectOption('11');
    await submit.click();
    if (await bids.count() || await code.inputValue() !== before) throw Error('First bid exposed');
  }
  await shot('shared-cover', '.kc-table-hand');
  if (after) {
    await open.click();
    await bids.first().selectOption('10');
    await bids.nth(1).selectOption('12');
    await submit.click();
    if (await code.inputValue() !== before) throw Error('Unrevealed bids saved');
    await reveal.click();
    if (await code.inputValue() === before) throw Error('Public record missing');
    await stage.locator('.kc-table-contests summary').click();
    await stage.locator('.kc-table-contests .kc-hammer').first().waitFor();
  }
  await shot('shared-rivals', '.kc-table-contests .kc-hammer');
  if (after) {
    await next.click();
    for (let round = 1; round < 6; round++) {
      for (let i = 0; i < 2; i++) {
        await open.click();
        if (round === 1) await bids.nth(i).selectOption('9');
        await submit.click();
      }
      await reveal.click();
      await next.click();
    }
    before = await code.inputValue();
    for (let i = 0; i < 2; i++) {
      await open.click();
      await stage.locator('.kc-auction-open').click();
      if (await code.inputValue() !== before) throw Error('Private layout leaked');
    }
    await reveal.click();
    await stage.locator('.kc-table-standing').waitFor();
  }
  await shot('shared-results', '.kc-table-standing');
  if (after) {
    const record = await code.inputValue();
    await setup.locator('summary').click();
    await setup.locator('.kc-table-begin').click();
    await setup.locator('summary').click();
    await setup.locator('textarea').fill(record);
    await setup.locator(':scope > button').last().click();
    await stage.locator('.kc-table-standing').waitFor();
    if (await code.inputValue() !== record) throw Error('Bad shared replay');
    const ledger = stage.locator('.kc-table-audit');
    await ledger.locator(':scope > summary').click();
    await ledger.locator('select').selectOption('1');
    await ledger.locator('details summary').first().click();
  }
  await shot('shared-ledger', '.kc-table-audit .kc-hammer');
  if (after) await nav.first().click();
}

export async function rehearsalTrial(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const auction = page.locator('.kc-solo-auction');
  const lobby = auction.locator('.kc-sale-lobby');
  const panel = auction.locator('.kc-rehearsal');
  const editor = panel.locator('.kc-sale-reviser');
  const rounds = editor.locator(':scope > select').first();
  const apply = editor.locator('.kc-sale-apply');
  const score = panel.locator('.kc-branch-score > output');
  const code = 'KAC1/0/1/7.5.7-6.0.0-7.5.6-4.0.0-8.0.0-9.4.0/1.3.8.7.6';
  if (after) {
    await nav.nth(15).click();
    if (!await lobby.evaluate(node => node.open)) await lobby.locator(':scope > summary').click();
    await lobby.locator('textarea').fill(code);
    await lobby.locator(':scope > button').click();
    await panel.locator(':scope > summary').click();
    await score.filter({ hasText: '53' }).waitFor();
    await editor.locator('.kc-bid').first().selectOption('8');
    await apply.click();
    if (await rounds.inputValue() !== '4' || !await apply.isDisabled()) throw Error('Missed shortfall');
    if (!(await editor.locator('.kc-over').innerText()).includes('3')) throw Error('Wrong shortfall');
    await panel.locator('.kc-sale-slots button').first().click();
  }
  await shot('bid-pause', '.kc-sale-reviser');
  if (after) {
    await editor.locator(':scope > .kc-tools').first().locator('button').nth(1).click();
    await editor.locator(':scope > select').last().selectOption('pass');
    await apply.click();
    await score.filter({ hasText: '#' }).waitFor();
    await editor.locator('.kc-sale-undo button').first().click();
    if (!await apply.isDisabled()) throw Error('Failed to undo');
    await editor.locator('.kc-sale-undo button').nth(1).click();
    if (await apply.isDisabled()) throw Error('Failed to redo');
    const scan = panel.locator('.kc-price-scan');
    await scan.locator(':scope > summary').click();
    await scan.locator(':scope > select').first().selectOption('minimum');
    await scan.locator(':scope > button').click();
    await scan.locator('.kc-scan-results button').first().waitFor();
  }
  await shot('bid-scan', '.kc-price-scan');
  if (after) {
    await panel.locator('.kc-scan-results button').first().click();
    await score.filter({ hasText: '#' }).waitFor();
    await panel.locator('.kc-sale-impact > summary').click();
    await panel.locator('.kc-impact-turns .kc-hammer').first().waitFor();
    await panel.locator('.kc-sale-slots button').nth(1).click();
    if (!await apply.isDisabled()) throw Error('Failed to recover saved study');
    if (await auction.locator('.kc-sale-transfer textarea').inputValue() !== code) throw Error('Record mutated');
    await nav.first().click();
  }
}

export async function puzzleTrial(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const panel = page.locator('.kc-solo-auction .kc-school');
  const stage = panel.locator('.kc-puzzle-stage');
  const offers = stage.locator('.kc-puzzle-offers > div');
  const target = offers.nth(1);
  const badge = panel.locator('.kc-puzzle-list button').first();
  const result = stage.locator('.kc-puzzle-result > output');
  if (after) {
    await nav.nth(15).click();
    await panel.locator(':scope > summary').click();
    await badge.click();
    await target.locator('select').waitFor();
    await target.locator('select').selectOption('0');
    await target.locator('button').click();
    if ((await result.innerText()).includes('★')) throw Error('Passing awarded a win');
    await target.locator('select').selectOption('13');
    await target.locator('button').click();
    await result.filter({ hasText: '★★★' }).waitFor();
    if (!(await badge.innerText()).includes('★★★')) throw Error('Missing puzzle badge');
  }
  await shot('comeback-win', '.kc-puzzle-result');
  if (after) {
    const exchange = stage.locator('.kc-answer-exchange');
    await exchange.locator('summary').click();
    const receipt = await exchange.locator('textarea').first().inputValue();
    if (!receipt.endsWith('|1|13')) throw Error('Incorrect winning receipt');
    await exchange.locator('textarea').last().fill(receipt);
    await exchange.locator('button').click();
    if (await exchange.locator('output p').count() !== 2) throw Error('Missing comparison');
    await stage.locator('.kc-share-puzzle summary').click();
    const challenge = await stage.locator('.kc-share-puzzle textarea').inputValue();
    const maker = panel.locator('.kc-puzzle-maker');
    await maker.locator('summary').click();
    await maker.locator('textarea').last().fill(challenge);
    await maker.locator('button').last().click();
    await stage.locator(':scope > .kc-tools button').first().click();
    await result.filter({ hasText: '★★★' }).waitFor();
    await stage.locator('.kc-puzzle-record summary').click();
  }
  await shot('comeback-book', '.kc-puzzle-record');
  if (after) await nav.first().click();
}

export async function sponsorTrial(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const panel = page.locator('.kc-solo-auction .kc-sponsors');
  const stage = panel.locator('.kc-sponsor-live');
  const share = panel.locator('.kc-sponsor-share');
  const total = stage.locator('.kc-tour-total');
  const code = 'KAT1/0/2/0.5-0.4-1.8';
  if (after) {
    await nav.nth(15).click();
    await panel.locator(':scope > summary').click();
    await panel.locator(':scope > select').last().selectOption('2');
    await panel.locator(':scope > button').click();
    await total.waitFor({ timeout: 45000 });
    const cards = stage.locator('.kc-puzzle-offers > div');
    for (const [i, column, amount] of [[0, 0, '5'], [1, 0, '4'], [2, 1, '8']]) {
      await stage.locator('.kc-tour-stops button').nth(i).click();
      await cards.nth(column).locator('select').selectOption(amount);
      await cards.nth(column).locator('button').click();
    }
    if (!(await total.innerText()).includes('★★★')) throw Error('Tour did not complete');
  }
  await shot('sponsor-win', '.kc-tour-total');
  if (after) {
    await stage.locator('.kc-tour-review summary').click();
    await share.locator('summary').click();
    const own = share.locator('textarea').first();
    if (await own.inputValue() !== code) throw Error('Wrong sponsorship');
    await share.locator('textarea').last().fill(code.replace('1.8', '1.99'));
    await share.locator('button').click();
    if (await own.inputValue() !== code) throw Error('Invalid code changed tour');
    await stage.locator('.kc-tools').first().locator('button').first().click();
    if ((await total.innerText()).includes('★★★')) throw Error('No undo');
    await stage.locator(':scope > button').click();
    if (await own.inputValue() !== code) throw Error('Missing best plan');
    await stage.locator('.kc-tour-review summary').click();
  }
  await shot('sponsor-review', '.kc-tour-review');
  if (after) await nav.first().click();
}

export async function blendTrial(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const panel = page.locator('.kc-solo-auction .kc-sponsors');
  const share = panel.locator('.kc-sponsor-share');
  const mine = share.locator('textarea').first();
  const lab = panel.locator('.kc-blend');
  const controls = lab.locator('.kc-blend-controls button');
  const summary = lab.locator('.kc-tour-total');
  const start = 'KAT1/0/2/0.5-_-1.8';
  if (after) {
    await nav.nth(15).click();
    if (!await panel.evaluate(el => el.open)) await panel.locator(':scope > summary').click();
    if (!await share.evaluate(el => el.open)) await share.locator(':scope > summary').click();
    await share.locator('textarea').last().fill(start);
    await share.locator('button').click();
    await lab.locator('summary').first().click({ timeout: 45000 });
    await lab.locator('textarea').first().fill('KAT1/0/0/_-0.4-_');
    await lab.locator('.kc-tools button').first().click();
    await lab.locator('.kc-blend-rows > div > button').nth(1).click();
    if (!(await summary.innerText()).includes('★★★')) throw Error('Mixing plans failed');
    if (await mine.inputValue() !== start) throw Error('Preview changed active tour');
  }
  await shot('blend-selection', '.kc-blend-rows');
  if (after) {
    await controls.first().click();
    if (!await controls.last().isDisabled()) throw Error('Unexpected change after undo');
    await controls.nth(1).click();
    await lab.locator('.kc-blend-advice summary').click();
    await lab.locator('.kc-blend-advice p').nth(3).waitFor();
    if (await lab.locator('.kc-blend-advice p').count() !== 4) throw Error('Budget breakdown missing');
  }
  await shot('blend-limits', '.kc-blend-advice');
  if (after) {
    await controls.last().click();
    if (await mine.inputValue() !== 'KAT1/0/2/0.5-0.4-1.8') throw Error('Combination not applied');
    await panel.locator('.kc-tour-stops + .kc-tools button').first().click();
    if (await mine.inputValue() !== start) throw Error('Undo not atomic');
    await nav.first().click();
  }
}

export async function digTrial(page, after, shot) {
  const nav = page.locator('.kc-nav button');
  const dig = page.locator('.kc-dig');
  const map = dig.locator('.kc-dig-grid');
  const cells = map.locator('button');
  const keys = dig.locator('.kc-dig-tools button');
  const cmds = dig.locator('.kc-dig-commands button');
  const log = dig.locator('.kc-dig-transfer');
  if (after) {
    await nav.nth(17).click();
    await keys.nth(2).click();
    await cmds.first().click();
    if (!await cmds.first().isDisabled()) throw Error('Repeat scan charged');
    await keys.nth(1).click();
    await cells.nth(6).click();
    await cmds.first().click();
    if (await cells.nth(6).locator('span').innerText() !== '?') throw Error('Missing mark');
    await dig.locator('.kc-dig-logs summary').click();
  }
  await shot('kiln-ground', '.kc-dig-grid');
  if (after) {
    await keys.first().click();
    for (const i of [6, 7, 8]) {
      await cells.nth(i).click();
      await cmds.first().click();
    }
    await cmds.nth(1).click();
    if (!(await dig.locator('.kc-dig-tally').innerText()).includes('★★★')) throw Error('Missing survey record');
    const rim = dig.locator('.kc-rim');
    await rim.locator(':scope > summary').click();
    const options = rim.locator('.kc-rim-choices .kc-hammer');
    await options.nth(1).locator('button').last().click();
    await options.first().locator('button').last().click();
    await rim.locator(':scope > div > output').filter({ hasText: '★★★' }).waitFor();
  }
  await shot('kiln-rim', '.kc-rim canvas');
  if (after) {
    const rim = dig.locator('.kc-rim');
    const history = rim.locator('.kc-rim-history button');
    await history.first().click();
    await rim.locator('.kc-rim-choices').waitFor();
    await history.nth(1).click();
    await rim.locator('.kc-rim-share summary').click();
    const saved = await rim.locator('textarea').first().inputValue();
    if (saved !== 'KER1/0/0/0/1r32r2') throw Error('Wrong restoration record');
    await history.nth(2).click();
    await history.last().click();
    if (await rim.locator('textarea').first().inputValue() !== saved) throw Error('Missing best restoration');
    await rim.locator(':scope > summary').click();
    const show = dig.locator('.kc-exhibits');
    await show.locator(':scope > summary').click();
    await show.locator('.kc-kiln-list button').first().click();
    const stage = show.locator('.kc-plinths');
    const invitation = await stage.locator('textarea').inputValue();
    if (invitation !== 'KEG1|0|' + saved) throw Error('Exhibit invitation missing');
    const guest = show.locator('.kc-guest-show');
    await guest.locator('summary').click();
    await guest.locator('textarea').fill(invitation);
    await guest.locator('button').first().click();
    await guest.locator('canvas').waitFor();
    await guest.locator('button').last().click();
  }
  await shot('kiln-exhibit', '.kc-plinths canvas');
  if (after) {
    const labels = dig.locator('.kc-label-office');
    await labels.locator(':scope > summary').click();
    const choices = labels.locator('.kc-label-choices button');
    await choices.first().click();
    await labels.locator('.kc-label-tools button').nth(1).click();
    await labels.locator('.kc-night-shift output').waitFor();
    await labels.locator('.kc-label-slots button').first().click();
    await choices.nth(2).click();
    await choices.first().click();
    await choices.nth(1).click();
    await labels.locator('[role=status]').filter({ hasText: '★★' }).waitFor();
  }
  await shot('kiln-labels', '.kc-night-shift canvas');
  if (after) {
    await dig.locator('.kc-exhibits > summary').click();
    await cmds.nth(2).click();
    await cmds.nth(3).click();
    await log.locator('summary').click();
    const record = await log.locator('textarea').first().inputValue();
    if (record !== 'KEX1/0/0/4006070850') throw Error('Unexpected log ' + record);
    await log.locator('textarea').last().fill(record + '00');
    await log.locator('button').click();
    if (await log.locator('textarea').first().inputValue() !== record) throw Error('Bad survey import');
    await log.locator('textarea').last().fill('KEX1/5/0/');
    await log.locator('button').click();
    if (await cells.count() !== 25) throw Error('Area did not change');
    const notes = dig.locator('.kc-dig-notes');
    await notes.locator('summary').click();
    await notes.locator(':scope > button').click();
    await notes.locator('.kc-tools button').first().click();
    await keys.nth(2).click();
    await cells.nth(12).click();
    if (await notes.locator('meter').count() < 2) throw Error('Missing distribution');
  }
  if (after && await cells.evaluateAll(nodes => nodes.some(el => el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1))) throw Error('Cell overflow');
  await shot('kiln-evidence', '.kc-dig-grid');
  if (after) await nav.first().click();
}

export async function run({ page, side, url, capture }) {
  const origin = new URL(url).origin;
  await page.route(origin + '/pottery', route => route.fulfill({ contentType: 'text/html', body:
    '<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width">' +
    '<script src="/i18n/i18n.js"></script><body></body>' }));
  for (const lang of ['ko', 'en']) {
    await page.goto(origin + '/pottery');
    await enter(page, lang === 'en');
    const shot = async (id, anchor) => {
      const studio = anchor && side === 'after';
      const target = studio ? '#kiln-court' : '#museum-directory';
      if (studio) await page.locator(anchor).first().evaluate(el => el.scrollIntoView({ block: 'center' }));
      await page.locator(target).evaluate(async el => {
        await document.fonts.ready;
        if (el.scrollWidth > el.clientWidth + 1) throw Error('Directory overflow');
      });
      await capture(id + '-' + lang, target);
    };
    await makePiece(page, side === 'after', async (id, anchor) => {
      await shot(id, anchor);
      if (id === 'delivery') await mailScenes(page, side === 'after', shot);
    });
    await planShow(page, side === 'after', shot);
    await draftGame(page, side === 'after', shot);
    await championship(page, side === 'after', shot);
    await auctionTrial(page, side === 'after', shot);
    await sharedTrial(page, side === 'after', shot);
    await rehearsalTrial(page, side === 'after', shot);
    await puzzleTrial(page, side === 'after', shot);
    await sponsorTrial(page, side === 'after', shot);
    await blendTrial(page, side === 'after', shot);
    await digTrial(page, side === 'after', shot);
    await dailyTrial(page, side === 'after', shot);
    await depotTrial(page, side === 'after', shot);
    await ticketTrial(page, side === 'after', shot);
    await villageYear(page, side === 'after', shot);
    await lightWindows(page, side === 'after', shot);
    await designBeads(page, side === 'after', shot);
    await marble(page, side === 'after', shot);
    await beadGarden(page, side === 'after', shot);
    await walkPrint(page, side === 'after', shot);
    await foldPrint(page, side === 'after', shot);
  }
}
