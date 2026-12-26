/* ==========================================================================
   Urgencia: desde el perfil del atleta, llamar o escribir en un toque al seguro,
   al contacto de emergencia y al representante, con los datos médicos a la vista.
   La ven todos los que pueden abrir el perfil, incluidos los entrenadores.
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, { U, UI, CFG } = C, App = window.App, esc = U.esc, ico = App.ico;
  /* Las líneas 0800 y 0500 solo se marcan dentro del país, con el 0 */
  const marcar = t => { const l = U.telVer(t); return 'tel:' + (l[0] === '0' ? U.onlyDigits(l) : '+' + U.tel(t)); };
  const celular = t => { const d = U.tel(t); return d.startsWith('58') ? d[2] === '4' : d.startsWith('57') ? d[2] === '3' : true; };

  App.urgencia = a => {
    const nom = U.fullName(a), ced = C.PDF.docId(a), club = CFG.CLUB.nombreCorto, canal = a.seguroCanal || 'Llamada';
    const L = [];
    if (a.seguro && a.seguroTelefono) L.push({ t: 'Seguro: ' + a.seguro, d: [U.telVer(a.seguroTelefono), a.seguroPoliza && 'Póliza ' + a.seguroPoliza].filter(Boolean).join('. '), tel: a.seguroTelefono, call: canal !== 'WhatsApp', wa: canal !== 'Llamada', m: '🚨 *URGENCIA MÉDICA*\n\nNecesitamos asistencia para un asegurado:\n• Nombre: *' + nom + '*\n• Documento: ' + ced + '\n• Edad: ' + U.age(a.fechaNacimiento) + ' años' + (a.seguroPoliza ? '\n• Póliza: ' + a.seguroPoliza : '') + '\n\nEscribimos de ' + club + '. Por favor indíquenos a dónde llevarlo.' });
    if (a.repTelefono) L.push({ t: a.repNombre || nom, d: (a.repNombre ? (a.repParentesco && a.repParentesco !== 'Otro' ? a.repParentesco + ', representante' : 'Representante') : 'Atleta') + '. ' + U.telVer(a.repTelefono), tel: a.repTelefono, call: true, wa: celular(a.repTelefono) });
    if (a.emergenciaTelefono && U.tel(a.emergenciaTelefono) !== U.tel(a.repTelefono)) L.push({ t: a.emergenciaNombre || 'Contacto de emergencia', d: 'Contacto de emergencia' + (a.emergenciaParentesco ? ', ' + a.emergenciaParentesco : '') + '. ' + U.telVer(a.emergenciaTelefono), tel: a.emergenciaTelefono, call: true, wa: celular(a.emergenciaTelefono) });
    const fam = '🚨 *URGENCIA*\n\nHola. Le escribimos de *' + club + '* por *' + nom + '*. Por favor llámenos lo antes posible.';
    const nada = v => !v || /^(ningun[oa]?|no|n\/?a|sin)\b/i.test(v), dato = (t, v, al) => '<div' + (al ? ' class="al"' : '') + '><dt>' + t + '</dt><dd>' + esc(v) + '</dd></div>';
    UI.modal({
      title: 'Urgencia: ' + nom, size: 'lg',
      body: '<div class="urg-med"><dl>' + dato('Sangre', a.sangre || 'Sin dato') + dato('Edad', U.age(a.fechaNacimiento) + ' años') + dato('Alergias', a.alergias || 'Sin dato', !nada(a.alergias)) + dato('Enfermedad', a.enfermedad || 'Sin dato', !nada(a.enfermedad)) + dato('Medicamento', a.medicamento || 'Sin dato', !nada(a.medicamento)) + dato('Documento', ced) + '</dl></div>' +
        L.map((x, i) => '<div class="urg"><div class="grow"><b>' + esc(x.t) + '</b><span>' + esc(x.d) + '</span></div><div class="urg-b">' + (x.call ? '<a class="btn btn-urg" href="' + marcar(x.tel) + '">' + ico('tel', 'width:18px') + ' Llamar</a>' : '') + (x.wa ? '<button class="btn btn-wa" data-u="' + i + '">' + ico('wa', 'width:18px') + ' WhatsApp</button>' : '') + '</div></div>').join('') +
        (a.seguro ? (a.seguroTelefono ? '' : '<p class="muted mt-s">Tiene seguro con ' + esc(a.seguro) + (a.seguroPoliza ? ' (póliza ' + esc(a.seguroPoliza) + ')' : '') + ', pero la familia no registró el teléfono.</p>') : '<p class="muted mt-s">' + (a.tieneSeguro === 'no' ? 'La familia indicó que no tiene seguro médico.' : 'La familia no registró un seguro médico.') + '</p>') +
        '<a class="urg-911" href="tel:911">' + ico('tel', 'width:18px') + ' Llamar al 911, emergencias en Venezuela</a>',
      onOpen: ov => U.$$('[data-u]', ov).forEach(b => { b.onclick = () => { const x = L[b.dataset.u]; U.wa(x.tel, x.m || fam); }; }),
      actions: [{ label: 'Cerrar' }]
    });
  };
})();
