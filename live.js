/* Demo data layer: kept in this browser only. Replace load/save when a database is connected. */
(() => {
'use strict';
const KEY='th_demo_v1';
const TH=window.TH={
  load(){try{return JSON.parse(localStorage.getItem(KEY))||{}}catch{return{}}},
  save(d){try{localStorage.setItem(KEY,JSON.stringify(d));return true}catch{alert('Browser storage is full. Remove some photos and try again.');return false}},
  reset(){try{localStorage.removeItem(KEY)}catch{}}
};
const c=TH.load().content; if(!c) return;
const u=window.TH_UPDATES;
if(u){u.theatre=[...(c.theatre||[]),...u.theatre];u.specials=[...(c.specials||[]),...u.specials];}
const digits=s=>String(s).replace(/\D/g,'');
if(c.whatsapp) window.TH_WA=digits(c.whatsapp);
const swaps=[['033 008 5067',c.phone],['admin.thealthcare@gmail.com',c.email],['Northway Mall, Shop 05, 199 Chota Motala Road, Pietermaritzburg 3201',c.address]].filter(s=>s[1]&&s[0]!==s[1]);
const apply=()=>{
  const w=document.createTreeWalker(document.body,NodeFilter.SHOW_TEXT);let n;
  while((n=w.nextNode()))for(const[a,b]of swaps)if(n.nodeValue.includes(a))n.nodeValue=n.nodeValue.replace(a,b);
  document.querySelectorAll('a[href]').forEach(a=>{let h=a.getAttribute('href');
    if(c.phone&&h.startsWith('tel:'))h='tel:'+digits(c.phone);
    if(c.email&&h.startsWith('mailto:'))h='mailto:'+c.email;
    if(window.TH_WA)h=h.replace('27799354841',window.TH_WA);
    a.setAttribute('href',h);});
  const h1=document.querySelector('body[data-page="index"] .hero h1');if(h1&&c.headline)h1.textContent=c.headline;
};
addEventListener('DOMContentLoaded',apply);
})();
