/* ==========================================================================
   Envío de cobros (función de Vercel).
   · Cada mañana la llama el programador de Vercel (vercel.json) con CRON_SECRET.
   · El panel la llama con la sesión de un administrador.
   · Sin credenciales solo responde qué servicios están conectados.
   Las claves viven en las variables de entorno de Vercel, nunca en el código.
   ========================================================================== */
'use strict';
const crypto = require('crypto');
if (!globalThis.window) globalThis.window = globalThis;
require('../js/config.js');
const CFG = globalThis.CLUB_CONFIG, K = require('../js/calculo.js'), P = require('../js/cobros-plan.js');
const E = process.env, LIMITE_MS = 42000, MAX_CORREOS = 400;

const cuentaServicio = () => { try { return JSON.parse(E.FIREBASE_SERVICE_ACCOUNT || ''); } catch (e) { return null; } };
const urlBase = () => String(E.FIREBASE_DATABASE_URL || (CFG.FIREBASE || {}).databaseURL || '').replace(/\/$/, '');
const conexiones = () => ({ base: !!(cuentaServicio() && urlBase()), correo: !!(E.SMTP_USER && E.SMTP_PASS), whatsapp: !!(E.WHATSAPP_TOKEN && E.WHATSAPP_PHONE_ID), horario: !!E.CRON_SECRET });
const hoyClub = () => new Intl.DateTimeFormat('en-CA', { timeZone: P.ZONA }).format(new Date());

/* ── Base de datos ── */
let ficha = null;
async function acceso() {
  if (ficha && ficha.vence > Date.now()) return ficha.t;
  const s = cuentaServicio(), b = o => Buffer.from(JSON.stringify(o)).toString('base64url'), t = Math.floor(Date.now() / 1000), aud = s.token_uri || 'https://oauth2.googleapis.com/token';
  const base = b({ alg: 'RS256', typ: 'JWT' }) + '.' + b({ iss: s.client_email, aud, iat: t, exp: t + 3600, scope: 'https://www.googleapis.com/auth/firebase.database https://www.googleapis.com/auth/userinfo.email' });
  const r = await fetch(aud, { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ grant_type: 'urn:ietf:params:oauth:grant-type:jwt-bearer', assertion: base + '.' + crypto.sign('RSA-SHA256', Buffer.from(base), s.private_key).toString('base64url') }) });
  if (!r.ok) throw new Error('Firebase no aceptó la cuenta de servicio (' + r.status + ')');
  const j = await r.json(); ficha = { t: j.access_token, vence: Date.now() + 3000e3 }; return ficha.t;
}
async function db(metodo, ruta, valor, extra) {
  const r = await fetch(urlBase() + '/' + ruta + '.json', { method: metodo, headers: Object.assign({ Authorization: 'Bearer ' + await acceso(), 'Content-Type': 'application/json' }, extra), body: valor === undefined ? undefined : JSON.stringify(valor) });
  if (r.status === 412) return { ocupado: true };
  if (!r.ok) throw new Error('La base de datos respondió ' + r.status + ' en ' + ruta.split('/')[0]);
  return extra && extra['X-Firebase-ETag'] ? { valor: await r.json(), etag: r.headers.get('etag') } : r.json();
}
/* Aparta la familia antes de escribirle, para que dos envíos a la vez no la dupliquen */
async function apartar(f, forzar) {
  const ruta = 'cobros/envios/' + f.clave, a = await db('GET', ruta, undefined, { 'X-Firebase-ETag': 'true' }), v = a.valor || {};
  if (!forzar && v.fecha === f.hoy && !v.fallo) return false;
  if (v.enCurso && Date.now() - v.enCurso < 120000) return false;
  const r = await db('PUT', ruta, Object.assign({}, v, { enCurso: Date.now() }), { 'if-match': a.etag }); return r && r.ocupado ? false : { antes: v };
}

/* ── Quién llama ── */
const igual = (a, b) => { const x = crypto.createHash('sha256').update(a).digest(), y = crypto.createHash('sha256').update(b).digest(); return crypto.timingSafeEqual(x, y); };
async function quien(req) {
  const t = String(req.headers.authorization || '').replace(/^Bearer /, ''); if (!t) return null;
  if (E.CRON_SECRET && igual(t, E.CRON_SECRET)) return { cron: true, nombre: 'Envío automático' };
  let uid; try { const c = JSON.parse(Buffer.from(t.split('.')[1], 'base64url')); uid = c.user_id || c.sub; } catch (e) { return null; }
  if (!uid || /[^\w-]/.test(uid) || !urlBase()) return null;
  // Firebase valida la firma de la sesión: con un token falso esta lectura falla
  const r = await fetch(urlBase() + '/usuarios/' + uid + '.json?auth=' + encodeURIComponent(t)); if (!r.ok) return null;
  const u = await r.json(); return u && u.activo === true && ['super', 'admin'].includes(u.rol) ? { nombre: u.nombre || u.email, email: u.email } : null;
}

/* ── Canales ── */
let buzon = null;
function cartero() {
  if (!buzon) { const puerto = +E.SMTP_PORT || 465; buzon = require('nodemailer').createTransport({ host: E.SMTP_HOST || 'smtp.gmail.com', port: puerto, secure: puerto === 465, pool: true, maxConnections: 3, auth: { user: E.SMTP_USER, pass: String(E.SMTP_PASS).replace(/\s/g, '') }, connectionTimeout: 10000, socketTimeout: 20000 }); }
  return buzon;
}
const enviarCorreo = (para, m) => { const de = E.MAIL_FROM || E.SMTP_USER; return cartero().sendMail({ from: { name: CFG.CLUB.nombreCorto, address: de }, replyTo: E.MAIL_REPLY_TO || CFG.CLUB.email, to: para, subject: m.asunto, html: m.html, text: m.texto, headers: { 'List-Unsubscribe': '<mailto:' + (E.MAIL_REPLY_TO || CFG.CLUB.email) + '?subject=BAJA>', 'Auto-Submitted': 'auto-generated' } }); };
async function enviarWhatsApp(f) {
  const r = await fetch('https://graph.facebook.com/' + (E.WHATSAPP_VERSION || 'v24.0') + '/' + E.WHATSAPP_PHONE_ID + '/messages', { method: 'POST', headers: { Authorization: 'Bearer ' + E.WHATSAPP_TOKEN, 'Content-Type': 'application/json' }, body: JSON.stringify({ messaging_product: 'whatsapp', to: f.tel, type: 'template', template: { name: E.WHATSAPP_PLANTILLA || 'recordatorio_pago', language: { code: E.WHATSAPP_IDIOMA || 'es' }, components: [{ type: 'body', parameters: P.variables(f).map(text => ({ type: 'text', text })) }] } }) });
  if (!r.ok) { const j = await r.json().catch(() => ({})); throw new Error((j.error && j.error.message) || 'WhatsApp respondió ' + r.status); }
}

/* ── Envío ── */
async function correr({ claves, por, cron }) {
  const inicio = Date.now(), con = conexiones(), hoy = hoyClub(), reglas = Object.assign({}, P.REGLAS, await db('GET', 'config/privado/cobros'));
  if (cron && !reglas.activo) return { apagado: true };
  if (!con.correo && !con.whatsapp) return { error: 'Falta conectar el correo o WhatsApp' };
  let [pub, atletas, cuentas, reportes, envios] = await Promise.all(['config/publico', 'atletas', 'cuentas', 'reportesPago', 'cobros/envios'].map(r => db('GET', r)));
  pub = pub || {}; const ym = hoy.slice(0, 7), r = { fecha: hoy, ts: Date.now(), por, mensualidades: 0, correos: 0, whatsapp: 0, fallos: 0, faltan: 0 };

  // Mensualidades del mes: una sola vez por mes, y solo hasta el día en que vencen
  if (cron && reglas.generar && reglas.generado !== ym && +hoy.slice(8) <= (+pub.diaVence || CFG.FINANZAS.diaVence) && +pub.mensualidad > 0) {
    const m = K.mensualidades({ atletas, cuentas, cfg: Object.assign({}, CFG.FINANZAS, pub), perfiles: CFG.PERFILES, ym, por, ahora: Date.now() });
    await db('PATCH', '', Object.assign({ 'config/privado/cobros/generado': ym }, m.up)); r.mensualidades = m.n; if (m.n) cuentas = await db('GET', 'cuentas');
  }

  const club = P.club(CFG, pub), puede = f => (con.correo && f.correos.length) || (con.whatsapp && f.tel);
  const cola = P.plan({ atletas, cuentas, reportes, envios, reglas, hoy }).filter(f => (claves ? claves.includes(f.clave) && f.estado !== 'pausa' : f.estado === 'enviar') && puede(f));
  const una = async f => {
    const turno = await apartar(f, !!claves); if (!turno) return;
    const canal = {}, ya = turno.antes.fecha === f.hoy && turno.antes.fallo && !claves ? turno.antes.canal || {} : {};
    if (con.correo && f.correos.length) if (ya.correo === 'ok') canal.correo = 'ok'; else {
      // Un correo por persona, para no mostrarle a nadie la dirección de otro
      const m = P.correo(f, club), s = await Promise.allSettled(f.correos.map(c => enviarCorreo(c, m))), n = s.filter(x => x.status === 'fulfilled').length; r.correos += n; const mal = s.find(x => x.status === 'rejected'); canal.correo = n ? 'ok' : 'Error: ' + String(mal.reason && mal.reason.message).slice(0, 160);
    }
    if (con.whatsapp && f.tel) if (ya.whatsapp === 'ok') canal.whatsapp = 'ok'; else try { await enviarWhatsApp(f); canal.whatsapp = 'ok'; r.whatsapp++; } catch (e) { canal.whatsapp = 'Error: ' + e.message.slice(0, 160); }
    const fallo = !Object.values(canal).includes('ok') || null; if (fallo) r.fallos++;
    const reg = { nombre: f.nombre, total: f.total, canal, ts: Date.now(), fallo, wa: turno.antes.wa || null }; Object.assign(reg, fallo ? { fecha: turno.antes.fecha || null, etapa: turno.antes.etapa || null, cargos: turno.antes.cargos || null, moras: turno.antes.moras || null } : { fecha: hoy, etapa: f.etapa, cargos: f.cargos, moras: f.moras });
    await db('PUT', 'cobros/envios/' + f.clave, reg);
  };
  let i = 0; await Promise.all([1, 2, 3].map(async () => { while (i < cola.length && i < MAX_CORREOS && Date.now() - inicio < LIMITE_MS) { const f = cola[i++]; try { await una(f); } catch (e) { r.fallos++; console.error('Cobro sin enviar:', e.message); } } }));
  r.faltan = cola.length - i;
  if (cola.length || r.mensualidades) await db('POST', 'cobros/historial', r);
  return r;
}

module.exports = async (req, res) => {
  res.setHeader('Cache-Control', 'no-store'); const di = (n, o) => { res.statusCode = n; res.setHeader('Content-Type', 'application/json; charset=utf-8'); res.end(JSON.stringify(o)); };
  try {
    if (!req.headers.authorization) return di(200, conexiones());
    const u = await quien(req); if (!u) return di(401, { error: 'Entra como administrador para enviar cobros' });
    if (u.cron) return di(200, await correr({ cron: true, por: u.nombre }));
    if (req.method !== 'POST') return di(200, conexiones());
    const b = typeof req.body === 'string' ? JSON.parse(req.body || '{}') : req.body || {};
    if (b.accion === 'prueba') {
      if (!conexiones().correo) return di(400, { error: 'Falta conectar el correo' }); const hoy = hoyClub(), v = new Date(Date.parse(hoy) + 3 * 864e5).toISOString().slice(0, 10);
      const f = P.plan({ hoy, atletas: { x: { estado: 'activo', nombres: 'Atleta', apellidos: 'de ejemplo', repNombre: u.nombre, repEmail: u.email } }, cuentas: { x: { cargos: { m: { concepto: 'Mensualidad de ejemplo', monto: 25, vence: v } } } } })[0];
      await enviarCorreo(u.email, P.correo(f, P.club(CFG, await db('GET', 'config/publico')))); return di(200, { correos: 1, para: u.email });
    }
    if (b.accion === 'enviar') { const cl = Array.isArray(b.claves) ? b.claves.filter(x => typeof x === 'string').slice(0, 500) : null; const r = await correr({ claves: cl, por: u.nombre }); return di(r.error ? 400 : 200, r); }
    di(400, { error: 'Acción desconocida' });
  } catch (e) { console.error(e); di(500, { error: 'No se pudo completar el envío: ' + e.message }); }
};
