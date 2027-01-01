/* Talentos del Sur · Service worker: red primero (siempre la versión más nueva), caché como respaldo sin conexión */
const CACHE = 'tds-v20';
const CORE = ['./', 'index.html', 'app.html', 'registro.html', 'css/theme.css', 'css/app.css', 'css/pro.css', 'css/tds.css', 'css/diseno.css', 'assets/fonts/figtree.woff2', 'assets/fonts/titular.woff2', 'js/hoy.js', 'js/buscar.js', 'css/registro.css', 'js/config.js', 'js/calculo.js', 'js/oms.js', 'js/crecimiento.js', 'js/nutricion.js', 'js/core.js', 'js/instalar.js', 'js/cobros-plan.js', 'js/cobros.js', 'js/telefono.js', 'js/lugares.js', 'js/demo.js', 'js/demo-admin.js', 'js/nomina-calculo.js', 'js/nomina.js', 'js/nomina-conceptos.js', 'js/informe-calculo.js', 'js/informes.js', 'js/cartas-texto.js', 'js/cartas.js', 'js/gastos.js', 'js/alineacion.js', 'js/equipo.js', 'equipo.html', 'js/legal.js', 'js/share.js', 'js/pdf.js', 'js/registro.js', 'js/app.js', 'js/atletas.js', 'js/cumples.js', 'js/urgencia.js', 'js/revision.js', 'js/patrocinadores.js', 'js/firma.js', 'js/cuentas.js', 'js/torneos.js', 'js/documentos.js', 'js/app-deportivo.js', 'js/familia.js', 'js/plan-datos.js', 'js/demo-plan.js', 'js/pizarra.js', 'js/plan.js', 'js/plan-cancha.js', 'js/plan-mas.js', 'js/grupo-datos.js', 'js/inv-datos.js', 'js/org-datos.js', 'js/demo-grupo.js', 'js/grupo.js', 'js/inventario.js', 'js/organigrama.js', 'js/sistema.js', 'vendor/jspdf.umd.min.js', 'vendor/qrcode.js', 'assets/escudo.png', 'assets/escudo-256.png', 'assets/icon-192.png', 'assets/icon-180.png'];
self.addEventListener('install', e => { e.waitUntil(caches.open(CACHE).then(c => c.addAll(CORE)).catch(() => {})); self.skipWaiting(); });
self.addEventListener('activate', e => { e.waitUntil(caches.keys().then(ks => Promise.all(ks.filter(k => k !== CACHE).map(k => caches.delete(k))))); self.clients.claim(); });
self.addEventListener('fetch', e => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || u.origin !== location.origin || u.pathname.startsWith('/api/')) return; // Firebase y otros servicios van directo a la red
  const red = fetch(e.request).then(r => { if (r.ok) { const cp = r.clone(); caches.open(CACHE).then(c => c.put(e.request, cp)); } return r; });
  // Con señal débil no se queda en blanco: a los 4 segundos usa la copia guardada
  const copia = () => caches.match(e.request, { ignoreSearch: e.request.mode === 'navigate' });
  const espera = new Promise(ok => setTimeout(() => copia().then(r => r && ok(r)), 4000));
  e.respondWith(Promise.race([red, espera]).catch(() => copia().then(r => r || Response.error())));
});
