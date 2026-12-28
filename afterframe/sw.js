const CACHE = "afterframe-v4";
const FILES = ["./","./index.html","./styles.css","./catalogue.js","./app.js","./manifest.webmanifest","./assets/icon-192.png","./assets/icon-512.png","./assets/hero.webp","./assets/popularity.webp","./assets/gilded.webp","./assets/gilded-portrait.webp","./assets/eighteenth.webp","./assets/apartment.webp","./assets/cast.webp","./assets/intro-vertical.mp4","./assets/intro-landscape.mp4"];
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("afterframe-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
  if(event.request.method!=="GET"||new URL(event.request.url).origin!==self.location.origin)return;
  // Network-first so a changed episode catalogue reaches visitors immediately.
  event.respondWith(fetch(event.request).then(response=>{if(response.ok&&response.type!=="opaque"){const clone=response.clone();caches.open(CACHE).then(c=>c.put(event.request,clone));}return response;}).catch(()=>caches.match(event.request).then(cached=>cached||(event.request.mode==="navigate"?caches.match("./index.html"):Response.error()))));
});
