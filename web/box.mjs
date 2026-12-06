import {keys, parseBox, fromHash, fragment, compare} from "./box-model.mjs";
const $ = id => document.getElementById(id);
const fmt = n => n.toLocaleString("en-CA",{maximumSignificantDigits:7});
function draw(l,w,h) {
  const scale = Math.min(290/(l+.6*w),205/(h+.35*w));
  const a=l*scale,b=.6*w*scale,c=.35*w*scale,d=h*scale;
  const x=-(a+b)/2,y=(c-d)/2;
  const p=(dx,dy)=>[x+dx,y+dy].join(",");
  $("front").setAttribute("points",[p(0,0),p(a,0),p(a,d),p(0,d)].join(" "));
  $("side").setAttribute("points",[p(a,0),p(a+b,-c),p(a+b,d-c),p(a,d)].join(" "));
  $("lid").setAttribute("points",[p(0,0),p(b,-c),p(a+b,-c),p(a,0)].join(" "));
  $("tape").setAttribute("d","M"+p(a/2+b,-c)+"L"+p(a/2,0)+"L"+p(a/2,d*.25));
}
function line(tag,text) {
  const el=document.createElement(tag);
  el.textContent=text;
  $("answer").append(el);
  return el;
}
function update() {
  const box=parseBox(Object.fromEntries(keys.map(k=>[k,$(k).value])));
  const count=$("batch").valueAsNumber;
  const valid=box && $("batch").checkValidity();
  $("answer").replaceChildren();
  $("invalid").textContent=valid?"":"Use 0.1–200 cm to one decimal, 0.001–30 kg to three decimals and 1–100,000 whole parcels.";
  $("drawing").hidden=!valid;
  $("carry").hidden=true;
  $("readout").textContent=box?box[1]+" cm":"";
  if(!valid)return;
  const [weight,l,w,h]=box;
  $("slide").value=l;
  draw(l,w,h);
  const r=compare(box,count);
  $("size").textContent=l+" × "+w+" × "+h+" cm · "+fmt(r.volume)+" cm³ · "+weight+" kg";
  if(r.overLimit) {
    line("h2","Outside the ordinary parcel limits").className="warn";
    line("p","Length plus girth is "+r.combined+" cm. Above 300 cm the carrier can refuse the box or apply a separate out-of-spec charge. Try smaller packaging.");
    return;
  }
  line("h2",r.oversize?"Oversize · additional handling":"Within the oversize thresholds").className=r.oversize?"warn":"";
  line("p","Longest side "+r.longest+" cm (limit 100). Second side "+r.second+" cm (limit 76). Length plus girth "+r.combined+" cm (maximum 300).");
  const [standard,peak]=r.charges;
  line("strong","Oversize handling for "+fmt(count)+(count===1?" parcel":" parcels")+" · CAD $"+fmt(standard)+" standard or $"+fmt(peak)+" peak");
  line("p","September 2026 schedule. Peak dates run from 2 November 2026 through 10 January 2027. Other charges and service restrictions may apply.");
  line("h3","Which number sets the base price band?");
  const max=Math.max(weight,...r.rates.map(x=>x.space));
  for(const [i,rate] of r.rates.entries()) {
    const label=i?"Regular Parcel":"Priority, Xpresspost and Expedited Parcel";
    const winner=rate.driver==="tie"?"Both match":rate.driver==="volume"?"Volume wins":"Scale weight wins";
    line("b",label+" · "+winner+" at "+fmt(Math.max(weight,rate.space)));
    line("p",fmt(r.volume)+" ÷ "+fmt(rate.factor)+" = "+fmt(rate.space)+" by volume, compared with "+weight+" kg on the scale.");
    const bar=line("meter","");
    bar.setAttribute("aria-hidden","true");
    bar.max=max;bar.value=Math.max(weight,rate.space);
  }
  $("carry").href="../"+fragment(box);
  $("carry").hidden=false;
}
function fill(box) { keys.forEach((k,i)=>$(k).value=box[i]);update(); }
$("slide").addEventListener("input",()=>$("length").value=$("slide").value);
$("bench").addEventListener("input",update);
for(const b of document.querySelectorAll("[data-example]"))b.addEventListener("click",()=>fill(b.dataset.example.split(",")));
const initial=fromHash(location.hash);
if(initial)fill(initial);else update();
$("bench").hidden=false;
