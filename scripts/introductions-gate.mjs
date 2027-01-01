import assert from 'node:assert/strict';

export async function gatePlay({ press,find,check,reload,p }) {
  const enter = async () => {
    await press('city');
    await press('cityGate');
    await find('gateStats').waitFor();
  };
  await enter();
  await check();
  await find('gateArea').selectOption('14');
  await find('gateLevel').selectOption('2');
  await find('gateEdition').selectOption('3');
  await check();
  await press('gateGive0');
  const draft = await find('gateStats').textContent();
  await press('gateUndo');
  await press('gateRedo');
  assert.equal(await find('gateStats').textContent(),draft);
  await press('gateStart');
  for (let i = 0; i < 8; i++) {
    await press('gateHelp');
    const tip = await find('gateTip').textContent();
    await press('gateGive'+(Number(tip.at(-1))-1));
  }
  await find('gateComplete').waitFor();
  await press('gateCompare');
  await find('gateOptimum').waitFor();
  await check();
  const code = await find('gateCode').inputValue();
  await press('gateUndo');
  const unfinished = await find('gateStats').textContent();
  await press('gateBest');
  assert.equal(await find('gateCode').inputValue(),code);
  await press('gateReturn');
  assert.equal(await find('gateStats').textContent(),unfinished);
  await press('gateRedo');
  assert.equal(await find('gateCode').inputValue(),code);
  const time = find('platformTime');
  await time.focus();
  await p.keyboard.press('Home');
  assert.equal(await time.getAttribute('aria-valuetext'),'23:30:00');
  await reload();
  await enter();
  await find('gateInput').fill(code+'!');
  await press('gateRead');
  await find('gateInvalid').waitFor();
  await find('gateInput').fill(code);
  await press('gateRead');
  assert.equal(await find('gateComplete').count(),0);
  await press('gateApply');
  assert.equal(await find('gateCode').inputValue(),code);
  await check();
  await press('gateFresh');
  assert.equal(await find('gateComplete').count(),0);
  await press('cityField');
  await find('fieldSolo').waitFor();
}

export async function alertPlay({ press,find,check,reload,p }) {
  async function enter() {
    await press('city');
    await press('cityGate');
    await find('gateStats').waitFor();
  }
  async function recover(retry) {
    await press('alertChange');
    await find('alertVerdict').waitFor();
    await check();
    const original = await find('alertBudget').textContent();
    assert.equal(await find('alertConfirm').isDisabled(),true);
    for (let i = 0; i < 6 && await find('alertConfirm').isDisabled(); i++) {
      await press('alertHelp');
      await p.locator('[data-rescue-hint="yes"]').click();
      if (!i && retry) {
        await press('alertUndo');
        assert.equal(await find('alertBudget').textContent(),original);
        await press('alertRedo');
        await press('alertBack');
        await press('gateResumeAlert');
      }
    }
    await press('alertConfirm');
    await find('alertDone').waitFor();
    await check();
  }
  await enter();
  await press('gateExercise');
  await check();
  await recover(true);
  const code = await find('alertCode').inputValue();
  assert.match(code,/^HOLD1:/);
  await find('alertSelect').selectOption('1');
  await press('alertKeep');
  await find('alertSelect').selectOption('0');
  assert.equal(await find('alertCode').inputValue(),code);
  await reload();
  await enter();
  await press('gateGive0');
  const local = await find('gateStats').textContent();
  await find('gateInput').fill(code+'!');
  await press('gateRead');
  await find('gateInvalid').waitFor();
  await find('gateInput').fill(code);
  await press('gateRead');
  await press('gateApply');
  assert.equal(await find('alertCompare').count(),0);
  await recover(false);
  await find('alertCompare').waitFor();
  await check();
  await press('alertBack');
  assert.equal(await find('gateStats').textContent(),local);
}

export async function nightPlay({ press,find,check,reload,p }) {
  const enter = async () => {
    await press('city');
    await press('cityGate');
    await press('gateNight');
    await find('nightStage').waitFor();
  };
  await enter();
  await check();
  await press('nightRider1');
  await p.locator('button[data-key^="nightMove"]').first().click();
  await press('nightDispatch');
  const stage = await find('nightStage').textContent();
  await press('nightRewind0');
  await press('nightHelp');
  await press('nightAdvice');
  await press('nightRedo');
  assert.equal(await find('nightStage').textContent(),stage);
  await press('nightRewind0');
  for (let i = 0; i < 3; i++) {
    await press('nightHelp');
    await press('nightAdvice');
    await press('nightDispatch');
  }
  await find('nightComplete').waitFor();
  const code = await find('nightCode').inputValue();
  assert.match(code,/^NIGHT1\//);
  await check();
  await find('nightKind').selectOption('2');
  await find('nightStage').waitFor();
  await find('nightKind').selectOption('0');
  assert.equal(await find('nightCode').inputValue(),code);
  await reload();
  await enter();
  await find('nightOrigin').selectOption('14');
  await find('nightKind').selectOption('2');
  await check();
  await find('nightInput').fill(code+'!');
  await press('nightRead');
  await find('nightInvalid').waitFor();
  await find('nightInput').fill(code);
  await press('nightRead');
  await find('nightGuest').waitFor();
  assert.equal(await find('nightCode').count(),0);
  await check();
  await press('nightVisit');
  assert.equal(await find('nightOrigin').inputValue(),'0');
  await press('nightExit');
  await find('gateStats').waitFor();
}

export async function watchPlay({ press,find,check,p }) {
  await press('city');
  await press('cityGate');
  await press('gateNight');
  await press('nightWatch');
  await find('watchSolo').waitFor({timeout:30000});
  await check();
  await press('watchSolo');
  await press('watchRider1');
  await p.locator('button[data-key^="watchMove"]').first().click();
  for (let stage = 0; stage < 3; stage++) {
    await press('watchHint');
    await press('watchUse');
    if (!stage) await check();
    await press('watchLock');
    await find('watchReceipt').waitFor();
    await press('watchNext');
  }
  await find('watchWinner').waitFor();
  const code = await find('watchCode').inputValue();
  assert.match(code,/^WATCH1\//);
  await check();
  await press('watchLobby');
  await find('watchInput').fill(code+'!');
  await press('watchLoad');
  await find('watchInvalid').waitFor();
  await find('watchInput').fill(code);
  await press('watchLoad');
  await find('watchWinner').waitFor();
  await press('watchCloseReview');
  await press('watchPair');
  for (let stage = 0; stage < 3; stage++) {
    assert.equal(await find('watchHint').count(),0);
    await press('watchLock');
    assert.equal(await find('watchPlanning').count(),0);
    await press('watchReveal');
    if (!stage) {
      await press('nightWatch');
      await press('nightWatch');
      await find('watchReveal').waitFor();
      assert.equal(await find('watchDelay0').count(),0);
      await press('watchReveal');
      await check();
    }
    await press('watchDelay'+stage);
    await press('watchNext');
  }
  await find('watchWinner').waitFor();
  await check();
  await press('nightWatch');
  await find('nightStage').waitFor();
}

export async function journalPlay({ press,find,check,reload }) {
  async function enter() {
    await press('city');
    await press('cityGate');
    await press('gateNight');
    await find('journalStatus').waitFor();
  }
  await enter();
  await find('nightKind').selectOption('2');
  await press('journalEnable');
  for (let i = 0; i < 3; i++) await press('nightDispatch');
  const code = await find('nightCode').inputValue();
  await press('nightRewind1');
  await press('nightHelp');
  await reload();
  await enter();
  assert.equal(await find('nightKind').inputValue(),'2');
  await find('nightAdvice').waitFor();
  await press('nightRedo');
  await press('nightRedo');
  assert.equal(await find('nightCode').inputValue(),code);
  await press('journalBrowse');
  await check();
  await find('journalVisit').selectOption('0');
  assert.equal(await find('nightKind').inputValue(),'0');
  await press('nightWatch');
  await find('watchPair').waitFor({timeout:30000});
  await press('watchPair');
  await press('watchLock');
  await press('watchReveal');
  await find('watchDelay0').waitFor();
  await reload();
  await enter();
  await find('watchReveal').waitFor({timeout:30000});
  assert.equal(await find('watchDelay0').count(),0);
  await check();
  await press('watchReveal');
  await press('watchDelay0');
  await press('journalDelete');
  await press('journalConfirm');
  await find('journalEnable').waitFor();
  await reload();
  await enter();
  await find('nightStage').waitFor();
  assert.equal(await find('journalBrowse').count(),0);
}
