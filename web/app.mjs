import {quoteParams,postal,validPostal,rankedQuotes,comparison,hoursText,officeMap,christmasEve,arrivalSummary,margin} from './model.mjs';
const $=id=>document.getElementById(id), money=n=>n===null?'Not returned':new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'}).format(n), key='coolcode:parcelbench:plan';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(text,fn)=>{const e=el('button',text);e.type='button';e.addEventListener('click',fn);return e;};
let config,lastResult=null,quoteRequest=0;
function values(){return Object.fromEntries(new FormData($('planner')));}
function setValues(v){for(const [name,value] of Object.entries(v)){const field=$(name);if(field&&field.tagName==='INPUT'&&typeof value==='string')field.value=value.slice(0,100);} $('compare').checked=v.compare==='on';toggleBox();holidayState();}
function toggleBox(){$('box-b').hidden=!$('compare').checked;$('box-b-hint').hidden=$('compare').checked;}
function storageState(){try{const saved=localStorage.getItem(key);$('restore').hidden=$('forget').hidden=!saved;}catch{$('save').disabled=true;}}
async function api(path,params){const response=await fetch(config.gateway+'/api/parcelbench/'+path+'?'+new URLSearchParams(params),{referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(40000)});let data;try{data=await response.json();}catch{throw new Error('The gateway returned an unexpected response. Please retry later.');}if(!response.ok)throw new Error((data.error?.message||'Lookup unavailable.')+(response.status===429?' Wait '+(response.headers.get('Retry-After')||60)+' seconds before retrying.':''));return data;}
const dateText = iso => new Date(iso+'T12:00:00Z').toLocaleDateString('en-CA', {
  year:'numeric', month:'long', day:'numeric', timeZone:'UTC'
});
let eve;
function holidayState() {
  const target=$('targetDate').value;
  $('holiday-state').textContent=target ? 'Checking arrival by '+dateText(target)+'.' : '';
}
function useEve() {
  if (!eve) return;
  $('christmas').hidden=false;
  $('targetDate').value=eve;
  $('targetDate').dispatchEvent(new Event('input',{bubbles:true}));
}
function showHoliday(today) {
  eve=christmasEve(today);
  $('use-eve').textContent='Use '+dateText(eve);
  $('use-eve').disabled=false;
  $('use-eve').onclick=useEve;
  $('christmas').hidden=Number(today.slice(5,7))<11;
  const activate=()=>{
    if(location.hash!=='#christmas') return;
    useEve();
    $('christmas').scrollIntoView({block:'start'});
  };
  $('holiday-link').onclick=()=>{if(location.hash==='#christmas')activate();};
  window.addEventListener('hashchange',activate);
  const guide=config.holidayGuide;
  if(guide && String(guide.year)===eve.slice(0,4)) {
    const table=el('table');
    table.append(el('caption','Canada Post suggested mailing dates in December '+guide.year));
    const top=table.createTHead().insertRow();
    for(const label of ['Mail', ...guide.zones]) {
      const heading=el('th',label);
      heading.scope='col';
      top.append(heading);
    }
    const body=table.createTBody();
    for(const [label,dates] of Object.entries(guide.sendByDecember)) {
      const row=body.insertRow(), heading=el('th',label);
      heading.scope='row';
      row.append(heading);
      for(const day of dates) row.insertCell().textContent=day;
    }
    $('send-by').append(table,el('p','Source edition · '+guide.edition+'. Parcel guidance covers major urban centres. Your postal codes, service and local conditions can change the estimate. Some services may be unavailable at the counter.'));
  }
  activate();
}
function summaryCard(quotes,target) {
  const result=arrivalSummary(quotes,target);
  const box=el('div',undefined,'arrival'+(result.onTime?' good':result.unknown?'':' late'));
  const date=dateText(target);
  const headline=result.onTime ? result.onTime+' of '+quotes.length+' expected by '+date :
    result.unknown===quotes.length ? 'No delivery dates returned' :
    result.unknown ? 'No dated option meets '+date : 'All estimates fall after '+date;
  box.append(el('strong',headline));
  const best=result.cheapest;
  if(best) box.append(el('p','Lowest quoted price meeting the target · '+best.name+' · '+money(best.total)+' · expected '+dateText(best.expectedDeliveryDate)));
  box.append(el('p',result.late+' later · '+result.unknown+' without a date. Estimates can change.'));
  return box;
}
function quoteCard(q,target){const card=el('article',undefined,'quote');card.append(el('h3',q.name),el('div',money(q.total),'price'),el('p',q.expectedDeliveryDate ? 'Expected '+dateText(q.expectedDeliveryDate)+(target?' · '+margin(q.expectedDeliveryDate,target):'') : q.deliveryLabel,'tag'+(q.meetsTarget===null?' unknown':q.meetsTarget?'':' late')));
const details=el('details');details.append(el('summary','Price and delivery details'));details.append(el('p',[
'Base: '+money(q.base),...Object.entries(q.taxes).map(([k,v])=>k.toUpperCase()+': '+money(v)),...q.adjustments.map(a=>a.name+': '+money(a.cost)),...q.options.map(a=>a.name+': '+money(a.cost)),q.cubedWeight===null?'Volumetric weight not returned':'Volumetric weight: '+q.cubedWeight+' kg',q.expectedTransitTime===null?'Transit time not returned':'Expected transit: '+q.expectedTransitTime+' business days','Guarantee flag: '+(q.guaranteedDelivery===null?'not returned':q.guaranteedDelivery?'yes, subject to Canada Post conditions':'no')].join('\n'),'breakdown'));card.append(details);return card;}
function renderQuotes(result){$('quotes').replaceChildren();for(const set of result.boxes){const col=el('div');col.append(el('h3','Box '+set.box));const qs=rankedQuotes(set.response.data.quotes,result.input.targetDate);if(qs.length && result.input.targetDate)col.append(summaryCard(qs,result.input.targetDate));col.append(...qs.map(q=>quoteCard(q,result.input.targetDate)));if(!qs.length)col.append(el('p','No eligible services were returned for this parcel.'));$('quotes').append(col);}
$('quote-date').textContent='Quote retrieved '+new Date(result.boxes[0].response.fetched_at).toLocaleString()+' · '+postal(result.input.origin)+' → '+postal(result.input.destination)+' · mailing '+result.input.mailingDate;
$('savings').textContent=result.boxes.length===2?comparison(result.boxes[0].response.data.quotes,result.boxes[1].response.data.quotes).map(c=>c.name+': '+(c.saving>0?'Box B saves '+money(c.saving):c.saving<0?'Box A saves '+money(-c.saving):'same price')).join('\n')||'No service was returned for both boxes.':'';$('quote-results').hidden=false;}
$('planner').addEventListener('submit',async event=>{event.preventDefault();$('quote').disabled=true;$('quote-results').hidden=true;lastResult=null;const token=++quoteRequest,input=values();try{const a=quoteParams(input),b=$('compare').checked?quoteParams(input,'B'):null;$('status').textContent='Requesting Box A’s current eligible counter rates…';const boxes=[{box:'A',response:await api('rates',a)}];if(b){$('status').textContent='Requesting Box B’s rates…';boxes.push({box:'B',response:await api('rates',b)});}if(token!==quoteRequest){$('status').textContent='Details changed during lookup. Request fresh rates for this plan.';return;}input.targetDate=$('targetDate').value;lastResult={input,boxes};renderQuotes(lastResult);$('results-title').focus();$('status').textContent='Current comparison ready. Check the returned delivery date and conditions.';}catch(error){$('status').textContent=error.name==='TimeoutError'?'The request timed out. Please retry later.':error.message;}finally{$('quote').disabled=false;}});
$('planner').addEventListener('input',event=>{
  holidayState();
  if(event.target===$('targetDate')) {
    if(!lastResult) return;
    lastResult.input.targetDate=$('targetDate').value;
    renderQuotes(lastResult);
    $('status').textContent='Updated the comparison using the same Canada Post quote.';
    return;
  }
  quoteRequest++;toggleBox();if(lastResult){lastResult=null;$('quote-results').hidden=true;$('status').textContent='Details changed. Request fresh rates for this plan.';}});
$('example').addEventListener('click',()=>{quoteRequest++;setValues({...config.example,mailingDate:$('mailingDate').value,compare:'on'});$('office-postal').value=config.example.origin;$('status').textContent='Example filled. Submit to request real prices; no sample quotes are shown.';$('quote-results').hidden=true;lastResult=null;});
$('save').addEventListener('click',()=>{try{localStorage.setItem(key,JSON.stringify(values()));storageState();$('status').textContent='Plan saved on this device. Refreshing does not erase it; use Restore saved plan.';}catch{$('status').textContent='Device storage is unavailable. You can still use this planner.';}});
$('restore').addEventListener('click',()=>{quoteRequest++;try{const raw=localStorage.getItem(key);if(!raw||raw.length>6000)throw new Error();const v=JSON.parse(raw);setValues(v);$('quote-results').hidden=true;lastResult=null;$('status').textContent='Saved plan restored. Request current prices again.';}catch{$('status').textContent='The saved plan could not be read.';}});
$('forget').addEventListener('click',()=>{try{localStorage.removeItem(key);storageState();$('status').textContent='Saved plan removed from this device.';}catch{$('status').textContent='Could not access device storage.';}});
$('export').addEventListener('click',()=>{if(!lastResult)return;const blob=new Blob([JSON.stringify({tool:'Parcel Bench',...lastResult,notice:'Dated consumer estimates, not an arrival promise. See Canada Post conditions.'},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='parcelbench-comparison.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
function showOffice(office){const card=el('article',undefined,'office');card.append(el('h3',office.name),el('p',[office.location,office.address].filter(Boolean).join(' · ')));if(office.distance!==null)card.append(el('p',office.distance+' km from the search location'));const hours=el('p',hoursText(office.hours),'hours');const load=button('Load opening hours',async()=>{load.disabled=true;try{const result=await api('office',{id:office.id});hours.textContent=hoursText(result.data.hours,true)+'\nRetrieved '+new Date(result.fetched_at).toLocaleString();load.hidden=true;}catch(error){hours.textContent=error.message;load.disabled=false;}});const finder=el('a','Canada Post’s official finder ↗');finder.href='https://www.canadapost-postescanada.ca/cpc/en/tools/find-a-post-office.page';finder.target='_blank';finder.rel='noopener noreferrer';const finderLine=el('p');finderLine.append(finder);card.append(load,hours,finderLine);const map=officeMap(office);if(map)card.append(button('Show on map',()=>{$('map').src=map;$('map-wrap').hidden=false;$('map-wrap').scrollIntoView({behavior:'smooth',block:'nearest'});}));return card;}
$('office-form').addEventListener('submit',async event=>{event.preventDefault();$('find-offices').disabled=true;$('offices').replaceChildren();$('map-wrap').hidden=true;$('map').removeAttribute('src');try{const p=postal($('office-postal').value);if(!validPostal(p))throw new Error('Enter a valid Canadian postal code.');$('office-status').textContent='Finding nearby offices…';const result=await api('offices',{postal:p});$('offices').append(...result.data.offices.map(showOffice));$('office-status').textContent=result.data.offices.length+' offices returned · '+new Date(result.fetched_at).toLocaleString()+'. Missing hours do not mean closed.';}catch(error){$('office-status').textContent=error.message;}finally{$('find-offices').disabled=false;}});
async function init(){const response=await fetch('./config.json');if(!response.ok)throw new Error('Could not load planner settings.');config=await response.json();for(const parent of document.querySelectorAll('.presets'))for(const preset of config.presets)parent.append(button(preset.label,()=>{quoteRequest++;for(const k of ['length','width','height'])$(k+(parent.dataset.box==='B'?'B':'')).value=preset[k];lastResult=null;$('quote-results').hidden=true;}));const local=new Date();local.setMinutes(local.getMinutes()-local.getTimezoneOffset());const today=local.toISOString().slice(0,10);$('mailingDate').value=today;$('mailingDate').min=today;showHoliday(today);storageState();$('quote').disabled=$('example').disabled=$('find-offices').disabled=false;}
init().catch(error=>{$('status').textContent=error.message;$('quote').disabled=$('find-offices').disabled=true;});
