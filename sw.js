// CalingSuite PWA · v191
// La navegación y los módulos JS usan red primero para evitar mezclas de versiones.
// El modo offline usa únicamente copias válidas del recurso solicitado, nunca HTML como JS.
const CACHE="calingsuite-v191";
const CORE=["./","./index.html","./manifest.webmanifest","./assets/icon.svg","./assets/css/styles.css","./assets/css/chains.css","./assets/css/belts.css","./assets/css/springs.css","./assets/css/beams.css","./assets/js/app.js","./assets/js/projects-store.mjs","./assets/js/projects-ui.js","./assets/js/data.js","./assets/js/shaft.js","./assets/js/bearings.js","./assets/js/bearing-guided.mjs","./assets/js/bearing-duty.mjs","./assets/js/fasteners.js","./assets/js/bolt-group.mjs","./assets/js/fastener-joint.js","./assets/js/fastener-stiffness.mjs","./assets/js/bearing-catalog.js","./assets/js/gears.js","./assets/js/chains.js","./assets/js/chains.mjs","./assets/js/chains-catalog.mjs","./assets/js/belts.js","./assets/js/belts.mjs","./assets/js/belts-catalog.mjs","./assets/js/springs.js","./assets/js/springs.mjs","./assets/js/beams.js","./assets/js/beams.mjs","./assets/js/beams-catalog.mjs","./assets/js/beams-profiles-extra.mjs","./assets/js/catalog-unique.mjs","./assets/js/catalog-presentation.mjs","./assets/js/pneumatics.js","./assets/js/pneumatic-cylinder.mjs","./assets/js/pneumatic-flow.js","./assets/js/pneumatic-valve.mjs","./assets/js/pneumatic-symbols.mjs","./assets/js/pneumatic-distribution.js","./assets/js/pneumatic-distribution.mjs","./assets/js/pneumatic-storage.js","./assets/js/pneumatic-storage.mjs","./assets/js/pneumatic-cycles.js","./assets/js/pneumatic-cycles.mjs","./assets/js/pneumatic-circuit.js","./assets/js/pneumatic-circuit.mjs","./assets/js/electrical-motor.js","./assets/js/electrical-motor.mjs","./assets/js/electrical-systems.js","./assets/js/electrical-systems.mjs","./assets/js/control-systems.js","./assets/js/control-systems.mjs","./assets/js/bolt-sizes.mjs","./assets/js/welds.js","./assets/js/welds.mjs","./assets/js/weld-symbol-assistant.js","./assets/js/weld-symbols.mjs","./assets/js/mechanisms.js","./assets/js/mechanisms.mjs","./assets/js/mechanisms-hub.js","./assets/js/fourbar.js","./assets/js/fourbar.mjs","./assets/js/columns.js","./assets/js/columns.mjs","./assets/js/plates.js","./assets/js/plates.mjs","./assets/js/materials.js","./assets/js/materials.mjs","./assets/js/component-catalogs.mjs","./assets/js/engineering-links.mjs","./assets/js/polymer-catalog.mjs","./assets/js/specialized-materials.mjs","./assets/js/material-link.mjs","./assets/js/gear-guided.mjs","./assets/js/gears.mjs","./assets/js/gear-materials.js","./assets/js/field-help.js","./assets/js/technical-visuals.js"];
self.addEventListener("install",event=>event.waitUntil((async()=>{
 const cache=await caches.open(CACHE);
 // Un recurso temporalmente inaccesible no debe impedir instalar una nueva versión.
 await Promise.allSettled(CORE.map(async path=>{
  const response=await fetch(new Request(path,{cache:"reload"}));
  if(response.ok&&response.type!=="opaque")await cache.put(path,response);
 }));
 await self.skipWaiting();
})()));
self.addEventListener("activate",event=>event.waitUntil((async()=>{
 const keys=await caches.keys();
 await Promise.all(keys.filter(k=>k.startsWith("calingsuite-v")&&k!==CACHE).map(k=>caches.delete(k)));
 await self.clients.claim();
})()));
self.addEventListener("message",event=>{
 if(event.data?.type==="SKIP_WAITING")self.skipWaiting();
});
self.addEventListener("fetch",event=>{
 const request=event.request;
 if(request.method!=="GET"||new URL(request.url).origin!==self.location.origin)return;
 event.respondWith((async()=>{
  const cache=await caches.open(CACHE);
  const isNavigate=request.mode==="navigate";
  const cached=await cache.match(request);
  try{
   const response=await fetch(request);
   if(response.ok){
    // Cachea solo respuestas válidas; GitHub Pages usa rutas sin query para los assets.
    event.waitUntil(cache.put(request,response.clone()).catch(()=>{}));
    return response;
   }
   if(cached)return cached;
   return response;
  }catch{
   if(cached)return cached;
   if(isNavigate){
    const fallback=await cache.match("./index.html")||await cache.match("./");
    if(fallback)return fallback;
   }
   // Un módulo JS offline sin caché debe fallar explícitamente.
   return new Response("Recurso no disponible sin conexión.",{status:503,headers:{"Content-Type":"text/plain; charset=utf-8"}});
  }
 })());
});
