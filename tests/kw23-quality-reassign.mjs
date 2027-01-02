import assert from 'node:assert/strict';
import { createProduceShipmentBook, restoreProduceShipmentBook, STATUS } from '../src/economy/produce-shipment.js';

const plan={countyId:'goseong',marketDays:[
 {id:'m-05',day:'2027-01-05',label:'고성 오일장',capacity:20,demand:6,reserveBy:'2027-01-04T18:00+09:00'},
 {id:'m-10',day:'2027-01-10',label:'고성 오일장 다음 장',capacity:20,demand:10,reserveBy:'2027-01-09T18:00+09:00'},
]};
const book=createProduceShipmentBook({plan,inventory:[{id:'radish',cropId:'radish',name:'무',unit:'상자',available:12,unitPrice:1000,packageSize:2}]});
const first=book.reserve({marketId:'m-05',cropId:'radish',quantity:6});
assert.equal(first.reservedPackages,3);
assert.equal(book.listMarketDays()[0].demandRemaining,0);
assert.throws(()=>book.reserve({marketId:'m-05',cropId:'radish',quantity:1}),/capacity exceeded/);
book.deliver({shipmentId:first.id,quantity:6});
book.inspectQuality({shipmentId:first.id,quantity:6,rejectedQuantity:2,note:'젖은 상자'});
assert.equal(book.getSettlementSummary().deliveredUnsettledAmount,4000);
assert.equal(book.listInventory()[0].available,8);
const reassigned=book.reassignRejected({shipmentId:first.id,marketId:'m-10',quantity:2});
assert.equal(reassigned.reassignedFromShipmentId,first.id);
assert.equal(book.listInventory()[0].available,6);
assert.equal(book.getConservationReport()[0].conserved,12);
assert.equal(book.settle({shipmentId:first.id}).status,STATUS.SETTLED);
assert.equal(book.state.cash,4000);
assert.equal(book.settle({shipmentId:first.id}).status,STATUS.SETTLED);
const saved=restoreProduceShipmentBook(book.serialize());
assert.equal(saved.state.shipments[first.id].accepted,4);
assert.equal(saved.state.shipments[first.id].rejectedReassigned,2);
assert.equal(saved.getSettlementReceipt(first.id).quantity,4);
assert.equal(saved.getMarketDayReport('m-05').dueAmount,0);
assert.equal(saved.getAuditReport().ok,true);
const tampered=JSON.parse(saved.serialize());tampered.lots.radish.available+=1;
assert.equal(restoreProduceShipmentBook(tampered).getAuditReport().ok,false);
console.log('kw23-quality-reassign: ok (demand/deadline, package partials, inspection, rejected reassign, settlement, restore, audit)');
