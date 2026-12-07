/* ============ TOAST ============ */
let toastTimeout;
function mostrarToast(msg, exito){
  const t = document.getElementById("toast");
  document.getElementById("toast-txt").textContent = msg;
  t.querySelector("svg").style.color = exito ? "#6FCF97" : "#E8A93B";
  t.classList.add("mostrar");
  clearTimeout(toastTimeout);
  toastTimeout = setTimeout(()=> t.classList.remove("mostrar"), 2600);
}

/* ============ CONEXIÓN ============ */
function actualizarEstadoConexion(){
  const el = document.getElementById("indicador-conexion");
  const txt = document.getElementById("txt-conexion");
  if(!el) return;
  if(navigator.onLine){
    el.classList.remove("offline");
    txt.textContent = "En línea";
  }else{
    el.classList.add("offline");
    txt.textContent = "Sin conexión";
  }
}
window.addEventListener("online", actualizarEstadoConexion);
window.addEventListener("offline", actualizarEstadoConexion);

/* ============ INICIO ============ */
(async function iniciar(){
  mostrarCargando();
  try{
    await abrirDB();
    iniciarAutocompleteEquipo("mtto-equipo","mtto-equipo-lista");
    iniciarAutocompleteEquipo("falla-equipo","falla-equipo-lista");
    iniciarAutocompleteEquipo("oper-falla-equipo","oper-falla-equipo-lista");
    iniciarAutocompleteMaterial();
    iniciarAutocompleteEquipo("req-item-equipo","req-item-equipo-lista");
    iniciarFotoItemRequerimiento();
    iniciarFotoInput("mtto","mtto-foto-camara","mtto-foto-previews");
    iniciarFotoInput("mtto","mtto-foto-galeria","mtto-foto-previews");
    iniciarFotoInput("falla","falla-foto-camara","falla-foto-previews");
    iniciarFotoInput("falla","falla-foto-galeria","falla-foto-previews");
    iniciarFotoInput("falla_operador","oper-falla-foto-camara","oper-falla-foto-previews");
    iniciarFotoInput("falla_operador","oper-falla-foto-galeria","oper-falla-foto-previews");
    iniciarFotoInput("checklist","chk-foto-camara","chk-foto-previews");
    iniciarFotoInput("checklist","chk-foto-galeria","chk-foto-previews");
    iniciarFotoInput("mantenimiento","mto-foto-camara","mto-foto-previews");
    iniciarFotoInput("mantenimiento","mto-foto-galeria","mto-foto-previews");
    document.getElementById("resolver-hora-fin").addEventListener("change", actualizarDuracionResolver);
    document.getElementById("mtto-fechahora-inicio").addEventListener("change", actualizarDuracionMtto);
    document.getElementById("mtto-fechahora-fin").addEventListener("change", actualizarDuracionMtto);
    document.getElementById("mtto-total-horas").addEventListener("input", ()=>{ mttoHorasEditadoManual = true; });
    actualizarEstadoConexion();
    prepararIngreso();   // siempre: intro → ingreso (cuentas guardadas o DNI + PIN) → inicio
    // Lo que va al servidor espera a que termine la intro, para que no la trabe.
    (window.entradaCerrada || Promise.resolve()).then(() => {
      cargarTecnicosResponsables();
      setTimeout(() => aligerarRegistrosEnviados().catch(e => console.log("Aligerar:", e)), 3000);
    });

    mostrarVersionApp();
    ocultarCargando();   // la app ya se puede usar; lo de abajo va por detrás
    ocultarSplash();
    if("serviceWorker" in navigator){
      // Versión nueva instalada: nunca se recarga delante del usuario (eso
      // repetía la intro en pleno uso). Se cambia sola cuando sale de la app
      // (pasa a otra app o apaga la pantalla) sin un formulario a medias, y al
      // volver ya está la versión nueva, sin intro. Si no sale, la próxima vez
      // que abra la app ya entra con la nueva.
      const habiaVersion = !!navigator.serviceWorker.controller;
      let pendiente = false;
      const recargarSiSeFue = () => {
        if(!pendiente || document.visibilityState !== "hidden") return;
        const activa = document.querySelector(".pantalla.activa");
        if(activa && esPantallaFormulario(activa.id)) return;
        pendiente = false;
        try{
          sessionStorage.setItem("sin_intro", "1");
          // Si estaba adentro, al volver entra directo con la misma cuenta.
          const s = JSON.parse(localStorage.getItem("sesion_activa") || "null");
          if(s && s.dni) sessionStorage.setItem("reentrar_dni", s.dni);
        }catch(e){}
        location.reload();
      };
      navigator.serviceWorker.addEventListener("controllerchange", () => {
        if(!habiaVersion) return;
        pendiente = true;
        recargarSiSeFue();
      });
      document.addEventListener("visibilitychange", recargarSiSeFue);
      try{ await navigator.serviceWorker.register("sw.js"); }
      catch(e){ console.log("No se pudo registrar el service worker (normal si se abre como archivo local):", e); }
    }
  }finally{
    ocultarCargando();
    ocultarSplash();
  }
})();
