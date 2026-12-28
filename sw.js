// Retira o worker antigo sem tocar nos dados financeiros.
self.addEventListener('install',event=>event.waitUntil(self.skipWaiting()));
self.addEventListener('activate',event=>event.waitUntil((async()=>{
 await caches.delete('financas-desh-v1');
 await self.registration.unregister();
})()));