// Run in a disposable Korean game session only. Use the real menu, price,
// confirmation and receipt code. The test supplies a location, not a business.
export async function purchase({quest}) {
  const g=window.__game;
  const [{monthSpend,recentSpend,SPEND},menu]=await Promise.all([
    import('/lib/spend-log.js'),fetch('data/city-interact.json').then(r=>r.json()),
    g.ensureInteract(),g.ensureQuests()
  ]);
  const action=g.interact;
  const before=g.quests.stats().won,previous=recentSpend();
  const identity=g.npc?.life?.n?.uuid;
  const {x,z}=g.st.pos;
  const check=(ok,reason)=>{if(!ok) throw Error(reason);};
  async function select() {
    await action.run({kind:'conv',icon:'🏪',x,z});
    const goods=menu.menu.conv.filter(([,price,effect])=>price>0 && !effect);
    const item=[...document.querySelectorAll('.ci-card .ci-row[aria-pressed]')].find(b=>
      goods.some(([name])=>name===b.querySelector('span')?.textContent));
    check(item,'No ordinary goods in convenience store');
    const amount=Number(item.querySelector('em').textContent.replace(/\D/g,''));
    check(amount>0 && amount<=before,'Invalid quoted amount');
    const confirm=item.closest('.ci-card').querySelector('.ci-confirm');
    check(confirm.hidden,'Confirmation should start hidden');
    item.click();
    check(!confirm.hidden && item.getAttribute('aria-pressed')==='true','No confirmation');
    return {confirm,amount};
  }
  try {
    const abandoned=await select();
    action.close();
    // A delayed input from a dismissed menu must not charge the player.
    await abandoned.confirm.onclick();
    check(g.quests.stats().won===before && JSON.stringify(previous)===JSON.stringify(recentSpend()),'Cancelled payment recorded');
    const {amount,confirm}=await select();
    await Promise.all([confirm.onclick(),confirm.onclick()]);
    const balance=g.quests.stats().won;
    const [receipt,...older]=recentSpend();
    check(receipt?.[3]===amount && JSON.stringify(older)===JSON.stringify(previous.slice(0,older.length)) &&
      older.length===Math.min(previous.length,SPEND.max-1),'Unexpected receipt count or amount');
    check(!action.open && before-balance===amount && JSON.parse(localStorage.getItem(quest)).won===balance,
      'Wallet, price and save disagree');
    check(g.npc?.life?.n?.uuid===identity,'Body changed during purchase');
    return {amount,balance,receipt,month:monthSpend(receipt[0])};
  } finally { action.close(); }
}
