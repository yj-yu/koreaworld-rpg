import { previewCode, previewOffer, radioShelf } from './field-radio-recovery.js';

const shelf = radioShelf();
export function keepRadio(film,view) {
  // No one has accepted an advertised transcript yet. Do not replace
  // this reader's shelf by simply previewing or leaving an open offer.
  if (view.publicCards.length && view.paired) shelf.retain(film,view);
}

export function radioRecovery(ui,sites,districts,title,role,button,cardText,start) {
  const { tr,add } = ui;
  let choice = null, invalid = false;
  const clear = () => { choice = null; invalid = false; };
  function choose(item,offer = null) {
    invalid = !item;
    choice = item && { item,offer };
  }
  function resumeButton(panel,other,offer,i) {
    const item = previewOffer(other,offer);
    if (!item) return;
    button(panel,'radioInspect'+i,tr('이어할 방 검토 ','Review resumed table ')+
      '#'+offer.frame.room+' / '+title(other)+' / '+item.ids.length+tr('건',' calls'),() => choose(item,offer));
  }
  function draw(panel) {
    const box = add(panel,'details');
    box.dataset.key = 'radioRecovery';
    add(box,'summary',tr('끊긴 무전 이어하기','Recover a radio session'));
    box.open = !!choice || invalid;
    add(box,'small',tr('최근 미완료 기록 6개를 새로고침 전까지 보관합니다. 다른 기기에서는 FRAME1 코드를 붙여 넣으세요.',
      'Keeps six unfinished calls until reload. Paste a FRAME1 code to switch devices.'));
    for (const [i,item] of shelf.list().entries()) {
      button(box,'radioSaved'+i,title(item.film)+' / '+item.ids.length+tr('건 / 후보 ',' calls / routes ')+
        item.remaining,() => choose(item));
    }
    const input = add(box,'textarea');
    input.dataset.key = 'radioPaste';
    input.maxLength = 80;
    input.placeholder = tr('공개 단서 FRAME1 코드','Public FRAME1 code');
    input.setAttribute('aria-label',input.placeholder);
    input.style.width = '100%';
    input.rows = 2;
    button(box,'radioDecode',tr('코드 검토','Review code'),() => choose(previewCode(sites,districts,input.value)));
    if (invalid) add(box,'p',tr('공개 단서가 있는 유효한 코드를 넣으세요.',
      'Use a valid code with at least one public call.'),'warn').dataset.key = 'radioBadCode';
    if (!choice) return;
    const { item,offer } = choice;
    const review = add(box,'article');
    add(review,'strong',title(item.film)+(offer ? ' / #'+offer.frame.room : '')).dataset.key = 'radioReview';
    for (const row of item.history) {
      const c = item.film.cards[row.id];
      add(review,'div',role[c.side]+' / '+cardText(c)+' ('+row.before+' → '+row.after+')');
    }
    add(review,'p',item.next === undefined ? tr('경로 입력부터 재개','Resume at route entry') :
      tr('다음 차례 / ','Next / ')+role[item.next]);
    add(review,'small',tr('두 사람의 답은 다시 입력해야 합니다. 이전 기록의 정답 여부와 개인 메모는 공유되지 않습니다.',
      'Both readers must enter their own answers again. Previous confirmations and drafts stay private.'));
    const code = add(review,'textarea');
    code.dataset.key = 'radioReviewedCode';
    code.setAttribute('aria-label',tr('검토 중인 코드','Reviewed calls'));
    code.style.width = '100%';
    code.readOnly = true;
    code.rows = 2;
    code.value = item.code;
    code.onfocus = () => code.select();
    const relation = shelf.compare(item);
    const text = {
      same:tr('이 기기의 기록과 같습니다.','Matches this device.'),
      ahead:tr('이 기기에 더 긴 기록이 있습니다. 짧은 기록으로 새 방을 열어도 긴 기록은 유지됩니다.',
        'A longer local record exists. Using this shorter record keeps the longer one.'),
      behind:tr('이 기기의 기록 뒤에 새 단서가 있습니다.','Continues your local calls.'),
      branch:tr('기존 전송 순서와 다릅니다. 두 기록을 합치지 않습니다.',
        'Different call order. These branches stay separate.'),
    }[relation];
    if (text) add(review,'p',text,['branch','ahead'].includes(relation) ? 'warn' : '');
    const nav = add(review,'nav');
    button(nav,offer ? 'radioAccept' : 'radioResume',offer ?
      tr('검토한 기록으로 참여','Join with reviewed calls') : tr('이 기록으로 방 열기','Host with these calls'),
    () => start(item.film,offer ? offer.frame.room : Math.floor(Math.random()*2048),offer,item));
    button(nav,'radioDismiss',tr('검토 닫기','Close review'),clear);
    if (!offer && relation === 'same') button(nav,'radioRemove',tr('최근 목록에서 빼기','Remove from recent calls'),() => {
      shelf.remove(item.code);
      clear();
    });
  }
  return { draw,resumeButton,clear };
}
