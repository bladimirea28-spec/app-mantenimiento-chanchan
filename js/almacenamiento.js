/* ============ ALMACENAMIENTO LOCAL (IndexedDB) ============ */
let db;
const DB_NAME = "mantenimiento_chanchan";
const DB_VERSION = 5;

function abrirDB(){
  return new Promise((resolve,reject)=>{
    const req = indexedDB.open(DB_NAME, DB_VERSION);
    req.onupgradeneeded = (e)=>{
      const d = e.target.result;
      if(!d.objectStoreNames.contains("actividades")){
        d.createObjectStore("actividades",{keyPath:"id"});
      }
      if(!d.objectStoreNames.contains("fallas")){
        d.createObjectStore("fallas",{keyPath:"id"});
      }
      if(!d.objectStoreNames.contains("requerimientos")){
        d.createObjectStore("requerimientos",{keyPath:"id"});
      }
      if(!d.objectStoreNames.contains("checklists")){
        d.createObjectStore("checklists",{keyPath:"id"});
      }
      if(!d.objectStoreNames.contains("mantenimientos")){
        d.createObjectStore("mantenimientos",{keyPath:"id"});
      }
      // Última respuesta del servidor de cada consulta (para abrir al instante).
      if(!d.objectStoreNames.contains("respuestas")){
        d.createObjectStore("respuestas",{keyPath:"k"});
      }
    };
    req.onsuccess = (e)=>{ db = e.target.result; resolve(db); };
    req.onerror = (e)=> reject(e);
  });
}

function guardarEnStore(store, obj){
  return new Promise((resolve,reject)=>{
    const tx = db.transaction(store,"readwrite");
    tx.objectStore(store).put(obj);
    tx.oncomplete = ()=>resolve();
    tx.onerror = (e)=>reject(e);
  });
}

function borrarDeStore(store, id){
  return new Promise((resolve,reject)=>{
    const tx = db.transaction(store,"readwrite");
    tx.objectStore(store).delete(id);
    tx.oncomplete = ()=>resolve();
    tx.onerror = (e)=>reject(e);
  });
}

function leerRespuestaGuardada(k){
  return new Promise(resolve => {
    try{
      const req = db.transaction("respuestas","readonly").objectStore("respuestas").get(k);
      req.onsuccess = () => resolve(req.result || null);
      req.onerror = () => resolve(null);
    }catch(e){ resolve(null); }
  });
}
function guardarRespuesta(obj){
  try{ db.transaction("respuestas","readwrite").objectStore("respuestas").put(obj); }catch(e){}
}
function borrarRespuestasGuardadas(){
  try{ db.transaction("respuestas","readwrite").objectStore("respuestas").clear(); }catch(e){}
}

/* ============ CELULAR LIVIANO ============
   Las fotos van en el registro como texto (base64, ~300 KB cada una). Una
   vez enviado, ya están en Drive y en la hoja: guardarlas también en el
   celular solo lo llenaba y ponía lenta la app (se leen todas cada minuto
   para contar pendientes). Por eso, al enviarse, se quitan y queda solo
   cuántas eran (fotos_n). Lo pendiente de enviar nunca se toca. */
function aligerarRegistro(r){
  if(!r || !r.sincronizado) return false;
  let cambio = false;
  if(Array.isArray(r.fotos) && r.fotos.some(f => String(f).startsWith("data:"))){
    r.fotos_n = r.fotos.length;
    r.fotos = [];
    cambio = true;
  }
  if(Array.isArray(r.items)) r.items.forEach(it => {
    if(it && typeof it.foto === "string" && it.foto.startsWith("data:")){ it.foto = null; it.tenia_foto = true; cambio = true; }
  });
  return cambio;
}
function cantidadFotos(r){
  return (r && (r.fotos_n || (Array.isArray(r.fotos) ? r.fotos.length : 0))) || 0;
}
/* Una sola vez por celular: aligera lo que ya se había enviado antes de v28. */
async function aligerarRegistrosEnviados(){
  if(localStorage.getItem("fotos_aligeradas") === "1") return;
  let n = 0;
  for(const store of ["actividades", "fallas", "requerimientos", "checklists", "mantenimientos"]){
    for(const r of await leerStore(store)){
      if(aligerarRegistro(r)){ await guardarEnStore(store, r); n++; }
    }
  }
  localStorage.setItem("fotos_aligeradas", "1");
  if(n) console.log("Fotos ya enviadas quitadas del celular en " + n + " registro(s).");
}

function leerStore(store){
  return new Promise((resolve,reject)=>{
    const tx = db.transaction(store,"readonly");
    const req = tx.objectStore(store).getAll();
    req.onsuccess = ()=>resolve(req.result.sort((a,b)=>b.creado-a.creado));
    req.onerror = (e)=>reject(e);
  });
}

