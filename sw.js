// Al publicar, subir este número y VERSION_APP en js/config.js (el mismo).
const CACHE_NAME = "mantenimiento-chanchan-v29";
// Archivos grandes que casi nunca cambian: se descargan UNA vez y no en cada
// versión (antes cada actualización bajaba ~2 MB y trababa la señal). Si
// alguno cambia, subir este número.
const CACHE_FIJOS = "mantenimiento-chanchan-fijos-v1";
const ARCHIVOS_FIJOS = [
  "./icono-app-192.png",
  "./icono-app-512.png",
  "https://cdnjs.cloudflare.com/ajax/libs/xlsx/0.18.5/xlsx.full.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/jszip/3.10.1/jszip.min.js",
  "https://cdnjs.cloudflare.com/ajax/libs/qrcode-generator/1.4.4/qrcode.min.js"
];
const ARCHIVOS_BASE = [
  "./",
  "./index.html",
  "./manifest.json",
  "./css/estilos.css",
  "./img/logo.png",
  "./datos/equipos.js",
  "./datos/materiales.js",
  "./datos/checklists.js",
  "./datos/planes-mantenimiento.js",
  "./plantillas/CONTROL_MANTENIMIENTO.xlsx",
  "./js/entrada.js",
  "./js/config.js",
  "./js/movimiento.js",
  "./js/almacenamiento.js",
  "./js/navegacion-login.js",
  "./js/actividades.js",
  "./js/fallas.js",
  "./js/requerimientos.js",
  "./js/checklists.js",
  "./js/control-mantenimiento.js",
  "./js/qr-equipos.js",
  "./js/excel-control.js",
  "./js/dashboard-control.js",
  "./js/sincronizacion.js",
  "./js/admin.js",
  "./js/exportar-excel.js",
  "./js/inicio.js"
];

/* Librerías e íconos: solo los que falten (la primera vez, o si se subió
   CACHE_FIJOS). Si no hay señal no impide instalar la versión: se intentan
   de nuevo la próxima vez. Las versiones viejas pueden tenerlos en su caché:
   se copian de ahí sin descargar nada. */
async function asegurarFijos(){
  const fijos = await caches.open(CACHE_FIJOS);
  for (const u of ARCHIVOS_FIJOS) {
    if (await fijos.match(u)) continue;
    const viejo = await caches.match(u);
    try { await fijos.put(u, viejo || await fetch(new Request(u, { cache: "reload" }))); } catch (e) {}
  }
}

self.addEventListener("install", (event) => {
  event.waitUntil(Promise.all([
    // cache:"reload" = siempre de internet, nunca la copia de unos minutos
    // que guarda el navegador (si no, la versión nueva quedaba con archivos viejos).
    caches.open(CACHE_NAME).then((cache) =>
      cache.addAll(ARCHIVOS_BASE.map((u) => new Request(u, { cache: "reload" })))),
    asegurarFijos()
  ]));
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(
    caches.keys().then((nombres) =>
      Promise.all(
        nombres.filter((n) => n !== CACHE_NAME && n !== CACHE_FIJOS).map((n) => caches.delete(n))
      )
    )
  );
  self.clients.claim();
});

/* Estrategia "rápido primero": la app se abre al instante con lo que ya está
   guardado en el celular y, en segundo plano, se trae la versión nueva de
   cada archivo para la próxima vez. Cuando se publica una versión (cambia
   CACHE_NAME), este archivo se instala solo y deja todo listo.
   Los pedidos al servidor (Apps Script) nunca se guardan: van directo. */
self.addEventListener("fetch", (event) => {
  const req = event.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.hostname.endsWith("script.google.com") || url.hostname.endsWith("googleusercontent.com")) return;

  const esPagina = req.mode === "navigate";
  event.respondWith((async () => {
    const cache = await caches.open(CACHE_NAME);
    const guardado = esPagina
      ? (await cache.match("./index.html")) || (await cache.match("./"))
      : (await cache.match(req, { ignoreSearch: true })) || (await caches.match(req, { ignoreSearch: true, cacheName: CACHE_FIJOS }));
    // Archivos de la app ya guardados: directo, sin volver a pedirlos (cada
    // versión nueva cambia CACHE_NAME y se instalan todos frescos). Así la
    // señal del celular queda libre para los datos del servidor.
    if (guardado && !esPagina) return guardado;
    const fresco = esPagina
      ? fetch("./index.html", { cache: "no-cache" })
      : fetch(new Request(req, { cache: "no-cache" }));
    const deRed = fresco.then((resp) => {
      if (resp && (resp.ok || resp.type === "opaque") && !esPagina) cache.put(req, resp.clone());
      if (resp && resp.ok && esPagina) cache.put("./index.html", resp.clone());
      return resp;
    }).catch(() => null);
    if (guardado) {
      event.waitUntil(deRed);
      return guardado;
    }
    return (await deRed) || Response.error();
  })());
});
