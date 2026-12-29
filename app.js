// WASSIT PLATFORM: the screens and calculations.
// ST and FR = the six steps of a container (English on screen, French in client messages)
// DOCS = the document checklist.  F = the fields of each form.  V = one function per screen.
{
const $=i=>document.getElementById(i),esc=v=>String(v??'').replace(/[&<>"']/g,c=>'&#'+c.charCodeAt(0)+';');
const ST=['Preparing','Loaded','On the way','Arrived','Customs','Delivered'],FR=['En préparation','Chargé','En route','Arrivé à Nouakchott','En cours de dédouanement','Livré'];
const DOCS=['Supplier invoices','Packing list','Bill of lading or transport document','Insurance','Import declaration','Customs release'],WHO=window.CONFIG.team;
const S={containers:[],orders:[],tasks:[]},ok={},T={home:'Today',orders:'Clients',quote:'Quote',tasks:'Tasks'};
let db=null,dl=null,tab='home',cur=null,ed=null,armed=false,busy=false;
const F={
containers:{t:'container',f:[['name','Name','text',1],['kind','Type',['Full container','Groupage']],['route','Route',['Sea','Train and truck']],['stage','Where is it',ST],['size','Size',['Not known','20 ft','40 ft','40 ft high cube']],['cap','Space available (m³)','number'],['number','Container number','text'],['depart','Departure from China','date'],['eta','Expected arrival','date'],['freight','Freight cost (MRU)','number'],['customs','Customs cost (MRU)','number'],['other','Other costs (MRU)','number'],['note','Notes','area']]},
orders:{t:'client order',f:[['client','Client','text',1],['phone','WhatsApp with country code','tel'],['container','Container','cont'],['service','Service',['Purchase and transport','Transport only']],['goods','Goods','text',1],['m3','Volume (m³)','number'],['kg','Weight (kg)','number'],['value','Price of goods for the client (MRU)','number'],['fee','Service fee (%)','number'],['transport','Transport price for the client (MRU)','number'],['received','Already received (MRU)','number'],['cost','Cost of goods (MRU)','number'],['note','Notes','area']]},
tasks:{t:'task',f:[['text','What to do','text',1],['who','Who',WHO],['due','Before','date']]}};
const n=v=>v===''||v==null||!isFinite(v)?null:+v,fmt=v=>v==null?'—':Math.round(v).toLocaleString('en-US').replace(/,/g,' '),q=v=>(+v).toLocaleString('en-US',{maximumFractionDigits:2}).replace(/,/g,' ');
const day=()=>{const d=new Date();return d.getFullYear()+'-'+String(d.getMonth()+1).padStart(2,'0')+'-'+String(d.getDate()).padStart(2,'0')},dm=s=>s?s.split('-').reverse().join('/'):'';
const buys=o=>o.service!=='Transport only',fee=o=>buys(o)&&n(o.value)!=null?o.value*(n(o.fee)??5)/100:null;
const total=o=>n(o.transport)==null||(buys(o)&&n(o.value)==null)?null:(buys(o)?+o.value+fee(o):0)+ +o.transport;
const due=o=>total(o)==null?null:Math.max(0,total(o)-(n(o.received)||0));
const sum=a=>({v:a.filter(x=>x!=null).reduce((x,y)=>x+y,0),miss:a.filter(x=>x==null).length});
const inn=c=>S.orders.filter(o=>o.container===c.id),ix=c=>Math.max(0,ST.indexOf(c.stage)),box=o=>S.containers.find(c=>c.id===o.container);
const btn=(a,t,c='')=>`<button class="${c}" data-a="${esc(a)}">${esc(t)}</button>`,say=t=>{$('say').textContent=t;$('say').hidden=!t};
function ship(c){const i=ix(c),o=inn(c),v=sum(o.map(x=>n(x.m3))),cap=n(c.cap),nm=[...new Set(o.map(x=>x.client))];
return `<article class="ship"><div class="hd"><h3>${esc(c.name)}</h3><span class="n">${c.eta?'Arrives '+esc(dm(c.eta)):c.depart?'Leaves '+esc(dm(c.depart)):'No dates yet'}</span></div>
<div class="track" role="img" aria-label="${esc(c.name)}: ${esc(c.stage)}, step ${i+1} of 6">${ST.map((s,k)=>`<i class="${k<=i?'on':''}" style="left:calc(${k*20}% - ${k*2.6}px)"></i>`).join('')}<div class="cont" style="left:calc(${i*20}% - min(32%,190px)*${i/5})"><span>${esc(ST[i])}</span></div></div>
<p class="n">${esc(c.kind||'')} · ${esc(nm.join(', ')||'No client yet')}${v.v?` · ${q(v.v)}${cap?' of '+q(cap):''} m³`:''}</p>
<div class="acts">${cur===c.id?'':btn('open:'+c.id,'Open','go')}${i<5?btn('move:'+c.id+':'+(i+1),'Move to '+ST[i+1].toLowerCase()):''}${i>0?btn('move:'+c.id+':'+(i-1),'Go back a step'):''}</div></article>`}
function next(){const o=[],t=day(),p=(r,a,b,c)=>o.push([r,a,b,c]);
S.tasks.filter(x=>!x.done).forEach(x=>{if(x.due)p(x.due<t?0:x.due===t?1:3,x.text,x.who+', '+(x.due<t?'late since ':'before ')+dm(x.due),'edit:tasks:'+x.id)});
S.containers.forEach(c=>{const i=ix(c);if(i<5&&i<3&&c.eta&&c.eta<t)p(0,'Arrival date has passed',c.name,'edit:containers:'+c.id);if(i<2&&!c.depart)p(2,'Add the departure date',c.name,'edit:containers:'+c.id);if(!inn(c).length)p(2,'Add the clients',c.name,'open:'+c.id)});
S.orders.forEach(x=>{const c=box(x),w=x.client+', '+x.goods;if(c&&ix(c)>=3&&due(x)>0)p(0,'Collect '+fmt(due(x))+' MRU',w,'edit:orders:'+x.id);if(total(x)==null)p(2,'Complete the price',w,'edit:orders:'+x.id);if(!x.container)p(2,'Choose a container',w,'edit:orders:'+x.id)});
return o.sort((a,b)=>a[0]-b[0])}
const orow=o=>{const c=box(o);return `<div class="row"><div><h3>${esc(o.client)}</h3><span class="m">${esc(o.goods)}${n(o.m3)!=null?', '+q(o.m3)+' m³':''}</span></div><div class="n">${total(o)==null?'Price not complete':`Total ${fmt(total(o))} MRU<br><span class="${due(o)>0?'hot':'m'}">${due(o)>0?'Still owes '+fmt(due(o))+' MRU':'Fully paid'}</span>`}<br><span class="m">${c?esc(c.name)+', '+esc(c.stage.toLowerCase()):'No container yet'}</span></div><div class="acts">${btn('msg:'+o.id,'Client update')}${btn('edit:orders:'+o.id,'Edit')}</div></div>`};
const ln=(a,v,m,c='')=>`<div class="ln n ${c}"><span>${a}${m?` <span class="m">(${m} not complete)</span>`:''}</span><b>${v}</b></div>`;
const V={
home(){const t=sum(S.orders.map(due)),act=S.containers.filter(c=>ix(c)<5),r=next();
return `<div class="figs n"><div><b>${act.length}</b>Containers in progress</div><div><b>${new Set(S.orders.map(o=>o.client.trim())).size}</b>Clients</div><div><b>${q(sum(act.flatMap(inn).map(o=>n(o.m3))).v)}</b>m³ in progress</div><div><b>${fmt(t.v)}</b>MRU to collect${t.miss?`<br><span class="m">${t.miss} without a full price</span>`:''}</div></div>
<div class="bar"><h2>What to do next</h2></div>${r.length?r.map(x=>`<div class="ln"><span><strong class="${x[0]?'':'hot'}">${esc(x[1])}</strong><br><span class="m">${esc(x[2])}</span></span>${btn(x[3],'Open')}</div>`).join(''):'<p>Nothing is waiting.</p>'}
${dl?`<div class="bar"><h2>Backup</h2>${btn('backup','Download Excel backup')}</div>`:''}`},
one(){const c=S.containers.find(x=>x.id===cur),o=inn(c),i=sum(o.map(total)),g=sum(o.filter(buys).map(x=>n(x.cost)??n(x.value))),rec=sum(o.map(x=>n(x.received)||0)),d=sum(o.map(due)),k=['freight','customs','other'].map(f=>n(c[f]));
return `<div class="bar"><h2>Clients and goods</h2>${btn('add:orders:'+c.id,'Add client','go')}</div>${o.length?o.map(orow).join(''):'<p>No client in this container yet.</p>'}
<div class="two"><section><div class="bar"><h2>Money</h2></div>${ln('Clients pay in total',fmt(i.v),i.miss)}${ln('Received',fmt(rec.v))}${ln('Still to collect',fmt(d.v),d.miss)}${ln('Cost of goods',fmt(g.v),g.miss)}${ln('Freight',fmt(k[0]))}${ln('Customs',fmt(k[1]))}${ln('Other costs',fmt(k[2]))}${ln('Expected profit',i.miss||g.miss||!o.length||k[0]==null?'Not ready':fmt(i.v-g.v-k.reduce((a,b)=>a+(b||0),0)),0,'t')}<p class="m">In MRU. Profit appears when every client has a full price and the freight cost is filled in. Empty customs and other costs count as zero.</p></section>
<section><div class="bar"><h2>Documents</h2></div>${DOCS.map((x,j)=>`<label class="ck" for="d${j}"><input type="checkbox" id="d${j}" data-doc="${esc(x)}" ${(c.docs||[]).includes(x)?'checked':''}>${x}</label>`).join('')}</section></div>
${c.note||c.number?`<div class="bar"><h2>Notes</h2></div><p style="white-space:pre-wrap">${c.number?'Container number: '+esc(c.number)+'\n':''}${esc(c.note)}</p>`:''}`},
orders(){return `<div class="bar"><h2>Clients</h2>${btn('add:orders:','Add client','go')}</div>${S.orders.length?[...S.orders].sort((a,b)=>a.client.localeCompare(b.client)).map(orow).join(''):'<p>No client yet. Add the first one with the button above.</p>'}`},
tasks(){const l=[...S.tasks].sort((a,b)=>(!!a.done-!!b.done)||String(a.due||'9').localeCompare(String(b.due||'9')));return `<div class="bar"><h2>Tasks</h2>${btn('add:tasks:','Add task','go')}</div>${l.map(x=>`<div class="ln"><label class="ck" style="border:0" for="t${esc(x.id)}"><input type="checkbox" id="t${esc(x.id)}" data-task="${esc(x.id)}" ${x.done?'checked':''}><span class="${x.done?'done':''}">${esc(x.text)}<br><span class="m">${esc(x.who)}${x.due?', before '+esc(dm(x.due)):''}</span></span></label>${btn('edit:tasks:'+x.id,'Edit')}</div>`).join('')||'<p>No task yet.</p>'}`},
quote(){return ''}};
function draw(){$('nav').innerHTML=Object.entries(T).map(([k,v])=>`<button aria-pressed="${k===tab&&!cur}" data-a="tab:${k}">${v}</button>`).join('');
$('quote').hidden=tab!=='quote'||!!cur;if(!db||Object.keys(S).some(k=>!ok[k]))return;
if(cur&&!S.containers.some(c=>c.id===cur))cur=null;const c=S.containers.find(x=>x.id===cur),a=document.activeElement?.id,f=[...S.containers].sort((a,b)=>(ix(a)===5)-(ix(b)===5)||a.name.localeCompare(b.name,'en',{numeric:true}));
$('board').innerHTML=c?`<div class="acts" style="margin-bottom:14px">${btn('close','All containers')}${btn('edit:containers:'+c.id,'Edit container')}</div>${ship(c)}`:tab==='home'?(f.map(ship).join('')||'<p>No container yet.</p>')+btn('add:containers:','Add container'):'';
$('main').innerHTML=c?V.one():V[tab]();if(a&&$(a))$(a).focus()}
function open(k,o){ed={k,id:o.id,base:o};armed=false;$('ferr').textContent='';$('dt').textContent=(o.id?'Edit ':'Add ')+F[k].t;$('del').hidden=!o.id;$('del').textContent='Delete';
$('fs').innerHTML=F[k].f.map(([f,l,t,r])=>{const v=o[f]??'',i='f_'+f,op=t==='cont'?[['','Not chosen yet'],...S.containers.map(c=>[c.id,c.name])]:Array.isArray(t)?t.map(x=>[x,x]):0;
return `<label for="${i}" class="${t==='area'||r?'wide':''}">${l}${op?`<select class="f" id="${i}">${op.map(x=>`<option value="${esc(x[0])}" ${x[0]===v?'selected':''}>${esc(x[1])}</option>`).join('')}</select>`:t==='area'?`<textarea class="f" id="${i}">${esc(v)}</textarea>`:`<input class="f" id="${i}" value="${esc(v)}" ${r?'required':''} type="${t}" ${t==='number'?'min="0" step="any" inputmode="decimal"':''}>`}</label>`}).join('');if(!$('dlg').open)$('dlg').showModal()}
const fresh=(k,c)=>k==='containers'?{kind:'Groupage',route:'Sea',stage:'Preparing',size:'Not known'}:k==='orders'?{container:c||'',service:'Purchase and transport',fee:5}:{who:WHO[0]};
const put=(k,o,c)=>{const x={...o,...c};delete x.id;return db.doc(k+'/'+o.id).set(x)};
async function guard(f){if(busy)return;busy=true;try{await f();say('')}catch{say('Not saved. Check your connection, then try again.');draw()}busy=false}
$('frm').onsubmit=async e=>{e.preventDefault();if($('sv').disabled)return;const o={...(S[ed.k].find(x=>x.id===ed.id)||ed.base)};delete o.id;for(const[f,,t]of F[ed.k].f){const v=$('f_'+f).value.trim();o[f]=t==='number'?n(v):v}
$('sv').disabled=true;try{await(ed.id?db.doc(ed.k+'/'+ed.id).set(o):db.collection(ed.k).add(o));$('dlg').close()}catch{$('ferr').textContent='Not saved. Check your connection, then try again.'}$('sv').disabled=false};
$('cx').onclick=()=>$('dlg').close();
$('del').onclick=async()=>{if(ed.k==='containers'&&S.orders.some(o=>o.container===ed.id)){$('ferr').textContent='This container has clients. Move them to another container first.';return}if(!armed){armed=true;$('del').textContent='Press again to delete';return}try{await db.doc(ed.k+'/'+ed.id).delete();$('dlg').close()}catch{$('ferr').textContent='Not deleted. Try again.'}};
function update(o){const c=box(o);return `Bonjour ${o.client},\n\nVoici les nouvelles de votre commande : ${o.goods}${n(o.m3)!=null?' ('+q(o.m3)+' m³)':''}.\n\n${c?`Étape : ${FR[ix(c)]}${ix(c)<3&&c.depart?`\nDépart de Chine ${c.depart>day()?'prévu ':''}: ${dm(c.depart)}`:''}${ix(c)<3&&c.eta?`\nArrivée prévue : ${dm(c.eta)}`:''}`:'Étape : En préparation'}${total(o)==null?'':due(o)>0?`\nReste à payer : ${fmt(due(o))} MRU`:'\nPaiement : complet, merci'}\n\nWassit Services`}
function qd(){const v=n($('qv').value)||0,p=n($('qf').value)||0,m=n($('qm').value)||0,r=n($('qr').value)||0,f=v*p/100,t=m*r;return{v,p,m,f,t,all:v+f+t}}
function qshow(){const x=qd();$('qo').innerHTML=ln('Goods',fmt(x.v))+ln('Service fee ('+q(x.p)+'%)',fmt(x.f))+ln('Transport',fmt(x.t))+ln('Total (MRU)',fmt(x.all),0,'t')}
const qtext=()=>{const x=qd(),c=$('qc').value.trim(),g=$('qg').value.trim();return `Devis Wassit Services\n${c?'Client : '+c+'\n':''}${g?'Marchandise : '+g+'\n':''}Date : ${dm(day())}\n\n${x.v?`Marchandise : ${fmt(x.v)} MRU\nFrais de service (${q(x.p).replace('.',',')} %) : ${fmt(x.f)} MRU\n`:''}Transport${x.m?' ('+q(x.m).replace('.',',')+' m³)':''} : ${fmt(x.t)} MRU\nTotal : ${fmt(x.all)} MRU`};
async function copy(b,t){const w=b.textContent;try{await navigator.clipboard.writeText(t);b.textContent='Copied';setTimeout(()=>b.textContent=w,1800)}catch{say('Copy did not work here. Select the text and copy it.')}}
async function backup(b){b.disabled=true;let m='Backup saved';try{if(!window.XLSX)await new Promise((y,no)=>{const s=document.createElement('script');s.src='https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js';s.onload=y;s.onerror=no;document.head.append(s)});
const w=XLSX.utils.book_new();for(const[k,r]of[['Containers',S.containers.map(c=>({...c,docs:(c.docs||[]).join(', ')}))],['Clients',S.orders.map(o=>({...o,container:box(o)?.name||'',total_MRU:total(o),still_owes_MRU:due(o)}))],['Tasks',S.tasks]])XLSX.utils.book_append_sheet(w,XLSX.utils.json_to_sheet(r),k);
await dl.save({filename:'Wassit '+day()+'.xlsx',data:new Blob([XLSX.write(w,{type:'array',bookType:'xlsx'})],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'})})}catch(x){m=x?.code==='declined'?'Download Excel backup':'Not downloaded. Try again'}b.disabled=false;b.textContent=m}
document.addEventListener('click',e=>{const b=e.target.closest('[data-a]');if(!b)return;const[a,x,y]=b.dataset.a.split(':');
if(a==='tab'){tab=x;cur=null;say('');draw()}else if(a==='open'){cur=x;draw();scrollTo(0,0)}else if(a==='close'){cur=null;tab='home';draw()}
else if(a==='add')open(x,fresh(x,y));else if(a==='edit'){const o=S[x].find(k=>k.id===y);if(o)open(x,o)}
else if(a==='move'){const c=S.containers.find(k=>k.id===x);guard(()=>put('containers',c,{stage:ST[y]}))}
else if(a==='msg'){const o=S.orders.find(k=>k.id===x),t=update(o),p=String(o.phone||'').replace(/\D/g,'').replace(/^00/,'');$('mx').textContent=t;$('mw').hidden=p.length<9;$('mw').href='https://wa.me/'+p+'?text='+encodeURIComponent(t);$('md').showModal()}
else if(a==='mcopy')copy(b,$('mx').textContent);else if(a==='mclose')$('md').close();else if(a==='qcopy')copy(b,qtext());
else if(a==='qsave'){if(!db){say('Wait until the page has loaded.');return}const z=qd();open('orders',{...fresh('orders'),client:$('qc').value,goods:$('qg').value,service:z.v?'Purchase and transport':'Transport only',value:z.v||null,fee:z.p,m3:z.m||null,transport:z.t})}
else if(a==='backup')backup(b)});
document.addEventListener('change',e=>{const d=e.target.dataset;if(d.doc){const c=S.containers.find(k=>k.id===cur),l=(c.docs||[]).filter(x=>x!==d.doc);if(e.target.checked)l.push(d.doc);guard(()=>put('containers',c,{docs:l}))}if(d.task){const t=S.tasks.find(k=>k.id===d.task);guard(()=>put('tasks',t,{done:e.target.checked}))}});
$('quote').addEventListener('input',qshow);
qshow();draw();
// Start: connect to the database (see database.js), then keep the screen up to date.
(async()=>{
  dl={save:async({filename,data})=>{const a=document.createElement('a');a.href=URL.createObjectURL(data);a.download=filename;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000)}};
  db=await window.openDatabase();
  for(const k of Object.keys(S))db.collection(k).onSnapshot(s=>{S[k]=s.docs.map(x=>({...x.data(),id:x.id}));ok[k]=1;draw()},()=>say('The data could not be loaded. Reload the page. If it continues, your account may not be a member yet.'));
})();
}
