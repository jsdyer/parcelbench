import {quoteParams,postal,validPostal,rankedQuotes,comparison,hoursText,officeMap,christmasEve,arrivalSummary,margin,mailingDays,nextDay} from './model.mjs';
import {keys, parseBox, fromHash, fragment} from "./box-model.mjs";
const $=id=>document.getElementById(id), money=n=>!Number.isFinite(n)?'Not returned':new Intl.NumberFormat('en-CA',{style:'currency',currency:'CAD'}).format(n), key='coolcode:parcelbench:plan';
const el=(tag,text,cls)=>{const e=document.createElement(tag);if(text!==undefined)e.textContent=text;if(cls)e.className=cls;return e;};
const button=(text,fn)=>{const e=el('button',text);e.type='button';e.addEventListener('click',fn);return e;};
let config,lastResult=null,quoteRequest=0;
function values(){return Object.fromEntries(new FormData($('planner')));}
// Only box dimensions and weight travel in the fragment. Never send a quote automatically.
const carried=fromHash(location.hash);
if(carried) keys.forEach((k,i)=>$(k).value=carried[i]);
$("box-guide").addEventListener("click",event=>{
  const box=parseBox(values());
  if(!box){
    event.preventDefault();
    $("status").textContent="Check the four Box A measurements before opening the size calculator.";
    keys.map(k=>$(k)).find(field=>!field.checkValidity())?.reportValidity();
    return;
  }
  $("box-guide").hash=fragment(box);
});
function setValues(v){for(const [name,value] of Object.entries(v)){const field=$(name);if(field&&field.tagName==='INPUT'&&typeof value==='string')field.value=value.slice(0,100);} $('compare').checked=v.compare==='on';toggleBox();holidayState();}
function toggleBox(){
  const enabled=$('compare').checked;
  $('box-b').hidden=!enabled;
  $('box-b-hint').hidden=enabled;
  // A hidden second box must never block the first box's validity check.
  for(const field of $('box-b').querySelectorAll('input')) field.disabled=!enabled;
}
toggleBox();
function storageState(){try{const saved=localStorage.getItem(key);$('restore').hidden=$('forget').hidden=!saved;}catch{$('save').disabled=true;}}
async function api(path,params){const response=await fetch(config.gateway+'/api/parcelbench/'+path+'?'+new URLSearchParams(params),{referrerPolicy:'no-referrer',cache:'no-store',signal:AbortSignal.timeout(40000)});let data;try{data=await response.json();}catch{throw new Error('The gateway returned an unexpected response. Please retry later.');}if(!response.ok)throw Object.assign(new Error((data.error?.message||'Lookup unavailable.')+(response.status===429?' Wait '+(response.headers.get('Retry-After')||60)+' seconds before retrying.':'')),{code:data.error?.code});return data;}
const dateText = iso => new Date(iso+'T12:00:00Z').toLocaleDateString('en-CA', {
  year:'numeric', month:'long', day:'numeric', timeZone:'UTC'
});
const holidayPage = document.body.dataset.holidayPage === 'true';
let eve, lastDay, manualMail = false, autoTarget = false, applyingTarget = false;
function holidayState() {
  const target=$('targetDate').value;
  $('use-eve').hidden=holidayPage && target===eve;
  $('holiday-state').textContent=target ? 'Checking arrival by '+dateText(target)+'.' : '';
}
function useEve() {
  if (!eve) return;
  applyingTarget = true;
  $('targetDate').value=eve;
  $('targetDate').dispatchEvent(new Event('input',{bubbles:true}));
  applyingTarget = false;
  autoTarget = true;
}
function dateHelp(days, rejected=false) {
  const chosen=$('mailingDate').value;
  let message='', suggestion='';
  if (chosen && chosen < days.suggested) {
    message = chosen < days.local
      ? 'This mailing date has passed. Choose a new date before requesting rates.'
      : 'It is already '+dateText(days.eastern)+' in Eastern time. Canada Post may reject the earlier local date.';
    suggestion = days.suggested;
  } else if (rejected && chosen === days.suggested) {
    message = 'If the parcel details are correct, try the next mailing day. The rate service may already have changed dates.';
    suggestion = nextDay(chosen);
  } else if (days.eastern > days.local) {
    message = 'It is already '+dateText(days.eastern)+' in Eastern time. The suggested mailing date accounts for this. Confirm your local drop-off time.';
  }
  $('date-help').hidden = !message;
  $('date-note').textContent = message;
  const change=$('suggest-date');
  change.hidden = !suggestion;
  if (suggestion) {
    change.textContent='Use '+dateText(suggestion);
    change.onclick=()=>{
      $('mailingDate').value=suggestion;
      $('mailingDate').dispatchEvent(new Event('input',{bubbles:true}));
      $('status').textContent='Mailing date changed. Select Compare live rates for a new estimate.';
      $('mailingDate').focus();
    };
  }
}
function refreshCalendar(force=false) {
  const days=mailingDays(new Date());
  const explicit=holidayPage || location.hash==='#christmas';
  const season=days.local.slice(5)>='11-01' && days.local.slice(5)<='12-25';
  $('christmas').hidden=!(season || explicit);
  const key=days.local+'/'+days.eastern;
  if (!force && key===lastDay) return;
  lastDay=key;
  const field=$('mailingDate');
  // Eastern rollover is a useful default, not a documented hard cutoff.
  field.min=days.local;
  if (!manualMail && !lastResult && !$('quote').disabled) field.value=days.suggested;
  dateHelp(days);
  const previous=eve;
  eve=christmasEve(days.suggested);
  $('use-eve').textContent='Use '+dateText(eve);
  $('use-eve').disabled=false;
  if (previous && previous!==eve && autoTarget && !lastResult) useEve();
  holidayState();
  $('send-by').replaceChildren();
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
  } else {
    $('send-by').textContent='This tool has no mailing dates for '+eve.slice(0,4)+' yet. Check the Canada Post holiday guide below.';
  }
}
function startCalendar() {
  refreshCalendar(true);
  $('use-eve').onclick=useEve;
  if (holidayPage) useEve();
  function hashChange() {
    refreshCalendar();
    if(location.hash==='#christmas') {
      useEve();
      $('christmas').scrollIntoView({block:'start'});
    }
  }
  if (location.hash==='#christmas') hashChange();
  window.addEventListener('hashchange',hashChange);
  window.addEventListener('pageshow',()=>refreshCalendar());
  document.addEventListener('visibilitychange',()=>refreshCalendar());
  setInterval(()=>refreshCalendar(),30000);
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
$('savings').textContent=result.boxes.length===2?comparison(result.boxes[0].response.data.quotes,result.boxes[1].response.data.quotes).map(c=>c.name+': '+(c.saving===null?'Cannot compare without both prices':c.saving>0?'Box B saves '+money(c.saving):c.saving<0?'Box A saves '+money(-c.saving):'same price')).join('\n')||'No service was returned for both boxes.':'';$('quote-results').hidden=false;}
$('planner').addEventListener('submit',async event=>{event.preventDefault();refreshCalendar();if(!$('planner').reportValidity())return;$('quote').disabled=true;$('quote-results').hidden=true;lastResult=null;const token=++quoteRequest,input=values();try{const a=quoteParams(input),b=$('compare').checked?quoteParams(input,'B'):null;$('status').textContent='Requesting Box A’s current eligible counter rates…';const boxes=[{box:'A',response:await api('rates',a)}];if(b){$('status').textContent='Requesting Box B’s rates…';boxes.push({box:'B',response:await api('rates',b)});}if(token!==quoteRequest){$('status').textContent='Details changed during lookup. Request fresh rates for this plan.';return;}input.targetDate=$('targetDate').value;lastResult={input,boxes};renderQuotes(lastResult);$('results-title').focus();$('status').textContent='Current comparison ready. Check the returned delivery date and conditions.';}catch(error){
  if(token!==quoteRequest)return;
  if(error.code==='source_input'){
    const days=mailingDays(new Date());
    dateHelp(days,true);
    if(!$('suggest-date').hidden){
      $('status').textContent='Canada Post could not quote this parcel for '+dateText(input.mailingDate)+'. Check the mailing date above, both postal codes and the packed size and weight.';
      $('suggest-date').focus();
      return;
    }
  }
  $('status').textContent=error.name==='TimeoutError'?'The request timed out. Please retry later.':error.message;}finally{$('quote').disabled=false;}});
$('planner').addEventListener('input',event=>{
  holidayState();
  if(event.target===$('mailingDate')) { manualMail=true; dateHelp(mailingDays(new Date())); }
  if(event.target===$('targetDate')) {
    if(!applyingTarget)autoTarget=false;
    if(!lastResult) return;
    lastResult.input.targetDate=$('targetDate').value;
    renderQuotes(lastResult);
    $('status').textContent='Updated the comparison using the same Canada Post quote.';
    return;
  }
  quoteRequest++;toggleBox();if(lastResult){lastResult=null;$('quote-results').hidden=true;$('status').textContent='Details changed. Request fresh rates for this plan.';}});
$('example').addEventListener('click',()=>{quoteRequest++;setValues({...config.example,mailingDate:$('mailingDate').value,compare:'on'});$('office-postal').value=config.example.origin;$('status').textContent='Example filled. Submit to request real prices; no sample quotes are shown.';$('quote-results').hidden=true;lastResult=null;});
$('save').addEventListener('click',()=>{try{localStorage.setItem(key,JSON.stringify(values()));storageState();$('status').textContent='Plan saved on this device. Refreshing does not erase it; use Restore saved plan.';}catch{$('status').textContent='Device storage is unavailable. You can still use this planner.';}});
$('restore').addEventListener('click',()=>{quoteRequest++;try{const raw=localStorage.getItem(key);if(!raw||raw.length>6000)throw new Error();const v=JSON.parse(raw);manualMail=true;autoTarget=false;setValues(v);dateHelp(mailingDays(new Date()));$('quote-results').hidden=true;lastResult=null;$('status').textContent='Saved plan restored. Request current prices again.';}catch{$('status').textContent='The saved plan could not be read.';}});
$('forget').addEventListener('click',()=>{try{localStorage.removeItem(key);storageState();$('status').textContent='Saved plan removed from this device.';}catch{$('status').textContent='Could not access device storage.';}});
$('export').addEventListener('click',()=>{if(!lastResult)return;const blob=new Blob([JSON.stringify({tool:'Parcel Bench',...lastResult,notice:'Dated consumer estimates, not an arrival promise. See Canada Post conditions.'},null,2)],{type:'application/json'}),url=URL.createObjectURL(blob),a=el('a');a.href=url;a.download='parcelbench-comparison.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);});
function showOffice(office){const card=el('article',undefined,'office');card.append(el('h3',office.name),el('p',[office.location,office.address].filter(Boolean).join(' · ')));if(office.distance!==null)card.append(el('p',office.distance+' km from the search location'));const hours=el('p',hoursText(office.hours),'hours');const load=button('Load opening hours',async()=>{load.disabled=true;try{const result=await api('office',{id:office.id});hours.textContent=hoursText(result.data.hours,true)+'\nRetrieved '+new Date(result.fetched_at).toLocaleString();load.hidden=true;}catch(error){hours.textContent=error.message;load.disabled=false;}});const finder=el('a','Canada Post’s official finder ↗');finder.href='https://www.canadapost-postescanada.ca/cpc/en/tools/find-a-post-office.page';finder.target='_blank';finder.rel='noopener noreferrer';const finderLine=el('p');finderLine.append(finder);card.append(load,hours,finderLine);const map=officeMap(office);if(map)card.append(button('Show on map',()=>{$('map').src=map;$('map-wrap').hidden=false;$('map-wrap').scrollIntoView({behavior:'smooth',block:'nearest'});}));return card;}
$('office-form').addEventListener('submit',async event=>{event.preventDefault();$('find-offices').disabled=true;$('offices').replaceChildren();$('map-wrap').hidden=true;$('map').removeAttribute('src');try{const p=postal($('office-postal').value);if(!validPostal(p))throw new Error('Enter a valid Canadian postal code.');$('office-status').textContent='Finding nearby offices…';const result=await api('offices',{postal:p});$('offices').append(...result.data.offices.map(showOffice));$('office-status').textContent=result.data.offices.length+' offices returned · '+new Date(result.fetched_at).toLocaleString()+'. Missing hours do not mean closed.';}catch(error){$('office-status').textContent=error.message;}finally{$('find-offices').disabled=false;}});
async function init(){const response=await fetch(new URL('./config.json',import.meta.url));if(!response.ok)throw new Error('Could not load planner settings.');config=await response.json();for(const parent of document.querySelectorAll('.presets'))for(const preset of config.presets)parent.append(button(preset.label,()=>{quoteRequest++;for(const k of ['length','width','height'])$(k+(parent.dataset.box==='B'?'B':'')).value=preset[k];lastResult=null;$('quote-results').hidden=true;}));storageState();$('quote').disabled=$('example').disabled=$('find-offices').disabled=false;startCalendar();}
init().catch(error=>{$('status').textContent=error.message;$('quote').disabled=$('find-offices').disabled=true;});
