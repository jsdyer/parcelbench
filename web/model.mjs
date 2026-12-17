import {compare, keys} from './box-model.mjs';
export const postal = value => String(value).toUpperCase().replace(/\s/g,'');
export const validPostal = value => /^[ABCEGHJ-NPRSTVXY]\d[ABCEGHJ-NPRSTV-Z]\d[ABCEGHJ-NPRSTV-Z]\d$/.test(postal(value));
export function quoteParams(values,box='A') {
  if(!validPostal(values.origin)||!validPostal(values.destination))throw new Error('Enter two valid Canadian postal codes.');
  const result={origin:postal(values.origin),destination:postal(values.destination),mailingDate:values.mailingDate};
  if(!/^\d{4}-\d\d-\d\d$/.test(result.mailingDate)||new Date(result.mailingDate+'T12:00:00Z').toISOString().slice(0,10)!==result.mailingDate)throw new Error('Choose a valid mailing date.');
  for(const key of ['weight','length','width','height']){
    const n=Number(values[key+(box==='B'?'B':'')]);
    if(!Number.isFinite(n)||n<=0||n>(key==='weight'?30:200))throw new Error('Use a weight up to 30 kg and dimensions up to 200 cm.');
    result[key]=String(n);
  }
  const size = compare(keys.map(key=>Number(result[key])),1);
  if (size.overLimit)
    throw new Error('Box '+box+' is too large for ordinary parcel rates. Length plus girth is '+size.combined+' cm. Reduce it to 300 cm or less.');
  return result;
}
export function deliveryLabel(date,target) {
  if(!date)return 'Delivery date not returned';
  if(!target)return 'Expected '+date;
  return date<=target?'Expected by your target':'Expected after your target';
}
export function rankedQuotes(quotes,target) {
  return [...quotes].sort((a,b)=>(a.total??Infinity)-(b.total??Infinity)).map(q=>({...q,deliveryLabel:deliveryLabel(q.expectedDeliveryDate,target),meetsTarget:q.expectedDeliveryDate&&target?q.expectedDeliveryDate<=target:null}));
}
export function comparison(a,b) {
  return a.flatMap(x=>{
    const y=b.find(v=>v.code===x.code);
    if (!y) return [];
    const priced=Number.isFinite(x.total) && Number.isFinite(y.total);
    return [{name:x.name, a:x.total, b:y.total,
      saving:priced ? Math.round((x.total-y.total)*100)/100 : null}];
  });
}
export function hoursText(hours,loaded=false) {
  if(hours===null&&!loaded)return 'Load the published opening hours.';
  if(!Array.isArray(hours)||!hours.length)return 'Opening hours are unavailable here. Check this outlet in Canada Post’s finder before visiting.';
  const days=['Sunday','Monday','Tuesday','Wednesday','Thursday','Friday','Saturday'];
  return hours.map(h=>`${days[h.day-1]}: ${h.times.length?Array.from({length:Math.ceil(h.times.length/2)},(_,i)=>h.times[i*2]+'–'+(h.times[i*2+1]||'end of day')).join(', '):'hours unavailable here'}`).join('\n');
}
export function officeMap(office) {
  if(!office.coordinates)return null;
  const {latitude:lat,longitude:lon}=office.coordinates;
  return 'https://www.openstreetmap.org/export/embed.html?'+new URLSearchParams({bbox:[lon-.018,lat-.012,lon+.018,lat+.012].join(','),layer:'mapnik',marker:lat+','+lon});
}

// Compare civil dates as calendar days. Daylight saving and the visitor's
// offset cannot change the gap between two dates printed on a quote.
export function christmasEve(today) {
  const year = Number(today.slice(0, 4));
  return (year + Number(today > year + '-12-24')) + '-12-24';
}

export function margin(date, target) {
  if (!date || !target) return '';
  const gap = (Date.parse(target) - Date.parse(date)) / 86400000;
  if (!gap) return 'On the target date';
  return Math.abs(gap) + ' calendar day' + (Math.abs(gap) === 1 ? '' : 's') +
    (gap > 0 ? ' early' : ' late');
}

export function arrivalSummary(quotes, target) {
  const ranked = rankedQuotes(quotes, target);
  const onTime = ranked.filter(q => q.meetsTarget === true);
  const late = ranked.filter(q => q.meetsTarget === false);
  return {
    onTime: onTime.length,
    late: late.length,
    unknown: ranked.length - onTime.length - late.length,
    cheapest: onTime.find(q => Number.isFinite(q.total))
  };
}

// Civil dates retain their printed day. Toronto follows Eastern daylight changes.
export function calendarDay(now, timeZone) {
  const parts = new Intl.DateTimeFormat('en-CA', {
    timeZone, year:'numeric', month:'2-digit', day:'2-digit'
  }).formatToParts(now);
  const values = Object.fromEntries(parts.map(({type,value}) => [type,value]));
  return [values.year,values.month,values.day].join('-');
}

export function mailingDays(now, zone) {
  const local = calendarDay(now,zone);
  const eastern = calendarDay(now,'America/Toronto');
  return {local,eastern,suggested:local > eastern ? local : eastern};
}

export function nextDay(day) {
  const date = new Date(day+'T12:00:00Z');
  date.setUTCDate(date.getUTCDate()+1);
  return date.toISOString().slice(0,10);
}
