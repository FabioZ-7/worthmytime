/* Macht die App offline nutzbar. Eigene Dateien: erst Netz, sonst Zwischenspeicher. */
const CACHE='wmt-v2';
const FILES=['./','layout.css','glass.css','sync.js','glass.js','manifest.webmanifest','icon-192.png','apple-touch-icon.png'];
self.addEventListener('install',e=>{
  self.skipWaiting();
  e.waitUntil(caches.open(CACHE).then(c=>c.addAll(FILES)));
});
self.addEventListener('activate',e=>{
  /* Nur eigene alte Speicher löschen: andere Apps liegen auf derselben Adresse. */
  e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k.startsWith('wmt-')&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));
});
const keep=(req,res)=>{
  if(res.ok){const copy=res.clone();caches.open(CACHE).then(c=>c.put(req,copy))}
  return res;
};
self.addEventListener('fetch',e=>{
  const req=e.request,url=new URL(req.url);
  if(req.method!=='GET')return;
  if(url.origin===location.origin&&req.url.startsWith(self.registration.scope)){
    e.respondWith(fetch(req).then(r=>keep(req,r)).catch(async()=>
      (await caches.match(req,{ignoreSearch:true}))||(req.mode==='navigate'&&await caches.match('./'))||Response.error()));
  }else if(url.href.startsWith('https://www.gstatic.com/firebasejs/')){
    e.respondWith(caches.match(req).then(r=>r||fetch(req).then(x=>keep(req,x))));
  }
});
