/* Compartir por WhatsApp: invitación y documentos PDF */
(function () {
  'use strict';
  const C = window.C, { CFG, U, UI } = C, CL = CFG.CLUB;
  function baseUrl() {
    const here = location.href.replace(/[^/]*([?#].*)?$/, '');
    return /^https?:/.test(here) && !/localhost|127\.0\.0\.1/.test(here) ? here : CL.urlPublica;
  }
  const registroUrl = () => baseUrl() + 'registro.html';
  const inviteMessage = url => '⚽ *' + CL.nombre.toUpperCase() + '*\n\nHola, familia. Ya está abierta la *inscripción ' + CFG.TEMPORADA + '*, ahora digital.\n\nLlena la ficha técnica de tu atleta desde el celular, en unos 7 minutos:\n' + (url || registroUrl()) + '\n\nTen a la mano: la cédula del atleta y la del representante, una foto tipo carnet y, si ya pagaste, la referencia del pago.\n\nSi tienes varios hijos en la escuela, llena una ficha por cada uno.\n\n' + CL.redes;
  async function shareInvite(phone) {
    const text = inviteMessage();
    if (!phone && navigator.share) { try { await navigator.share({ text, title: 'Inscripción ' + CFG.TEMPORADA }); return; } catch (e) { if (e && e.name === 'AbortError') return; } }
    U.wa(phone || '', text);
  }
  async function copy(text, ok) { try { await navigator.clipboard.writeText(text); UI.toast(ok || 'Copiado'); } catch (e) { UI.toast('No se pudo copiar', 'err'); } }

  /* En el celular adjunta el PDF; en computador lo descarga y abre el chat */
  async function sharePdf(blob, filename, text, phone) {
    const file = new File([blob], filename, { type: 'application/pdf' });
    if (navigator.canShare && navigator.canShare({ files: [file] })) {
      try { await navigator.share({ files: [file], text, title: filename }); return true; }
      catch (e) {
        if (e && e.name === 'AbortError') return false;
        try { await navigator.share({ files: [file], title: filename }); return true; } catch (e2) { if (e2 && e2.name === 'AbortError') return false; }
      }
    }
    U.saveBlob(blob, filename);
    setTimeout(() => U.wa(phone || '', text), 400);
    UI.toast('PDF descargado. Adjúntalo en el chat de WhatsApp', 'ok', 5000);
    return true;
  }
  C.Share = { baseUrl, registroUrl, inviteMessage, shareInvite, copy, sharePdf };
})();
