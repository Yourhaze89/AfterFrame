const CACHE = "afterframe-v8-youtube-sync";
const FILES = ["./","./index.html","./styles.css","./catalogue.js","./app.js","./manifest.webmanifest","./assets/icon-192.png","./assets/icon-512.png","./assets/hero.webp","./assets/popularity.webp","./assets/gilded.webp","./assets/gilded-portrait.webp","./assets/eighteenth.webp","./assets/apartment.webp","./assets/cast.webp","./assets/intro-vertical.mp4","./assets/intro-landscape.mp4"];
const SCOPE = new URL(self.registration.scope);
self.addEventListener("install",event=>event.waitUntil(caches.open(CACHE).then(cache=>cache.addAll(FILES)).then(()=>self.skipWaiting())));
self.addEventListener("activate",event=>event.waitUntil(caches.keys().then(keys=>Promise.all(keys.filter(k=>k.startsWith("afterframe-")&&k!==CACHE).map(k=>caches.delete(k)))).then(()=>self.clients.claim())));
self.addEventListener("fetch",event=>{
  const request=event.request,url=new URL(request.url);
  if(request.method!=="GET"||url.origin!==SCOPE.origin||!url.pathname.startsWith(SCOPE.pathname))return;
  event.respondWith((async()=>{
    const cache=await caches.open(CACHE);
    try{
      const response=await fetch(request);
      if(response.status===200&&response.type!=="opaque"&&!request.headers.has("Range")){
        try{await cache.put(request,response.clone())}catch{}
      }
      return response;
    }catch{
      const cached=await cache.match(request);
      if(cached){
        // Serve a cached intro video's requested byte range when offline.
        const range=request.headers.get("Range");
        if(range&&range.startsWith("bytes=")){
          const bytes=await cached.arrayBuffer(),len=bytes.byteLength,match=/^bytes=(\d*)-(\d*)$/.exec(range);
          if(match){
            let start=match[1]?Number(match[1]):Math.max(0,len-Number(match[2]||0));
            let end=match[1]&&match[2]?Math.min(Number(match[2]),len-1):len-1;
            if(start>=0&&start<=end&&start<len)return new Response(bytes.slice(start,end+1),{status:206,headers:{"Content-Type":cached.headers.get("Content-Type")||"video/mp4","Content-Range":"bytes "+start+"-"+end+"/"+len,"Content-Length":String(end-start+1),"Accept-Ranges":"bytes"}});
          }
          return new Response(null,{status:416,headers:{"Content-Range":"bytes */"+len}});
        }
        return cached;
      }
      return request.mode==="navigate"?(await cache.match("./index.html"))||Response.error():Response.error();
    }
  })());
});
