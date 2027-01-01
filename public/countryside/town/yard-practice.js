import { checkDispatch, dispatchDeck } from './yard-dispatch.js';

// A visit owns its notebook. Moving to another tab of this sign should
// not consume a turn or clear the player's trial allocation.
export function practice(rows,place,random=Math.random) {
  const deck = dispatchDeck(rows,place,random);
  let queue = deck;
  const missed = [];
  let cursor = 0;
  let selected = [];
  let reply = null;
  let review = false;
  let firstPass = 0;

  function current() {
    const order = queue[cursor];
    const cards = selected.map(i=>order.cards[i]);
    return {
      order, selected:selected.slice(), reply, review, missed:missed.length,
      length:queue.length, index:cursor, firstPass, total:deck.length,
      assigned:order?.columns.map(col=>cards.reduce((n,c)=>n+c.stock[col],0)),
    };
  }
  function pick(i) {
    const order = queue[cursor];
    if (!order || reply || !Number.isInteger(i) || !order.cards[i]) return false;
    if (selected.includes(i)) selected = selected.filter(id=>id!==i);
    else {
      if (order.size===1) selected.length=0;
      if (selected.length===order.size) return false;
      selected.push(i);
    }
    return true;
  }
  function submit() {
    if (reply || !queue[cursor]) return false;
    reply = checkDispatch(queue[cursor],selected);
    if (!reply) return false;
    if (!review) {
      if (reply.correct) firstPass++;
      else missed.push(queue[cursor]);
    }
    return true;
  }
  function next() {
    if (!reply) return false;
    cursor++;
    reply = null;
    selected = [];
    return true;
  }
  function retry() {
    if (queue[cursor] || review || !missed.length) return false;
    cursor=0;
    review=true;
    queue=missed;
    return true;
  }
  return {current,pick,submit,next,retry};
}
