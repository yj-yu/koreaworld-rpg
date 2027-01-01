import assert from 'node:assert/strict';

export async function inkPlay({ press, find, check, reload }) {
  const enter = async () => {
    await press('city');
    await press('cityField');
    await press('fieldPress');
    await find('inkCode').waitFor();
  };
  await enter();
  await check();
  const route = (await find('inkRoute').textContent()).split(' / ').at(-1).split(' → ');
  assert.equal(route.length,4);
  const code = await find('inkCode').inputValue();
  await press('inkBlank');
  assert.equal(await find('inkCode').count(),0);
  await press('inkOther');
  await find('inkFoil').waitFor();
  await press('inkHint');
  await check();
  await press('inkUndo');
  assert.equal(await find('inkCode').inputValue(),code);
  await press('inkNew');
  for (const v of route.slice(1)) await press('inkPoint'+'ABCDEF'.indexOf(v));
  assert.equal(await find('inkCode').inputValue(),code);
  await find('inkLegs').selectOption('3');
  await find('inkArea').selectOption('24');
  await find('inkScale').selectOption('3');
  await find('inkBit13').waitFor();
  await check();
  await reload();
  await enter();
  await press('inkPlay');
  await find('inkInput').fill(code);
  await press('inkRead');
  await press('inkAccept');
  await press('inkPoint'+'ABCDEF'.indexOf(route[1]));
  await press('inkCheck');
  const draft = await find('inkDraft').textContent();
  await find('inkInput').fill(code+'!');
  await press('inkRead');
  await find('inkError').waitFor();
  assert.equal(await find('inkDraft').textContent(),draft);
  await check();
  for (const v of route.slice(2)) await press('inkPoint'+'ABCDEF'.indexOf(v));
  await press('inkSubmit');
  await find('inkRemix').waitFor();
  await check();
  await press('inkRemix');
  assert.equal(await find('inkCode').inputValue(),code);
  await press('fieldSolo');
  await find('fieldDraft').waitFor();
}

export async function duelPlay({ press,find,check,reload,p }) {
  async function enter() {
    await press('city');
    await press('cityField');
    await press('fieldPress');
    await press('inkDuel');
    await find('duelStartpair').waitFor();
  }
  await enter();
  await check();
  await press('duelStartpair');
  for (let side = 0; side < 2; side++) {
    await press('duelOpen');
    await press('duelNext');
    await find('duelPick').selectOption(String(3+side));
    await check();
    await press('duelSeal');
    assert.equal(await find('duelRoute').count(),0);
  }
  await press('duelOpen');
  await press('fieldSolo');
  await press('fieldPress');
  await find('duelOpen').waitFor();
  assert.equal(await find('duelStats').count(),0);
  async function finish() {
    for (let i = 0; i < 28 && !await find('duelResult').count(); i++) {
      if (await find('duelOpen').count()) await press('duelOpen');
      await p.locator('button[data-key^="duelQ"]').first().click();
      if (!i) await check();
      await press('duelBuy');
    }
    await find('duelResult').waitFor();
    await press('duelSide1');
    await find('duelExcess').waitFor();
    await check();
    return find('duelCode').inputValue();
  }
  const packet = await finish();
  await reload();
  await enter();
  await find('duelInput').fill(packet+'!');
  await press('duelLoad');
  await find('duelInvalid').waitFor();
  await find('duelInput').fill(packet);
  await press('duelLoad');
  assert.equal(await find('duelCode').inputValue(),packet);
  await press('duelRematch');
  await press('duelOpen');
  await press('duelStop');
  assert.equal(await find('duelRoute').count(),0);
  await press('duelQuit');
  await press('duelStartanalyst');
  await press('duelOpen');
  await press('duelSeal');
  assert.match(await finish(),/-analyst-/);
}
