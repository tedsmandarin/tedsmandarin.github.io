'use strict';
const V='teds-20261218a';
const SHELL=['./','assets/style.css','assets/init.js','assets/site.js','assets/logo-nav.webp','assets/favicon.png'];
self.addEventListener('install',e=>{e.waitUntil(caches.open(V).then(c=>c.addAll(SHELL)).then(()=>self.skipWaiting()))});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==V).map(k=>caches.delete(k)))).then(()=>self.clients.claim()))});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;const u=new URL(r.url);
  if(u.origin!==location.origin)return;
  if(/\.(ics|pdf|mp4)$/.test(u.pathname))return;
  const isHtml=r.mode==='navigate'||(r.headers.get('accept')||'').includes('text/html');
  if(isHtml){
    e.respondWith(fetch(r).then(res=>{if(res&&res.ok&&res.type==='basic'){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r).then(m=>m||caches.match('./'))));
    return;
  }
  if(/\.(css|js|json)$/.test(u.pathname)){
    e.respondWith(fetch(r).then(res=>{if(res&&res.ok&&res.type==='basic'){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res}).catch(()=>caches.match(r)));
    return;
  }
  e.respondWith(caches.match(r).then(m=>{
    const n=fetch(r).then(res=>{if(res&&res.ok&&res.type==='basic'){const c=res.clone();caches.open(V).then(x=>x.put(r,c))}return res}).catch(()=>m);
    return m||n;
  }));
});
