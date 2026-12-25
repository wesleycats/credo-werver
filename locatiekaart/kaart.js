'use strict';
{
const $=i=>document.getElementById(i),esc=s=>String(s??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const STAT={nieuw:['Nieuw','#6a6264'],opvolgen:['Opvolgen','#e08a1e'],proefdag:['Proefdag','#2f6fb0'],mag:['Mag','#1f7a45'],niet:['Mag niet','#231F20']};
const GROND={'':'Nog uitzoeken',openbaar:'Openbaar / gemeente',prive:'Eigen terrein',deels:'Deels'};
const SERVERS=['https://overpass.openstreetmap.fr/api/interpreter','https://overpass-api.de/api/interpreter','https://overpass.private.coffee/api/interpreter','https://maps.mail.ru/osm/tools/overpass/api/interpreter'];
const PDOK='https://api.pdok.nl/bzk/locatieserver/search/v3_1/';
const DAGEN=['Zo','Ma','Di','Wo','Do','Vr','Za'],OSMD=['Su','Mo','Tu','We','Th','Fr','Sa'];
const KETENS=['Albert Heijn','Jumbo','Lidl','ALDI','PLUS','Dirk','Nettorama','Hoogvliet','Vomar','DekaMarkt','Coop','SPAR','Poiesz','Boni','Boon','Jan Linders','Ekoplaza','Odin'];
const POOL=new Map();let GEB=[],mid=null,midNaam='',R=5,tab='plek',open=null,run=0,UD={plek:{},dag:{}};
/* Eigen IndexedDB: leegToestel() in de inlogpagina (zelfde adres) wist localStorage. */
const db=new Promise((ok,nee)=>{const r=indexedDB.open('locatiekaart',1);r.onupgradeneeded=()=>r.result.createObjectStore('kv');r.onsuccess=()=>ok(r.result);r.onerror=()=>nee(r.error)});db.catch(()=>{});
const kv=async(k,v)=>{const d=await db;return new Promise((ok,nee)=>{const t=d.transaction('kv',v===undefined?'readonly':'readwrite'),q=v===undefined?t.objectStore('kv').get(k):t.objectStore('kv').put(v,k);if(v===undefined)q.onsuccess=()=>ok(q.result);else t.oncomplete=()=>ok();t.onerror=t.onabort=()=>nee(t.error)})};
let SNEL=[],CACHE={},stand=0,laatst=null;
const bewaar=()=>kv('ud',UD).catch(()=>toast('Bewaren lukt niet in deze browser. Maak een reservekopie.'));
const wacht=ms=>new Promise(r=>setTimeout(r,ms));
let tt;const toast=s=>{$('toast').textContent=s;clearTimeout(tt);tt=setTimeout(()=>$('toast').textContent='',3500)};
const iso=d=>d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0');
const vanIso=s=>{const[a,b,c]=s.split('-').map(Number);return new Date(a,b-1,c)};
const dagTekst=s=>vanIso(s).toLocaleDateString('nl-NL',{weekday:'short',day:'numeric',month:'short'});
const meter=(a,b,c,d)=>{const r=Math.PI/180,x=(d-b)*r*Math.cos((a+c)/2*r),y=(c-a)*r;return Math.hypot(x,y)*6371000};
const km=m=>m<950?Math.round(m/10)*10+' m':(m/1000).toFixed(1).replace('.',',')+' km';
const rij=m=>{const k=m/1000*1.3;return Math.max(2,Math.round(3+(k<=6?k/28:6/28+(k-6)/62)*60))};
const web=u=>/^https?:\/\//i.test(u||'')?u:'';
async function haal(u,opt={},ms=40000){const c=new AbortController(),t=setTimeout(()=>c.abort(),ms);try{const r=await fetch(u,{...opt,signal:c.signal});if(!r.ok){const e=new Error('status '+r.status);e.st=r.status;throw e}return await r.json()}finally{clearTimeout(t)}}

/* wat is er mis: voorbeeldscherm, internet of server */
let dicht=false;document.addEventListener('securitypolicyviolation',e=>{if(/connect/.test(e.effectiveDirective||e.violatedDirective))dicht=true});
async function oorzaak(dienst,e){await wacht(50);
 if(dicht)return'<b>Dit scherm blokkeert internet.</b> Je opent de kaart in een voorbeeldscherm, zoals dat van Claude. Open de link in Chrome of Safari.';
 if(navigator.onLine===false)return'<b>Je hebt geen internet.</b> Controleer wifi of mobiele data en probeer opnieuw.';
 if(e?.st===429)return`<b>${dienst} is nu te druk.</b> Je internet werkt. Probeer het over een minuut opnieuw.`;
 if(!e?.st&&location.protocol==='https:')try{await haal2('manifest.webmanifest?'+Date.now())}catch(x){return'<b>Je internet werkt niet goed.</b> Controleer wifi of mobiele data en probeer opnieuw.'}
 return`<b>${dienst} reageert nu niet.</b> Dat ligt niet aan jou. Probeer het over een paar minuten opnieuw.`}
const haal2=async u=>{const c=new AbortController(),t=setTimeout(()=>c.abort(),8000);try{const r=await fetch(u,{cache:'no-store',signal:c.signal});if(!r.ok)throw 0}finally{clearTimeout(t)}};

/* openingstijden */
function feest(d){const j=d.getFullYear(),a=j%19,b=j/100|0,c=j%100,e=(19*a+b-(b>>2)-((b-((b+8)/25|0)+1)/3|0)+15)%30,f=(32+2*(b%4)+2*(c>>2)-e-c%4)%7,g=(a+11*e+22*f)/451|0,m=(e+f-7*g+114)/31|0,dd=(e+f-7*g+114)%31+1;
 const P0=new Date(j,m-1,dd),v=Math.round((new Date(j,d.getMonth(),d.getDate())-P0)/864e5);
 return {'1-1':'Nieuwjaarsdag','27-4':'Koningsdag','25-12':'Eerste kerstdag','26-12':'Tweede kerstdag'}[d.getDate()+'-'+(d.getMonth()+1)]||{0:'Eerste paasdag',1:'Tweede paasdag',39:'Hemelvaartsdag',49:'Eerste pinksterdag',50:'Tweede pinksterdag'}[v]||''}
function dagSet(s){const o=new Set();for(const p of s.split(',')){const[a,b]=p.trim().split('-');let i=OSMD.indexOf(a);if(i<0)continue;const z=b?OSMD.indexOf(b):i;if(z<0)return null;for(let n=0;n<7;n++){o.add(i);if(i===z)break;i=(i+1)%7}}return o}
/* geeft [[van,tot]..] in minuten, [] = dicht, null = onbekend */
function tijden(oh,wd){if(!oh)return null;if(/^24\/7/.test(oh.trim()))return[[0,1440]];let uit=null,gezien=false;
 const delen=oh.replace(/\s*,\s*(?=(Mo|Tu|We|Th|Fr|Sa|Su|PH)[^;]*?\d\d?:\d\d)/g,(m,x,p,s)=>/\d:\d\d\s*$/.test(s.slice(0,p))?';':',').split(';');
 for(let r of delen){r=r.trim();if(!r)continue;if(/\b(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec|week|easter|sunrise|sunset)\b|\[|"/.test(r))return null;
  const m=r.match(/^((?:(?:Mo|Tu|We|Th|Fr|Sa|Su|PH|SH)(?:-(?:Mo|Tu|We|Th|Fr|Sa|Su))?\s*,?\s*)*)(.*)$/),ds=m[1].trim(),rest=m[2].trim();
  if(ds){const s=dagSet(ds);if(!s)return null;gezien=true;if(!s.has(wd))continue}else gezien=true;
  if(/^(off|closed)$/.test(rest)){uit=[];continue}
  const t=[...rest.matchAll(/(\d\d?):(\d\d)\s*-\s*(\d\d?):(\d\d)/g)].map(x=>{const a=+x[1]*60+ +x[2];let b=+x[3]*60+ +x[4];if(b<=a)b+=1440;return[a,b]});
  if(!t.length)return null;uit=t}
 return uit||(gezien?[]:null)}
const uur=m=>String((m/60|0)%24||(m>=1440?24:0)).padStart(2,'0')+':'+String(m%60).padStart(2,'0');
const tt2=t=>t===null?'Onbekend':t.length?t.map(x=>uur(x[0])+'–'+uur(x[1])).join(', '):'Dicht';
const heleShift=t=>!!t&&t.some(x=>x[0]<=540&&x[1]>=990);

/* zoeken */
const naamVan=t=>{const n=t.name||t.brand||t.operator||'';return n};
const isKeten=n=>KETENS.some(k=>n.toLowerCase().includes(k.toLowerCase()));
const verdacht=n=>/afhaalpunt|pick.?up|slijterij|gall ?& ?gall|wereldwinkel|vakantiepark|camping/i.test(n);
function vraag(la,lo,r){const a=`(around:${r},${la},${lo})`;return `[out:json][timeout:60];(nwr["shop"="supermarket"]${a};nwr["shop"="mall"]${a};wr["landuse"="retail"]["name"]${a};)->.s;.s out center tags;nwr["shop"](around.s:150);out center tags;nwr["amenity"="parking"](around.s:200);out center tags;node["highway"="bus_stop"](around.s:350);out center tags;`}
function lees(el){const uniek=new Map();for(const e of el){if(!e.tags)continue;const la=e.lat??e.center?.lat,lo=e.lon??e.center?.lon;if(la==null)continue;uniek.set(e.type[0]+e.id,{id:e.type[0]+e.id,la,lo,t:e.tags})}return[...uniek.values()]}
function maak(x){const t=x.t,w=t.shop!=='supermarket';let n=naamVan(t);
 return{id:x.id,la:x.la,lo:x.lo,w,naam:n||(w?'Winkelcentrum zonder naam':'Supermarkt zonder naam'),anoniem:!n,straat:t['addr:street']?t['addr:street']+' '+(t['addr:housenumber']||''):'',pc:(t['addr:postcode']||'').replace(/\s/g,''),plaats:t['addr:city']||'',oh:t.opening_hours||'',tel:t['contact:phone']||t.phone||'',web:web(t['contact:website']||t.website),land:t['addr:country']||'',check:t['check_date:opening_hours']||t.check_date||'',om:null}}
function ontdubbel(a){const uit=[];a.sort((p,q)=>p.anoniem-q.anoniem||q.w-p.w);for(const p of a){const d=uit.find(q=>q.w===p.w&&(p.w?(p.anoniem||p.naam.toLowerCase()===q.naam.toLowerCase())&&meter(p.la,p.lo,q.la,q.lo)<150:p.naam.toLowerCase()===q.naam.toLowerCase()&&((p.pc&&p.pc===q.pc&&p.straat===q.straat)||meter(p.la,p.lo,q.la,q.lo)<30)));if(!d)uit.push(p)}return uit}
function omgeving(ps,al){const rs=l=>{const m=new Map();for(const x of l){const k=Math.floor(x.la*200)+','+Math.floor(x.lo*150);m.has(k)?m.get(k).push(x):m.set(k,[x])}return m};
 const w=rs(al.filter(x=>x.t.shop&&!/^(vacant|no|mall)$/.test(x.t.shop))),pk=rs(al.filter(x=>x.t.amenity==='parking'&&!/^(private|no)$/.test(x.t.access||''))),b=rs(al.filter(x=>x.t.highway==='bus_stop'));
 const bij=(p,g,m)=>{const a=Math.floor(p.la*200),c=Math.floor(p.lo*150),o=[];for(let i=-1;i<2;i++)for(let j=-1;j<2;j++)for(const x of g.get((a+i)+','+(c+j))||[]){const d=meter(p.la,p.lo,x.la,x.lo);if(d<=m)o.push({x,d})}return o.sort((e,f)=>e.d-f.d)};
 for(const p of ps){const s=bij(p,w,150).filter(o=>o.x.id!==p.id),q=bij(p,pk,200),h=bij(p,b,350);
  const cap=q.reduce((n,o)=>n+(parseInt(o.x.t.capacity)||0),0),bus=[...new Set(h.map(o=>o.x.t.name).filter(Boolean))];
  p.om={winkels:s.length,park:q.length,cap,betaald:q.some(o=>o.x.t.fee==='yes')?'deels of helemaal betaald':q.length&&q.every(o=>o.x.t.fee==='no')?'gratis':'',halte:h[0]?{n:h[0].x.t.name||'Bushalte',d:h[0].d}:null,haltes:bus.length||h.length};
  const k=isKeten(p.naam);p.score=Math.min(100,Math.round(Math.min(60,s.length*1.5)+(p.w?14:0)+(k?12:0)+(q.length?8:0)+Math.min(8,(bus.length||h.length)*3)));
  p.druk=p.score>=55?2:p.score>=30?1:0}}
async function adressen(ps){const w=ps.filter(p=>!p.pc||!p.straat);let i=0;const werk=async()=>{while(i<w.length){const p=w[i++];try{const j=await haal(PDOK+`reverse?lat=${p.la}&lon=${p.lo}&rows=1&type=adres&fl=weergavenaam,postcode,straatnaam,huis_nlt,woonplaatsnaam,afstand`,{},12000),d=j.response.docs[0];
  if(!d||d.afstand>600){p.buiten=true;if(POOL.get(p.id)===p)POOL.delete(p.id)}else{p.straat=p.straat||(d.straatnaam+' '+(d.huis_nlt||''));p.pc=p.pc||d.postcode||'';p.plaats=p.plaats||d.woonplaatsnaam;p.bij=true}straks()}catch(e){}}};
 await Promise.all([1,2,3,4,5].map(werk))}
const buitenland=p=>(p.land&&p.land!=='NL')||/^\d{4}$/.test(p.pc);
async function nominatim(mid,R,door){const dl=R/111,dg=R/(111*Math.cos(mid.la*Math.PI/180)),uit=new Map();let gelukt=0;
 for(const[a,b]of[[0,0],[0,1],[1,0],[1,1]]){if(!door())return[];const x1=mid.lo-dg+b*dg,y1=mid.la-dl+a*dl;
  try{const j=await haal(`https://nominatim.openstreetmap.org/search?q=supermarket&format=jsonv2&addressdetails=1&extratags=1&bounded=1&limit=40&viewbox=${x1},${y1+dl},${x1+dg},${y1}`,{},20000);gelukt++;
   for(const o of j)if(o.type==='supermarket'){const ad=o.address||{};uit.set(o.osm_type[0]+o.osm_id,{id:o.osm_type[0]+o.osm_id,la:+o.lat,lo:+o.lon,t:{...(o.extratags||{}),shop:'supermarket',name:o.name,'addr:street':ad.road,'addr:housenumber':ad.house_number,'addr:postcode':ad.postcode,'addr:city':ad.city||ad.town||ad.village||'','addr:country':(ad.country_code||'').toUpperCase()}})}}catch(e){}
  await wacht(1100)}
 if(!gelukt)throw new Error('geen bron');return[...uit.values()]}
function meld(h,f){const m=$('meld');m.hidden=!h;m.className=f?'fout':'';m.innerHTML=h||'';if(f&&h)m.scrollIntoView({block:'nearest'})}
const sleutel=(c,r)=>[c.la.toFixed(4),c.lo.toFixed(4),r].join('|');
const tijdTekst=t=>new Date(t).toLocaleString('nl-NL',{weekday:'short',day:'numeric',month:'short',hour:'2-digit',minute:'2-digit'});
function voegToe(g){GEB=GEB.filter(x=>x.k!==g.k);GEB.push(g);
 if(!g.beperkt){const n=new Set(g.P.map(p=>p.id));for(const p of POOL.values())if(!n.has(p.id)&&meter(g.la,g.lo,p.la,p.lo)<g.R*1000)POOL.delete(p.id)} /* gesloten winkels verdwijnen */
 for(const p of g.P)if(!p.buiten&&!(g.beperkt&&POOL.get(p.id)?.om))POOL.set(p.id,p)}
function bewaarGebied(g){CACHE[g.k]={P:g.P.filter(p=>!p.buiten),op:g.op,la:g.la,lo:g.lo,R:g.R};const o=Object.keys(CACHE).sort((x,y)=>CACHE[y].op-CACHE[x].op);o.slice(12).forEach(x=>delete CACHE[x]);kv('cache',CACHE).catch(()=>{})}
function onthoud(){laatst={la:mid.la,lo:mid.lo,naam:midNaam,R};kv('laatst',laatst).catch(()=>{});const v=SNEL.find(x=>x.naam===midNaam&&x.R===R);v?(v.n++,v.op=Date.now()):SNEL.push({...laatst,n:1,op:Date.now()});SNEL=SNEL.sort((x,y)=>y.op-x.op).slice(0,20);kv('snel',SNEL).catch(()=>{});snelTeken()}
const KANT={naam:'Willemstraat 24, 4811AL Breda',kort:'Kantoor Breda',la:51.59392434,lo:4.77980973,R:5};
let snelL=[];function snelTeken(){const nu=Date.now(),w=x=>x.n/(1+(nu-x.op)/6048e5);snelL=[KANT,...SNEL.filter(x=>!(x.naam===KANT.naam&&x.R===KANT.R)).sort((x,y)=>w(y)-w(x)).slice(0,5)];
 $('snel').innerHTML=snelL.map((x,i)=>`<button type="button" data-n="${i}"${mid&&x.naam===midNaam&&x.R===R?' class="op"':''}>${esc(x.kort||x.naam.replace(/, gemeente .*| ?\d{4} ?[A-Z]{2}(?= )/g,'').replace(/,? Gemeente.*/,''))} · ${x.R} km</button>`).join('')+(SNEL.length?'<button type="button" data-a="wissnel">Lijst wissen</button>':'')}
function naar(x,vers){mid={la:x.la,lo:x.lo};midNaam=x.naam;$('q').value=x.naam;$('straal').value=x.R;zoek(vers)}
/* één gebied ophalen; geeft null als door() intussen nee zegt */
let laatsteVraag=0;
async function haalGebied(c,r,door,zeg){const q=vraag(c.la.toFixed(5),c.lo.toFixed(5),r*1000);let al=null,fout=null,beperkt=false;laatsteVraag=Date.now();
 for(let i=0;i<SERVERS.length&&!al;i++)for(let k=0;k<(i?1:2)&&!al;k++){if(!door())return null;
  zeg(k?'De server vraagt even geduld. Nieuwe poging over 10 seconden…':`Winkels ophalen${i?' via reserveserver '+i:''}…`);
  if(k)await wacht(10000);if(!door())return null;
  try{const j=await haal(SERVERS[i]+'?data='+encodeURIComponent(q),{},i?25000:60000);if(j.remark&&/error|timed out/i.test(j.remark)||!Array.isArray(j.elements))throw new Error('onvolledig');al=lees(j.elements)}catch(e){fout=fout||e;if(dicht||navigator.onLine===false)i=SERVERS.length;if(e.st!==429)break}}
 if(!door())return null;
 if(!al&&!CACHE[sleutel(c,r)]&&!dicht&&navigator.onLine!==false){zeg('Kaartservers bezet. Supermarkten zoeken via de reservebron…');try{al=await nominatim(c,r,door);beperkt=true}catch(e){}if(!door())return null}
 if(!al)throw fout||new Error('geen bron');
 const pl=ontdubbel(al.filter(x=>x.t.shop==='supermarket'||x.t.shop==='mall'||(x.t.landuse==='retail'&&x.t.name)).map(maak).filter(p=>!buitenland(p)&&meter(c.la,c.lo,p.la,p.lo)<=r*1000+250&&!verdacht(p.naam)));
 for(const p of pl){const v=POOL.get(p.id);if(v?.bij&&(!p.pc||!p.straat)){p.straat=p.straat||v.straat;p.pc=p.pc||v.pc;p.plaats=p.plaats||v.plaats;p.bij=true}}
 if(!beperkt)omgeving(pl,al);
 const g={k:sleutel(c,r),la:c.la,lo:c.lo,R:r,P:pl,op:Date.now(),beperkt};voegToe(g);teken();if(!beperkt)bewaarGebied(g);
 adressen(pl).then(()=>{if(!beperkt)bewaarGebied(g);teken()});return g}
const KNOP='<br><button class="knop" data-a="opnieuw">Opnieuw proberen</button>';
const BEPERKT='<b>Beperkt resultaat.</b> Alleen supermarkten, mogelijk niet allemaal. Winkelcentra, drukte, parkeren en haltes ontbreken nu.<br><button class="knop" data-a="opnieuw">Volledig ophalen</button>';
/* vers=false: een resultaat van minder dan een uur oud niet opnieuw ophalen */
async function zoek(vers=true){const mijn=++run,door=()=>mijn===run;R=+$('straal').value;sluit();tab='plek';clearTimeout(bijT);bijBezig=false;$('hier').hidden=true;onthoud();
 const k=sleutel(mid,R),oud=CACHE[k];if(oud)voegToe({k,la:mid.la,lo:mid.lo,R,P:oud.P,op:oud.op});stand=oud?.op||0;meld('');cirkel();teken();
 if(oud&&!vers&&Date.now()-oud.op<36e5)return;
 bezig=true;teken();
 try{const g=await haalGebied({...mid},R,door,t=>meld(oud?`Je ziet het resultaat van ${tijdTekst(oud.op)}. Nieuwe gegevens worden opgehaald…`:t));if(!g)return;stand=g.op;meld(g.beperkt?BEPERKT:'',g.beperkt)}
 catch(e){const o=await oorzaak('De winkelserver',e);if(!door())return;meld((oud?`<b>Dit is het resultaat van ${tijdTekst(oud.op)}.</b> Vernieuwen lukte niet.<br>`:'')+o+KNOP,1)}
 bezig=false;teken()}

/* buiten het opgehaalde gebied gekeken: dat stuk erbij halen */
let bezig=false,bijT,bijBezig=false,bijStop=0,zelf=false;
const beeldR=()=>{const b=kaart.getBounds(),c=kaart.getCenter();return meter(c.lat,c.lng,b.getNorth(),b.getEast())/1000};
function gedekt(){const b=kaart.getBounds(),c=kaart.getCenter(),nu=Date.now(),f=.75,h=(b.getNorth()-c.lat)*f,w=(b.getEast()-c.lng)*f;
 return[[0,0],[h,0],[-h,0],[0,w],[0,-w]].every(([y,x])=>GEB.some(g=>!g.beperkt&&nu-g.op<864e5&&meter(g.la,g.lo,c.lat+y,c.lng+x)<=g.R*1000))}
/* grenzen 30 en 33 km: 75% van het halve beeld past dan altijd in de 25 km die we ophalen, dus nooit een lus */
function kijkBij(){clearTimeout(bijT);if(!mid||!zelf||bezig||bijBezig)return;const nodig=!gedekt(),r=beeldR(),auto=r<=30&&Date.now()>bijStop;$('hier').hidden=!nodig||auto;$('hier').textContent=r>33?'Zoom in om hier te zoeken':'Zoek in dit gebied';$('hier').disabled=r>33;
 if(nodig&&auto)bijT=setTimeout(()=>haalBij(),Math.max(900,laatsteVraag+12000-Date.now()))}
async function haalBij(vers){if(bijBezig||bezig||(vers!==true&&gedekt()))return;const mijn=run,door=()=>mijn===run,m=kaart.getCenter(),r=Math.min(25,Math.max(3,Math.ceil(beeldR()*1.1)));bijBezig=true;const h=$('hier');h.hidden=false;h.disabled=true;h.textContent='Gebied ophalen…';
 try{const g=await haalGebied({la:m.lat,lo:m.lng},r,door,()=>{});if(!g)return;stand=g.op;if(g.beperkt)bijStop=Date.now()+12e4}catch(e){if(!door())return;bijStop=Date.now()+12e4;toast('Dit gebied ophalen lukt nu niet. Probeer het zo opnieuw.')}
 bijBezig=false;h.hidden=true;kijkBij()}

/* kaart */
const kaart=L.map('kaart',{renderer:L.canvas({padding:.6,tolerance:8}),zoomControl:false,zoomSnap:.5,wheelDebounceTime:25,wheelPxPerZoomLevel:90}).setView([51.5887,4.776],12);L.control.zoom({position:'topright'}).addTo(kaart);
L.tileLayer('https://service.pdok.nl/brt/achtergrondkaart/wmts/v2_0/standaard/EPSG:3857/{z}/{x}/{y}.png',{minZoom:7,maxZoom:19,keepBuffer:4,updateWhenIdle:false,updateWhenZooming:false,attribution:'Kaart © Kadaster/PDOK · Winkels © <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>-bijdragers'}).addTo(kaart);
const laag=L.layerGroup().addTo(kaart),ringL=L.layerGroup().addTo(kaart);
function cirkel(){ringL.clearLayers();zelf=false;const c=L.circle([mid.la,mid.lo],{radius:R*1000,color:'#961B1D',weight:2,fill:false,interactive:false}).addTo(ringL);L.circleMarker([mid.la,mid.lo],{radius:5,color:'#fff',weight:2,fillColor:'#961B1D',fillOpacity:1,interactive:false}).addTo(ringL);kaart.fitBounds(c.getBounds(),{padding:[8,8],animate:false})}
for(const e of['pointerdown','wheel','keydown'])$('kaart').addEventListener(e,()=>{zelf=true},{passive:true,capture:true});
let lt=0,lp=0;const volgLijst=()=>{if(lp||tab!=='plek')return;lp=setTimeout(()=>{lp=0;requestAnimationFrame(()=>{lt=Date.now();lijst()})},Math.max(0,90-(Date.now()-lt)))};
kaart.on('move',volgLijst);
kaart.on('moveend',()=>{if(zelf){max=40;boven()}volgLijst();kijkBij()});
$('hier').onclick=()=>{bijStop=0;haalBij()};
/* terug naar de eerste regel, want de lijst is nu een andere */
function boven(){if(tab!=='plek')return;$('inh').scrollTop=0;const v=$('kaartvak'),y=$('lijst').offsetTop-v.offsetHeight;if(getComputedStyle(v).position==='sticky'&&scrollY>y)scrollTo(0,y)}
const st=p=>UD.plek[p.id]?.status||'nieuw';
const adres=p=>[p.straat.trim(),[p.pc,p.plaats].filter(Boolean).join(' ')].filter(Boolean).join(', ')||'Adres onbekend';
function filter(){const d=$('dag').value,wd=vanIso(d).getDay(),n=$('fN').value.trim().toLowerCase();
 return[...POOL.values()].filter(p=>(!$('fS').value||($('fS').value==='w')===p.w)&&(!$('fD').value||(p.druk??-1)>=+$('fD').value)&&(!$('fT').value||st(p)===$('fT').value)&&(!n||(p.naam+' '+p.plaats+' '+p.straat).toLowerCase().includes(n))&&(!$('fO').checked||heleShift(tijden(p.oh,wd)))&&(!$('fZ').checked||(tijden(p.oh,0)||[]).length)&&(!$('fM').checked||st(p)!=='niet'||$('fT').value==='niet'))}
const DR=['Rustig','Gemiddeld','Druk'];
const rijH=(p,r)=>`<button class="plek${open===p.id?' op':''}" data-p="${esc(p.id)}"><b>${esc(p.naam)}</b>${r}<small>${esc(adres(p))}</small></button>`;
const stippen=new Map();let gef=[],max=40;
function stip(){const nu=new Set();for(const p of gef){nu.add(p.id);const o=open===p.id,s=[p.la,p.lo,p.naam,p.druk,st(p),o].join();let m=stippen.get(p.id);if(m&&m.s===s)continue;
  const stijl={radius:o?13:p.druk===2?10:p.druk===1?8:6,color:o?'#961B1D':'#fff',weight:o?4:2,fillColor:STAT[st(p)][1],fillOpacity:.95};
  if(!m){m=L.circleMarker([p.la,p.lo],stijl).on('click',()=>toon(p.id)).bindTooltip(()=>esc(POOL.get(p.id)?.naam||''));m.addTo(laag);stippen.set(p.id,m)}else{m.setLatLng([p.la,p.lo]);m.setStyle(stijl);m.setRadius(stijl.radius)}
  if(o)m.bringToFront();m.s=s}
 for(const[id,m]of stippen)if(!nu.has(id)){laag.removeLayer(m);stippen.delete(id)}}
const regels=new Map();
function regel(p,d,wd,fe,o,afst){const t=p.naam+'|'+adres(p)+'|'+p.druk+'|'+p.oh+'|'+st(p)+'|'+d;let r=regels.get(p.id);
 if(!r||r.t!==t){const e=document.createElement('button');e.className='plek';e.dataset.p=p.id;e.innerHTML=`<b>${esc(p.naam)}</b><span class="r r1">${p.om?DR[p.druk]:'–'}</span><small>${esc(adres(p))}</small><span class="r"></span><small${fe?' class="oranje"':''}>${dagTekst(d)}: ${tt2(tijden(p.oh,wd))}${fe?' (feestdag, check)':''}</small><span class="r st"><i style="background:${STAT[st(p)][1]}"></i>${STAT[st(p)][0]}</span>`;r={t,e,a:e.children[3]};regels.set(p.id,r)}
 const k=km(afst);if(r.k!==k)r.a.textContent=r.k=k;r.e.classList.toggle('op',o);return r.e}
const meerE=document.createElement('div');meerE.className='leeg';meerE.textContent='Meer plekken laden…';
new IntersectionObserver(e=>{if(e[0].isIntersecting){max+=40;lijst()}},{rootMargin:'600px'}).observe(meerE);
const voet=document.createElement('div');
/* alleen wat nu op de kaart in beeld is, op afstand vanaf het midden van de kaart */
function lijst(){const b=kaart.getBounds(),c=kaart.getCenter(),so=$('sort').value,z=[];for(const p of gef)if(b.contains([p.la,p.lo]))z.push([p,meter(c.lat,c.lng,p.la,p.lo)]);
 z.sort((x,y)=>(so==='druk'?(y[0].score??-1)-(x[0].score??-1):so==='naam'?x[0].naam.localeCompare(y[0].naam,'nl'):0)||x[1]-y[1]);inBeeld=z;
 const tb=document.querySelector('[data-t=plek]'),tx='Plekken'+(z.length?` (${z.length})`:'');if(tb.textContent!==tx)tb.textContent=tx;
 const d=$('dag').value,dt=vanIso(d),wd=dt.getDay(),fe=feest(dt),el=z.slice(0,max).map(([p,a])=>regel(p,d,wd,fe,open===p.id,a));
 if(z.length>max)el.push(meerE);
 const vh=z.length?`<div class="leeg">${z.length} van ${POOL.size} plekken in beeld. Afstand vanaf het midden van de kaart.${stand?' Laatst opgehaald '+tijdTekst(stand)+'.':''}</div><div class="acties"><button class="knop stil" data-a="ververs">Vernieuwen</button><button class="knop stil" data-a="csv">Lijst als CSV</button></div>`
  :bezig||bijBezig?'<div class="leeg"><b>Winkels ophalen…</b></div>':`<div class="leeg"><b>Geen plekken in beeld</b>${POOL.size&&!gef.length?'Zet een filter uit.':'Zoom uit of verschuif de kaart.'}</div>`;
 if(voet.h!==vh)voet.innerHTML=voet.h=vh;el.push(voet);
 const nu=$('inh').children;let gelijk=nu.length===el.length;for(let i=0;gelijk&&i<el.length;i++)gelijk=nu[i]===el[i];if(!gelijk)$('inh').replaceChildren(...el);
 if(regels.size>1500)regels.clear()}
let inBeeld=[],sr=0;const straks=()=>{if(!sr)sr=setTimeout(()=>{sr=0;teken()},400)};
function teken(){const d=$('dag').value,wd=vanIso(d).getDay();gef=mid?filter():[];stip();
 document.querySelectorAll('.tabs button').forEach(b=>{b.setAttribute('aria-selected',b.dataset.t===tab);if(b.dataset.t==='plek')return;const n=b.dataset.t==='dag'?(UD.dag[d]||[]).length:volg().length;b.textContent={dag:'Dagplan',volg:'Opvolgen'}[b.dataset.t]+(n?` (${n})`:'')});
 $('meer').hidden=tab!=='plek';let h='';
 if(tab==='plek'){if(mid){lijst();return}h='<div class="leeg"><b>Waar wil je zoeken?</b>Typ een plaats, postcode of adres en kies een straal. De lijst volgt daarna wat je op de kaart ziet.<div class="acties" style="padding:14px 0"><button class="knop" data-a="kantoor">Start bij kantoor Breda</button></div></div>'}
 if(tab==='dag'){const l=UD.dag[d]||[],fe=feest(vanIso(d));h=(fe?`<div class="leeg oranje">${fe}: openingstijden kunnen afwijken.</div>`:'')+l.map(id=>{const p=vind(id);return p?rijH(p,`<span class="r r1">${tt2(tijden(p.oh,wd))}</span>`):''}).join('');
  h+=l.length?'<div class="acties"><button class="knop vol" data-a="kopie">Kopieer voor WhatsApp</button></div>':`<div class="leeg"><b>Nog geen plekken op ${dagTekst(d)}</b>Open een plek en tik op "Zet op dagplan".</div>`}
 if(tab==='volg'){const nu=iso(new Date());h=volg().map(id=>{const p=vind(id),u=UD.plek[id];return rijH(p,`<span class="r r1 ${u.op&&u.op<nu?'rood':''}">${u.op?dagTekst(u.op):'Geen datum'}</span>`).replace('</button>',(u.notitie?`<small>${esc(u.notitie)}</small>`:'')+'</button>')}).join('')||'<div class="leeg"><b>Niets op te volgen</b>Zet een plek op Opvolgen of kies een opvolgdatum.</div>';
  h+='<div class="leeg">Status, contact en notities staan alleen in deze browser.</div><div class="acties"><button class="knop stil" data-a="back">Reservekopie maken</button><button class="knop stil" data-a="terug">Reservekopie openen</button></div>'}
 $('inh').innerHTML=h}
const vind=id=>POOL.get(id)||UD.plek[id]?.snap;
const volg=()=>Object.keys(UD.plek).filter(i=>{const u=UD.plek[i];return u.snap&&u.status!=='niet'&&(u.status==='opvolgen'||u.op)}).sort((a,b)=>(UD.plek[a].op||'9').localeCompare(UD.plek[b].op||'9'));
function snap(p){const u=UD.plek[p.id]||(UD.plek[p.id]={});u.snap=JSON.parse(JSON.stringify(p));return u}
function sluit(){open=null;$('paneel').hidden=true}
function toon(id){const p=vind(id);if(!p)return;open=id;const u=UD.plek[id]||{},d=$('dag').value,wd=vanIso(d).getDay(),t=tijden(p.oh,wd),o=p.om,fe=feest(vanIso(d)),op=(UD.dag[d]||[]).includes(id),v0=mid||KANT,af=meter(v0.la,v0.lo,p.la,p.lo);
 const red=o?[`${o.winkels} andere ${o.winkels===1?'winkel':'winkels'} binnen 150 m`,p.w&&'winkelcentrum of winkelgebied',isKeten(p.naam)&&'bekende keten',o.park&&'parkeren dichtbij',o.haltes&&'bushalte dichtbij'].filter(Boolean).join(', '):'';
 const g=encodeURIComponent(p.la+','+p.lo);
 $('paneel').innerHTML=`<div class="kop"><div><h2>${esc(p.naam)}</h2>${esc(adres(p))}${p.bij?' <span class="mut">(dichtstbijzijnde adres)</span>':''}<br><span class="mut">${p.w?'Winkelcentrum of winkelgebied':'Supermarkt'}</span></div><button class="x" data-a="dicht" aria-label="Sluiten">×</button></div>
 <div class="mid"><h3>Geschatte drukte</h3>${o?`<b>${DR[p.druk]}</b><div class="balk"><i style="width:${p.score}%"></i></div><span class="mut">Schatting op basis van: ${red}. Geen gemeten bezoekers.</span>`:'<span class="mut">Nu niet op te halen. Zoek later opnieuw.</span>'}
 <h3>Openingstijden</h3>${fe?`<p class="oranje" style="margin:0 0 6px">${dagTekst(d)} is ${fe}: controleer de tijden.</p>`:''}${p.oh?`${t&&t.length?`<p style="margin:0 0 6px" class="${heleShift(t)?'groen':'oranje'}">${heleShift(t)?'Open tijdens de hele dagshift':'Niet de hele dagshift (09:00–16:30) open'} op ${dagTekst(d)}</p>`:''}${tijden(p.oh,1)===null?`<span>${esc(p.oh)}</span>`:`<div class="week">${[1,2,3,4,5,6,0].map(i=>`<span class="${i===wd?'nu':''}">${DAGEN[i]}</span><span class="${i===wd?'nu':''}">${tt2(tijden(p.oh,i))}</span>`).join('')}</div>`}`:'<span class="mut">Niet bekend in de bron. Kijk op de site of bij Google Maps.</span>'}
 <h3>Bereikbaarheid</h3><dl><dt>Afstand</dt><dd>${km(af)} hemelsbreed vanaf ${esc(midNaam||'kantoor Breda')}</dd><dt>Auto</dt><dd>± ${rij(af)} min (schatting)</dd><dt>Parkeren</dt><dd>${o?o.park?`${o.park} ${o.park===1?'plek':'plekken'} binnen 200 m${o.cap?`, minstens ${o.cap} vakken`:''}${o.betaald?', '+o.betaald:''}`:'Niets bekend binnen 200 m':'Onbekend'}</dd><dt>Bushalte</dt><dd>${o?o.halte?`${esc(o.halte.n)}, ${km(o.halte.d)}`:'Niet binnen 350 m':'Onbekend'}</dd><dt>OV-reis</dt><dd><a href="https://www.google.com/maps/dir/?api=1&destination=${g}&travelmode=transit" target="_blank" rel="noopener">Bekijk in Google Maps</a></dd>${p.tel?`<dt>Telefoon</dt><dd><a href="tel:${esc(p.tel.replace(/[^+\d]/g,''))}">${esc(p.tel)}</a></dd>`:''}${p.web?`<dt>Website</dt><dd><a href="${esc(p.web)}" target="_blank" rel="noopener">Openen</a></dd>`:''}</dl>
 <h3>Toestemming en notities</h3><div class="vorm"><label>Status<select data-v="status">${Object.entries(STAT).map(([k,v])=>`<option value="${k}"${(u.status||'nieuw')===k?' selected':''}>${v[0]}`).join('')}</select></label><label>Grond<select data-v="grond">${Object.entries(GROND).map(([k,v])=>`<option value="${k}"${(u.grond||'')===k?' selected':''}>${v}`).join('')}</select></label>
 <label>Contactpersoon<input data-v="contact" value="${esc(u.contact)}"></label><label>Telefoon contact<input data-v="ctel" type="tel" value="${esc(u.ctel)}"></label><label class="heel">Opvolgen op<input type="date" data-v="op" value="${esc(u.op)}"></label><label class="heel">Notitie<textarea data-v="notitie" placeholder="Bijv. eerst melden bij de bedrijfsleider">${esc(u.notitie)}</textarea></label></div><p class="mut" style="font-size:14px">Wordt meteen bewaard, alleen in deze browser.</p></div>
 <div class="onder"><a class="knop" href="https://www.google.com/maps/dir/?api=1&destination=${g}&travelmode=driving" target="_blank" rel="noopener">Route</a><button class="knop vol" data-a="plan">${op?'Haal van dagplan':'Zet op dagplan'}<br><small>${dagTekst(d)}</small></button></div>`;
 $('paneel').hidden=false;teken()}
$('paneel').addEventListener('input',e=>{const v=e.target.dataset.v;if(!v||!open)return;const u=snap(vind(open));u[v]=e.target.value;bewaar();teken()});

/* acties */
const tel=(n,b,t)=>{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([b],{type:t}));a.download=n;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(a.href),5000)};
const kopie=async s=>{try{await navigator.clipboard.writeText(s)}catch(e){const x=document.createElement('textarea');x.value=s;document.body.append(x);x.select();document.execCommand('copy');x.remove()}toast('Gekopieerd')};
const A={opnieuw:()=>zoek(),ververs(){if(beeldR()>33){toast('Zoom eerst wat verder in');return}haalBij(true)},dicht(){sluit();teken()},
 kantoor(){naar(KANT,false)},wissnel(){SNEL=[];kv('snel',SNEL).catch(()=>{});snelTeken();toast('Snelknoppen gewist')},
 plan(){const d=$('dag').value,l=UD.dag[d]||(UD.dag[d]=[]),i=l.indexOf(open);if(i<0){snap(vind(open));l.push(open)}else l.splice(i,1);bewaar();toast(i<0?'Op het dagplan gezet':'Van het dagplan gehaald');toon(open)},
 kopie(){const d=$('dag').value,wd=vanIso(d).getDay();kopie('Locaties '+dagTekst(d)+'\n\n'+UD.dag[d].map(i=>{const p=vind(i),u=UD.plek[i]||{};return p?`${p.naam}\n${adres(p)}\nOpen: ${tt2(tijden(p.oh,wd))}${u.notitie?'\nLet op: '+u.notitie:''}`:''}).filter(Boolean).join('\n\n'))},
 csv(){const c=v=>{v=String(v??'');if(/^[=+\-@\t]/.test(v)&&!/^\+?[\d\s()-]+$/.test(v))v="'"+v;return'"'+v.replace(/"/g,'""')+'"'},k=['OSM-id','Naam','Soort','Adres','Postcode','Plaats','Afstand (km)','Auto (min, schatting)','Drukte (schatting)','Winkels binnen 150 m','Parkeren','Bushalte','Openingstijden','Telefoon','Status','Grond','Contactpersoon','Telefoon contact','Opvolgen op','Notitie'];
  tel('locaties.csv','\ufeff'+[k,...inBeeld.map(([p])=>{const u=UD.plek[p.id]||{},o=p.om,af=meter(mid.la,mid.lo,p.la,p.lo);return[p.id,p.naam,p.w?'Winkelcentrum':'Supermarkt',p.straat,p.pc,p.plaats,(af/1000).toFixed(1).replace('.',','),rij(af),o?DR[p.druk]:'',o?.winkels,o?.park,o?.halte?.n,p.oh,p.tel,STAT[st(p)][0],GROND[u.grond||''],u.contact,u.ctel,u.op,u.notitie]})].map(r=>r.map(c).join(';')).join('\r\n'),'text/csv')},
 back(){tel('locatiekaart-reservekopie.json',JSON.stringify(UD),'application/json')},terug(){$('bestand').click()}};
document.addEventListener('click',e=>{const b=e.target.closest('[data-a],[data-p],[data-t],[data-n]');if(!e.target.closest('.veld'))$('sug').innerHTML='';if(!b)return;if(b.dataset.n!==undefined)naar(snelL[b.dataset.n],false);else if(b.dataset.a)A[b.dataset.a]();else if(b.dataset.t){tab=b.dataset.t;teken();boven()}else{toon(b.dataset.p);const p=vind(b.dataset.p);if(!kaart.getBounds().contains([p.la,p.lo]))kaart.setView([p.la,p.lo],15,{animate:false})}});
$('bestand').onchange=async e=>{try{const j=JSON.parse(await e.target.files[0].text());if(!j.plek||!j.dag)throw 0;for(const k in j.plek)if(!/^[nwr]\d+$/.test(k))delete j.plek[k];UD={plek:{...UD.plek,...j.plek},dag:{...UD.dag,...j.dag}};bewaar();teken();toast('Reservekopie geopend')}catch(x){toast('Dit is geen geldige reservekopie')}e.target.value=''};
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&open)A.dicht()});
['fS','fD','fT','fN','fO','fZ','fM','sort'].forEach(i=>$(i).addEventListener('input',()=>{max=40;teken()}));
$('dag').addEventListener('change',()=>{if(!$('dag').value)$('dag').value=iso(new Date());open?toon(open):teken()});
$('straal').onchange=()=>{if(mid)zoek()};

/* adres zoeken */
let sg=[],st1,vr=0;const punt=d=>{const m=/POINT\(([\d.]+) ([\d.]+)\)/.exec(d.centroide_ll);return{la:+m[2],lo:+m[1]}};
async function adr(q,n){const s=q.replace(/[+\-&|!(){}\[\]^"~*?:\\\/]/g,' ').trim();if(!s)return[];const j=await haal(PDOK+'free?rows='+n+'&fl=weergavenaam,centroide_ll,type&fq='+encodeURIComponent('type:(woonplaats OR adres OR postcode OR weg OR wijk OR buurt)')+'&q='+encodeURIComponent(s),{},12000);return j.response.docs.filter(d=>d.centroide_ll)}
function ga(d){mid=punt(d);midNaam=d.weergavenaam;$('q').value=midNaam;$('sug').innerHTML='';clearTimeout(st1);vr++;$('q').blur();zoek()}
async function kies(){clearTimeout(st1);vr++;const q=$('q').value.trim();if(!q){$('q').focus();return}const be=[KANT,...SNEL].find(x=>x.naam.toLowerCase()===q.toLowerCase());if(be){naar({...be,R:+$('straal').value},true);return}try{const l=await adr(q,1);l[0]?ga(l[0]):meld('<b>Adres niet gevonden.</b> Probeer een plaats of postcode in Nederland.',1)}catch(e){meld(await oorzaak('De adresdienst van het Kadaster',e),1)}}
$('zoek').onsubmit=e=>{e.preventDefault();kies()};
$('q').addEventListener('input',()=>{clearTimeout(st1);const n=++vr;if($('q').value.trim().length<3){$('sug').innerHTML='';return}st1=setTimeout(async()=>{try{const l=await adr($('q').value,6);if(n!==vr)return;sg=l;$('sug').innerHTML=l.map((d,i)=>`<button type="button" data-s="${i}">${esc(d.weergavenaam)}</button>`).join('')}catch(e){}},300)});
$('sug').onclick=e=>{const b=e.target.closest('[data-s]');if(b)ga(sg[b.dataset.s])};

$('fT').innerHTML='<option value="">Alles'+Object.entries(STAT).map(([k,v])=>`<option value="${k}">${v[0]}`).join('');
$('legenda').innerHTML=Object.values(STAT).map(v=>`<span><i style="background:${v[1]}"></i>${v[0]}</span>`).join('')+'<span class="mut">Grotere stip = drukker</span>';
{const n=new Date();if(n.getHours()*60+n.getMinutes()>990)n.setDate(n.getDate()+1);$('dag').value=iso(n)}
if(matchMedia('(min-width:801px)').matches)$('meer').open=false;
snelTeken();teken();
(async()=>{try{const[u,n,c,l]=await Promise.all(['ud','snel','cache','laatst'].map(k=>kv(k)));if(u&&u.plek&&u.dag)UD=u;SNEL=(n||[]).filter(x=>x.naam!=='gekozen punt op de kaart');CACHE=c||{};
 for(const k in CACHE){const g=CACHE[k];if(g.la===undefined)[g.la,g.lo,g.R]=k.split('|').map(Number)}
 for(const[k,g]of Object.entries(CACHE).sort((x,y)=>x[1].op-y[1].op))if(Date.now()-g.op<864e5)voegToe({k,...g});navigator.storage?.persist?.().catch(()=>{});if(l&&!mid)naar(l.naam==='gekozen punt op de kaart'?KANT:l,false);else{snelTeken();teken()}}catch(e){toast('Deze browser bewaart niets. Notities gaan verloren bij sluiten.')}})();
}
