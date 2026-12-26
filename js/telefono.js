/* ==========================================================================
   Teléfonos: país + número. Un solo formato en toda la app: +58 424 123 4567
   Se usa en cualquier formulario con UI.telHTML(...) o UI.telWrap(input).
   ========================================================================== */
(function () {
  'use strict';
  const C = window.C, { U, UI, CFG } = C;
  /* iso, país, indicativo, dígitos válidos, [ejemplo], [prefijos propios si comparten indicativo] */
  const P = [
    ['VE', 'Venezuela', '58', [10], '424 123 4567'], ['CO', 'Colombia', '57', [10], '300 123 4567'],
    ['AR', 'Argentina', '54', [10, 11]], ['AW', 'Aruba', '297', [7]], ['BO', 'Bolivia', '591', [8]], ['BR', 'Brasil', '55', [10, 11]], ['CL', 'Chile', '56', [9]],
    ['CR', 'Costa Rica', '506', [8]], ['CU', 'Cuba', '53', [8]], ['CW', 'Curazao', '599', [7, 8]], ['EC', 'Ecuador', '593', [8, 9]], ['ES', 'España', '34', [9]],
    ['US', 'Estados Unidos / Canadá', '1', [10]], ['IT', 'Italia', '39', [8, 9, 10, 11]], ['MX', 'México', '52', [10]], ['PA', 'Panamá', '507', [7, 8]],
    ['PE', 'Perú', '51', [8, 9]], ['PT', 'Portugal', '351', [9]], ['DO', 'República Dominicana', '1', [10], '', ['809', '829', '849']], ['TT', 'Trinidad y Tobago', '1', [10], '', ['868']], ['UY', 'Uruguay', '598', [8]]
  ].map(([iso, n, cc, len, ej, pre]) => ({ iso, n, cc, len, ej: ej || '', pre }));
  const OTRO = { iso: '', n: 'Otro país', cc: '', len: null, ej: '+código y número' };
  const by = iso => P.find(p => p.iso === iso) || OTRO, DEF = P.find(p => p.cc === CFG.INDICATIVO) || P[0];
  const flag = iso => iso ? String.fromCodePoint(...[...iso].map(c => 127397 + c.charCodeAt(0))) : '🌐';
  const ORD = P.slice().sort((a, b) => b.cc.length - a.cc.length || (b.pre ? 1 : 0) - (a.pre ? 1 : 0));
  const conCodigo = d => ORD.find(p => d.startsWith(p.cc) && p.len.includes(d.length - p.cc.length) && (!p.pre || p.pre.includes(d.slice(p.cc.length, p.cc.length + 3))));
  /* El 0 inicial es solo para marcar dentro del país. En Italia sí hace parte del número. */
  const sin0 = (p, d) => p.iso === 'IT' ? d : d.replace(/^0+/, '');

  /* Texto escrito o guardado → { p: país, d: número nacional } */
  function leer(v, p) {
    const s = String(v || '').trim(); let d = U.onlyDigits(s); const inter = s[0] === '+' || d.startsWith('00');
    p = p || DEF;
    if (inter) {
      d = d.replace(/^00/, ''); const m = conCodigo(d) || conCodigo(d.replace(/^(58|57)0/, '$1')); if (!m) return p.cc && d.startsWith(p.cc) ? { p, d: sin0(p, d.slice(p.cc.length)) } : { p: OTRO, d };
      d = d.replace(/^(58|57)0/, '$1'); return { p: m, d: d.slice(m.cc.length) };
    }
    if (!p.cc) return { p, d };
    d = sin0(p, d);
    if (d.length > Math.max(...p.len) && d.startsWith(p.cc)) d = sin0(p, d.slice(p.cc.length)); // escribió también el indicativo
    return { p, d };
  }
  /* Valor guardado: si no trae + puede venir de datos anteriores (0424…, 58424…) */
  const guardado = v => { const s = String(v || '').trim(), d = U.onlyDigits(s); return s && s[0] !== '+' && d[0] !== '0' && d.length > 10 && conCodigo(d) ? leer('+' + d) : leer(s); };
  const grupos = d => d.length === 10 ? d.replace(/(...)(...)(....)/, '$1 $2 $3') : d.length === 9 ? d.replace(/(...)(...)(...)/, '$1 $2 $3') : d.length === 8 ? d.replace(/(....)(....)/, '$1 $2') : d;
  const texto = x => !x.d ? '' : '+' + (x.p.cc ? x.p.cc + ' ' : '') + grupos(x.d);

  const opts = iso => P.concat(OTRO).map(p => '<option value="' + p.iso + '"' + (p.iso === iso ? ' selected' : '') + '>' + U.esc(p.n) + (p.cc ? ' (+' + p.cc + ')' : '') + '</option>').join('');
  const cara = p => '<i>' + flag(p.iso) + '</i>' + (p.cc ? '+' + p.cc : 'Otro');
  const prefijo = p => '<span class="tel-cc"><span aria-hidden="true">' + cara(p) + '</span><select aria-label="País del teléfono">' + opts(p.iso) + '</select></span>';
  const box = el => el.closest('.tel'), pais = el => by(box(el).querySelector('select').value);
  function pinta(el, x) {
    const b = box(el); b.querySelector('select').value = x.p.iso; b.querySelector('.tel-cc span').innerHTML = cara(x.p);
    el.placeholder = x.p.ej || 'Número'; el.value = x.p.cc ? grupos(x.d) : x.d && '+' + x.d;
  }
  Object.assign(UI, {
    telHTML(name, v, req) { const x = guardado(v); return '<div class="tel">' + prefijo(x.p) + '<input type="tel" inputmode="tel" name="' + name + '" value="' + U.esc(x.p.cc ? grupos(x.d) : x.d && '+' + x.d) + '" placeholder="' + U.esc(x.p.ej || 'Número') + '"' + (req ? ' required' : '') + '></div>'; },
    telWrap(el) { const b = document.createElement('div'); b.className = 'tel'; el.replaceWith(b); b.innerHTML = prefijo(DEF); b.appendChild(el); pinta(el, guardado(el.value)); },
    telSet(el, v) { pinta(el, guardado(v)); },
    telGet(el) { return texto(leer(el.value, pais(el))); },
    /* Mensaje de error, o '' si está bien. wa: debe ser un celular */
    telError(el, wa) {
      const { p, d } = leer(el.value, pais(el)); if (!d) return el.value.trim() ? 'Escribe el número' : '';
      if (!p.len) return d.length < 8 || d.length > 15 ? 'Escribe el número completo, con el código del país' : '';
      if (!p.len.includes(d.length)) return (d.length < p.len[0] ? 'Faltan dígitos' : 'Sobran dígitos') + ': son ' + p.len.join(' u ').replace(/ u (?=9|10)/g, ' o ') + ' después del +' + p.cc;
      if (p.iso === 'VE' && el.name === 'seguroTelefono' && /^[58]00/.test(d)) return ''; // líneas 0800 y 0500
      if (p.iso === 'VE' && !/^[24]/.test(d)) return 'Revisa el número: en Venezuela empieza por 4 (celular) o 2 (fijo)';
      if (wa && ((p.iso === 'VE' && d[0] !== '4') || (p.iso === 'CO' && d[0] !== '3'))) return 'Escribe un celular con WhatsApp, no un teléfono fijo';
      return '';
    }
  });
  U.telFmt = v => texto(guardado(v));
  /* Para mostrar: las líneas gratuitas se leen 0800 123 4567 */
  U.telVer = v => { const x = guardado(v); return x.p.iso === 'VE' && /^[58]00/.test(x.d) ? '0' + grupos(x.d) : texto(x); };

  const es = e => e.target.matches && e.target.matches('.tel input');
  document.addEventListener('input', e => { // el 0 desaparece apenas se escribe
    if (!es(e)) return; const p = pais(e.target), v = e.target.value;
    if (p.cc && p.iso !== 'IT' && /^\s*0/.test(v) && !/^\s*00/.test(v)) e.target.value = v.replace(/^\s*0/, '');
  }, true);
  document.addEventListener('change', e => {
    const t = e.target; if (!t.matches) return;
    if (es(e)) pinta(t, leer(t.value, pais(t)));
    else if (t.matches('.tel-cc select')) { const i = box(t).querySelector('input'), p = by(t.value); pinta(i, p.cc ? leer(i.value.replace(/^\+/, ''), p) : { p, d: '' }); }
  }, true);
})();
