# Notas del proyecto — App de Mantenimiento Chan Chan Amaryl

PWA (app instalable desde el navegador) para registrar actividades de mantenimiento,
historial de fallas, solicitudes y requerimientos de materiales. Publicada en
GitHub Pages: https://bladimirea28-spec.github.io/app-mantenimiento-chanchan/

Responsable: Bladimir (bladimirea28-spec)

## Estructura de archivos

```
index.html            → Solo el HTML de las pantallas (+ script mínimo del modo oscuro)
manifest.json         → Datos de instalación de la PWA (nombre, ícono, colores)
sw.js                 → Service worker: caché para uso sin internet
icon-192.png / icon-512.png → Íconos de la app
css/estilos.css       → Todos los estilos (colores, botones, tarjetas, modo oscuro)
img/logo.png          → Logo Chan Chan Amaryl (antes estaba incrustado en base64)
datos/equipos.js      → Catálogo de equipos (EQUIPOS) — 154 equipos con código CECO
datos/materiales.js   → Catálogo de materiales (CATALOGO_MATERIALES) — 1748 materiales
js/config.js          → ID de dispositivo, indicador de carga, URL del Apps Script
                        (DEFAULT_SYNC_URL), llamarServidor(), modo oscuro
js/almacenamiento.js  → Base de datos local del celular (IndexedDB)
js/navegacion-login.js→ Cambio de pantallas, login, técnico responsable,
                        autoregistro, registro de operadores, campos "Otros"
js/actividades.js     → Autocompletado de equipos, Actividades de Mantenimiento,
                        duración automática, integrantes, evidencia fotográfica
js/fallas.js          → Historial de Fallas y Fallas Abiertas (ver/resolver)
js/entrada.js         → Intro animada "Diagnóstico" (verde claro). Se carga justo
                        después del #splash, antes que el resto de la app
js/exportar-excel.js  → Botones "⬇ Excel" de cada apartado y "Exportar todo"
                        (tablas limpias para Power BI)
js/requerimientos.js  → Requerimientos de materiales, borrador local, mis requerimientos
js/sincronizacion.js  → Envío de registros a Google Sheets
js/admin.js           → Panel de administración, análisis por período y gráficos,
                        modal, PIN, ver/editar/eliminar actividades y requerimientos
js/inicio.js          → Toast, indicador de conexión y arranque de la app (iniciar())
datos/checklists.js   → Formatos de checklist diario (CHECKLISTS): puntos, equipos,
                        horómetro/km. Agregar un formato = copiar un bloque.
js/checklists.js      → Checklist diario: llenar, vista semanal, visto bueno y
                        Excel (las NC crean falla sola en el servidor)
datos/planes-mantenimiento.js → GENERADO desde el Excel de control con
                        herramientas/generar_planes_mtto.py (no editar a mano)
plantillas/CONTROL_MANTENIMIENTO.xlsx → copia exacta del Excel de control,
                        usada como plantilla para exportar
js/control-mantenimiento.js → Estado de unidades (semáforo), alertas en el
                        inicio, registrar preventivo/correctivo, punto de partida
js/excel-control.js   → Llena la plantilla (REGISTRO, EQUIPOS, CONSULTA,
                        FORMATO) escribiendo en el XML, sin tocar el diseño
```

## Reglas importantes al editar

1. **El orden de los `<script>` en index.html importa.** Primero los datos, luego
   los módulos, y `js/inicio.js` siempre al final (arranca la app).
2. Todos los archivos JS comparten variables y funciones globales (no son módulos ES).
   No declarar dos veces la misma variable (`let`/`const`) en archivos distintos.
3. Si agregas un archivo nuevo: añádelo en index.html **y** en la lista
   `ARCHIVOS_BASE` de `sw.js`.
4. Cada vez que publiques cambios, sube la versión en `sw.js`
   (`mantenimiento-chanchan-v2` → `v3`…) para que los celulares tomen la versión nueva.
5. Para actualizar catálogos (equipos/materiales) solo se toca la carpeta `datos/`.
6. **Todo dato que venga del usuario o del servidor y se pinte con `innerHTML`
   pasa por `esc()`** (en `js/config.js`). Para pasar un valor a un `onclick`
   usar `${jsArg(valor)}` sin comillas, y para links/imágenes `urlSegura()`.
7. El PIN de "Registros de mantenimiento" se guarda como huella SHA-256
   (`PIN_REGISTROS_MTTO_SHA256` en `js/admin.js`), nunca el número tal cual.

## Servidor (Apps Script)

- El código está en `apps-script/Codigo.gs`, **solo en esta PC** (`.gitignore`):
  tiene DNI reales y el ID de la hoja, y el repositorio es público.
- Para probar cambios sin tocar la hoja real: abrir la app en un servidor
  local y cargar `apps-script/simulador-prueba.js` (instrucciones dentro).
- Sesiones: `login`, `autoregistro` y `registrar_operador` devuelven un
  `token`; la app lo guarda en `sesion_activa.token` y lo manda en cada
  pedido. El servidor saca DNI/nombre/rol del token (hoja SESIONES guarda
  solo su SHA-256). Si responde `sesion_invalida`, la app vuelve al login.
- PIN personal: se entra con DNI + PIN (4 a 6 números). Quien no tiene PIN
  lo crea al entrar (`crear_pin` → ventana "Crea tu PIN personal"); en los
  registros se pide junto con el DNI. USUARIOS guarda solo `PIN_SHA256` +
  `PIN_SAL`. 5 errores bloquean 15 min. El admin puede "Restablecer PIN"
  en Panel > Dispositivos. Las reglas del PIN están en `errorPin` (igual en
  `js/navegacion-login.js` y en `Codigo.gs`).
- Checklist diario (2026-10-15): trimotos (MTTO 024 6 02, km), tractor
  agrícola (MTTO 026 9 01, horómetro) e implemento Jacto (MTTO 026 8 02,
  horómetro). Hojas CHECKLISTS, CHECKLIST_DETALLE y CHECKLIST_VISTO_BUENO.
  Visto bueno semanal: "area" (jefe de área o admin) y "mantenimiento"
  (admin). El Jacto aún no está en datos/equipos.js: se escribe a mano.
- Control de mantenimiento (2026-10-18): planes del Excel "CONTROL DE
  MANTENIMIENTO" (16 unidades, 13 planes). Lectura actual = la mayor entre
  checklists, mantenimientos y punto de partida. Aviso: 100 km / 15 h / 15
  días antes (AVISO_POR_CONTROL, o el que ponga el admin por unidad). Hojas:
  MANTENIMIENTOS, MTTO_MATERIALES, MTTO_INSPECCION, MTTO_PARAMETROS. Cada
  mantenimiento crea su fila en ACTIVIDADES_MTTO con N° OT. NO OK en la
  inspección y NC en checklists crean falla automática.
  Si cambia el Excel de control: correr herramientas/generar_planes_mtto.py.
- Velocidad (2026-10-18): sw.js usa "rápido primero" (abre con lo guardado y
  actualiza en segundo plano; subir CACHE_NAME al publicar). XLSX, JSZip,
  materiales.js y planes-mantenimiento.js se cargan bajo demanda con
  asegurarXLSX / asegurarJSZip / asegurarMateriales / asegurarPlanesMtto
  (js/config.js): no volver a ponerlos como <script> en index.html. Las fotos
  se reducen a 1600 px JPEG 75 % en archivoABase64. En el servidor: libroDatos()
  y CacheService para sesiones y usuarios (invalidar al escribir USUARIOS).
- Dashboard admin "Control de mantenimiento": js/dashboard-control.js.
- Fechas: usar siempre fechaPE() (dd/mm/yyyy con dos dígitos), no
  toLocaleDateString, para que coincidan con lo que devuelve el servidor.
- Los números de OT (`OTM-`) y falla (`F-`) los asigna el servidor; la
  columna `ID_UNICO` evita duplicados cuando un registro llega dos veces.

## Backend actual

- Google Sheet **BD_Mantenimiento_ChanChan** + Apps Script desplegado como aplicación web.
- Pestañas principales: ACTIVIDADES_MTTO, HISTORIAL_FALLAS, USUARIOS.
- Fotos se suben a Drive y se guarda el link en la hoja.
- La URL del Apps Script está en `js/config.js` (`DEFAULT_SYNC_URL`).

## Pendiente / próximos pasos

- Base de datos: **solo Google Sheets** (desde 04/11/2026). Se dejó de usar
  Power Apps / Dataverse / Power Automate. Volver a conectar algo de Microsoft o
  de la empresa solo si TI lo aprueba y lo configura con sus propias cuentas.
- Power BI, cuando se quiera: conectarlo directo a la hoja de Google.

## Ingreso y celulares (v25, servidor v28)

- Siempre: intro → pantalla de ingreso → inicio. El celular recuerda hasta 3
  cuentas (`cuentas_guardadas` en localStorage, con su token; nunca el PIN):
  tocar el nombre + Ingresar entra con un toque, también sin señal. El PIN se
  pide solo la primera vez en ese celular o si la sesión venció.
- Servidor: una cuenta puede tener sesión en hasta `MAX_CELULARES` (3)
  celulares. El admin libera uno en Panel → Dispositivos.
- Excel para Power BI: una tabla por hoja desde A1, fechas reales, códigos como
  texto, nombres de columnas fijos (agregar columnas nuevas siempre al final) y
  nombre de archivo fijo (ChanChan_*.xlsx).

## Historial

- 2026-10-04: index.html (466 KB, 4079 líneas) dividido en archivos separados
  (CSS, 10 módulos JS, catálogos de datos y logo como PNG). Funcionamiento verificado
  igual al original. index.html quedó en ~67 KB.
- 2026-11-06 (v25): se quitó el módulo de solicitudes; checklists del admin por
  semana/mes con gráfico de observaciones; Excel por apartado; intro
  "Diagnóstico" fluida; ingreso con cuentas guardadas y tope de 3 celulares.
- 2026-12-07 (v29, solo app): fluidez. Intro: cada capa del engranaje que
  aparece es su propio `<svg>` (opacidad animada por la tarjeta de video),
  arranca tras el primer cuadro pintado, el % 0→100 sube parejo dibujado en el
  lienzo del Worker, y final quieto 1 s. index.html ya no tiene `<script src>`
  de la app: un cargador los precarga y los ejecuta (en orden) cuando la intro
  avisa `entradaDibujada` (0,7 s) — respaldo a los 1,5 s. Luces navideñas:
  brillo/titileo en capas HTML (antes se redibujaban 30 SVG en cada cuadro).
  sw.js: íconos y librerías CDN en `CACHE_FIJOS` (no se bajan en cada
  versión). Versión nueva: ya no recarga delante del usuario; se cambia al
  salir de la app (visibilitychange) sin intro (`sin_intro`) y vuelve a entrar
  con la misma cuenta (`reentrar_dni`).
- 2026-12-07 (v28, solo app): celular liviano — al enviarse un registro se
  quitan sus fotos base64 del celular (quedan en Drive; se guarda `fotos_n`
  para el 📷), y una vez por celular se limpian los ya enviados
  (`aligerarRegistrosEnviados`). Conexión con tiempo límite (`fetchConTiempo`:
  45 s consultas, 120 s envíos) y el envío se detiene al primer registro sin
  respuesta (antes esperaba con cada uno). Se envía el más antiguo primero.
  Navidad en el encabezado del inicio (`decorarNavidad` en js/movimiento.js +
  "Navidad en el inicio" en estilos.css): gorrito en la esquina del logo,
  focos que titilan y un poco de nieve. Se activa sola del 1 dic al 6 ene.
  Cuatrimoto 04105 (Honda N°3) con horómetro (servidor v31): `AJUSTES_UNIDAD`
  en js/control-mantenimiento.js (PM cada 100 h, aviso a 20 h, el horómetro
  vuelve a 0 tras cada PM: cuenta la mayor lectura de checklists con fecha
  posterior al último preventivo) y `UNIDADES_HOROMETRO_REINICIA` en
  Codigo.gs. Su checklist pide horómetro (`lecturaPorEquipo` VL005). Se
  corrigió en la hoja el PM del 04/12 (OTM-000010: 1000 KM → 100 H).
  Tractor: "¿Abasteciste combustible?" + galones (`pideCombustible`), columnas
  ABASTECIO y GALONES al final de CHECKLISTS y del Excel. Pendiente: la
  plantilla Excel de control aún trata a 04105 por km.
- 2026-10-14: seguridad en la app: textos limpiados con esc()/jsArg()/urlSegura()
  en todas las listas y en el panel admin (evita que un texto ejecute código),
  PIN guardado como SHA-256, sw.js v3 y sin cachear los POST al servidor.
  Pendiente en el Apps Script: validar de verdad al admin (hoy basta enviar
  su DNI), revisar qué devuelve "cupos" y "listado_fallas_abiertas" sin login,
  y evitar duplicados si un registro se reenvía.
