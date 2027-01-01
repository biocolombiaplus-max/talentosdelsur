/* ==========================================================================
   Documentos oficiales en PDF (jsPDF): ficha técnica, convenios, solvencia,
   normas, estado de cuenta y recibo de pago. Carta, listos para imprimir.
   C.PDF.blob(tipo, atleta, opciones)
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, { CFG, U } = C, CL = CFG.CLUB, T = CFG.TEMPORADA;
  const INK = [23, 18, 13], GREY = [108, 98, 84], LINE = [215, 208, 195], SOFT = [248, 246, 241], RED = [201, 11, 28], GREEN = [15, 112, 49], YEL = [250, 230, 26], WHITE = [255, 255, 255];
  let escudo = null;
  async function load() { await U.loadScript('vendor/jspdf.umd.min.js'); if (!escudo) escudo = await U.imageToDataURL('assets/escudo.png'); }

  const docId = a => a.tipoDoc === 'SC' ? 'Sin cédula' : (a.tipoDoc === 'P' ? 'Pasaporte ' : a.tipoDoc === 'CE' ? 'C.E. ' : (a.tipoDoc || 'V') + '-') + (/^\d+$/.test(a.documento || '') && a.tipoDoc !== 'CE' ? U.num(a.documento) : (a.documento || ''));
  const ci = n => n ? (/^\d+$/.test(n) ? U.num(n) : String(n)) : '';
  const TITULOS = { ficha: 'Ficha técnica del jugador', convenio50: 'Convenio de jugador aficionado', convenio100: 'Convenio de jugador aficionado', solvencia: 'Solvencia administrativa', normas: 'Normas de entrenamiento', estado: 'Estado de cuenta', recibo: 'Recibo de pago' };

  function lienzo() {
    const doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'letter', compress: true });
    const W = 215.9, H = 279.4, M = 16, CW = W - 2 * M;
    const P = {
      doc, W, H, M, CW, y: 0, fin: H - 21, cont: '', rh: 8.4,
      font(sz, b, col) { doc.setFont('helvetica', b ? 'bold' : 'normal'); doc.setFontSize(sz); doc.setTextColor(...(col || INK)); return P; },
      tri(y, h = 1.3) { [YEL, RED, GREEN].forEach((c, i) => { doc.setFillColor(...c); doc.rect(M + i * CW / 3, y, CW / 3, h, 'F'); }); },
      agua() { doc.setGState(new doc.GState({ opacity: 0.05 })); doc.addImage(escudo, 'PNG', W / 2 - 52, H / 2 - 62, 104, 123.4, 'esc', 'FAST'); doc.setGState(new doc.GState({ opacity: 1 })); },
      /* Membrete. chip: [etiqueta, valor] a la derecha */
      head(titulo, sub, chip) {
        doc.addImage(escudo, 'PNG', M, 10, 21.9, 26, 'esc', 'FAST');
        P.font(14.5, 1).doc.text(CL.nombre.toUpperCase(), M + 27, 18);
        P.font(8.4, 0, GREY); doc.text('R.I.F. ' + CL.rif, M + 27, 23); doc.text(doc.splitTextToSize(CL.afiliacion + '.', 125), M + 27, 27);
        P.tri(39); P.agua();
        P.y = 50; P.font(17, 1); doc.text(titulo, M, P.y);
        if (sub) { P.font(9, 0, GREY); doc.text(sub, M, P.y + 5.4); }
        if (chip) { P.font(8, 0, GREY); doc.text(chip[0], W - M, P.y - 4.8, { align: 'right' }); P.font(12.5, 1, RED); doc.text(String(chip[1]), W - M, P.y + 0.6, { align: 'right' }); }
        P.y += sub ? 11 : 7; P.cont = titulo; return P;
      },
      page() { doc.addPage(); doc.addImage(escudo, 'PNG', M, 9, 10.1, 12, 'esc', 'FAST'); P.font(9, 1); doc.text(CL.nombre, M + 14, 14.5); P.font(8, 0, GREY); doc.text(P.cont, M + 14, 18.5); P.tri(23, 0.9); P.agua(); P.y = 31; },
      need(h) { if (P.y + h > P.fin) P.page(); },
      sec(t, h = 16) { P.need(h); doc.setFillColor(...INK); doc.rect(M, P.y, CW, 6, 'F'); P.font(8.8, 1, WHITE); doc.text(t, M + 2.6, P.y + 4.2); P.y += 6; },
      /* filas de [etiqueta, valor, ancho relativo] */
      vacio: '',
      row(cells, w = CW) {
        const nulo = cells.map(c => c[1] == null || c[1] === ''); if (P.vacio) cells = cells.map((c, i) => nulo[i] ? [c[0], P.vacio, c[2]] : c);
        const tot = cells.reduce((a, c) => a + (c[2] || 1), 0); P.font(9, 1);
        const fit = cells.map(c => { if (!c[3] || !c[1]) return 9; const m = w * (c[2] || 1) / tot - 4, t = doc.getTextWidth(String(c[1])); return t > m ? Math.max(5.6, 9 * m / t - 0.05) : 9; }); // correos largos: letra más pequeña en vez de otra línea
        const ls = cells.map((c, i) => fit[i] < 9 ? [String(c[1])] : doc.splitTextToSize(c[1] == null || c[1] === '' ? ' ' : String(c[1]), w * (c[2] || 1) / tot - 4));
        const h = P.rh + (Math.max(...ls.map(l => l.length)) - 1) * 3.8; P.need(h); let x = M;
        cells.forEach((c, i) => { const cw = w * (c[2] || 1) / tot; doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.rect(x, P.y, cw, h); P.font(6.8, 0, GREY); doc.text(c[0], x + 2, P.y + Math.min(3, P.rh - 4.6)); P.vacio && nulo[i] ? P.font(8.4, 0, [150, 141, 127]) : P.font(fit[i], 1); doc.text(ls[i], x + 2, P.y + P.rh - 1.25); x += cw; });
        P.y += h;
      },
      /* Párrafo con **negritas**, justificado a mano */
      para(txt, o = {}) {
        const sz = o.size || 10.5, lh = o.lh || sz * 0.52, x0 = M + (o.ind || 0), w = CW - (o.ind || 0);
        const tok = []; let fin = true; txt.split('**').forEach((s, i) => { s.split(/\s+/).filter(Boolean).forEach((p, k) => tok.push({ p, b: i % 2, pega: k === 0 && i > 0 && !fin && !/^\s/.test(s) })); if (s) fin = /\s$/.test(s); });
        doc.setFontSize(sz); const an = t => { doc.setFont('helvetica', t.b ? 'bold' : 'normal'); return doc.getTextWidth(t.p); }; doc.setFont('helvetica', 'normal'); const sp = doc.getTextWidth(' ');
        const lines = []; let L = [], lw = 0;
        tok.forEach(t => { t.w = an(t); const g = L.length && !t.pega ? sp : 0; if (lw + g + t.w > w && L.length && !t.pega) { lines.push(L); L = []; lw = 0; } lw += (L.length && !t.pega ? sp : 0) + t.w; L.push(t); }); if (L.length) lines.push(L);
        lines.forEach((l, i) => {
          P.need(lh); const huecos = l.filter((t, k) => k && !t.pega).length, sum = l.reduce((a, t) => a + t.w, 0), g = i < lines.length - 1 && huecos ? (w - sum) / huecos : sp; let x = x0;
          doc.setTextColor(...(o.color || INK)); l.forEach((t, k) => { if (k && !t.pega) x += g; doc.setFont('helvetica', t.b ? 'bold' : 'normal'); doc.setFontSize(sz); doc.text(t.p, x, P.y + sz * 0.35); x += t.w; }); P.y += lh;
        });
      },
      /* Firmas: [{img, nombre, rol}] */
      firmas(fs, alto = 20) {
        P.need(alto + 10); const g = 8, w = (CW - g * (fs.length - 1)) / fs.length;
        fs.forEach((f, i) => { const x = M + i * (w + g); if (f.img) try { const iw = Math.min(w, (alto - 3) * 3.69); doc.addImage(f.img, 'PNG', x + (w - iw) / 2, P.y + 1, iw, iw / 3.69); } catch (e) { } doc.setDrawColor(...INK); doc.setLineWidth(0.3); doc.line(x, P.y + alto, x + w, P.y + alto); P.font(8.4, 1); const nl = doc.splitTextToSize(f.nombre || ' ', w); doc.text(nl, x + w / 2, P.y + alto + 4, { align: 'center' }); P.font(7.8, 0, GREY); doc.text(f.rol, x + w / 2, P.y + alto + (nl.length > 1 ? 11.4 : 8), { align: 'center' }); });
        P.y += alto + 13;
      },
      tabla(cols, rows, vacio) {
        const tot = cols.reduce((a, c) => a + c.w, 0); const cab = () => { let x = M; doc.setFillColor(...INK); doc.rect(M, P.y, CW, 6.6, 'F'); cols.forEach(c => { const w = CW * c.w / tot; P.font(8.2, 1, WHITE); doc.text(c.t, c.r ? x + w - 2.4 : x + 2.4, P.y + 4.5, c.r ? { align: 'right' } : {}); x += w; }); P.y += 6.6; };
        P.need(20); cab(); if (!rows.length) { P.font(9, 0, GREY); doc.text(vacio || 'Sin registros', M + 2.4, P.y + 5); P.y += 8; }
        rows.forEach(r => {
          P.font(8.8, 0); const ls = r.map((v, i) => doc.splitTextToSize(String(v == null || v === '' ? '—' : v), CW * cols[i].w / tot - 4.4)), h = 3 + Math.max(...ls.map(l => l.length)) * 3.9; if (P.y + h > P.fin) { P.page(); cab(); }
          let x = M; ls.forEach((l, i) => { const w = CW * cols[i].w / tot; P.font(8.8, cols[i].b, cols[i].col && cols[i].col(r)); l.forEach((t, k) => doc.text(t, cols[i].r ? x + w - 2.4 : x + 2.4, P.y + 4.5 + k * 3.9, cols[i].r ? { align: 'right' } : {})); x += w; });
          P.y += h; doc.setDrawColor(...LINE); doc.setLineWidth(0.2); doc.line(M, P.y, M + CW, P.y);
        });
      },
      pie(extra) {
        const n = doc.getNumberOfPages();
        for (let i = 1; i <= n; i++) {
          doc.setPage(i); P.tri(H - 18, 0.8); P.font(7.8, 0, GREY); doc.text(CL.telefonos + '   |   ' + CL.redes + '   |   ' + CL.email, M, H - 13); { const gen = 'Generado el ' + U.fdatetime(Date.now()), t = (extra ? extra + '   |   ' : '') + gen, cabe = doc.getTextWidth(t) < CW - 24; if (!cabe) doc.text(gen, W - M, H - 13, { align: 'right' }); doc.text(cabe ? t : extra, M, H - 9); } doc.text('Página ' + i + ' de ' + n, W - M, H - 9, { align: 'right' });
          if (!C.HAS_FB) { doc.setGState(new doc.GState({ opacity: 0.1 })); P.font(64, 1, RED); doc.text('PRUEBA', W / 2, H / 2 + 30, { align: 'center', angle: 35 }); doc.setGState(new doc.GState({ opacity: 1 })); }
        }
        return doc;
      }
    };
    return P;
  }
  const club = o => { const p = o.priv || {}; return { director: { img: p.firmaDirector, nombre: CL.director, rol: CL.cargoDirector }, presi: p }; };
  const hoy = ts => { const d = ts ? new Date(ts) : new Date(); return d.getDate() + ' de ' + U.MESES[d.getMonth()].toLowerCase() + ' de ' + d.getFullYear(); };

  const fr = (o, k) => ((o.c || {})[k] || {}).img, firC = o => { const f = (o.c || {}).firmaClub; return f ? { img: f.img, nombre: f.por, rol: f.rol } : { nombre: CL.director, rol: CL.cargoDirector }; };

  const DOCS = {
    /* Todos los datos del formulario. Lo que la familia no llenó sale como “No indicado” */
    ficha(P, a, o) {
      const d = P.doc, adj = o.adj || {}, M = P.M, CW = P.CW, ad = U.age(a.fechaNacimiento) >= 18, f = v => v && U.fdate(v), tel = v => v && U.telVer(v); P.rh = 8; P.vacio = 'No indicado';
      const si = v => v ? 'Sí' : 'No', sep = () => { P.y += 2.6; };
      P.head('Ficha técnica del jugador', 'Temporada ' + T + '. Registrada el ' + U.fdatetime(a.creado), ['Radicado', a.radicado || '—']);

      P.sec('1. Datos del atleta'); const y0 = P.y, w = CW - 34; P.rh = 9.5;
      P.row([['Nombres', a.nombres], ['Apellidos', a.apellidos]], w);
      P.row([['Documento', docId(a), 1.2], ['Fecha de nacimiento', f(a.fechaNacimiento)], ['Edad', U.age(a.fechaNacimiento) + ' años', .7], ['Género', a.genero, .9]], w);
      P.row([['Lugar de nacimiento', a.lugarNacimiento, 1.5], ['País', a.nacPais]], w);
      P.row([['WhatsApp del atleta', a.telefono ? tel(a.telefono) : 'No tiene o no autorizado', 1.5], ['Permiso del representante', a.telefono ? (ad ? 'Mayor de edad' : si(a.telefonoAutorizado)) : 'No aplica']], w);
      const h = Math.max(P.y - y0, 38); d.setDrawColor(...LINE); if (P.y - y0 < h) d.rect(M, y0, w, h); d.rect(M + w, y0, 34, h);
      if (a.foto) try { d.addImage(a.foto, 'JPEG', M + w + 2.8, y0 + (h - 34) / 2, 28.4, 34); } catch (e) { } else { P.font(8, 0, GREY); d.text('Sin foto', M + w + 17, y0 + h / 2, { align: 'center' }); }
      P.rh = 8; P.y = y0 + h; P.row([['Dirección de habitación', a.direccion]]); P.row([['Municipio', a.municipio], ['Parroquia', a.parroquia], ['Casa de estudio', a.casaEstudio, 1.3], ['Año o semestre', a.anioEstudio, .8]]); sep();

      if (a.repNombre || !ad) {
        P.sec('2. Representante legal');
        P.row([['Nombre y apellido', a.repNombre, 1.6], ['Cédula', ci(a.repCedula)], ['Parentesco', a.repParentesco], ['Fecha de nacimiento', f(a.repNacimiento)]]);
        P.row([['WhatsApp', tel(a.repTelefono)], ['Correo electrónico', a.repEmail, 1.6, 1]]); sep();
      } else { P.sec('2. Contacto del atleta'); P.row([['WhatsApp', tel(a.repTelefono)], ['Correo electrónico', a.repEmail, 1.6, 1]]); sep(); }

      P.sec('3. Padre y madre');
      [['padre', 'Padre'], ['madre', 'Madre']].forEach(([k, t]) => {
        if (!['Nombre', 'Cedula', 'Telefono', 'Nacimiento', 'Email'].some(x => a[k + x])) return P.row([[t, 'La familia dejó este cuadro en blanco']]);
        P.row([[t, a[k + 'Nombre'], 1.6], ['Cédula', ci(a[k + 'Cedula'])], ['Fecha de nacimiento', f(a[k + 'Nacimiento'])]]); P.row([['Teléfono', tel(a[k + 'Telefono'])], ['Correo electrónico', a[k + 'Email'], 1.6, 1]]);
      }); sep();

      P.sec('4. Emergencias y persona autorizada para retirarlo');
      P.row([['En emergencia llamar a', a.emergenciaNombre, 1.6], ['Teléfono', tel(a.emergenciaTelefono)], ['Parentesco', a.emergenciaParentesco]]);
      if (a.autNombre || a.autCedula || a.autTelefono) P.row([['Autorizado para retirarlo', a.autNombre, 1.6], ['Cédula', ci(a.autCedula)], ['Teléfono', tel(a.autTelefono)], ['Parentesco', a.autParentesco]]);
      else P.row([['Otra persona autorizada para retirarlo', 'Ninguna']]); sep();

      P.sec('5. Salud y seguro médico', 32);
      P.row([['Grupo sanguíneo', a.sangre, .7], ['¿Padece alguna enfermedad?', a.enfermedad, 1.5], ['¿Toma algún medicamento?', a.medicamento, 1.5]]); P.row([['Alergias', a.alergias]]);
      if (a.seguro) { P.row([['Seguro médico', a.seguro, 1.4], ['Póliza o carnet', a.seguroPoliza]]); P.row([['Teléfono de emergencias del seguro', tel(a.seguroTelefono), 1.4], ['Atiende por', a.seguroTelefono ? a.seguroCanal : 'No aplica']]); }
      else P.row([['Seguro médico', a.tieneSeguro === 'no' ? 'No tiene' : '']]); sep();

      P.sec('6. Perfil deportivo', 32); const niv = (CFG.NIVELES.find(n => n.id === a.nivel) || {}).nombre || 'Nuevo ingreso';
      P.row([['Categoría', C.catLabel(a.categoria)], ['Grupo', niv], ['Compite en', (a.competencias || []).map(k => (CFG.TIPOS_TORNEO.find(t => t.id === k) || {}).nombre).filter(Boolean).join(', '), 1.5]]);
      P.row([['Posición principal', a.posicion], ['Posición alternativa', a.posicion2], ['Pierna hábil', a.pieHabil, .8]]);
      P.row([['Entrenador(a) actual', a.entrenador], ['Club o escuela anterior', a.clubAnterior], ['Camiseta', a.dorsal, .8]]);
      P.row([['Talla de uniforme', a.talla], ['Calzado', a.calzado], ['Estatura', a.estatura ? a.estatura + ' cm' : ''], ['Peso', a.peso ? a.peso + ' kg' : '']]); sep();

      P.sec('7. Otras actividades');
      if (a.actividades && a.actividades.length) a.actividades.forEach(x => P.row([['Actividad', x.detalle, 2], ['Días', x.dias, 1.4], ['Horas', x.horas]])); else P.row([['Actividades fuera del club', 'Ninguna']]); sep();

      P.sec('8. Pagos'); const pg = adj.pago, ab = o.cta ? C.estadoCuenta(o.cta).abonos.slice(-3) : [];
      if (ab.length) ab.forEach(x => P.row([['Pago', U.money(x.monto), .8], ['Detalle y medio de pago', [x.detalle, x.metodo].filter(Boolean).join(' / '), 2.2], ['Fecha', U.fdate(x.fecha)], ['Referencia', x.referencia]]));
      else if (pg) P.row([['Inscripción, reportado por la familia', pg.monto, 1.4], ['Medio de pago', pg.metodo], ['Fecha', f(pg.fecha)], ['Referencia', pg.referencia], ['Comprobante', pg.comprobante ? 'Anexo' : 'No adjuntó', .8]]);
      else P.row([['Inscripción', 'La familia no reportó un pago con la ficha']]); sep();

      P.sec('9. Autorizaciones de la familia', 40);
      C.LEGAL.CLAUSULAS.forEach(c => {
        P.font(8.6, 0); const l = d.splitTextToSize(c.resumen, CW - 40), hh = 8 + (l.length - 1) * 3.8, ok = !!a[c.id]; P.need(hh + 2); d.setDrawColor(...LINE); d.setLineWidth(0.2); d.rect(M, P.y, CW, hh + 1.6);
        P.font(8.8, 1); d.text(c.titulo, M + 2, P.y + 3.9); P.font(8.6, 0, GREY); d.text(l, M + 2, P.y + 7.7); P.font(9, 1, ok ? GREEN : RED); d.text(ok ? 'Aceptado' : c.req ? 'Sin aceptar' : 'No autorizó', M + CW - 2, P.y + 5.6, { align: 'right' }); P.y += hh + 1.6;
      });
      P.y += 5; const fc = adj.firmaClub; P.need(62); P.font(9.6, 1); d.text('Declaración de compromiso', M, P.y); P.y += 1.8; P.para(C.LEGAL.COMPROMISO, { size: 9, lh: 4.2 }); P.y += 2;
      const cl = fc ? { img: fc.img, nombre: fc.por, rol: 'Por el club. ' + fc.rol } : { nombre: '', rol: 'Por el club' };
      P.firmas(ad ? [{ img: adj.firmaRep, nombre: U.fullName(a), rol: 'Atleta. ' + docId(a) }, cl] : [{ img: adj.firmaAtleta, nombre: U.fullName(a), rol: 'Alumno' }, { img: adj.firmaRep, nombre: a.repNombre, rol: 'Representante (' + (a.repParentesco || '').toLowerCase() + '). C.I. ' + ci(a.repCedula) }, cl], 18);
      P.need(9); d.setFillColor(...(fc ? [232, 244, 236] : [253, 246, 214])); d.roundedRect(M, P.y, CW, 8, 1.5, 1.5, 'F'); P.font(8.8, 1, fc ? GREEN : INK);
      d.text(fc ? 'Revisada y firmada por el club el ' + U.fdatetime(fc.fecha) : 'Pendiente de revisión y firma del club.', M + 3, P.y + 5.2); P.y += 10;
      if (pg && pg.comprobante) try {
        P.page(); P.sec('Anexo. Comprobante del pago reportado'); P.y += 5; const im = d.getImageProperties(pg.comprobante), k = Math.min(CW / im.width, (P.fin - P.y) / im.height, 0.3); d.addImage(pg.comprobante, im.fileType, M + (CW - im.width * k) / 2, P.y, im.width * k, im.height * k);
      } catch (e) { console.warn(e); }
      return a.codigo ? 'Verificación ' + a.codigo : '';
    },
    convenio(P, a, o, pct) {
      const pr = club(o).presi, ad = U.age(a.fechaNacimiento) >= 18;
      P.head('Convenio de jugador aficionado', pct === 50 ? 'Media beca: exoneración del 50% de la mensualidad' : 'Exoneración del 100% de la mensualidad', ['Temporada', T]);
      const L = (v, n = 30) => v ? '**' + v + '**' : '_'.repeat(n);
      P.para('Entre el Club **' + CL.nombre.toUpperCase() + '**, identificado con **R.I.F. ' + CL.rif + '**, perteneciente a la Asociación de Fútbol del Estado Zulia, representado en este acto por el ciudadano **' + CL.presidente.toUpperCase() + '**, portador de la cédula de identidad ' + L(pr.presidenteCedula, 16) + ', en su carácter de Presidente, por una parte, y por la otra, el (la) ciudadano(a) ' + L(U.fullName(a)) + ', titular de la cédula de identidad ' + L(docId(a)) + ', con fecha de nacimiento ' + L(U.fdate(a.fechaNacimiento)) + ', quien en lo sucesivo se denominará **el jugador**, se conviene suscribir el presente convenio' +
        (ad ? '. El jugador declara que los datos suministrados son veraces,' : ', y yo, ' + L(a.repNombre) + ', con cédula de identidad ' + L(ci(a.repCedula), 16) + ', en mi carácter de **representante legal del jugador(a)**, suscribo el presente convenio, declaro que los datos suministrados son veraces,') + ' reconociendo a su vez las obligaciones con el Club antes mencionado, con las consecuencias reglamentarias que este acto conlleva.', { size: 10, lh: 5 });
      P.y += 7; P.font(11.5, 1); P.doc.text('Cláusulas del convenio', P.M, P.y); P.y += 3.4;
      C.LEGAL.CONVENIO(pct).forEach((t, i) => { P.need(12); P.font(10, 1, RED); P.doc.text((i + 1) + '.', P.M, P.y + 3.5); P.para(t, { size: 10, lh: 4.8, ind: 7 }); P.y += 1.9; });
      P.y += 3; P.need(38); P.font(10, 0); P.doc.text('Fecha: ' + hoy(), P.M, P.y); P.y += 3;
      P.firmas([{ img: fr(o, 'firmaClub'), nombre: CL.presidente, rol: 'El Club (firma y sello)' }, { img: fr(o, 'firmaAtleta'), nombre: U.fullName(a), rol: 'El jugador' }].concat(ad ? [] : [{ img: fr(o, 'firmaRep'), nombre: a.repNombre, rol: 'El representante legal' }], [{ nombre: 'Asociación Zulia', rol: 'Firma y sello' }]), 22);
    },
    convenio50(P, a, o) { return DOCS.convenio(P, a, o, 50); },
    convenio100(P, a, o) { return DOCS.convenio(P, a, o, 100); },
    solvencia(P, a, o) {
      const num = o.num + ' - ' + (o.anio || new Date().getFullYear());
      P.head('Solvencia administrativa', 'Emitida el ' + hoy(o.fecha), ['Solvencia N.°', num]);
      P.y += 8; P.para('Por medio de la presente hacemos constar que el atleta **' + U.fullName(a).toUpperCase() + '**, identificado con cédula de identidad **' + docId(a) + '**, categoría **' + C.catLabel(a.categoria) + '**, se encuentra **solvente administrativamente** con la ' + CL.nombre.toUpperCase() + ' en cuanto a lo referente a **inscripción, mensualidad y aportes de torneos de liga y asociados**, de acuerdo a su categoría de competencia.', { size: 12, lh: 7 });
      P.y += 5; P.para('Por lo tanto, **autorizamos su proceso de inscripción para el año deportivo ' + (o.para || T) + '** en la ' + CL.nombre.toUpperCase() + ' o en otra academia asociada, si es su preferencia.', { size: 12, lh: 7 });
      P.y += 14; const x = P.M + P.CW / 2 - 42; const f = club(o).director;
      if (f.img) try { P.doc.addImage(f.img, 'PNG', x + 10, P.y, 64, 17.3); } catch (e) { }
      P.doc.setDrawColor(...INK); P.doc.line(x, P.y + 20, x + 84, P.y + 20); P.font(11, 1); P.doc.text(CL.director, P.W / 2, P.y + 25.5, { align: 'center' }); P.font(9.5, 0, GREY); P.doc.text(CL.cargoDirector, P.W / 2, P.y + 30, { align: 'center' }); P.y += 40;
      return 'Verificación ' + (o.codigo || '');
    },
    normas(P, a, o) {
      const N = C.LEGAL.NORMAS; P.head('Normas de entrenamiento', 'Vigentes desde el ' + N.vigencia, ['Temporada', T]); P.y += 2;
      [['Los alumnos deben', N.alumnos], ['Los padres y representantes deben', N.padres]].forEach(([t, l]) => { P.sec(t); P.y += 3; l.forEach((x, i) => { P.need(10); P.font(9.8, 1, RED); P.doc.text((i + 1) + '.', P.M, P.y + 3.4); P.para(x, { size: 9.8, lh: 4.6, ind: 7 }); P.y += 1.6; }); P.y += 2; });
      P.y += 2; P.firmas(a ? [firC(o), { img: fr(o, 'firmaAtleta'), nombre: U.fullName(a), rol: 'Alumno' }].concat(U.age(a.fechaNacimiento) >= 18 ? [] : [{ img: fr(o, 'firmaRep'), nombre: a.repNombre, rol: 'Representante' }]) : [{ nombre: CL.director, rol: CL.cargoDirector }], 15);
    },
    estado(P, a, o) {
      const e = C.estadoCuenta(o.cta); const pf = CFG.PERFILES[e.perfil];
      P.head('Estado de cuenta', 'Al ' + hoy(), ['Saldo pendiente', U.money(e.debe)]);
      P.row([['Atleta', U.fullName(a), 1.8], ['Cédula', docId(a)], ['Categoría', C.catLabel(a.categoria)], ['Perfil', pf.nombre, .8]]); P.row([['Representante', a.repNombre, 1.8], ['Teléfono', a.repTelefono], ['Total pagado', U.money(e.pagado)], ['Saldo a favor', U.money(e.favor), 0.8]]); P.y += 8;
      P.font(11, 1); P.doc.text('Cargos', P.M, P.y); P.y += 1.7;
      const EST = { pagado: 'Pagado', mora: 'Vencido', abonado: 'Abonado', pendiente: 'Pendiente' };
      P.tabla([{ t: 'Concepto', w: 3.2 }, { t: 'Vence', w: 1.2 }, { t: 'Valor', w: 1, r: 1 }, { t: 'Pagado', w: 1, r: 1 }, { t: 'Debe', w: 1, r: 1, b: 1 }, { t: 'Estado', w: 1.1, b: 1, col: r => ({ Pagado: GREEN, Vencido: RED })[r[5]] }], e.cargos.map(c => [c.concepto, U.fdate(c.vence || c.fecha), U.money(c.monto), U.money(c.pagado), U.money(c.debe), EST[c.estado]]), 'Sin cargos registrados');
      P.y += 7; P.need(24); P.font(11, 1); P.doc.text('Pagos recibidos', P.M, P.y); P.y += 1.7;
      P.tabla([{ t: 'Fecha', w: 1.1 }, { t: 'Recibo', w: 1 }, { t: 'Medio de pago', w: 1.6 }, { t: 'Referencia', w: 1.6 }, { t: 'Valor', w: 1, r: 1, b: 1 }], e.abonos.map(x => [U.fdate(x.fecha), x.recibo, x.metodo, x.referencia, U.money(x.monto)]), 'Sin pagos registrados');
      if (o.cuentaPago && e.debe > 0) { P.y += 6; P.need(20); P.font(9.5, 1); P.doc.text('Datos para pagar', P.M, P.y); P.y += 4.4; P.font(9.5, 0); const l = P.doc.splitTextToSize(o.cuentaPago, P.CW); P.doc.text(l, P.M, P.y); P.y += l.length * 4.4; }
    },
    recibo(P, a, o) {
      const b = o.abono, e = C.estadoCuenta(o.cta); P.head('Recibo de pago', 'Fecha del pago: ' + U.fdate(b.fecha), ['Recibo N.°', b.recibo || '—']);
      P.y += 2; P.doc.setFillColor(...SOFT); P.doc.roundedRect(P.M, P.y, P.CW, 24, 3, 3, 'F'); P.font(9.5, 0, GREY); P.doc.text('Recibimos la cantidad de', P.M + 6, P.y + 8); P.font(25, 1, GREEN); P.doc.text(U.money(b.monto) + ' ' + CFG.MONEDA.codigo, P.M + 6, P.y + 18.5);
      if (b.montoBs) { P.font(9.5, 0, GREY); P.doc.text('Pagado en bolívares', P.W - P.M - 6, P.y + 8, { align: 'right' }); P.font(12, 1); P.doc.text('Bs. ' + (+b.montoBs).toLocaleString(CFG.LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), P.W - P.M - 6, P.y + 14, { align: 'right' }); P.font(8.5, 0, GREY); P.doc.text('Tasa: ' + b.tasa, P.W - P.M - 6, P.y + 19, { align: 'right' }); }
      P.y += 29; P.row([['Atleta', U.fullName(a), 1.8], ['Cédula', docId(a)], ['Categoría', C.catLabel(a.categoria)]]); P.row([['Por concepto de', b.detalle || 'Abono a cuenta']]); P.row([['Medio de pago', b.metodo], ['Referencia', b.referencia], ['Recibido por', b.por], ['Saldo pendiente hoy', U.money(e.debe)]]);
      P.y += 10; P.firmas([{ nombre: b.por, rol: 'Administración' }, { nombre: a.repNombre || U.fullName(a), rol: 'Quien paga' }], 18);
    },
    /* Recibo de nómina con lo que pide el artículo 106 de la LOTTT */
    nomina(P, a, o) {
      const x = o.x, p = x.p, r = x.r, g = x.pago, arr = l => !l ? [] : Array.isArray(l) ? l : Object.values(l), bs = n => (+n || 0).toLocaleString(CFG.LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 }), lab = p.vinculo === 'laboral', ded = arr(r.ded), pat = arr(r.pat), cols = n => [{ t: n, w: 3, b: 1 }, { t: 'Detalle', w: 2.6 }, { t: 'Bs.', w: 1.3, r: 1, b: 1 }, { t: 'USD', w: .9, r: 1 }], f = l => l.map(i => [i.t, i.det || ' ', bs(i.bs), U.money(i.usd)]);
      P.head(lab ? 'Recibo de pago de nómina' : 'Recibo de honorarios', o.periodo + '. Del ' + U.fdate(o.per.desde) + ' al ' + U.fdate(o.per.hasta), ['Recibo N.°', g.numero]);
      P.y += 1; P.row([['Nombre y apellido', p.nombre, 1.8], ['Cédula', p.cedula], ['Cargo', p.cargo, 1.5]]); P.row([['Fecha de ingreso', p.ingreso && U.fdate(p.ingreso)], [lab ? 'Salario mensual' : 'Honorarios al mes', U.money(r.salarioMes)], ['Días pagados', String(r.dias).replace('.', ',')], ['Tasa BCV (Bs. por USD)', (+o.tasa).toLocaleString(CFG.LOCALE)]]);
      P.y += 5; P.tabla(cols(lab ? 'Asignaciones' : 'Honorarios'), f(arr(r.asig)).concat([['Total asignaciones', ' ', bs(r.asigBs), U.money(r.asigUsd)]]));
      if (ded.length) { P.y += 5; P.tabla(cols('Deducciones'), f(ded).concat([['Total deducciones', ' ', bs(r.dedBs), U.money(r.dedUsd)]])); }
      P.y += 5; P.need(24); P.doc.setFillColor(...SOFT); P.doc.roundedRect(P.M, P.y, P.CW, 21, 3, 3, 'F'); P.font(9.5, 0, GREY); P.doc.text('Neto recibido', P.M + 6, P.y + 7.5); P.font(22, 1, GREEN); P.doc.text('Bs. ' + bs(r.netoBs), P.M + 6, P.y + 16.5); P.font(9.5, 0, GREY); P.doc.text('Equivale a', P.W - P.M - 6, P.y + 7.5, { align: 'right' }); P.font(14, 1); P.doc.text(U.money(r.netoUsd) + ' ' + CFG.MONEDA.codigo, P.W - P.M - 6, P.y + 15.5, { align: 'right' }); P.y += 25;
      P.row([['Fecha del pago', U.fdate(g.fecha)], ['Medio de pago', g.metodo], ['Referencia', g.referencia || 'No aplica'], ['Registrado por', g.por]]);
      if (pat.length) { P.y += 4; P.need(12); P.font(8.4, 1); P.doc.text('Aportes que paga el club, no se te descuentan', P.M, P.y + 3); P.font(8.4, 0, GREY); const l = P.doc.splitTextToSize(pat.map(i => i.t + ' Bs. ' + bs(i.bs)).join('.  ') + '.', P.CW); P.doc.text(l, P.M, P.y + 7.4); P.y += 7 + l.length * 4; }
      P.y += 2; P.firmas([{ img: (o.priv || {}).firmaDirector, nombre: CL.director, rol: CL.cargoDirector }, { img: (g.firma || {}).img, nombre: p.nombre, rol: 'Recibí conforme. C.I. ' + (p.cedula || '') }], 16);
      if (lab) { P.y -= 1; P.need(2); P.font(7.8, 0, GREY); P.doc.text('Recibo emitido según el artículo 106 de la Ley Orgánica del Trabajo, los Trabajadores y las Trabajadoras.', P.M, P.y); P.y += 4; }
    },
    planillaNomina(P, a, o) {
      const v = o.v, bs = n => (+n || 0).toLocaleString(CFG.LOCALE, { minimumFractionDigits: 2, maximumFractionDigits: 2 }); P.head('Planilla de nómina', o.titulo + '. Del ' + U.fdate(v.per.desde) + ' al ' + U.fdate(v.per.hasta), ['Neto a pagar', U.money(v.neto)]);
      P.row([['Personas', String(v.filas.length)], ['Tasa BCV (Bs. por USD)', v.tasa ? (+v.tasa).toLocaleString(CFG.LOCALE) : 'Por definir'], ['Estado', v.aprobada ? (v.nPag === v.filas.length ? 'Pagada' : 'Aprobada') : 'Borrador'], ['Aprobada por', v.c.aprobadaPor || 'Sin aprobar']]); P.y += 5;
      P.tabla([{ t: 'Persona y cargo', w: 2.5 }, { t: 'Asignaciones Bs.', w: 1.3, r: 1 }, { t: 'Descuentos Bs.', w: 1.2, r: 1 }, { t: 'Neto Bs.', w: 1.3, r: 1, b: 1 }, { t: 'Neto USD', w: .95, r: 1 }, { t: 'Recibo', w: .9, r: 1 }], v.filas.map(x => [x.p.nombre + '\n' + x.p.cargo, bs(x.r.asigBs), bs(x.r.dedBs), bs(x.r.netoBs), U.money(x.r.netoUsd), x.pago ? x.pago.numero : 'Por pagar']).concat([['Total', bs(v.filas.reduce((t, x) => t + x.r.asigBs, 0)), bs(v.filas.reduce((t, x) => t + x.r.dedBs, 0)), bs(v.netoBs), U.money(v.neto), ' ']]));
      P.y += 5; P.row([['Aportes de ley que paga el club', U.money(v.pat)], ['Costo de esta nómina', U.money(U.r2(v.asig + v.pat))]]); P.y += 10; P.firmas([{ nombre: v.c.aprobadaPor || '', rol: 'Administración' }, { img: (o.priv || {}).firmaDirector, nombre: CL.director, rol: CL.cargoDirector }], 18);
    },
    constanciaTrabajo(P, a, o) {
      const p = o.p, lab = p.vinculo === 'laboral', fin = p.estado === 'retirado'; P.head('Constancia de trabajo', 'A quien pueda interesar'); P.y += 8;
      P.para('Quien suscribe, **' + CL.director + '**, ' + CL.cargoDirector + ' de la **' + CL.nombre + '**, R.I.F. ' + CL.rif + ', hace constar que **' + p.nombre + '**, C.I. **' + (p.cedula || '') + '**, ' + (fin ? 'prestó' : 'presta') + ' sus servicios en esta institución ' + (fin ? 'desde el **' + U.fdate(p.ingreso) + '** hasta el **' + U.fdate(p.salida) + '**' : 'desde el **' + U.fdate(p.ingreso) + '**') + ', con el cargo de **' + p.cargo + '**' + (lab ? '' : ', por honorarios profesionales') + (+p.mensual && !fin ? ', con un ingreso mensual de **' + U.money(p.mensual) + ' ' + CFG.MONEDA.codigo + '** o su equivalente en bolívares a la tasa oficial del Banco Central de Venezuela' : '') + '.', { size: 11.5, lh: 6.6 });
      P.y += 6; P.para('Constancia que se expide a solicitud de la parte interesada, en Maracaibo, el ' + hoy() + '.', { size: 11.5, lh: 6.6 }); P.y += 24; P.firmas([{ img: (o.priv || {}).firmaDirector, nombre: CL.director, rol: CL.cargoDirector }], 20);
    },
    gastos(P, a, o) {
      const g = o.g; P.head('Informe de gastos', U.ymLabel(o.mes), ['Total del mes', U.money(g.total)]); P.row([['Ingresos del mes', U.money(g.ingresos)], ['Gastos del mes', U.money(g.total)], ['Resultado', (g.ingresos - g.total < 0 ? '-' : '') + U.money(Math.abs(U.r2(g.ingresos - g.total)))], ['Gastos del mes anterior', U.money(g.antes)]]);
      P.y += 5; P.tabla([{ t: 'Por categoría', w: 2.4, b: 1 }, { t: 'Gastado', w: 1, r: 1, b: 1 }, { t: 'Parte del total', w: 1, r: 1 }, { t: 'Presupuesto', w: 1, r: 1 }], g.cats.filter(c => c.v || c.pres).map(c => [c.t, U.money(c.v), g.total ? Math.round(c.v / g.total * 100) + '%' : '', c.pres ? U.money(c.pres) : 'Sin definir']));
      P.y += 5; P.tabla([{ t: 'Fecha', w: .9 }, { t: 'Gasto', w: 2.7 }, { t: 'Categoría', w: 1.4 }, { t: 'Medio y soporte', w: 1.7 }, { t: 'USD', w: .8, r: 1, b: 1 }], g.lista.map(x => [U.fdate(x.fecha), [x.detalle || x.concepto, x.proveedor].filter(Boolean).join('. '), o.nombreCat(x), [x.metodo, x.factura && 'factura ' + x.factura, x.referencia && 'ref. ' + x.referencia].filter(Boolean).join(', '), U.money(x.monto)])); P.y += 12; P.firmas([{ nombre: o.por, rol: 'Administración' }, { img: (o.priv || {}).firmaDirector, nombre: CL.director, rol: CL.cargoDirector }], 18);
    },
    /* Cartas: colegio, constancia, viaje y libre. Sin firma queda la línea para firmar en papel */
    carta(P, a, o) {
      const c = o.c, t = o.t, ad = U.age(a.fechaNacimiento) >= 18, quien = window.CARTAS.firman(c, a); P.head(t.titulo, 'Maracaibo, ' + hoy(c.creado), c.num ? ['Carta N.°', c.num] : null); P.y += 6;
      if (t.para.length) { P.font(11, 1); P.doc.text(t.para[0], P.M, P.y); if (t.para[1]) P.doc.text(P.doc.splitTextToSize(t.para[1], P.CW), P.M, P.y + 5.6); P.y += t.para[1] ? 14.5 : 9; }
      t.parrafos.forEach(x => { P.para(x, { size: 11.5, lh: 6.5 }); P.y += 4; }); if (c.tipo === 'excusa') { P.para('Contacto del club: ' + CL.telefonos + '.', { size: 11.5, lh: 6.5 }); } P.y += 12;
      P.firmas([firC(o)].concat(quien.includes('rep') ? [{ img: fr(o, 'firmaRep'), nombre: a.repNombre, rol: 'Representante (' + (a.repParentesco || 'legal').toLowerCase() + '). C.I. ' + ci(a.repCedula) }] : quien.includes('atleta') ? [{ img: fr(o, 'firmaAtleta'), nombre: U.fullName(a), rol: 'Atleta. ' + docId(a) }] : []), 24);
      const f = ['firmaClub', 'firmaRep', 'firmaAtleta'].map(k => c[k]).filter(Boolean); if (f.length) { P.need(8); P.font(7.8, 0, GREY); P.doc.text(P.doc.splitTextToSize('Firmado en la plataforma del club. ' + f.map(x => x.por + ', ' + U.fdatetime(x.fecha)).join('   |   '), P.CW), P.M, P.y + 2); }
      return c.codigo ? 'Verificación ' + c.codigo : '';
    },
    /* Cuentas de un partido o viaje, y la caja del equipo */
    grupo(P, a, o) {
      const k = o.k, u = window.GRUPO.usd; P.head('Cuentas del equipo', o.cat + '. ' + o.titulo + '. ' + o.fecha, [k.saldo < 0 ? 'Faltó por cubrir' : 'Quedó a favor', u(Math.abs(k.saldo))]); P.row([['Aportes', u(k.entra)], ['Gastos', u(k.sale)], ['Aportaron', k.pagaron.length + ' de ' + k.q.length + ' jugadores'], ['En la caja del equipo', u(o.caja)]]); P.y += 5;
      P.tabla([{ t: 'Gasto', w: 4, b: 1 }, { t: 'USD', w: 1, r: 1, b: 1 }], o.gastos.map(g => [g[0], u(g[1])]), 'Sin gastos'); if (o.nombres.length) { P.y += 6; P.sec('Aportaron'); P.y += 5; P.para(o.nombres.join(', ') + '.', { size: 10, lh: 5.4 }); } P.y += 14; P.firmas([{ nombre: o.por, rol: 'Delegación del equipo' }, { nombre: '', rol: 'Entrenador(a)' }], 18);
    },
    grupoCaja(P, a, o) {
      const u = window.GRUPO.usd, k = o.k; P.head('Caja del equipo', o.cat, ['Saldo', u(k.saldo)]); P.row([['Aportes', u(k.entra)], ['Gastos', u(k.sale)], ['Actividades', o.l.length]]); P.y += 5;
      P.tabla([{ t: 'Fecha', w: 1 }, { t: 'Actividad', w: 3, b: 1 }, { t: 'Aportaron', w: 1.1 }, { t: 'Aportes', w: 1, r: 1 }, { t: 'Gastos', w: 1, r: 1 }, { t: 'Saldo', w: 1, r: 1, b: 1 }], o.l.slice().reverse().map(x => [U.fdate(x.fecha), x.titulo, x.k.pagaron.length + ' de ' + x.k.q.length, u(x.k.entra), u(x.k.sale), u(x.k.saldo)])); P.y += 14; P.firmas([{ nombre: o.por, rol: 'Delegación del equipo' }, { nombre: '', rol: 'Recibe' }], 18);
    },
    inventario(P, a, o) {
      const r = o.r; P.head('Inventario de la escuela', U.fdate(U.today(), 'long'), ['Piezas', r.total]); P.row([['Disponibles', r.disp], ['Entregados', r.prestado], ['Por reparar', r.danado], ['Por ubicar', r.perdido]]); P.y += 5;
      P.tabla([{ t: 'N.°', w: .5 }, { t: 'Material', w: 2.6, b: 1 }, { t: 'Grupo', w: 1.5 }, { t: 'Total', w: .7, r: 1 }, { t: 'Disponible', w: .9, r: 1, b: 1 }, { t: 'Novedad', w: 2.2 }], o.l.map((x, i) => [i + 1, x.nombre, x.g, x.e.total, x.e.disp, [x.e.prestado && x.e.prestado + ' entregados', x.e.danado && x.e.danado + ' por reparar', x.e.perdido && x.e.perdido + ' por ubicar', x.nota].filter(Boolean).join('. ') || ' ']));
      if (o.sal.length) { P.y += 6; P.tabla([{ t: 'Lo tiene', w: 1.5, b: 1 }, { t: 'Material', w: 4 }, { t: 'Devuelve', w: 1 }], o.sal.map(s => [s.quien, s.t, U.fdate(s.fecha)])); } P.y += 14; P.firmas([{ nombre: o.por, rol: 'Responsable del inventario' }, { nombre: CL.director, rol: CL.cargoDirector }], 18);
    },
    /* Hoja de la sesión: bloques y pizarras */
    sesion(P, a, o) {
      const d = P.doc, s = o.s, M = P.M, CW = P.CW, hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); P.head('Sesión de entrenamiento', o.cat + '. ' + o.linea.t + '. ' + U.fdate(o.e.fecha, 'long') + (o.e.hora ? ', ' + o.e.hora : '') + (o.e.lugar ? ', ' + o.e.lugar : ''), ['Foco del día', o.foco.t]);
      d.setFillColor(...hx(o.foco.c)); d.rect(M, P.y, 2, 11, 'F'); P.font(11, 1); d.text(o.tema, M + 5, P.y + 4.4); P.font(9.4, 0, GREY); d.text(o.foco.d, M + 5, P.y + 9.4); P.y += 16; let t = 0;
      P.tabla([{ t: 'Minuto', w: .8 }, { t: 'Bloque', w: 2.3, b: 1 }, { t: 'Dura', w: .7 }, { t: 'Qué se hace', w: 5 }], s.bloques.map(b => { const r = [t + "'", b.t, b.min + "'", [(b.nota || ''), [].concat(b.ej || []).map(x => (o.ejs.find(e => e.id === x) || {}).t).filter(Boolean).join(', ')].filter(Boolean).join(' ')]; t += b.min; return r; })); P.y += 7;
      const g = 8, w = (CW - g) / 2, h = w * .6; for (let i = 0; i < o.ejs.length; i += 2) {
        const par = o.ejs.slice(i, i + 2), tx = par.map(e => { P.font(8.4, 0); return [].concat(e.claves || []).slice(0, 3).flatMap(c => d.splitTextToSize('- ' + c, w)); }), alto = h + 10 + Math.max(...tx.map(l => l.length)) * 3.8; P.need(alto + 4);
        par.forEach((e, j) => { const X = M + j * (w + g); P.font(10.4, 1); d.text(e.t, X, P.y + 3); d.addImage(o.im[e.id], 'JPEG', X, P.y + 5, w, h); P.font(8.4, 0, GREY); d.text(tx[j], X, P.y + h + 9.4); }); P.y += alto + 4;
      }
      return 'Flecha continua: pase. Punteada: carrera. Amarilla: conducción';
    },
    /* Informe de entrenamiento por criterios */
    metodo(P, a, o) {
      const d = P.doc, R = o.R, D = window.PLAN, M = P.M, CW = P.CW, hx = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)), dc = n => String(n).replace('.', ','), v = (n, u) => n == null ? 'Sin datos' : dc(n) + (u || ''); P.head('Informe de entrenamiento', o.cat + '. ' + D.LINEAS[R.linea].t + '. ' + o.per, ['Sesiones hechas', R.hechas]);
      d.setFillColor(...INK); d.roundedRect(M, P.y, CW, 20, 3, 3, 'F'); [['Cumplimiento', v(R.cumple, '%')], ['Asistencia', v(R.asis, '%')], ['Minutos', v(R.min)], ['Criterios, de 4', v(R.prom)]].forEach((k, i) => { const X = M + 6 + i * CW / 4; P.font(8.4, 0, [207, 198, 184]); d.text(k[0], X, P.y + 7); P.font(15, 1, WHITE); d.text(String(k[1]), X, P.y + 14.6); }); P.y += 26;
      const fila = (t, s, p, c, val) => { P.need(9); P.font(9.6, 1); d.text(t, M, P.y + 3.6); if (s) { const w = d.getTextWidth(t); P.font(8.2, 0, GREY); d.text(s, M + w + 2.5, P.y + 3.6); } d.setFillColor(236, 231, 220); d.roundedRect(M + 78, P.y + .8, 80, 3.6, 1, 1, 'F'); if (p > 1.5) { d.setFillColor(...c); d.roundedRect(M + 78, P.y + .8, 80 * p / 100, 3.6, 1, 1, 'F'); } P.font(9.2, 1); d.text(val, M + CW, P.y + 3.8, { align: 'right' }); P.y += 7.4; };
      if (R.tf) { P.sec('En qué se usó el tiempo'); P.y += 2.5; R.focos.forEach(f => fila(D.FOCOS[f.id].t, D.FOCOS[f.id].s, f.pct, hx(D.FOCOS[f.id].c), f.pct + '%')); P.y += 3; }
      if (R.prom) { P.sec('Cómo responde el grupo'); P.y += 2.5; R.crit.forEach(c => fila(c.t, '', c.v ? c.v / 4 * 100 : 0, GREEN, c.v ? dc(c.v) + ' de 4' : 'Sin evaluar')); P.y += 3; }
      if (R.sug.length) { P.sec('Recomendaciones'); P.y += 3; R.sug.forEach(s => { P.font(9, 0); const l = d.splitTextToSize(s[2], CW - 5); P.need(8 + l.length * 4); d.setFillColor(...(s[3] ? hx(D.FOCOS[s[3]].c) : INK)); d.rect(M, P.y, 1.4, 4.4 + l.length * 4, 'F'); P.font(9.8, 1); d.text(s[1], M + 5, P.y + 3.4); P.font(9, 0, GREY); d.text(l, M + 5, P.y + 7.6); P.y += 8.4 + l.length * 4; }); P.y += 1; }
      const h = R.l.filter(x => x.hecha); P.sec('Sesiones', 24); P.tabla([{ t: 'Fecha', w: 1.2 }, { t: 'Tema', w: 2.6, b: 1 }, { t: 'Foco', w: 1.8 }, { t: 'Min', w: .7, r: 1 }, { t: 'Asistieron', w: 1.1, r: 1 }, { t: 'Criterios', w: 1, r: 1 }], h.map(x => { const c = Object.values((x.s || {}).crit || {}).filter(Boolean); return [U.fdate(x.e.fecha, 'short'), x.e.tema || 'Entrenamiento', x.s ? D.FOCOS[x.s.foco].t : 'Sin plan', x.min, x.vino || '', c.length ? dc(Math.round(c.reduce((q, y) => q + +y, 0) / c.length * 10) / 10) : '']; }), 'Sin sesiones'); P.y += 6;
      if (R.rot.l.length) { P.sec('Tiempo de juego en partidos', 24); P.tabla([{ t: 'Jugador', w: 3, b: 1 }, { t: 'Minutos', w: 1, r: 1 }, { t: 'Del tiempo posible', w: 1.4, r: 1 }], R.rot.l.map(x => [o.corto(x.a), x.min, x.pct + '%'])); }
      return 'Preparado por ' + o.por + '. Uso interno del cuerpo técnico';
    },
    /* Informe mensual: una página que se entiende de un vistazo */
    informe(P, a, o) {
      const d = P.doc, x = o.d, A = x.A, G = x.P, M = P.M, CW = P.CW, cut = (t, w) => { t = String(t); if (d.getTextWidth(t) <= w) return t; while (t.length > 3 && d.getTextWidth(t + '…') > w) t = t.slice(0, -1); return t.trim() + '…'; }, T = (t, X, Y, s, b, c, al) => { P.font(s, b, c); d.text(String(t), X, Y, al ? { align: al } : {}); }, n1 = n => Number(n).toLocaleString(CFG.LOCALE, { maximumFractionDigits: 1 }), CREMA = [207, 198, 184], AMA = [250, 230, 26], tit = (t, X, w) => { T(t, X, P.y + 4, 11.5, 1); d.setDrawColor(...LINE); d.setLineWidth(0.3); d.line(X, P.y + 6.6, X + w, P.y + 6.6); };
      P.head('Informe mensual', U.ymLabel(x.ym), ['Categoría', o.cat.split(' · ').pop()]);
      /* Franja principal */
      let y = P.y - 1; d.setFillColor(...INK); d.roundedRect(M, y, CW, 33, 3, 3, 'F'); let tx = M + 6; if (a.foto) try { d.addImage(a.foto, 'JPEG', M + 4, y + 4, 20.9, 25); tx = M + 30; } catch (e) { }
      const w1 = CW - (tx - M) - (A.pct == null ? 6 : 36); T(cut(U.fullName(a), w1), tx, y + 9, 10, 0, CREMA); P.font(18, 1, WHITE); d.text(cut(x.titulo, w1), tx, y + 17); P.font(10, 0, CREMA); d.text(d.splitTextToSize(x.frase, w1).slice(0, 2), tx, y + 23.5);
      if (A.pct != null) { const cx = M + CW - 18, cy = y + 14.5, r = 9.5, arco = (p, c) => { d.setDrawColor(...c); d.setLineWidth(3); const n = Math.max(1, Math.round(p * 120)); for (let i = 0; i < n; i++) { const q = k => -Math.PI / 2 + (k > i && i < n - 1 ? k + .35 : k) / 120 * 2 * Math.PI; d.line(cx + r * Math.cos(q(i)), cy + r * Math.sin(q(i)), cx + r * Math.cos(q(i + 1)), cy + r * Math.sin(q(i + 1))); } }; d.setLineCap('butt'); arco(1, [74, 67, 56]); if (A.pct) arco(A.pct / 100, AMA); T(A.pct + '%', cx, cy + 1.8, 13, 1, WHITE, 'center'); T('de asistencia', cx, y + 30, 8, 0, CREMA, 'center'); }
      P.y = y + 37;
      /* Logros */
      if (x.logros.length) { const n = x.logros.length, g = 3, w = (CW - g * (n - 1)) / n; x.logros.forEach((l, i) => { const X = M + i * (w + g); d.setFillColor(255, 249, 200); d.roundedRect(X, P.y, w, 14, 2, 2, 'F'); d.setFillColor(...AMA); d.rect(X, P.y + 2, 1.4, 10, 'F'); P.font(9.6, 1); d.text(cut(l[1], w - 6), X + 4, P.y + 6); P.font(7.8, 0, GREY); d.text(cut(l[2], w - 6), X + 4, P.y + 10.6); }); P.y += 18.5; }
      /* Entrenamientos y partidos */
      const g = 8, w = (CW - g) / 2, X2 = M + w + g, y0 = P.y; tit('Entrenamientos', M, w); T(A.total ? A.vino + ' de ' + A.total : '', M + w, y0 + 4, 9.5, 1, GREEN, 'right'); let yi = y0 + 10;
      if (A.total) { const por = 8, c = (w - 1) / por; A.l.slice(0, 24).forEach((s, i) => { const X = M + (i % por) * c + c / 2, Y = yi + Math.floor(i / por) * 13 + 4.4; if (s.vino) { d.setFillColor(...GREEN); d.circle(X, Y, 3.9, 'F'); } else { d.setDrawColor(150, 141, 127); d.setLineWidth(0.4); d.circle(X, Y, 3.7, 'S'); } T(+s.fecha.slice(8), X, Y + 1.2, 8.6, 1, s.vino ? WHITE : GREY, 'center'); T(U.DIAS[U.parseDate(s.fecha).getDay()].slice(0, 3), X, Y + 7, 6.6, 0, GREY, 'center'); }); yi += Math.ceil(Math.min(24, A.total) / por) * 13; T('Verde: vino.  Círculo vacío: faltó.' + (x.ant.pct != null ? '  Mes anterior: ' + x.ant.pct + '%.' : ''), M, yi + 1.6, 7.6, 0, GREY); yi += 5; } else { T('No se pasó asistencia este mes.', M, yi + 3, 9, 0, GREY); yi += 8; }
      P.y = y0; tit('Partidos', X2, w); T(G.grupo ? 'Jugó ' + G.jugo + ' de ' + G.grupo : '', X2 + w, y0 + 4, 9.5, 1, GREEN, 'right'); let yd = y0 + 9;
      G.l.slice(-5).forEach(p => { const c = p.gf > p.gc ? GREEN : p.gf < p.gc ? [150, 141, 127] : [138, 109, 0]; d.setFillColor(...c); d.roundedRect(X2, yd, 12.5, 7, 1.4, 1.4, 'F'); T(p.gf + ' - ' + p.gc, X2 + 6.25, yd + 4.9, 9, 1, WHITE, 'center'); P.font(9, 1); d.text(cut(p.rival, w - 16), X2 + 15, yd + 3); P.font(7.8, 0, GREY); d.text(cut([U.fdate(p.fecha, 'short') + ', ' + p.modo.toLowerCase(), p.g ? p.g + (p.g > 1 ? ' goles' : ' gol') : '', p.as ? p.as + ' pase' + (p.as > 1 ? 's' : '') + ' de gol' : '', p.mvp ? 'figura' : ''].filter(Boolean).join(', '), w - 16), X2 + 15, yd + 6.6); yd += 9.6; }); if (!G.l.length) { T('Su grupo no jugó partidos este mes.', X2, yd + 4, 9, 0, GREY); yd += 8; }
      P.y = Math.max(yi, yd) + 4;
      /* Valoración y crecimiento */
      const y1 = P.y; let ya = y1, yb = y1; if (x.val.length) { tit('Cómo lo ve su entrenador', M, w); ya = y1 + 10; x.val.forEach(v => { T(v.t, M, ya + 3.4, 9, 1); for (let k = 0; k < 4; k++) { d.setFillColor(...(k < v.n ? GREEN : [228, 222, 210])); d.rect(M + 41 + k * 6.6, ya + 0.6, 5.8, 3.2, 'F'); } T(window.INFORME.NIVEL[v.n], M + w, ya + 3.4, 8.2, 0, GREY, 'right'); ya += 6.6; }); }
      const Xn = x.val.length ? X2 : M, wn = x.val.length ? w : CW; P.y = y1; tit('Crecimiento y nutrición', Xn, wn); yb = y1 + 10;
      if (x.u) { const e = x.u, col = { ok: GREEN, ojo: [138, 109, 0], alto: RED }[e.estado.nivel], df = (k, un) => { if (!x.pv) return ''; const q = e[k] - x.pv[k]; return Math.abs(q) < .05 ? 'igual' : (q > 0 ? '+' : '-') + n1(Math.abs(q)) + un; }; P.font(11, 1, col); d.text(cut(e.estado.familia, wn), Xn, yb + 3.4); [['Peso', n1(e.peso) + ' kg', df('peso', ' kg')], ['Estatura', n1(e.estatura) + ' cm', df('estatura', ' cm')], ['IMC', n1(e.imc), '']].forEach((c, i) => { const X = Xn + i * wn / 3; T(c[0], X, yb + 9.6, 7.8, 0, GREY); T(c[1], X, yb + 14.6, 11, 1); T(c[2], X, yb + 18.4, 7.6, 0, GREY); }); const R = window.CRECE.recomendar(e, []); P.font(8.2, 0, INK); const l = d.splitTextToSize(e.estado.nivel === 'ok' ? 'En casa: ' + R.casa[0][1] : R.consulta, wn).slice(0, 3); d.text(l, Xn, yb + 23.6); yb += 23 + l.length * 3.7; } else { T('No se midió este mes.', Xn, yb + 3, 9, 0, GREY); yb += 8; }
      P.y = Math.max(ya, yb) + 4;
      /* Mensaje, meta y agenda */
      if (x.nota) { P.font(10, 0); const l = d.splitTextToSize(x.nota, CW - 12), h = l.length * 4.8 + 12; P.need(h); d.setFillColor(...SOFT); d.roundedRect(M, P.y, CW, h, 2.5, 2.5, 'F'); d.text(l, M + 6, P.y + 7); T(x.autor + ', entrenador(a)', M + 6, P.y + h - 3.4, 8.2, 1, GREY); P.y += h + 4; }
      P.font(11.5, 1); const ml = d.splitTextToSize(x.meta, CW - 12), mh = ml.length * 5 + 10.5; P.need(mh); d.setFillColor(...GREEN); d.roundedRect(M, P.y, CW, mh, 2.5, 2.5, 'F'); T('Meta para el próximo mes', M + 6, P.y + 6, 8.4, 0, [214, 238, 221]); P.font(11.5, 1, WHITE); d.text(ml, M + 6, P.y + 11.6); P.y += mh + 5;
      if (o.evs.length && P.y + 16 < P.fin) { tit('Lo que viene', M, CW); P.y += 11.4; o.evs.forEach((e, i) => { const X = M + i * CW / 3, W3 = CW / 3 - 4; P.font(9, 1); d.text(cut(e._t === 'entreno' ? e.tema || 'Entrenamiento' : 'Partido contra ' + e.rival, W3), X, P.y); P.font(7.8, 0, GREY); d.text(cut(U.DIAS[U.parseDate(e.fecha).getDay()] + ' ' + U.fdate(e.fecha, 'short') + ', ' + (e.hora || ''), W3), X, P.y + 4); }); P.y += 6; }
      return 'La valoración nutricional es una orientación con las curvas de la OMS y no reemplaza al pediatra';
    }
  };
  async function blob(tipo, a, o = {}) { await load(); const P = lienzo(); const extra = DOCS[tipo](P, a, o); return P.pie(extra).output('blob'); }
  const filename = (tipo, a) => (TITULOS[tipo] + (tipo === 'convenio50' ? ' media beca' : tipo === 'convenio100' ? ' exonerado' : '') + (a ? ' ' + U.fullName(a) : '') + ' ' + T).normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/[^A-Za-z0-9]+/g, '_') + '.pdf';
  C.PDF = { blob, filename, TITULOS, docId };
})();
