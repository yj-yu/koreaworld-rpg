// Serve both public/ trees after npm run shaders. The original Play tab is
// the comparison for views that do not exist in the baseline.
import { fixture, views } from './rewind-detective.mjs';

export { views };

export async function run({ page, device, side, url, capture }) {
  const english = device === 'pc' || device === 'small';
  const press = button => device === 'pc' ? button.click() : button.tap();
  await fixture(page, url, english);
  await page.addStyleTag({ url: new URL('/ui/controls.css', url).href });
  const entry = '#quest-modal';
  const desk = '#bus-hold';
  const screens = ['routes', 'first', 'connection', 'switch', 'report', 'alternative', 'riders'];
  await capture('entry', entry);
  if (side === 'before') {
    for (const name of screens) await capture(name, entry);
    return;
  }
  await press(page.locator('#q-body .qcard button').filter({
    hasText: english ? 'Start dispatch experiment' : '운행 실험 시작'
  }));
  const panel = page.locator(desk);
  const choose = id => press(panel.locator('[data-bus="' + id + '"]'));
  await capture('routes', desk);
  await choose('start-0');
  await capture('first', desk);
  await choose('hold-15');
  await capture('connection', desk);
  await choose('back');
  await choose('start-1');
  await capture('switch', desk);
  await choose('keep');
  await choose('hold-0');
  await choose('hold-30');
  await capture('report', desk);
  await press(panel.locator('summary').first());
  const alt = panel.locator('details details').first();
  await press(alt.locator('summary'));
  await alt.evaluate(el => el.scrollIntoView({ block: 'start' }));
  await capture('alternative', desk);
  await panel.locator('.bh-groups').evaluate(el => el.scrollIntoView({ block: 'start' }));
  await capture('riders', desk);
}
