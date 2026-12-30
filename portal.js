/* T-Healthcare portal (demonstration). Logins are checked in the browser and are NOT secure. */
(() => {
'use strict';
const app=document.getElementById('app');
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const R=n=>'R'+Number(n||0).toFixed(2), id=()=>Math.random().toString(36).slice(2,9);
const iso=d=>d.toLocaleDateString('en-CA'), today=iso(new Date()), ago=n=>iso(new Date(Date.now()-n*864e5));
const HOLIDAYS=['2027-01-01','2027-03-22','2027-03-26','2027-03-29','2027-04-27','2027-05-01','2027-06-16','2027-08-09','2027-09-24','2027-12-16','2027-12-25','2027-12-27'];
const SERVICES=['Consultation','Chronic medication','Women’s health','Men’s health','Family planning','Minor surgeries','Circumcision','Ultrasound','ECG','IV drips','PDP forms'];

let db=TH.load();
if(!db.patients){
  const names=['Sample Patient','Demo Dlamini','Test Naidoo','Example Mkhize','Trial Botha','Mock Zulu'];
  db={...db,
    patients:names.map((n,i)=>({id:'p'+i,name:n,phone:'000 000 000'+i,email:i?`demo${i}@example.com`:'patient@example.com',pass:'Patient-Demo-27',funding:i%2?'Medical aid':'Cash',scheme:i%2?'Example Scheme':''})),
    visits:Array.from({length:34},(_,i)=>({id:id(),patient:'p'+i%6,date:ago((i*5)%42),note:'Sample visit'})),
    sales:Array.from({length:12},(_,i)=>({id:id(),patient:'p'+i%6,date:ago(i*2),items:'Consultation',total:450,method:['Cash','Card','Medical aid'][i%3],paid:i%4!==2})),
    stock:[['Consultation',450,null],['Sample pain tablets',60,40],['Sample antibiotic course',120,8],['Sample vitamin drip',650,12]].map(([name,price,qty])=>({id:id(),name,price,qty})),
    meds:[{id:id(),patient:'p0',name:'Sample pain tablets',dose:'As directed by the doctor',qty:20,date:ago(3)}],
    bookings:[{id:id(),patient:'p0',date:today,time:'09:00',service:'Consultation',status:'Confirmed'},...(db.bookings||[])]
  };
  TH.save(db);
}
db.content=db.content||{phone:'033 008 5067',email:'admin.thealthcare@gmail.com',whatsapp:'27799354841',address:'Northway Mall, Shop 05, 199 Chota Motala Road, Pietermaritzburg 3201',headline:'Your health, our priority',theatre:[],specials:[]};
const STAFF={'info@thealthcare.co.za':['Admin-THC-2027','admin'],'doctor@thealthcare.co.za':['Doctor-THC-2027','doctor']};
let user=null,view='',cart=[],receipt=null,msg='';
try{user=JSON.parse(sessionStorage.th_user||'null')}catch{}

const PAGES={admin:['Overview','Bookings','Patients','Till','Stock','Procedures','Website'],doctor:['Bookings','Patients','Procedures'],patient:['My appointments','My medicines','My payments']};
const who=i=>db.patients.find(p=>p.id===i)?.name||db.bookings.find(b=>b.patient===i)?.name||'Website request';
const table=(head,rows)=>rows.length?`<div class="scroll"><table><tr>${head.map(h=>`<th>${h}</th>`).join('')}</tr>${rows.map(r=>`<tr>${r.map(c=>`<td>${c}</td>`).join('')}</tr>`).join('')}</table></div>`:'<p>Nothing here yet.</p>';
const field=(label,name,type='text',value='',extra='required')=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra}></label>`;
const pick=(label,name,opts)=>`<label>${label}<select name="${name}">${opts.map(o=>{const[v,t]=Array.isArray(o)?o:[o,o];return`<option value="${esc(v)}">${esc(t)}</option>`}).join('')}</select></label>`;
const form=(name,body,button)=>`<form class="form noprint" data-form="${name}">${body}<button>${button}</button></form>`;
const act=(a,i,label)=>`<button class="quiet" data-act="${a}" data-id="${i}">${label}</button>`;
const patientPick=()=>pick('Patient','patient',db.patients.map(p=>[p.id,p.name]));
const bookingFields=()=>field('Date','date','date','',`required min="${today}"`)+field('Time (08:00 to 16:30, on the half hour)','time','time','','required min="08:00" max="16:30" step="1800"')+pick('Service','service',SERVICES);

const V={
Overview(){
  const since=ago(6), wk=db.visits.filter(v=>v.date>=since);
  const weeks=[5,4,3,2,1,0].map(w=>({label:w?w+' wk ago':'Last 7 days',n:db.visits.filter(v=>v.date<=ago(w*7)&&v.date>=ago(w*7+6)).length}));
  const max=Math.max(1,...weeks.map(w=>w.n));
  const stat=(n,l)=>`<span><b>${n}</b>${l}</span>`;
  return `<div class="stats">${stat(wk.length,'visits in 7 days')}${stat(R(db.sales.filter(s=>s.paid&&s.date>=since).reduce((a,s)=>a+s.total,0)),'paid in 7 days')}${stat(R(db.sales.filter(s=>!s.paid).reduce((a,s)=>a+s.total,0)),'outstanding')}${stat(db.patients.filter(p=>p.funding==='Medical aid').length+' / '+db.patients.length,'on medical aid')}${stat(db.bookings.filter(b=>b.status==='Requested').length,'booking requests')}${stat(db.stock.filter(s=>s.qty!==null&&s.qty<10).length,'items low in stock')}</div>
  <h2>Patient visits per week</h2><div class="bars">${weeks.map(w=>`<div><b>${w.n}</b><i style="height:${w.n/max*70}%"></i><small>${w.label}</small></div>`).join('')}</div>`;
},
Bookings(){return form('booking',patientPick()+bookingFields(),'Book appointment')+'<h2>Appointments</h2>'+table(['Date','Time','Patient','Service','Status',''],[...db.bookings].sort((a,b)=>(b.date+b.time).localeCompare(a.date+a.time)).map(b=>[esc(b.date),esc(b.time),esc(who(b.patient))+(b.phone?' · '+esc(b.phone):''),esc(b.service),esc(b.status),act('confirm',b.id,'Confirm')+' '+act('seen',b.id,'Mark seen')+' '+act('cancel',b.id,'Cancel')]))},
Patients(){return '<h2>Add patient</h2>'+form('patient',field('Full name','name')+field('Phone','phone','tel')+field('Email','email','email')+pick('Funding','funding',['Cash','Medical aid'])+field('Scheme name','scheme','text','',''),'Add patient')
  +(user.role==='doctor'&&db.patients.length?'<h2>Record a visit and medicine</h2>'+form('visit',patientPick()+field('Visit note','note')+field('Medicine (optional)','med','text','','')+field('Dose instructions','dose','text','','')+field('Quantity','qty','number','','min="1"'),'Save visit'):'')
  +'<h2>Patients</h2>'+table(['Name','Phone','Funding','Visits','Last visit'],db.patients.map(p=>{const v=db.visits.filter(x=>x.patient===p.id).map(x=>x.date).sort();return[esc(p.name),esc(p.phone),esc(p.funding+(p.scheme?' ('+p.scheme+')':'')),v.length,v.pop()||'None']}))},
Till(){
  const total=cart.reduce((a,c)=>a+c.price,0);
  return (receipt?`<div class="form"><div class="wide"><h2>T-Healthcare receipt (demo)</h2>${esc(receipt.date)} · ${esc(who(receipt.patient))}<br>${esc(receipt.items)}<br><b>${R(receipt.total)}</b> · ${esc(receipt.method)} · ${receipt.paid?'Paid':'Not yet paid'}</div><button class="noprint" data-act="print">Print receipt</button></div>`:'')
  +'<h2 class="noprint">Add items</h2><p class="noprint">'+db.stock.map(s=>act('add',s.id,esc(s.name)+' '+R(s.price))).join(' ')+'</p>'
  +table(['Item','Price',''],cart.map((c,i)=>[esc(c.name),R(c.price),act('drop',i,'Remove')]))+`<h2>Total ${R(total)}</h2>`
  +form('sale',patientPick()+pick('Payment','method',['Cash','Card','Medical aid'])+'<label class="check"><input type="checkbox" name="paid" checked>Payment received</label>','Complete sale')
  +'<h2 class="noprint">Sales</h2><div class="noprint">'+table(['Date','Patient','Items','Total','Method','Status'],[...db.sales].sort((a,b)=>b.date.localeCompare(a.date)).map(s=>[s.date,esc(who(s.patient)),esc(s.items),R(s.total),s.method,s.paid?'Paid':act('paid',s.id,'Mark paid')]))+'</div>';
},
Stock(){return form('stock',field('Item name','name')+field('Price (R)','price','number','','required min="0" step="0.01"')+field('Quantity','qty','number','','required min="0"'),'Add item')+'<h2>Stock</h2>'+table(['Item','Price','In stock',''],db.stock.map(s=>[esc(s.name),R(s.price),s.qty===null?'Service':s.qty+(s.qty<10?' (low)':''),(s.qty===null?'':act('restock',s.id,'Add 10')+' ')+act('delstock',s.id,'Remove')]))},
Procedures(){return form('procedure',field('Procedure name','title')+field('Date','date','date',today)+field('Short description (no patient details)','text','text','','')+field('Photo','photo','file','','required accept="image/*"')+'<label class="check wide"><input type="checkbox" required>The patient gave written consent and nothing in the photo identifies them</label><label class="check wide"><input type="checkbox" name="sensitive" checked>Blur until the visitor taps (blood or operation site)</label>','Publish to website')+'<h2>Published from this dashboard</h2><div class="thumbs">'+(db.content.theatre.map((t,i)=>`<figure><img src="${esc(t.image)}" alt=""><figcaption>${esc(t.title)} ${act('delproc',i,'Remove')}</figcaption></figure>`).join('')||'<p>No uploads yet.</p>')+'</div>'},
Website(){const c=db.content;return form('site',field('Phone','phone','text',c.phone)+field('Email','email','email',c.email)+field('WhatsApp number (27…)','whatsapp','text',c.whatsapp)+field('Address','address','text',c.address)+field('Home page headline','headline','text',c.headline),'Save website changes')+'<p><a href="index.html" target="_blank">View website</a></p><h2>Specials</h2>'+form('special',field('Name','title')+field('Details','text')+field('Price','price','text','','')+field('Valid until','until','date','',`required min="${today}"`),'Publish special')+table(['Special','Until',''],c.specials.map((s,i)=>[esc(s.title),esc(s.until),act('delspecial',i,'Remove')]))+'<h2>Demo data</h2>'+act('reset','','Reset the demo')},
'My appointments'(){return form('booking',bookingFields(),'Request appointment')+'<h2>Your appointments</h2>'+table(['Date','Time','Service','Status'],db.bookings.filter(b=>b.patient===user.id).map(b=>[esc(b.date),esc(b.time),esc(b.service),esc(b.status)]))},
'My medicines'(){return table(['Medicine','Instructions','Quantity','Given on'],db.meds.filter(m=>m.patient===user.id).map(m=>[esc(m.name),esc(m.dose),esc(m.qty),esc(m.date)]))},
'My payments'(){return table(['Date','Items','Total','Method','Status'],db.sales.filter(s=>s.patient===user.id).map(s=>[s.date,esc(s.items),R(s.total),s.method,s.paid?'Paid':'Outstanding']))}
};

function render(){
  if(!user){app.innerHTML=`<div class="login"><h1>T-Healthcare portal</h1><p class="demo">Demonstration only. Use made-up details, never real patient information.</p>${msg?`<p class="err" role="alert">${esc(msg)}</p>`:''}<form class="form" data-form="login">${field('Email','email','email')}${field('Password','pass','password')}<button>Log in</button></form><h2>New patient? Register</h2><form class="form" data-form="register">${field('Full name','name')}${field('Phone','phone','tel')}${field('Email','email','email')}${field('Password (8 or more characters)','pass','password','','required minlength="8"')}${pick('Funding','funding',['Cash','Medical aid'])}<button>Create account</button></form><p><a href="index.html">Back to website</a></p></div>`;return}
  const pages=PAGES[user.role]; if(!pages.includes(view))view=pages[0];
  app.innerHTML=`<div class="shell"><aside><img src="assets/client-logo.png" alt="T-Healthcare">${pages.map(p=>`<button data-page="${p}"${p===view?' aria-current="page"':''}>${p}</button>`).join('')}<button data-act="logout">Log out</button><a href="index.html">View website</a></aside><main><h1>${view}</h1>${msg?`<p class="demo" role="status">${esc(msg)}</p>`:''}${V[view]()}</main></div>`;
}
const login=u=>{user=u;view='';sessionStorage.th_user=JSON.stringify(u)};
const shrink=file=>new Promise((ok,no)=>{const img=new Image();img.onload=()=>{const k=Math.min(1,900/Math.max(img.width,img.height)),c=document.createElement('canvas');c.width=img.width*k;c.height=img.height*k;c.getContext('2d').drawImage(img,0,0,c.width,c.height);URL.revokeObjectURL(img.src);ok(c.toDataURL('image/jpeg',.7))};img.onerror=no;img.src=URL.createObjectURL(file)});
function slotProblem(v){const d=new Date(v.date+'T12:00'),end=d.getDay()===6?'14:00':'17:00';
  if(d.getDay()===0||HOLIDAYS.includes(v.date))return'The practice is closed on Sundays and public holidays.';
  if(v.time>=end||!/:(00|30)$/.test(v.time))return'Choose a half-hour slot within opening hours.';
  if(db.bookings.some(b=>b.date===v.date&&b.time===v.time&&b.status!=='Cancelled'))return'That time is already taken.';}

app.addEventListener('submit',async e=>{
  e.preventDefault();const f=e.target,v=Object.fromEntries(new FormData(f)),kind=f.dataset.form;msg='';db={...db,...TH.load()};
  const email=(v.email||'').trim().toLowerCase();
  if(kind==='login'){const s=STAFF[email],p=db.patients.find(x=>x.email.toLowerCase()===email&&x.pass===v.pass);
    if(s&&s[0]===v.pass)login({role:s[1]});else if(p)login({role:'patient',id:p.id});else msg='Email or password is incorrect.';}
  else if(kind==='register'||kind==='patient'){
    if(STAFF[email]||db.patients.some(p=>p.email.toLowerCase()===email))msg='That email is already registered.';
    else{const p={id:id(),...v,email};db.patients.push(p);if(kind==='register')login({role:'patient',id:p.id});else msg='Patient added.';}}
  else if(kind==='booking'){msg=slotProblem(v);if(!msg){db.bookings.push({id:id(),patient:user.id||v.patient,...v,status:user.id?'Requested':'Confirmed'});msg='Appointment saved.';}}
  else if(kind==='visit'){db.visits.push({id:id(),patient:v.patient,date:today,note:v.note});if(v.med)db.meds.push({id:id(),patient:v.patient,name:v.med,dose:v.dose,qty:v.qty||1,date:today});msg='Visit saved.';}
  else if(kind==='stock'){db.stock.push({id:id(),name:v.name,price:+v.price,qty:+v.qty});msg='Item added.';}
  else if(kind==='sale'){
    if(!cart.length)msg='Add at least one item first.';
    else{receipt={id:id(),patient:v.patient,date:today,items:cart.map(c=>c.name).join(', '),total:cart.reduce((a,c)=>a+c.price,0),method:v.method,paid:!!v.paid};db.sales.push(receipt);
      cart.forEach(c=>{const s=db.stock.find(x=>x.id===c.id);if(s&&s.qty!==null){s.qty--;db.meds.push({id:id(),patient:v.patient,name:s.name,dose:'Ask the practice',qty:1,date:today})}});cart=[];msg='Sale recorded.';}}
  else if(kind==='procedure'){try{db.content.theatre.unshift({title:v.title,date:v.date,text:v.text,sensitive:!!v.sensitive,image:await shrink(v.photo)});msg='Published on the Theatre page.';}catch{msg='That photo could not be read. Try a JPG or PNG.';}}
  else if(kind==='site'){Object.assign(db.content,v);msg='Website updated.';}
  else if(kind==='special'){db.content.specials.unshift(v);msg='Special published.';}
  if(!TH.save(db)){db=TH.load();msg='Not saved.';}
  render();
});
app.addEventListener('click',e=>{
  const b=e.target.closest('button[data-act],button[data-page]');if(!b)return;msg='';
  if(b.dataset.page){view=b.dataset.page;receipt=null;return render()}
  const a=b.dataset.act,i=b.dataset.id,find=list=>list.find(x=>x.id===i);
  if(a==='print')return print();
  if(a==='logout'){user=null;cart=[];receipt=null;sessionStorage.removeItem('th_user')}
  else if(a==='reset'){if(!confirm('Erase all demo changes?'))return;TH.reset();sessionStorage.removeItem('th_user');return location.reload()}
  else if(a==='confirm')find(db.bookings).status='Confirmed';
  else if(a==='cancel')find(db.bookings).status='Cancelled';
  else if(a==='seen'){const x=find(db.bookings);if(x.status!=='Seen'){x.status='Seen';if(db.patients.some(p=>p.id===x.patient))db.visits.push({id:id(),patient:x.patient,date:today,note:x.service})}}
  else if(a==='add'){const s=find(db.stock);if(s.qty!==null&&cart.filter(c=>c.id===i).length>=s.qty)msg='No more in stock.';else cart.push({...s})}
  else if(a==='drop')cart.splice(+i,1);
  else if(a==='paid')find(db.sales).paid=true;
  else if(a==='restock')find(db.stock).qty+=10;
  else if(a==='delstock')db.stock=db.stock.filter(x=>x.id!==i);
  else if(a==='delproc')db.content.theatre.splice(+i,1);
  else if(a==='delspecial')db.content.specials.splice(+i,1);
  TH.save(db);render();
});
render();
})();
