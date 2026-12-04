const SHELL_CACHE='malf-shell-v4';
const DATA_CACHE='malf-data-v1';
const SHELL=['/','/album','/menu/','/manifest.webmanifest','/favicon.svg','/icon-180.png','/icon-192.png','/icon-512.png'];
self.addEventListener('install',event=>event.waitUntil(caches.open(SHELL_CACHE).then(cache=>cache.addAll(SHELL)).then(()=>self.skipWaiting())));
self.addEventListener('activate',event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(key=>key!==SHELL_CACHE&&key!==DATA_CACHE).map(key=>caches.delete(key)))).then(()=>self.clients.claim())));
async function networkFirst(request,cacheName){
  const cache=await caches.open(cacheName);
  try{const response=await fetch(request);if(response&&response.ok)await cache.put(request,response.clone());return response;}
  catch(error){const cached=await cache.match(request);if(cached)return cached;throw error;}
}
async function imageFirst(request){
  const cache=await caches.open(DATA_CACHE);
  const cached=await cache.match(request);
  if(cached){fetch(request).then(response=>{if(response&&(response.ok||response.type==='opaque'))cache.put(request,response.clone())}).catch(()=>{});return cached;}
  const response=await fetch(request);
  if(response&&(response.ok||response.type==='opaque'))await cache.put(request,response.clone());
  return response;
}
self.addEventListener('fetch',event=>{
  const request=event.request;
  if(request.method!=='GET')return;
  const url=new URL(request.url);
  if(request.destination==='image'){
    event.respondWith(imageFirst(request).catch(()=>caches.match('/favicon.svg')));
    return;
  }
  if(url.origin===self.location.origin&&(url.pathname==='/api/album'||url.pathname==='/api/photo')){
    event.respondWith(networkFirst(request,DATA_CACHE).catch(()=>caches.match(request).then(response=>response||new Response(JSON.stringify({error:'Contenuto non ancora disponibile offline'}),{status:503,headers:{'Content-Type':'application/json'}}))));
    return;
  }
  if(request.mode==='navigate'){
    event.respondWith((async()=>{const cache=await caches.open(SHELL_CACHE);const cached=await cache.match(request)||await cache.match('/');const update=fetch(request).then(response=>{if(response&&response.ok)cache.put(request,response.clone());return response;}).catch(()=>null);if(cached){event.waitUntil(update);return cached;}const fresh=await update;return fresh||new Response('MALF temporarily unavailable',{status:503,headers:{'Content-Type':'text/plain; charset=utf-8'}});})());
  }
});
