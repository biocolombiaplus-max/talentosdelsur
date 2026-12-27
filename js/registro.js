/* ==========================================================================
   Formulario público de inscripción (ficha técnica del jugador)
   ========================================================================== */
(async function () {
  'use strict';
  const C = window.C; const { U, UI, CAT, CFG } = C; const $ = U.$, $$ = U.$$, esc = U.esc;
  const DRAFT = CFG.ID + '_ficha_borrador';
  await C.init();
  if (!C.HAS_FB) { $('#demoNote').classList.remove('hidden'); $$('[data-admin]').forEach(b => {
    b.classList.remove('hidden');
    b.addEventListener('click', e => { // en la vista previa la plataforma abre encima del formulario
      if (!C.PREVIEW) return; e.preventDefault(); localStorage.setItem(CFG.ID + '_demo_session', 'admin@demo.club');
      if (window.self !== window.top && window.frameElement) { location.href = 'app.html'; return; }
      const f = document.createElement('iframe'); f.src = 'app.html'; f.title = 'Plataforma del club'; f.style.cssText = 'position:fixed;inset:0;width:100%;height:100%;border:0;z-index:999;background:#17120d'; document.body.style.overflow = 'hidden'; document.body.appendChild(f);
    });
  }); }
  let clubPhone = CFG.CLUB.whatsappAdmin;
  C.db.get('config/publico/whatsappAdmin').then(v => { if (v) clubPhone = v; }).catch(() => { });

  const form = $('#form'), steps = $$('.step', form), F = n => form.elements[n];
  /* Hermanos: lo de la familia queda en este teléfono 60 días para no volver a escribirlo */
  const FAMILIA = CFG.ID + '_familia', FIRMA = CFG.ID + '_firma', ABRIR = CFG.ID + '_abrir';
  const DE_FAMILIA = ['quienFirma', 'apellidos', 'nacPais', 'nacEstado', 'direccion', 'municipio', 'parroquia', 'parroquiaOtra', 'casaEstudio', 'emergenciaNombre', 'emergenciaTelefono', 'emergenciaParentesco', 'tieneSeguro', 'seguro', 'seguroTelefono', 'seguroCanal'].concat(...['padre', 'madre', 'rep', 'aut'].map(p => ['Nombre', 'Cedula', 'Telefono', 'Nacimiento', 'Email', 'Parentesco'].map(k => p + k)));
  const leer = (s, k) => { try { return JSON.parse(s.getItem(k) || 'null'); } catch (e) { return null; } };
  let familia = leer(localStorage, FAMILIA); if (familia && Date.now() - familia.ts > 60 * 864e5) { localStorage.removeItem(FAMILIA); familia = null; }
  let hermano = '', completa = false;           // hermano: nombre del que ya está inscrito; completa: pidió revisar también lo de la familia
  let cur = 0, foto = '', comp = '', saved = null, adj = null, pdfBlob = null, rep = '';

  const TELS = ['repTelefono', 'emergenciaTelefono', 'padreTelefono', 'madreTelefono', 'autTelefono', 'telefono', 'seguroTelefono'];
  TELS.forEach(n => UI.telWrap(F(n)));

  /* ── Listas ── */
  const opt = (v, l) => '<option value="' + esc(v) + '">' + esc(l == null ? v : l) + '</option>';
  $$('select[data-opts]', form).forEach(s => { s.innerHTML = opt('', 'Selecciona') + CAT[s.dataset.opts].map(o => Array.isArray(o) ? opt(o[0], o[1]) : opt(o)).join(''); });
  F('tipoDoc').value = 'V';
  F('genero').innerHTML = opt('', 'Selecciona') + ['Masculino', 'Femenino'].map(x => opt(x)).join('');
  F('pieHabil').innerHTML = opt('', 'Selecciona') + ['Derecha', 'Izquierda', 'Ambas'].map(x => opt(x)).join('');
  F('fechaNacimiento').max = U.today(); F('pagoFecha').max = U.today(); ['padre', 'madre', 'rep'].forEach(p => { F(p + 'Nacimiento').max = U.today(); });
  const card = (name, v, t, d) => '<label class="opt"><input type="radio" name="' + name + '" value="' + v + '"><div><b>' + esc(t) + '</b><small>' + esc(d) + '</small></div></label>';
  $('#nivelCards').innerHTML = card('nivel', 'nuevo', 'Es nuevo', 'Primera vez en el club') + CFG.NIVELES.map(n => card('nivel', n.id, n.nombre, n.desc)).join('');
  $('#compChips').innerHTML = CFG.TIPOS_TORNEO.filter(t => t.id !== 'amistoso').map(t => '<label class="chip-opt" data-comp="' + t.id + '"><input type="checkbox" name="competencias" value="' + t.id + '"><span>' + esc(t.nombre) + '</span></label>').join('');
  $('#repCards').innerHTML = card('quienFirma', 'madre', 'La madre', 'Copia sus datos') + card('quienFirma', 'padre', 'El padre', 'Copia sus datos') + card('quienFirma', 'otro', 'Otra persona', 'Tutor o familiar');
  $('#waCards').innerHTML = card('atletaWa', 'no', 'No tiene', 'Todo llega al representante') + card('atletaWa', 'si', 'Sí, agregar su número', 'Con permiso del representante'); $('input[name=atletaWa][value=no]').checked = true;
  $('#segCards').innerHTML = card('tieneSeguro', 'si', 'Sí tiene', 'Agregar los datos') + card('tieneSeguro', 'no', 'No tiene', 'Se llama a la familia');
  $('#segs').innerHTML = steps.map((s, i) => '<button type="button" aria-label="Paso ' + (i + 1) + ': ' + esc(s.dataset.title) + '"></button>').join('');

  /* ── Modo hermano: 5 pasos, solo con lo que cambia de un hijo a otro ── */
  const visibles = () => steps.map((s, i) => i).filter(i => !hermano || completa || (i !== 1 && i !== 2));
  const caja = n => $('[data-f=' + n + ']').closest('.box');
  function modoHermano() {
    if (!hermano) return; const f = familia ? familia.datos : {}, est = caja('casaEstudio'), wa = $('#waBox'), b = $('#famBox');
    if (est.closest('.step') !== steps[0]) { steps[0].append(est, wa); steps[3].append($('#acts').closest('.box')); }
    $('.who', steps[0]).classList.add('hidden'); ['emergenciaNombre', 'autNombre'].forEach(n => caja(n).classList.toggle('hidden', !completa));
    b.classList.toggle('hidden', completa); $('#famDe').textContent = hermano; $('#famLista').innerHTML = [['Representante', f.repNombre], ['Padre y madre', [f.padreNombre, f.madreNombre].filter(Boolean).join(' y ')], ['Dirección', f.direccion], ['Emergencia', f.emergenciaNombre], ['Puede retirarlo', f.autNombre]].filter(x => x[1]).map(x => '<div><dt>' + x[0] + '</dt><dd>' + esc(x[0] === 'Dirección' ? x[1] : U.title(x[1])) + '</dd></div>').join('');
    $('#segCopia').classList.toggle('hidden', f.tieneSeguro !== 'si'); $('#pagoCopia').classList.toggle('hidden', !f.pagoReferencia); $$('[data-de]').forEach(e => { e.textContent = hermano; });
  }
  function abrirHermano() {
    const h = familia.hijos[familia.hijos.length - 1]; try { localStorage.setItem(DRAFT, JSON.stringify(Object.assign({}, familia.datos, { _hermano: h.nombre }))); sessionStorage.setItem(ABRIR, '1'); } catch (e) { } location.reload();
  }
  $('#famCambiar').onclick = () => { completa = true; modoHermano(); show(0); UI.toast('Agregamos los pasos de la familia y la dirección para que los revises'); };

  /* ── Normas y cláusulas ── */
  const N = C.LEGAL.NORMAS, li = a => '<ul>' + a.map(x => '<li>' + esc(x) + '</li>').join('') + '</ul>';
  $('#normas').innerHTML = '<h4>Los alumnos deben</h4>' + li(N.alumnos) + '<h4>Los padres y representantes deben</h4>' + li(N.padres);
  $('#clauses').innerHTML = C.LEGAL.CLAUSULAS.map(c => '<div class="clause"><label class="check"><input type="checkbox" name="' + c.id + '"' + (c.req ? ' data-req' : '') + '><span><b>' + esc(c.titulo) + (c.req ? '' : ' <small>(opcional)</small>') + '</b>' + esc(c.resumen) + '</span></label><details><summary>Leer completo</summary><p>' + esc(c.texto) + '</p></details></div>').join('');
  const paintClauses = () => $$('.clause').forEach(e => { const ok = $('input', e).checked; e.classList.toggle('ok', ok); if (ok) e.classList.remove('invalid'); });

  /* ── Reglas que dependen de otras respuestas ── */
  const radio = n => { const e = $('input[name=' + n + ']:checked', form); return e ? e.value : ''; };
  const adulto = () => { const a = U.age(F('fechaNacimiento').value); return a != null && a >= 18; };
  function setReq(n, on) { const e = F(n); e.required = on; const l = $('[data-f=' + n + '] label'); const b = $('.req', l); if (on && !b) l.insertAdjacentHTML('beforeend', ' <b class="req">*</b>'); if (!on && b) b.remove(); }
  function applyDoc() {
    const sc = F('tipoDoc').value === 'SC';
    $('[data-f=documento]').classList.toggle('hidden', sc); setReq('documento', !sc);
  }
  function applyCat() {
    const f = F('fechaNacimiento').value, id = C.catPorNacimiento(f), box = $('#catBox');
    box.classList.toggle('hidden', !f);
    if (f) {
      const c = C.catById(id), edad = U.age(f);
      $('#catN').textContent = c ? (c.id === CFG.LIBRE.id ? 'Libre' : c.sub) : '–';
      $('#catT').textContent = c ? (c.id === CFG.LIBRE.id ? 'Tercera División' : 'Categoría ' + c.nombre) : 'Aún no tiene la edad mínima';
      $('#catD').textContent = c ? edad + (edad === 1 ? ' año' : ' años') + '. ' + (C.puedeEvolucion(f) ? 'Puede competir en Evolución.' : 'Temporada ' + CFG.TEMPORADA + '.') : 'La escuela recibe atletas desde los ' + CFG.EDAD_MIN + ' años cumplidos en ' + CFG.TEMPORADA + '.';
    }
    const ev = $('[data-comp=evolucion]'), ok = C.puedeEvolucion(f), i = $('input', ev);
    ev.classList.toggle('hidden', !ok); if (!ok) i.checked = false;
    const lib = $('input[name=nivel][value=tercera]'), puede = f && CFG.TEMPORADA - +f.slice(0, 4) >= CFG.LIBRE.edadMin;
    lib.closest('.opt').classList.toggle('hidden', !puede); if (!puede && lib.checked) lib.checked = false;
    const t3 = $('[data-comp=tercera]'); t3.classList.toggle('hidden', !puede); if (!puede) $('input', t3).checked = false;
    const ad = adulto();
    ['repNombre', 'repCedula', 'repNacimiento', 'repParentesco'].forEach(n => setReq(n, !ad));
    $('#sigT').textContent = ad ? 'Firma del atleta' : 'Firma del representante';
    $('#sig2Wrap').classList.toggle('hidden', ad);
  }
  function applyRep(copy) {
    const q = radio('quienFirma');
    if (copy && q && q !== 'otro') {
      [['Nombre', 'repNombre'], ['Cedula', 'repCedula'], ['Telefono', 'repTelefono'], ['Nacimiento', 'repNacimiento'], ['Email', 'repEmail']].forEach(([a, b]) => { const v = F(q + a).value; if (!v && rep !== q) return; if (a === 'Telefono') UI.telSet(F(b), UI.telGet(F(q + a))); else F(b).value = v; });
      F('repParentesco').value = q === 'madre' ? 'Madre' : 'Padre'; rep = q;
    } else if (copy && q === 'otro' && rep && rep !== 'otro') { ['repNombre', 'repCedula', 'repTelefono', 'repNacimiento', 'repEmail', 'repParentesco'].forEach(n => { F(n).value = ''; }); rep = 'otro'; }
  }
  /* ── Lugares: listas en cascada; “Otra” abre un campo para escribir ── */
  const LG = C.LUGARES, OTRA = LG.OTRA;
  const lista = (n, l, v, otra) => { F(n).innerHTML = opt('', 'Selecciona') + l.map(x => opt(x)).join('') + (otra ? opt(OTRA, otra) : ''); F(n).value = l.includes(v) || v === OTRA ? v : ''; };
  const verCampo = (n, on, req) => { $('[data-f=' + n + ']').classList.toggle('hidden', !on); setReq(n, !!(on && req)); };
  const etiqueta = (n, t) => { $('[data-f=' + n + '] label').firstChild.textContent = t + ' '; };
  F('nacPais').innerHTML = LG.PAISES.map(x => opt(x)).join('');
  function applyLugar(o) {
    const d = o || { nacPais: F('nacPais').value, nacEstado: F('nacEstado').value, nacCiudad: F('nacCiudad').value };
    const pais = LG.PAISES.includes(d.nacPais) ? d.nacPais : 'Venezuela', est = LG.ESTADOS[pais]; F('nacPais').value = pais;
    verCampo('nacEstado', est, true); verCampo('nacCiudad', est, true);
    if (est) {
      const ks = LG.orden(Object.keys(est)); lista('nacEstado', ks, d.nacEstado || (pais === 'Venezuela' ? 'Zulia' : ''));
      etiqueta('nacEstado', pais === 'Colombia' ? 'Departamento de nacimiento' : 'Estado de nacimiento');
      const cs = LG.orden(est[F('nacEstado').value] || []); lista('nacCiudad', cs, d.nacCiudad || (cs.length === 1 ? cs[0] : ''), cs.length && 'Otra ciudad o pueblo'); F('nacCiudad').disabled = !cs.length;
    }
    verCampo('nacCiudadOtra', !est || F('nacCiudad').value === OTRA, true);
    etiqueta('nacCiudadOtra', est ? 'Escribe la ciudad o pueblo' : 'Ciudad de nacimiento'); F('nacCiudadOtra').placeholder = pais === 'Otro país' ? 'Ciudad y país' : 'Solo el nombre de la ciudad';
  }
  function lugarTexto(d) { // “Maracaibo, Zulia” · “Maicao, La Guajira, Colombia” · “Lima, Perú”
    const est = LG.ESTADOS[d.nacPais], c = !est || d.nacCiudad === OTRA ? U.title(d.nacCiudadOtra).trim() : d.nacCiudad;
    return [c, est && d.nacEstado !== c && d.nacEstado, d.nacPais !== 'Venezuela' && d.nacPais !== 'Otro país' && d.nacPais].filter(Boolean).join(', ');
  }
  function applyParr(o) {
    const m = F('municipio').value, l = LG.orden(LG.PARROQUIAS[m] || []), libre = m && !l.length; let v = o ? o.parroquia || '' : F('parroquia').value;
    if (o && v && v !== OTRA && !l.includes(v)) { F('parroquiaOtra').value = v; v = OTRA; }
    lista('parroquia', l, v, l.length && 'No aparece en la lista'); F('parroquia').disabled = !l.length; if (!m) F('parroquia').options[0].textContent = 'Primero elige el municipio';
    verCampo('parroquia', !libre, true); verCampo('parroquiaOtra', libre || F('parroquia').value === OTRA, true);
  }
  /* Padre y madre pueden ir en blanco; si se llena alguno, el nombre y la fecha de nacimiento son obligatorios */
  const applyFam = () => ['padre', 'madre'].forEach(p => { const on = ['Nombre', 'Cedula', 'Telefono', 'Nacimiento', 'Email'].some(k => F(p + k).value.trim()) || radio('quienFirma') === p; F(p + 'Nombre').required = F(p + 'Nacimiento').required = on; });
  /* WhatsApp del atleta: si es menor, exige el permiso del representante */
  const applyWa = () => {
    const si = radio('atletaWa') === 'si', ad = adulto(); $('#waSi').classList.toggle('hidden', !si); setReq('telefono', si); $('#waAut').classList.toggle('hidden', ad);
    $('#waTxt').textContent = ad ? 'Es opcional.' : 'Como es menor de edad, solo lo puede agregar su representante. Es opcional.';
  };
  const applySeg = () => { const si = radio('tieneSeguro') === 'si', t = !!F('seguroTelefono').value.trim(); $('#segSi').classList.toggle('hidden', !si); setReq('seguro', si); setReq('seguroCanal', si && t); $('#segFalta').classList.toggle('hidden', t || !F('seguro').value.trim()); if (radio('tieneSeguro')) $('#segCards').classList.remove('invalid'); };
  const applyPago = () => { const si = radio('yaPago') === 'si'; $('#pagoBox').classList.toggle('hidden', !si); ['pagoMetodo', 'pagoMonto', 'pagoFecha'].forEach(n => setReq(n, si)); };
  const applyAll = () => { applyDoc(); applyCat(); applyLugar(); applyParr(); applyPago(); applyWa(); applySeg(); paintClauses(); };

  /* ── Otras actividades ── */
  const acts = $('#acts');
  function addAct(a) {
    const r = document.createElement('div'); r.className = 'act-row';
    r.innerHTML = '<input aria-label="Actividad" data-a="detalle" placeholder="Ej: Natación"><input aria-label="Días" data-a="dias" placeholder="Días"><input aria-label="Horas" data-a="horas" placeholder="Horas"><button type="button" class="icon-btn" aria-label="Quitar" style="height:50px;width:44px">✕</button>';
    $$('[data-a]', r).forEach(i => { i.value = (a || {})[i.dataset.a] || ''; });
    $('button', r).onclick = () => { r.remove(); saveDraft(); }; acts.appendChild(r);
  }
  $('#addAct').onclick = () => addAct();

  /* ── Imágenes ── */
  const crop = UI.recorte;
  const showFoto = () => { if (foto) $('#photoBox').innerHTML = '<img src="' + foto + '" alt="Foto del atleta">'; };
  $('#fotoIn').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { foto = await crop(f, 300, 360); showFoto(); saveDraft(); } catch (er) { UI.toast('No se pudo leer la imagen. Prueba con otra foto.', 'err'); } };
  $('#compIn').onchange = async e => { const f = e.target.files[0]; if (!f) return; try { comp = await U.compressImage(f, 1000, 'image/jpeg', 0.7); $('#compName').textContent = 'Comprobante adjunto'; } catch (er) { UI.toast('No se pudo leer la imagen. Prueba con otra.', 'err'); } };

  /* ── Firmas ── */
  const pad = UI.firmaPad;
  const s1 = pad($('#sig'), $('#sigBox'), $('#sigClear')), s2 = pad($('#sig2'), $('#sig2Box'), $('#sig2Clear'));

  /* ── Datos ── */
  function collect() {
    const o = UI.readForm(form);
    ['nivel', 'quienFirma', 'yaPago', 'atletaWa', 'tieneSeguro'].forEach(n => { o[n] = radio(n); });
    o.competencias = $$('input[name=competencias]:checked', form).map(i => i.value);
    o.actividades = $$('.act-row', acts).map(r => Object.fromEntries($$('[data-a]', r).map(i => [i.dataset.a, i.value.trim()]))).filter(a => a.detalle);
    return o;
  }
  function fill(o) {
    Object.entries(o).forEach(([k, v]) => {
      if (k === 'actividades') { v.forEach(addAct); return; }
      const els = $$('[name="' + k + '"]', form); if (!els.length) return;
      if (els[0].type === 'radio') els.forEach(e => { e.checked = e.value === v; });
      else if (Array.isArray(v)) els.forEach(e => { e.checked = v.includes(e.value); });
      else if (els[0].type === 'checkbox') els[0].checked = !!v; else if (TELS.includes(k)) UI.telSet(els[0], v); else els[0].value = v;
    });
    if (o.seguro && !o.tieneSeguro) $('input[name=tieneSeguro][value=si]').checked = true;
    if (o.telefono && !o.atletaWa) $('input[name=atletaWa][value=si]').checked = true;
    rep = o.quienFirma || ''; applyLugar(o); applyParr(o);
  }
  const saveNow = () => { if (saved) return; const d = collect(); C.LEGAL.CLAUSULAS.forEach(c => delete d[c.id]); delete d.telefonoAutorizado; d._foto = foto; d._step = cur; d._hermano = hermano; d._completa = completa; try { localStorage.setItem(DRAFT, JSON.stringify(d)); } catch (e) { } };
  const saveDraft = U.debounce(saveNow, 400);
  form.addEventListener('input', e => { const f = e.target.closest('.field'); if (f) clearErr(f); saveDraft(); });
  form.addEventListener('change', e => {
    const n = e.target.name; if (n === 'tipoDoc') applyDoc(); if (n === 'fechaNacimiento') { applyCat(); applyWa(); } if (n === 'atletaWa') applyWa(); if (/^(tieneSeguro|seguro|seguroTelefono)$/.test(n)) applySeg(); if (n === 'municipio') { F('parroquiaOtra').value = ''; applyParr(); } if (n === 'parroquia') applyParr(); if (n === 'nacPais') { F('nacEstado').value = F('nacCiudad').value = F('nacCiudadOtra').value = ''; } if (n === 'nacEstado') { F('nacCiudad').value = F('nacCiudadOtra').value = ''; } if (/^nac(Pais|Estado|Ciudad)$/.test(n)) { applyLugar(); ['nacEstado', 'nacCiudad', 'nacCiudadOtra'].forEach(k => clearErr($('[data-f=' + k + ']'))); } if (n === 'yaPago') applyPago(); if (n === 'quienFirma') applyRep(true);
    paintClauses(); saveDraft();
  });
  form.addEventListener('submit', e => e.preventDefault());

  /* ── Validación con mensaje junto al campo ── */
  function clearErr(f) { f.classList.remove('invalid'); const m = $('.err-msg', f); if (m) m.remove(); }
  function err(n, msg) { const f = $('[data-f=' + n + ']'); clearErr(f); f.classList.add('invalid'); f.insertAdjacentHTML('beforeend', '<small class="err-msg">' + esc(msg) + '</small>'); return F(n); }
  function valid() {
    applyFam(); applySeg();
    const s = steps[cur], bad = [];
    $$('.field', s).forEach(f => { clearErr(f); const i = $('[required]', f); if (i && !i.value.trim() && !f.closest('.hidden')) bad.push(err(f.dataset.f, 'Falta este dato')); });
    const v = n => F(n).value.trim(), has = n => s.contains(F(n)) && v(n);
    if (has('documento') && F('tipoDoc').value !== 'P' && U.onlyDigits(v('documento')).length < 5) bad.push(err('documento', 'Revisa el número: tiene muy pocos dígitos'));
    if (has('fechaNacimiento')) { const a = U.age(v('fechaNacimiento')); if (a < 0 || a > 70) bad.push(err('fechaNacimiento', 'Revisa la fecha')); else if (!C.catPorNacimiento(v('fechaNacimiento'))) bad.push(err('fechaNacimiento', 'La escuela recibe atletas desde los ' + CFG.EDAD_MIN + ' años')); }
    const waOn = radio('atletaWa') === 'si';
    TELS.forEach(n => { if ((n === 'telefono' && !waOn) || (n === 'seguroTelefono' && radio('tieneSeguro') !== 'si')) return; const m = has(n) && UI.telError(F(n), n === 'repTelefono' || n === 'telefono'); if (m) bad.push(err(n, m)); });
    if (waOn && !adulto() && has('telefono') && !UI.telError(F('telefono'), true) && ['repTelefono', 'padreTelefono', 'madreTelefono'].some(n => v(n) && UI.telGet(F(n)) === UI.telGet(F('telefono')))) bad.push(err('telefono', 'Es el mismo número de un adulto. Escribe el del atleta o elige “No tiene”'));
    ['padreEmail', 'madreEmail', 'repEmail'].forEach(n => { if (has(n) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(v(n))) bad.push(err(n, 'Revisa el correo')); });
    ['padreNacimiento', 'madreNacimiento', 'repNacimiento'].forEach(n => { if (!has(n)) return; const a = U.age(v(n)); if (a < 14 || a > 105) bad.push(err(n, 'Revisa la fecha: es la del adulto, no la del atleta')); });
    if (bad.length) { bad[0].focus({ preventScroll: true }); bad[0].closest('.field').scrollIntoView({ block: 'center', behavior: 'smooth' }); return false; }
    if (s.contains($('#waAut')) && waOn && !adulto() && !F('telefonoAutorizado').checked) { $('#waAut').classList.add('invalid'); $('#waAut').scrollIntoView({ block: 'center', behavior: 'smooth' }); UI.toast('Falta la autorización del representante para usar el número del atleta', 'warn', 5000); return false; }
    if (s.contains($('#segCards')) && !radio('tieneSeguro')) { $('#segCards').classList.add('invalid'); $('#segBox').scrollIntoView({ block: 'center', behavior: 'smooth' }); UI.toast('Dinos si tiene seguro médico', 'warn'); return false; }
    if (s.contains($('#nivelCards')) && !radio('nivel')) { UI.toast('Elige en qué grupo está el atleta', 'warn'); $('#nivelCards').scrollIntoView({ block: 'center', behavior: 'smooth' }); return false; }
    if (cur === steps.length - 1) {
      const miss = $$('#clauses input[data-req]').filter(i => !i.checked);
      if (miss.length) { miss.forEach(i => i.closest('.clause').classList.add('invalid')); miss[0].closest('.clause').scrollIntoView({ block: 'center', behavior: 'smooth' }); UI.toast('Acepta los puntos obligatorios para firmar', 'warn'); return false; }
      if (!s1.dirty()) { $('#sigBox').classList.add('invalid'); $('#sigBox').scrollIntoView({ block: 'center', behavior: 'smooth' }); UI.toast('Falta la firma', 'warn'); return false; }
    }
    return true;
  }

  /* ── Navegación ── */
  function resumen() {
    const d = collect(), doc = d.tipoDoc === 'SC' ? 'Aún no tiene cédula' : d.tipoDoc + '-' + d.documento;
    const r = [['Atleta', d.nombres + ' ' + d.apellidos], ['Documento', doc], ['Nacimiento', U.fdate(d.fechaNacimiento)], ['Lugar de nacimiento', lugarTexto(d)], ['Categoría', C.catLabel(C.catPorNacimiento(d.fechaNacimiento))], ['Representante', d.repNombre || 'El mismo atleta'], ['WhatsApp del representante', d.repTelefono], ['WhatsApp del atleta', d.atletaWa === 'si' ? d.telefono + (adulto() ? '' : ' (autorizado)') : 'No tiene'], ['Talla y calzado', [d.talla, d.calzado].filter(Boolean).join(' / ')], ['Emergencia', d.emergenciaNombre + ', ' + d.emergenciaTelefono], ['Seguro médico', d.tieneSeguro === 'si' ? [d.seguro, U.telVer(d.seguroTelefono)].filter(Boolean).join(', ') : 'No tiene'], ['Enfermedad', d.enfermedad], ['Pago de inscripción', d.yaPago === 'si' ? 'Reportado: ' + d.pagoMonto + ' por ' + d.pagoMetodo : 'Pendiente']];
    $('#sum').innerHTML = r.map(x => '<div><dt>' + x[0] + '</dt><dd>' + esc(x[1] || '—') + '</dd></div>').join('');
  }
  function show(i, scroll) {
    cur = Math.max(0, Math.min(steps.length - 1, i)); const fin = cur === steps.length - 1;
    const vis = visibles(); if (!vis.includes(cur)) cur = vis.find(k => k > cur);
    steps.forEach((s, k) => s.classList.toggle('on', k === cur));
    $$('#segs button').forEach((b, k) => { b.classList.toggle('hidden', !vis.includes(k)); b.className = !vis.includes(k) ? 'hidden' : k < cur ? 'ok' : k === cur ? 'on' : ''; b.disabled = k > cur; b.onclick = () => show(k, true); });
    $('#stepTitle').textContent = steps[cur].dataset.title; $('#stepCount').textContent = 'Paso ' + (vis.indexOf(cur) + 1) + ' de ' + vis.length;
    $('#nextBtn').textContent = fin ? 'Firmar y enviar' : 'Siguiente'; $('#prevBtn').textContent = cur ? 'Atrás' : 'Salir';
    if (fin) { resumen(); requestAnimationFrame(() => { s1.size(); s2.size(); }); $('#firmaUsar').classList.toggle('hidden', !hermano || adulto() || !sessionStorage.getItem(FIRMA)); }
    const nom = F('nombres').value.trim().split(' ')[0]; $('[data-tiene]').textContent = nom ? U.title(nom) : 'El atleta'; $$('[data-atleta]').forEach(e => { e.textContent = nom ? 'de ' + U.title(nom) : 'del atleta'; });
    if (scroll !== false) window.scrollTo(0, 0);
    saveNow();
  }
  const view = v => ['intro', 'flow', 'done'].forEach(x => $('#' + x).classList.toggle('hidden', x !== v));
  $('#startBtn').onclick = () => { view('flow'); show(cur); };
  $('#editBtn').onclick = () => show(0);
  $('#prevBtn').onclick = () => { if (cur) show(visibles().filter(k => k < cur).pop()); else { saveNow(); view('intro'); } };
  $('#nextBtn').onclick = () => { if (valid()) { if (cur === steps.length - 1) submit(); else show(visibles().find(k => k > cur)); } };
  $('#firmaUsar').onclick = () => s1.poner(sessionStorage.getItem(FIRMA));
  $('#inviteBtn').onclick = () => C.Share.shareInvite();
  try { const d = JSON.parse(localStorage.getItem(DRAFT) || 'null'); if (d && (d.nombres || d.documento || d.repNombre)) { hermano = d._hermano || ''; completa = !!d._completa; foto = d._foto || ''; showFoto(); fill(d); cur = d._step || 0; $('#draftNote').classList.remove('hidden'); $('#startBtn').textContent = 'Continuar la ficha'; } } catch (e) { }
  applyAll(); modoHermano();
  if (sessionStorage.getItem(ABRIR)) { sessionStorage.removeItem(ABRIR); view('flow'); show(0); }
  else if (familia && !localStorage.getItem(DRAFT)) {
    const ns = familia.hijos.map(h => h.nombre); $('#famNota').classList.remove('hidden'); $('#famYa').textContent = ns.length > 1 ? ns.slice(0, -1).join(', ') + ' y ' + ns[ns.length - 1] : ns[0];
    $('#startBtn').textContent = 'Inscribir a otro hijo'; $('#startBtn').onclick = abrirHermano; $('#ceroBtn').onclick = () => { view('flow'); show(0); };
    $('#olvidaBtn').onclick = () => { localStorage.removeItem(FAMILIA); sessionStorage.removeItem(FIRMA); location.reload(); };
  }

  /* ── Envío ── */
  async function codigo(t) {
    try { const h = new Uint8Array(await crypto.subtle.digest('SHA-256', new TextEncoder().encode(t))); return Array.from(h.slice(0, 5)).map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase().replace(/(.{5})/, '$1-'); }
    catch (e) { return Math.random().toString(36).slice(2, 12).toUpperCase(); }
  }
  /* Separa la ficha (la ve lo deportivo) de lo privado: pago, comprobante y firmas (solo administración) */
  async function build() {
    const d = collect(), t = new Date();
    ['nombres', 'apellidos', 'repNombre', 'padreNombre', 'madreNombre', 'emergenciaNombre', 'autNombre'].forEach(n => { d[n] = U.title(d[n]).trim(); });
    if (d.tipoDoc === 'SC') d.documento = 'SC' + U.onlyDigits(d.repCedula) + '-' + d.fechaNacimiento.replace(/-/g, '') + '-' + d.nombres.split(' ')[0].normalize('NFD').replace(/[^A-Za-z]/g, '').toUpperCase(); // el nombre distingue a los gemelos
    else d.documento = d.tipoDoc === 'P' ? d.documento.toUpperCase().replace(/[^A-Z0-9]/g, '') : U.onlyDigits(d.documento);
    ['repCedula', 'padreCedula', 'madreCedula', 'autCedula'].forEach(n => { d[n] = U.onlyDigits(d[n]); });
    d.lugarNacimiento = lugarTexto(d); if (!LG.ESTADOS[d.nacPais]) { d.nacEstado = ''; d.nacCiudad = OTRA; } if (d.nacCiudad === OTRA) d.nacCiudad = U.title(d.nacCiudadOtra).trim(); delete d.nacCiudadOtra;
    if (d.parroquia === OTRA || !LG.PARROQUIAS[d.municipio]) d.parroquia = U.title(d.parroquiaOtra).trim(); delete d.parroquiaOtra;
    ['repEmail', 'padreEmail', 'madreEmail'].forEach(n => { d[n] = d[n].toLowerCase(); });
    if (d.tieneSeguro !== 'si') d.seguro = d.seguroPoliza = d.seguroTelefono = ''; if (!d.seguroTelefono) d.seguroCanal = '';
    if (d.atletaWa !== 'si' || (!adulto() && !d.telefonoAutorizado)) d.telefono = ''; // sin permiso no se guarda
    if (!d.telefono || adulto()) delete d.telefonoAutorizado; delete d.atletaWa; d.categoria = C.catPorNacimiento(d.fechaNacimiento);
    if (d.nivel === 'tercera') d.categoria = CFG.LIBRE.id;
    d.foto = foto; d.temporada = CFG.TEMPORADA; d.estado = 'pendiente'; d.origen = 'formulario'; d.creado = t.getTime();
    d.radicado = CFG.CLUB.sigla + '-' + U.iso(t).slice(2).replace(/-/g, '') + '-' + Math.floor(1000 + Math.random() * 9000);
    const a = { creado: d.creado, firmaRep: s1.data(), firmaAtleta: adulto() ? '' : s2.data() };
    if (d.yaPago === 'si') a.pago = { metodo: d.pagoMetodo, monto: d.pagoMonto, fecha: d.pagoFecha, referencia: d.pagoReferencia, comprobante: comp };
    ['pagoMetodo', 'pagoMonto', 'pagoFecha', 'pagoReferencia', 'yaPago', 'quienFirma', 'foto_'].forEach(k => delete d[k]);
    a.codigo = await codigo([d.radicado, d.documento, d.creado, a.firmaRep.length].join('|'));
    d.codigo = a.codigo;
    const limpia = o => { Object.keys(o).forEach(k => { if (o[k] === '' || o[k] == null || (Array.isArray(o[k]) && !o[k].length)) delete o[k]; else if (typeof o[k] === 'object' && !Array.isArray(o[k])) limpia(o[k]); }); return o; };
    return [limpia(d), limpia(a)];
  }
  async function submit() {
    const b = $('#nextBtn'); b.disabled = true; b.textContent = 'Enviando…';
    try {
      const [d, a] = await build(); const id = U.uid('a'); const llave = 'indice/' + d.tipoDoc + '-' + d.documento;
      await C.db.createMulti({ ['atletas/' + id]: d, ['adjuntos/' + id]: a, [llave]: id }, llave);
      saved = Object.assign({ id }, d); adj = a; try { localStorage.removeItem(DRAFT); } catch (e) { }
      const o = collect(), n = d.nombres.split(' ')[0]; familia = null;
      if (o.repNombre) { // un adulto que se inscribe solo no guarda familia
        const datos = {}; DE_FAMILIA.concat(o.yaPago === 'si' ? ['pagoMetodo', 'pagoFecha', 'pagoReferencia'] : []).forEach(k => { if (o[k]) datos[k] = o[k]; });
        const antes = hermano ? leer(localStorage, FAMILIA) : null; familia = { ts: Date.now(), datos, hijos: ((antes && antes.hijos) || []).concat({ nombre: n }) };
        try { localStorage.setItem(FAMILIA, JSON.stringify(familia)); if (!adulto()) sessionStorage.setItem(FIRMA, a.firmaRep); } catch (e) { }
      }
      done();
    } catch (e) {
      console.error(e);
      if (e.code === 'EXISTS') UI.modal({ title: 'Ya hay una ficha con ese documento', size: 'sm', body: '<p style="line-height:1.6">Este atleta ya fue registrado. Si necesitas corregir algún dato, escríbele a la administración del club.</p>', actions: [{ label: 'Escribir al club', cls: 'btn-wa', onClick: () => { U.wa(clubPhone, 'Hola, el documento de mi atleta aparece ya registrado y necesito corregir sus datos.'); } }, { label: 'Entendido' }] });
      else UI.toast('No se pudo enviar. Revisa la conexión e intenta de nuevo: tus datos siguen aquí.', 'err', 6000);
    }
    b.disabled = false; b.textContent = 'Firmar y enviar';
  }
  const msg = () => (C.HAS_FB ? '' : '*[PRUEBA]*\n') + '✅ *Ficha de inscripción ' + CFG.TEMPORADA + '*\n\nAtleta: *' + U.fullName(saved) + '*\nCategoría: ' + C.catLabel(saved.categoria) + '\nRepresentante: ' + (saved.repNombre || 'El mismo atleta') + '\nRadicado: *' + saved.radicado + '*\nVerificación: ' + saved.codigo + (adj.pago ? '\nPago reportado: ' + adj.pago.monto + ' por ' + adj.pago.metodo + (adj.pago.referencia ? ' (ref. ' + adj.pago.referencia + ')' : '') : '') + '\n\nAdjunto la ficha firmada en PDF.';
  async function done() {
    view('done'); window.scrollTo(0, 0); $('#otroBox').classList.toggle('hidden', !familia);
    if (familia && familia.hijos.length > 1) { $('#otroYa').textContent = 'Ya inscribiste a ' + familia.hijos.map(h => h.nombre).join(', ').replace(/, ([^,]*)$/, ' y $1') + '.'; $('#otroT').textContent = '¿Falta otro hijo?'; }
    $('#doneName').textContent = U.fullName(saved); $('#doneCat').textContent = C.catLabel(saved.categoria); $('#doneRad').textContent = saved.radicado; $('#doneFecha').textContent = U.fdatetime(saved.creado); $('#doneCode').textContent = saved.codigo;
    try { pdfBlob = await C.PDF.blob('ficha', saved, { adj }); $('#waPdfBtn').disabled = false; $('#waPdfBtn').textContent = 'Enviar ficha al WhatsApp del club'; }
    catch (e) { console.error(e); $('#waPdfBtn').textContent = 'No se pudo generar el PDF'; }
  }
  $('#waPdfBtn').onclick = () => C.Share.sharePdf(pdfBlob, C.PDF.filename('ficha', saved), msg(), clubPhone);
  $('#pdfBtn').onclick = () => { if (pdfBlob) U.saveBlob(pdfBlob, C.PDF.filename('ficha', saved)); };
  $('#newBtn').onclick = abrirHermano;
})();
