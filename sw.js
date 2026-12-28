const cacheName='financas-desh-v1', base=new URL('./',self.location.href);
const files=['index.html','supabase.js','icon.png','icon-192.png','manifest.webmanifest'].map(f=>new URL(f,base).href);
self.addEventListener('install',e=>e.waitUntil(caches.open(cacheName).then(c=>c.addAll(files))));
self.addEventListener('activate',e=>e.waitUntil(self.clients.claim()));
self.addEventListener('fetch',e=>{
 const u=new URL(e.request.url);
 if(e.request.method!=='GET'||u.origin!==base.origin)return;
 const key=u.pathname===base.pathname?files[0]:u.origin+u.pathname;
 if(!files.includes(key))return;
 e.respondWith(fetch(e.request).then(async r=>{
 if(r.ok&&!r.redirected&&!u.search)try{await (await caches.open(cacheName)).put(key,r.clone())}catch{}
 return r;
 }).catch(async()=> (await caches.open(cacheName)).match(key)));
});

