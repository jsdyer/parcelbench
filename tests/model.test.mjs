import test from 'node:test';import assert from 'node:assert/strict';
import {quoteParams,validPostal,rankedQuotes,comparison,hoursText,officeMap} from '../web/model.mjs';
const input={origin:'b3j 1s9',destination:'Y1A 1A1',mailingDate:'2026-12-01',weight:'1',length:'10',width:'20',height:'30',weightB:'1.1',lengthB:'8',widthB:'18',heightB:'22'};
test('arbitrary valid locations and both box weights',()=>{assert.equal(quoteParams(input).origin,'B3J1S9');assert.equal(quoteParams(input,'B').weight,'1.1');assert(validPostal('X0A 0H0'));assert(!validPostal('D1A 1A1'));assert.throws(()=>quoteParams({...input,weight:'NaN'}));assert.throws(()=>quoteParams({...input,mailingDate:'2026-02-30'}));});
test('compare matched service prices, keep missing delivery unknown',()=>{const a=[{code:'A',name:'One',total:12,expectedDeliveryDate:null},{code:'B',name:'Two',total:10,expectedDeliveryDate:'2026-12-03'}],b=[{code:'A',name:'One',total:10.1}];assert.equal(comparison(a,b)[0].saving,1.9);assert.equal(rankedQuotes(a,'2026-12-02')[0].meetsTarget,false);assert.equal(rankedQuotes(a,'2026-12-05')[1].meetsTarget,null);});
test('hours retain Sunday numbering and open-ended periods',()=>{assert.match(hoursText([{day:1,times:['09:00','12:00','13:00']}]),/Sunday: 09:00–12:00, 13:00–end of day/);assert.match(hoursText(null),/Load/);assert.equal(officeMap({coordinates:null}),null);});
test('additional configured preset needs no application edits',async()=>{const {readFile}=await import('node:fs/promises');const c=JSON.parse(await readFile(new URL('../web/config.json',import.meta.url)));const next={label:'Long parcel',length:120,width:20,height:10};c.presets.push(next);assert.equal(quoteParams({...input,...next}).length,'120');});

test('missing or unusable hours direct visitors to the finder without claiming source omission',()=>{const message='Opening hours are unavailable here. Check this outlet in Canada Post’s finder before visiting.';assert.equal(hoursText([]),message);assert.equal(hoursText(null,true),message);assert.equal(hoursText(undefined,true),message);assert.match(hoursText(null),/Load/);});

import {christmasEve, margin, arrivalSummary} from '../web/model.mjs';
test('Christmas Eve stays selectable on the 24th and rolls over on the 25th',()=>{
  assert.equal(christmasEve('2026-12-24'),'2026-12-24');
  assert.equal(christmasEve('2026-12-25'),'2027-12-24');
  assert.equal(christmasEve('2031-01-05'),'2031-12-24');
  assert.equal(margin('2026-12-24','2026-12-24'),'On the target date');
  assert.equal(margin('2026-12-25','2026-12-24'),'1 calendar day late');
  assert.equal(margin('2028-02-28','2028-03-01'),'2 calendar days early');
});
test('lowest priced qualifying service excludes later, undated and unpriced quotes',()=>{
  const rows=[{name:'Late',total:3,expectedDeliveryDate:'2026-12-29'},
    {name:'Unknown',total:4,expectedDeliveryDate:null},
    {name:'On time',total:10,expectedDeliveryDate:'2026-12-24'},
    {name:'No price',total:null,expectedDeliveryDate:'2026-12-23'}];
  const s=arrivalSummary(rows,'2026-12-24');
  assert.deepEqual([s.onTime,s.late,s.unknown,s.cheapest.name],[2,1,1,'On time']);
  assert.equal(arrivalSummary(rows,'2026-12-18').cheapest,undefined);
  assert.equal('targetDate' in quoteParams({...input,targetDate:'2026-12-24'}),false);
});

import {mailingDays,nextDay} from '../web/model.mjs';
test('Eastern midnight advances western defaults, including summer, without moving Atlantic users back',()=>{
  const west=instant=>mailingDays(new Date(instant),'America/Vancouver');
  assert.equal(west('2026-12-05T04:59:59Z').suggested,'2026-12-04');
  assert.deepEqual(west('2026-12-05T06:30:00Z'),{local:'2026-12-04',eastern:'2026-12-05',suggested:'2026-12-05'});
  assert.equal(west('2026-07-01T03:59:59Z').suggested,'2026-06-30');
  assert.equal(west('2026-07-01T04:00:00Z').suggested,'2026-07-01');
  assert.equal(mailingDays(new Date('2026-12-05T04:30:00Z'),'America/Halifax').suggested,'2026-12-05');
  assert.equal(nextDay('2026-12-31'),'2027-01-01');
});

test('an unreturned price cannot produce savings or a tie',()=>{
  const row=total=>[{code:'R',name:'Regular',total}];
  for(const prices of [[null,15],[15,null],[null,null],[undefined,13]])
    assert.equal(comparison(row(prices[0]),row(prices[1]))[0].saving,null);
  assert.equal(comparison(row(0),row(0))[0].saving,0);
});
test('quote and size calculator agree on the combined limit in either orientation',()=>{
  const atLimit={...input,length:100,width:60,height:40};
  assert.equal(quoteParams(atLimit).length,'100');
  assert.throws(()=>quoteParams({...atLimit,height:40.1}),/Box A.*300.2 cm/);
  assert.throws(()=>quoteParams({...input,lengthB:40.1,widthB:100,heightB:60},'B'),/Box B.*300.2 cm/);
});
