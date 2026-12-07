/* ============ MOVIMIENTO (transiciones elegantes y rápidas) ============
   - Cambio de pantalla: adelante entra desde la derecha, al volver desde la
     izquierda; las pantallas principales (inicio, pestañas) solo aparecen.
   - Cascada: al entrar, las tarjetas aparecen una tras otra (solo en ese
     momento; lo que llega después del servidor se pinta sin repetirlo).
   - Números que cuentan en el inicio y el dashboard.
   Todo dura ~0.25 s y usa solo transform/opacity: no frena la app. */

const SIN_MOVIMIENTO = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
const PANTALLAS_PRINCIPALES = ["pantalla-login", "pantalla-menu", "pantalla-admin", "pantalla-fallas-abiertas", "pantalla-perfil"];
let historialPantallas = [];
let _timerCascada = null;
const _scrollPorPantalla = {};

/* Se llama desde irA() con la pantalla nueva y la que estaba antes. */
function animarEntradaPantalla(id, anterior){
  const el = document.getElementById(id);
  if(!el || id === anterior) return;
  if(anterior) _scrollPorPantalla[anterior] = window.scrollY;
  let clase;
  const i = historialPantallas.lastIndexOf(id);
  if(PANTALLAS_PRINCIPALES.indexOf(id) !== -1){
    historialPantallas = [id];
    clase = "entra-suave";
  }else if(i !== -1){
    historialPantallas = historialPantallas.slice(0, i + 1);
    clase = "entra-atras";
  }else{
    historialPantallas.push(id);
    clase = "entra-adelante";
  }
  // Al volver se regresa a donde estaba; al avanzar, arriba.
  window.scrollTo(0, 0);
  if(clase === "entra-atras" && _scrollPorPantalla[id]){
    const y = _scrollPorPantalla[id];
    setTimeout(() => window.scrollTo(0, y), 40);   // cuando la lista ya se pintó
  }
  if(SIN_MOVIMIENTO) return;
  el.classList.remove("entra-adelante", "entra-atras", "entra-suave");
  void el.offsetWidth;   // reinicia la animación aunque sea la misma clase
  el.classList.add(clase, "cascada");
  el.addEventListener("animationend", function fin(e){
    if(e.target !== el) return;
    el.classList.remove(clase);
    el.removeEventListener("animationend", fin);
  });
  // La cascada vale solo al entrar: lo que se pinte después ya no se anima.
  clearTimeout(_timerCascada);
  _timerCascada = setTimeout(() => el.classList.remove("cascada"), 650);
}

/* ¿La pantalla acaba de entrar? (para animar números solo en ese momento) */
function recienEntrada(el){ return !!el && !SIN_MOVIMIENTO && !!el.closest(".cascada"); }

/* Los números enteros (ej. "12") suben contando desde 0. */
function animarNumeros(raiz){
  if(!raiz || !recienEntrada(raiz)) return;
  raiz.querySelectorAll(".kpi-valor, .resumen-tile .num, .mtto-chip b").forEach(el => {
    const texto = el.textContent.trim();
    if(!/^\d{1,5}$/.test(texto)) return;
    const meta = Number(texto);
    if(meta < 2) return;
    const t0 = performance.now(), dur = 520;
    const paso = ahora => {
      const p = Math.min(1, (ahora - t0) / dur);
      if(el.textContent.trim() !== texto && p > 0 && el.dataset.contando !== "1") return;   // alguien lo cambió
      el.dataset.contando = "1";
      el.textContent = String(Math.round(meta * (1 - Math.pow(1 - p, 3))));
      if(p < 1) requestAnimationFrame(paso); else { el.textContent = texto; delete el.dataset.contando; }
    };
    requestAnimationFrame(paso);
  });
}

/* La entrada animada (y ocultarSplash) está en js/entrada.js. */

/* ============ NAVIDAD (del 1 de diciembre al 6 de enero) ============
   Solo en el encabezado del inicio: gorrito en el logo, tira de focos que
   titilan y un poco de nieve. Fuera de esas fechas no aparece nada y no hay
   que quitar nada a mano. Todo es SVG/CSS: no pesa ni frena la app. */
function esTemporadaNavidad(fecha){
  const d = fecha || new Date();
  return d.getMonth() === 11 || (d.getMonth() === 0 && d.getDate() <= 6);
}

function decorarNavidad(){
  const placa = document.querySelector("#pantalla-menu .placa");
  if(!placa || placa.classList.contains("navidad") || !esTemporadaNavidad()) return;
  placa.classList.add("navidad");

  // Gorrito: fuera de .logo-caja (que recorta lo que sobresale).
  const logo = placa.querySelector(".logo-caja");
  if(logo){
    const marco = document.createElement("div");
    marco.className = "logo-navidad";
    logo.parentNode.insertBefore(marco, logo);
    marco.appendChild(logo);
    marco.insertAdjacentHTML("beforeend",
      `<svg class="gorro-navidad" viewBox="0 0 38 32" aria-hidden="true"><path d="M5 25 C9 12 18 3 30 4 C27 9 27 15 30 21 Z" fill="#C8242B"/><path d="M30 4 C34 6 35 10 33 13" fill="none" stroke="#C8242B" stroke-width="4" stroke-linecap="round"/><circle cx="33" cy="15" r="4" fill="#fff"/><rect x="2" y="22" width="31" height="8" rx="4" fill="#fff"/></svg>`);
  }

  // Nieve: pocos copos, solo dentro del encabezado.
  let copos = "";
  for(let i = 0; i < 16; i++){
    const tam = 2 + (i * 7) % 3;
    copos += `<span style="width:${tam}px;height:${tam}px;left:${(i * 37) % 100}%;opacity:${(0.55 + (i % 4) * 0.12).toFixed(2)};animation-duration:${5 + (i * 13) % 5}s;animation-delay:${-((i * 1.7) % 8).toFixed(1)}s"></span>`;
  }
  placa.insertAdjacentHTML("afterbegin", `<div class="nieve-navidad" aria-hidden="true">${copos}</div>`);

  // Tira de focos redondeados colgando en 3 curvas.
  const COLORES = [["#FF3B3B","#B3121B"], ["#FFC233","#C98A00"], ["#3D9BFF","#1257B8"], ["#3FD46B","#16893A"], ["#FF8A1F","#C45A00"]];
  const ANCHO = 360, CURVAS = 3, FOCOS = 15, Y0 = 2, CAIDA = 9;
  const alturaEn = x => { const t = (x * CURVAS) % 1; return Y0 + CAIDA * 4 * t * (1 - t); };
  const pendienteEn = x => { const t = (x * CURVAS) % 1; return CAIDA * 4 * (1 - 2 * t) * CURVAS / ANCHO; };
  let cable = `M0 ${Y0}`, cable2 = `M0 ${Y0 + 1.2}`;
  for(let s = 0; s < CURVAS; s++){
    const a = s * ANCHO / CURVAS, b = (s + 1) * ANCHO / CURVAS, m = (a + b) / 2;
    cable += ` Q${m} ${Y0 + CAIDA * 2} ${b} ${Y0}`;
    cable2 += ` Q${m + 3} ${Y0 + CAIDA * 2 + 1} ${b} ${Y0 + 1.2}`;
  }
  let focos = "";
  for(let i = 0; i < FOCOS; i++){
    const x = (i + 0.5) / FOCOS, c = COLORES[i % COLORES.length], id = "fn" + i;
    const angulo = Math.atan(pendienteEn(x)) * 180 / Math.PI * 0.35 + ((i % 3) - 1) * 6;
    focos += `<div class="foco-navidad" style="left:${(x * 100).toFixed(2)}%;top:${(alturaEn(x) - 1).toFixed(1)}px;transform:rotate(${angulo.toFixed(1)}deg);--d:${(2.2 + ((i * 7) % 11) / 5).toFixed(1)}s;--r:${-((i * 1.3) % 4).toFixed(1)}s">
      <svg viewBox="-12 -2 36 38"><defs>
        <radialGradient id="${id}h"><stop offset="0" stop-color="${c[0]}" stop-opacity=".75"/><stop offset="1" stop-color="${c[0]}" stop-opacity="0"/></radialGradient>
        <radialGradient id="${id}v" cx=".36" cy=".38" r=".72"><stop offset="0" stop-color="#fff" stop-opacity=".9"/><stop offset=".25" stop-color="${c[0]}"/><stop offset="1" stop-color="${c[1]}"/></radialGradient>
      </defs>
      <circle class="halo" cx="6" cy="13.5" r="15" fill="url(#${id}h)"/>
      <rect x="3.4" y="0" width="5.2" height="6" rx="1.2" fill="#0F2A17"/><rect x="3.4" y="1.6" width="5.2" height="0.8" fill="#24502F"/>
      <path class="vidrio" d="M6 5.5 C10.8 5.8 12 10.5 11 14.5 C10.1 18 8.2 20 6 20 C3.8 20 1.9 18 1 14.5 C0 10.5 1.2 5.8 6 5.5 Z" fill="url(#${id}v)"/>
      <ellipse cx="4.2" cy="10.5" rx="1.3" ry="2.4" fill="#fff" opacity=".55" transform="rotate(25 4.2 10.5)"/></svg></div>`;
  }
  placa.insertAdjacentHTML("beforeend", `<div class="luces-navidad" aria-hidden="true">
    <svg class="cable" viewBox="0 0 ${ANCHO} 40" preserveAspectRatio="none"><path d="${cable}" fill="none" stroke="#0B2212" stroke-width="1.6" vector-effect="non-scaling-stroke"/><path d="${cable2}" fill="none" stroke="#2C5E38" stroke-width="1" stroke-dasharray="3 3" vector-effect="non-scaling-stroke"/></svg>
    ${focos}</div>`);
}
decorarNavidad();
