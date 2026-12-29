/* ==========================================================================
   Plan de entrenamiento, sin pantalla (se puede probar con Node).
   Contenido del Plan de Microciclo Integrado del club: líneas, semáforo
   táctico, sesiones tipo, ejercicios y rotaciones; y las cuentas de informes.
   ========================================================================== */
(function (g, f) { if (typeof module === 'object' && module.exports) module.exports = f(); else g.PLAN = f(); })(this, function () {
  'use strict';
  /* Focos de trabajo. Los cuatro primeros son el Semáforo Táctico; los demás, las habilidades de iniciación y formativa */
  const FOCOS = {
    roja: { t: 'Zona roja', s: 'Salida', d: 'Seguridad, cobertura y salida limpia desde atrás con el arquero.', c: '#c94f43', zona: 0 },
    violeta: { t: 'Zona violeta', s: 'Equilibrio', d: 'Vigilancias, coberturas y cierre de carriles interiores.', c: '#7a62c4', zona: 1 },
    amarilla: { t: 'Zona amarilla', s: 'Progresión', d: 'Pases verticales, ruptura de líneas y aceleración.', c: '#cda60a', zona: 2 },
    verde: { t: 'Zona verde', s: 'Finalización', d: 'Atacar el área y presionar 5 segundos tras la pérdida.', c: '#2f9e57', zona: 3 },
    conduccion: { t: 'Conducción', s: 'Balón al pie', d: 'Llevar el balón cerca y cambiar de dirección.', c: '#d2691e' },
    pase: { t: 'Pase y control', s: 'Control orientado', d: 'Recibir mirando hacia dónde sigue la jugada.', c: '#2467c4' },
    duelo: { t: 'Uno contra uno', s: 'Toma de decisión', d: 'Encarar, proteger y decidir cuándo rematar.', c: '#b3261e' },
    coordinacion: { t: 'Coordinación', s: 'Psicomotricidad', d: 'Agilidad, ritmo y equilibrio con y sin balón.', c: '#0f8a7a' }
  };
  const ZONAS = ['roja', 'violeta', 'amarilla', 'verde'], HABIL = ['conduccion', 'pase', 'duelo', 'coordinacion'];
  const LINEAS = {
    iniciacion: { t: 'Iniciación', d: 'Sub-6 a Sub-10. Psicomotricidad, relación con el balón y juegos.', min: [45, 60], dias: 2, base: 'nino', focos: HABIL, rota: 'Mínimo 50% de juego garantizado y rotación de puestos.' },
    formativa: { t: 'Formativa', d: 'Sub-12 a Sub-18 que empiezan. Fundamentos, control orientado y pase.', min: [60, 75], dias: 3, base: 'nino', focos: HABIL, rota: 'Mínimo 50% de juego garantizado y rotación de puestos.' },
    desarrollo: { t: 'Desarrollo', d: 'Liga de San Francisco. Rondos, comprensión posicional y sistemas.', min: [75, 90], dias: 3, base: 'desarrollo', focos: ZONAS, rota: 'Alternancia equilibrada. Arqueros por mitades o partidos.' },
    nacional: { t: 'Liga Nacional', d: 'Mayor rendimiento. Velocidad de decisión y pressing 5 segundos.', min: [80, 105], dias: 4, base: 'alto', focos: ZONAS, rota: 'Proteger centrales y pivote en doble jornada. Relevo de extremos cada 25 a 30 minutos.' },
    evolucion: { t: 'Evolución y Sénior', d: 'Consolidación táctica, intensidad competitiva y gestión.', min: [90, 110], dias: 4, base: 'alto', focos: ZONAS, rota: 'Gestión táctica y física según el rival y la carga de la semana.' }
  };
  const NIVELES = {
    A: { t: 'Referentes', d: 'Límite de toques y mayor presión de tiempo.' },
    B: { t: 'Consolidación', d: 'Apoyo con comodines para leer el pase.' },
    C: { t: 'Refuerzo', d: 'Foco en control orientado y perfilado.' }
  };
  /* Criterios de evaluación por sesión tipo: id, nombre, qué mirar, foco que lo entrena */
  const CRIT = {
    nino: [['alegria', 'Participación', 'Se divierten y todos tocan el balón', 'conduccion'], ['coord', 'Coordinación', 'Ritmo, equilibrio y agilidad', 'coordinacion'], ['control', 'Control orientado', 'Reciben mirando hacia dónde van', 'pase'], ['pase', 'Pase', 'Dirección y fuerza adecuadas', 'pase'], ['decide', 'Decisión en el 1 contra 1', 'Eligen cuándo encarar o soltar', 'duelo']],
    desarrollo: [['perfil', 'Perfilado', 'Cuerpo abierto en el rondo', 'amarilla'], ['salida', 'Salida limpia', 'Salen jugando con el arquero', 'roja'], ['carril', 'Ocupación de carriles', 'Cada quien en su espacio', 'violeta'], ['presion', 'Presión tras pérdida', 'Reaccionan juntos y rápido', 'verde'], ['reset', 'Reacción al error', 'Siguen de inmediato, sin bajar la cabeza', 'violeta']],
    alto: [['actitud', 'No negociables', 'Actitud, concentración y ritmo', 'violeta'], ['velocidad', 'Velocidad de decisión', 'Resuelven a uno o dos toques', 'amarilla'], ['salida', 'Salida limpia', 'Superan la primera presión', 'roja'], ['ruptura', 'Ruptura de líneas', 'Pases verticales y desmarques', 'amarilla'], ['presion', 'Pressing 5 segundos', 'Cierran líneas al perder el balón', 'verde']]
  };
  const ESCALA = ['', 'Aún no', 'A veces', 'Casi siempre', 'Siempre'], ESFUERZO = [[2, 'Suave'], [4, 'Normal'], [6, 'Fuerte'], [8, 'Muy fuerte'], [10, 'Máximo']];

  /* ── Ejercicios ──
     Fichas: "id tipo x y [dato]". Tipos: a (nuestro), r (rival), b (balón), c (cono), g (arco, dato = grados), e (escalera, dato = largo), o (aro), v (valla)
     Pasos: [texto, "tipo:quién>destino; ...", zona]. Tipos: p pase, c carrera, d conducción. Destino: ficha o "x,y"; varios puntos separados por espacio hacen curva */
  const E = (id, t, o) => Object.assign({ id, t, campo: 'libre', z: [], h: [], claves: [] }, o);
  const EJ = [
    E('semaforo', 'Semáforo táctico', { campo: 'zonas', z: ZONAS, h: ['juego'], obj: 'Que todos sepan qué priorizar según la zona donde está el balón.', esp: 'Cancha completa', mat: 'Conos de cuatro colores', fichas: 'a1 a 75 300 1;a4 a 205 410 4;a6 a 390 330 6;a8 a 575 200 8;a11 a 770 250 11;a9 a 800 390 9;b b 98 300',
      pasos: [['Roja: el arquero sale en corto y seguro.', 'p:b>a4', 0], ['Violeta: se conecta por dentro sin perder la cobertura.', 'p:b>a6', 1], ['Amarilla: pase vertical para romper la línea.', 'p:b>a8;c:a9>860,350', 2], ['Verde: se ataca el área.', 'p:b>a11;c:a9>890,320', 3], ['Remate. Si se pierde, 5 segundos de presión.', 'p:b>a9', 3], ['Al arco.', 'p:b>966,300', 3]], claves: ['Di el color, no la explicación completa.', 'Pensar, decidir, ejecutar y evaluar en cada jugada.', 'Tras un error, reinicio mental inmediato.'] }),
    E('salida', 'Salida limpia', { campo: 'cancha', z: ['roja'], h: ['pase'], obj: 'Superar la primera presión con ventaja numérica desde el arquero.', esp: 'Media cancha', mat: 'Balones y petos', fichas: 'a1 a 75 300 1;a4 a 230 205 4;a5 a 230 395 5;a2 a 330 95 2;a3 a 330 505 3;a6 a 430 235 6;a8 a 430 365 8;r9 r 305 300;r10 r 520 300;b b 98 300',
      pasos: [['Los centrales se abren y los laterales suben.', 'c:a2>450,85;c:a3>450,515'], ['El arquero juega con el central libre.', 'p:b>a4;c:r9>265,245'], ['El rival salta y el mediocentro recibe perfilado.', 'p:b>a6'], ['Conduce y supera la línea.', 'd:a6>600,190;c:a8>580,370'], ['Sale por el lado contrario.', 'p:b>a8']], claves: ['El que recibe ya sabe a quién va a jugar.', 'Si no hay pase, se vuelve al arquero.', 'Funciona igual en 4-4-2 y en 3-4-3.'] }),
    E('linea', 'Línea por línea', { campo: 'cancha', z: ['roja', 'amarilla'], h: ['pase'], obj: 'Ocupar los carriles y avanzar conectando defensa, medio y ataque.', esp: 'Tres cuartos de cancha', mat: 'Conos para marcar carriles', fichas: 'a4 a 200 215 4;a5 a 200 385 5;a6 a 400 300 6;a7 a 560 100 7;a8 a 560 400 8;a9 a 770 300 9;a11 a 560 510 11;b b 222 385',
      pasos: [['Defensa: circula entre centrales.', 'p:b>a4'], ['Medio: el pivote se ofrece y gira.', 'p:b>a6;c:a7>690,95'], ['Ataque: balón al carril de fuera.', 'p:b>a7'], ['Se centra y llegan dos.', 'c:a9>880,250;c:a8>840,380'], ['Pase atrás y remate.', 'p:b>a8'], ['', 'p:b>966,310']], claves: ['Nunca dos jugadores en el mismo carril.', 'Distancias cortas entre líneas.', 'Primero se fija al rival, después se cambia de lado.'] }),
    E('vigilancia', 'Vigilancias y coberturas', { campo: 'cancha', z: ['violeta'], h: ['duelo'], obj: 'Atacar sin quedar expuestos: marcar antes de perder el balón.', esp: 'Media cancha', mat: 'Balones y petos', fichas: 'a7 a 690 130 7;a4 a 320 210 4;a5 a 320 400 5;a6 a 440 300 6;a8 a 600 330 8;r9 r 470 175;r10 r 480 440;r5 r 740 200;b b 712 130',
      pasos: [['Atacamos por fuera y los centrales se acercan a su rival.', 'c:a4>435,170;c:a5>445,445'], ['Balón perdido: el rival intenta salir.', 'p:b>530,250'], ['El pivote cierra el carril interior y recupera.', 'c:a6>510,250'], ['Se asegura con un pase fácil.', 'p:b>a8']], claves: ['Mira el balón y a tu rival.', 'Uno marca y otro cubre.', 'Cerrar por dentro antes que por fuera.'] }),
    E('progresion', 'Progresión y ruptura', { campo: 'cancha', z: ['amarilla'], h: ['pase'], obj: 'Encontrar el pase vertical y acelerar cuando se supera la línea.', esp: 'Media cancha', mat: 'Balones y petos', fichas: 'a6 a 340 300 6;a8 a 500 190 8;a10 a 530 410 10;a7 a 610 80 7;a9 a 730 300 9;r1 r 470 300;r2 r 660 220;r3 r 660 390;b b 362 300',
      pasos: [['Se atrae la presión por un lado.', 'p:b>a8;c:r1>475,230'], ['Cambio rápido al interior libre.', 'p:b>a10'], ['Pase que rompe la línea.', 'p:b>a9;c:a7>820,110'], ['Descarga y llegada de cara.', 'c:a10>700,430;p:b>700,430'], ['A la espalda de la defensa.', 'p:b>870,150;c:a7>870,150']], claves: ['Recibir entre líneas y perfilado.', 'El desmarque sale cuando el pasador levanta la cabeza.', 'Después de romper, velocidad.'] }),
    E('finalizacion', 'Llegada y remate', { campo: 'cancha', z: ['verde'], h: ['duelo'], obj: 'Atacar el área con tres llegadas y rematar a uno o dos toques.', esp: 'Último cuarto de cancha', mat: 'Arco, balones y conos', fichas: 'a7 a 650 95 7;a9 a 700 270 9;a10 a 660 390 10;a11 a 700 510 11;r4 r 800 260;r1 r 945 300;b b 672 95',
      pasos: [['El extremo gana la línea de fondo.', 'd:a7>880,85'], ['Primer palo, punto penal y segundo palo.', 'c:a9>900,230;c:a10>850,330;c:a11>890,430'], ['Pase atrás al punto penal.', 'p:b>a10'], ['Remate de primera.', 'p:b>968,265']], claves: ['Llegar, no esperar dentro del área.', 'Mirar al arquero antes de recibir.', 'Todos atentos al rebote.'] }),
    E('presion', 'Pressing 5 segundos', { campo: 'cancha', z: ['verde', 'violeta'], h: ['duelo'], fondo: [['c', 650, 300, 170]], obj: 'Recuperar el balón en los primeros 5 segundos tras perderlo.', esp: '25 x 25 metros', mat: 'Balones, petos y cronómetro', fichas: 'r1 r 650 300;r2 r 880 300;r3 r 610 520;a7 a 500 160 7;a8 a 500 440 8;a9 a 800 160 9;a11 a 800 440 11;b b 672 300',
      pasos: [['Se pierde el balón: todos reaccionan.', 'c:a7>590,235;c:a8>595,365;c:a9>715,235;c:a11>720,365'], ['Se tapan las líneas de pase.', 'c:a11>775,320;c:a8>625,390'], ['El más cercano aprieta y recupera.', 'c:a9>690,265;p:b>712,240'], ['Se sale de la zona con un pase.', 'p:b>a7']], claves: ['El más cercano aprieta, los demás tapan pases.', 'Cinco segundos a tope. Si no se logra, replegar.', 'Cuenta en voz alta con el grupo.'] }),
    E('triangulo', 'Rondo triángulo', { z: ['roja', 'amarilla'], h: ['pase'], fondo: [['p', '500,70 260,500 740,500']], obj: 'Perfilar el cuerpo y resolver al primer toque. 3 contra 1.', esp: '8 x 8 metros', mat: '6 conos y balones', fichas: 'a1 a 500 125 1;a2 a 315 465 2;a3 a 685 465 3;r1 r 500 350;c1 c 500 62;c2 c 245 508;c3 c 755 508;b b 660 455',
      pasos: [['Pase y apoyo por fuera.', 'p:b>a1;c:r1>545,300'], ['Control orientado al lado libre.', 'p:b>a2;c:r1>430,330'], ['Pase a la espalda del defensor.', 'p:b>a3;c:r1>500,400']], claves: ['Cuerpo abierto antes de recibir.', 'Quien pasa se mueve.', 'Cambia al del medio cada minuto.'] }),
    E('rombo', 'Rondo rombo', { z: ['amarilla'], h: ['pase'], fondo: [['p', '500,45 800,300 500,555 200,300']], obj: 'Encontrar la línea de pase entre dos defensores. 4 contra 2.', esp: '12 x 12 metros', mat: '8 conos y balones', fichas: 'a1 a 500 95 1;a2 a 745 300 2;a3 a 500 505 3;a4 a 255 300 4;r1 r 455 245;r2 r 555 355;c1 c 500 38;c2 c 808 300;c3 c 500 562;c4 c 192 300;b b 722 300',
      pasos: [['Circulación por fuera.', 'p:b>a1;c:r1>490,185;c:r2>600,290'], ['Se atrae la presión.', 'p:b>a4;c:r1>370,240;c:r2>480,300'], ['Pase por dentro, entre los dos.', 'p:b>a2;c:r2>590,340'], ['Y otra vez.', 'p:b>a3;c:r2>545,430']], claves: ['Buscar el pase que rompe por dentro.', 'Dos toques. Los referentes, uno.', 'Al perder, tres segundos para recuperar.'] }),
    E('circulo', 'Rondo círculo', { z: ['amarilla', 'verde'], h: ['pase'], fondo: [['c', 500, 300, 250]], obj: 'Velocidad de pase y presión inmediata. 6 contra 2.', esp: '14 metros de diámetro', mat: '8 conos y balones', fichas: 'a1 a 500 85 1;a2 a 686 192 2;a3 a 686 408 3;a4 a 500 515 4;a5 a 314 408 5;a6 a 314 192 6;r1 r 460 270;r2 r 545 335;b b 520 100',
      pasos: [['Un toque al compañero de al lado.', 'p:b>a2;c:r1>560,220'], ['Pase largo por el medio.', 'p:b>a5;c:r2>450,360'], ['Se cambia de orientación.', 'p:b>a1;c:r1>470,210'], ['Diagonal al lado débil.', 'p:b>a3;c:r2>600,350'], ['Quien pierde entra y presiona.', 'p:b>a6;c:r1>380,240']], claves: ['Ritmo alto, series cortas de 2 minutos.', 'Decidir antes de que llegue el balón.', 'Quien pierde presiona 5 segundos.'] }),
    E('slalom', 'Slalom y conducción', { h: ['conduccion'], obj: 'Llevar el balón cerca del pie y cambiar de dirección.', esp: '15 x 8 metros', mat: '4 conos, balones y mini arco', fichas: 'a1 a 130 300;a2 a 85 300;a3 a 40 300;c1 c 270 240;c2 c 420 360;c3 c 570 240;c4 c 700 360;g1 g 930 300 0;b b 153 300',
      pasos: [['Zigzag entre los conos con los dos pies.', 'd:a1>270,185 345,300 420,415 495,300 570,185 635,300 700,415 780,310'], ['Remate al mini arco.', 'p:b>930,300']], claves: ['Toques cortos cerca del cono.', 'Cabeza arriba al salir del último cono.', 'Que nadie espere más de 20 segundos.'] }),
    E('puertas', 'Puertas de pase', { h: ['pase'], obj: 'Pasar con dirección y recibir con control orientado.', esp: '15 x 15 metros', mat: '8 conos y balones', fichas: 'a1 a 215 170;a2 a 785 170;a3 a 215 430;a4 a 785 430;c1 c 300 125;c2 c 300 215;c3 c 700 125;c4 c 700 215;c5 c 300 385;c6 c 300 475;c7 c 700 385;c8 c 700 475;b b 238 170',
      pasos: [['Pase por la puerta.', 'p:b>a2'], ['Control orientado y diagonal.', 'p:b>a3;c:a2>785,250'], ['Pase por la puerta de abajo.', 'p:b>a4'], ['Vuelve al inicio y se cambia de puesto.', 'p:b>a1;c:a4>785,350']], claves: ['Pie de apoyo apuntando al compañero.', 'Primer toque hacia donde sigue el juego.', 'Cuenten juntos los pases buenos.'] }),
    E('duelo', '1 contra 1 con mini arcos', { h: ['duelo'], obj: 'Decidir rápido: encarar, cambiar de arco o proteger.', esp: '12 x 10 metros', mat: '2 conos, 2 mini arcos y balones', fichas: 'a1 a 130 180;r1 r 130 420;c1 c 185 180;c2 c 185 420;g1 g 910 170 0;g2 g 910 430 0;b b 450 300',
      pasos: [['A la señal, los dos van por el balón.', 'c:a1>425,290;c:r1>400,360'], ['Quien gana encara.', 'd:a1>640,360;c:r1>610,410'], ['Cambia de arco.', 'd:a1>760,200;c:r1>700,300'], ['Gol en mini arco.', 'p:b>910,170']], claves: ['Emparejar por nivel.', 'Celebrar la valentía, no solo el gol.', 'Duelos de 10 segundos.'] }),
    E('escalera', 'Coordinación y agilidad', { h: ['coordinacion'], obj: 'Ritmo de pies, equilibrio y cambio de velocidad.', esp: '15 x 6 metros', mat: 'Escalera, 3 aros, 2 vallas y conos', fichas: 'a1 a 90 200;a2 a 45 200;a4 a 90 420;a5 a 45 420;e1 e 160 200 320;e2 e 160 420 320;o1 o 550 170;o2 o 610 225;o3 o 660 165;o4 o 550 390;o5 o 610 445;o6 o 660 385;v1 v 760 200;v2 v 760 420;c1 c 900 200;c2 c 900 420',
      pasos: [['Dos apoyos en cada cuadro.', 'c:a1>480,200;c:a4>480,420'], ['Un pie en cada aro.', 'c:a1>550,170 610,225 660,165 710,200;c:a4>550,390 610,445 660,385 710,420'], ['Salta la valla y acelera al cono.', 'c:a1>870,200;c:a4>870,420']], claves: ['Primero bien, después rápido.', 'Brazos activos y mirada al frente.', 'Termina siempre con una carrera corta.'] }),
    E('balones', 'Movilidad con balón', { h: ['coordinacion', 'conduccion'], obj: 'Cada quien con su balón: moverse, frenar y girar sin chocar.', esp: '15 x 15 metros', mat: 'Un balón por persona y conos', fichas: 'a1 a 260 170;a2 a 720 160;a3 a 290 440;a4 a 730 430;b1 b 283 170;b2 b 697 160;b3 b 313 440;b4 b 707 430;c1 c 150 60;c2 c 850 60;c3 c 150 540;c4 c 850 540',
      pasos: [['Conducir libre por todo el espacio.', 'd:a1/b1>380,300 450,420;d:a2/b2>620,280 560,150;d:a3/b3>400,350 330,200;d:a4/b4>600,360 680,270'], ['A la señal: pisar el balón y girar.', 'd:a1/b1>260,470;d:a2/b2>400,110;d:a3/b3>500,130;d:a4/b4>780,470']], claves: ['Usa palabras de juego: semáforo, estatua, cambio.', 'Un balón por persona siempre que se pueda.', 'Alterna pie derecho y pie izquierdo.'] }),
    E('reducido', 'Partido reducido', { z: ['amarilla', 'verde'], h: ['duelo', 'pase'], campo: 'mini', obj: 'Muchos toques, muchas decisiones y participación de todos. 3v3, 4v4 o 5v5.', esp: '25 x 18 metros', mat: '2 arcos, petos y balones', fichas: 'a1 a 170 300 1;a2 a 330 160 2;a3 a 330 440 3;a4 a 480 300 4;r1 r 830 300;r2 r 650 170;r3 r 650 430;r4 r 560 250;b b 193 300',
      pasos: [['Salir jugando.', 'p:b>a2;c:r4>430,200'], ['Apoyo por dentro.', 'p:b>a4;c:a3>560,470'], ['Ruptura y pase al espacio.', 'c:a2>690,120;p:b>a3;c:r3>600,400'], ['Llegada al segundo palo.', 'p:b>740,200;c:a2>740,200'], ['Gol.', 'p:b>925,290']], claves: ['Cambia equipos cada 4 minutos.', 'Reglas que premien lo del día: gol tras 3 pases vale doble.', 'Nadie se queda sin jugar.'] }),
    E('f442', 'Partido aplicado 4-4-2', { campo: 'cancha', z: ZONAS, h: ['pase'], obj: 'Aplicar lo del día en partido, con dos líneas de cuatro.', esp: 'Cancha completa o condicionada', mat: 'Petos y balones', fichas: 'a1 a 75 300 1;a2 a 230 110 2;a4 a 210 235 4;a5 a 210 365 5;a3 a 230 490 3;a7 a 400 110 7;a6 a 380 235 6;a8 a 380 365 8;a11 a 400 490 11;a9 a 560 240 9;a10 a 560 360 10;r1 r 925 300;r2 r 780 130;r4 r 790 250;r5 r 790 350;r3 r 780 470;r6 r 640 200;r8 r 640 400;b b 232 235',
      pasos: [['Las dos líneas se mueven juntas.', 'p:b>a6;c:a7>520,95;c:a11>500,500;c:a2>330,100'], ['Punta de apoyo y descarga.', 'p:b>a10;c:a9>690,300'], ['Balón al carril.', 'p:b>a7;c:a10>760,390'], ['Llegan dos al área.', 'c:a9>880,270;c:a10>860,370;p:b>a9']], claves: ['Distancia corta entre líneas.', 'Los laterales suben de a uno.', 'Condiciona con una regla, no con más charla.'] }),
    E('f343', 'Partido aplicado 3-4-3', { campo: 'cancha', z: ZONAS, h: ['pase'], obj: 'Aplicar lo del día con amplitud y tres atacantes.', esp: 'Cancha completa o condicionada', mat: 'Petos y balones', fichas: 'a1 a 75 300 1;a4 a 215 170 4;a5 a 195 300 5;a3 a 215 430 3;a2 a 400 90 2;a6 a 370 240 6;a8 a 370 360 8;a11 a 400 510 11;a7 a 590 160 7;a9 a 620 300 9;a10 a 590 440 10;r1 r 925 300;r2 r 790 130;r4 r 800 250;r5 r 800 350;r3 r 790 470;r6 r 520 250;r8 r 520 360;b b 217 300',
      pasos: [['Tres atrás y carriles bien abiertos.', 'p:b>a3;c:a2>540,80;c:a11>540,520'], ['Superioridad por fuera.', 'p:b>a11;c:a10>690,400'], ['Pared y ruptura.', 'p:b>a10;c:a7>800,180'], ['Tres llegadas al área.', 'c:a9>880,300;c:a7>880,210;p:b>a9']], claves: ['El central del lado del balón cubre al carrilero.', 'Atacantes por dentro, carrileros por fuera.', 'Al perder, los tres de arriba presionan.'] })
  ];
  const ejDe = (id, propios) => EJ.find(e => e.id === id) || (propios && propios[id] ? Object.assign({ id, z: [], h: [], claves: [], pasos: [] }, propios[id]) : null);

  /* ── Sesiones tipo ── tipo: charla, trabajo, agua, juego, calma */
  const PRIN = { roja: 'salida', violeta: 'vigilancia', amarilla: 'progresion', verde: 'finalizacion', conduccion: 'slalom', pase: 'puertas', duelo: 'duelo', coordinacion: 'escalera' }, uniq = l => l.filter((x, i) => x && l.indexOf(x) === i);
  const BASES = {
    nino: f => [['Bienvenida y juego', 5, 'charla', [], 'Activación alegre y una consigna clara.'], ['Psicomotricidad con balón', 12, 'trabajo', ['balones'], 'Coordinación y agilidad, cada quien con su balón.'], ['Hidratación', 3, 'agua', [], 'Pausa activa.'], ['Circuito de 4 estaciones', 20, 'trabajo', uniq([PRIN[f], 'slalom', 'puertas', 'duelo', 'escalera']), 'Cinco minutos por estación. Empieza por el foco del día.'], ['Partidos reducidos', 12, 'juego', ['reducido'], '3v3, 4v4 o 5v5 para que todos participen.'], ['Cierre y aplauso', 5, 'calma', [], 'Refuerzo positivo y vuelta a la calma.']],
    desarrollo: f => [['Enfoque semáforo', 5, 'charla', ['semaforo'], 'Objetivos tácticos del día.'], ['Rondos dinámicos', 15, 'trabajo', ['triangulo', 'rombo', 'circulo'], 'Triángulo, rombo y círculo. Perfilado.'], ['Hidratación', 3, 'agua', [], 'Recuperación y agua.'], ['Línea por línea', 18, 'trabajo', uniq([PRIN[f], 'linea']), 'Salida limpia y ocupación de carriles.'], ['Juego situacional', 14, 'trabajo', uniq([f === 'verde' ? 'presion' : 'progresion', 'presion']), 'Progresión y presión tras pérdida.'], ['Fútbol condicionado', 15, 'juego', ['f442', 'f343'], 'Aplicación de 4-4-2 y 3-4-3.'], ['Vuelta a la calma', 5, 'calma', [], 'Autoevaluación rápida: ¿qué salió bien y qué ajustamos?']],
    alto: f => [['No negociables', 5, 'charla', ['semaforo'], 'Actitud, concentración y ritmo.'], ['Activación y rondos', 15, 'trabajo', ['rombo', 'circulo'], 'Uno o dos toques bajo presión.'], ['Bloque táctico A', 22, 'trabajo', uniq([PRIN[f], 'salida']), 'Salida limpia y variantes 4-4-2 y 3-4-3.'], ['Hidratación', 3, 'agua', [], 'Correcciones puntuales por línea.'], ['Bloque táctico B', 20, 'trabajo', uniq(['presion', f === 'verde' ? 'finalizacion' : 'progresion']), 'Transiciones y pressing 5 segundos.'], ['Partido aplicado', 20, 'juego', ['f442', 'f343'], '11 contra 11 o espacio condicionado.'], ['Descarga y conversación final', 5, 'calma', [], 'Estiramiento y cierre.']]
  };
  /* Ajusta los minutos al total pedido. El agua no cambia */
  function escalar(bl, total) {
    const fijo = bl.filter(b => b.tipo === 'agua').reduce((t, b) => t + b.min, 0), var0 = bl.filter(b => b.tipo !== 'agua').reduce((t, b) => t + b.min, 0); if (!total || !var0 || total <= fijo) return bl;
    const k = (total - fijo) / var0, o = bl.map(b => Object.assign({}, b, { min: b.tipo === 'agua' ? b.min : Math.max(1, Math.round(b.min * k)) })), dif = total - o.reduce((t, b) => t + b.min, 0), i = o.reduce((m, b, j) => b.min > o[m].min ? j : m, 0); o[i].min += dif; return o;
  }
  function sesionDe(linea, foco, total) { const L = LINEAS[linea] || LINEAS.desarrollo, bl = BASES[L.base](foco).map(b => ({ t: b[0], min: b[1], tipo: b[2], ej: b[3], nota: b[4] })); return { linea, foco, bloques: escalar(bl, total) }; }
  const natural = linea => BASES[(LINEAS[linea] || LINEAS.desarrollo).base]('roja').reduce((t, b) => t + b[1], 0);
  const durDe = linea => { const r = LINEAS[linea].min; return Math.min(r[1], Math.max(r[0], natural(linea))); };
  /* Línea sugerida por edad deportiva */
  const lineaDe = edad => edad == null ? 'evolucion' : edad <= 10 ? 'iniciacion' : 'desarrollo';
  const critDe = linea => CRIT[(LINEAS[linea] || LINEAS.desarrollo).base];

  /* Minutos de un bloque por foco. Los ejercicios del foco del día valen doble */
  function reparto(s, propios, ninos) {
    const o = {}, k = ninos ? 'h' : 'z'; (s.bloques || []).forEach((b, i) => {
      const min = s.real && s.real[i] != null ? +s.real[i] : +b.min || 0, l = [].concat(b.ej || []).map(id => ejDe(id, propios)).filter(e => e && (e[k] || []).length); if (!min || b.tipo === 'agua' || !l.length) return;
      const w = l.map(e => e[k].includes(s.foco) ? 2 : 1), tw = w.reduce((a, c) => a + c, 0); l.forEach((e, j) => { const m = min * w[j] / tw, f = e[k].filter(x => FOCOS[x]); f.forEach(x => { o[x] = (o[x] || 0) + m / f.length; }); });
    }); return o;
  }
  const minDe = (s, e) => s && s.bloques ? s.bloques.reduce((t, b, i) => t + (s.real && s.real[i] != null ? +s.real[i] : +b.min || 0), 0) : +(e || {}).duracion || 0;

  /* ── Rotación en partidos ── minutos jugados a partir de la alineación y los cambios */
  const durPartido = edad => edad == null ? 90 : edad <= 9 ? 40 : edad <= 11 ? 50 : edad <= 13 ? 60 : edad <= 15 ? 70 : edad <= 17 ? 80 : 90;
  const V = o => Object.entries(o || {}).map(([id, v]) => Object.assign({ id }, v));
  function minutos(p, dur) {
    const al = Object.values((p.alineacion || {}).puestos || {}).filter(Boolean); if (!al.length) return null; const en = {}, tot = {}; al.forEach(id => { en[id] = 0; });
    V(p.eventos).filter(e => e.tipo === 'cambio' || e.tipo === 'roja').sort((a, b) => (+a.minuto || 0) - (+b.minuto || 0)).forEach(e => { const m = Math.min(dur, Math.max(0, +e.minuto || 0)); if (en[e.jugadorId] != null) { tot[e.jugadorId] = (tot[e.jugadorId] || 0) + m - en[e.jugadorId]; delete en[e.jugadorId]; } if (e.tipo === 'cambio' && e.entraId) en[e.entraId] = m; });
    Object.entries(en).forEach(([id, m]) => { tot[id] = (tot[id] || 0) + dur - m; }); return tot;
  }
  function rotacion(ps, jug, edad) {
    const dur = durPartido(edad), T = {}, R = {}; let n = 0; ps.forEach(p => { const m = minutos(p, dur); if (!m) return; n++; const c = p.convocados || {}; jug.forEach(a => { if (!c[a.id] && m[a.id] == null) return; T[a.id] = (T[a.id] || 0) + dur; R[a.id] = (R[a.id] || 0) + (m[a.id] || 0); }); });
    return { n, dur, l: jug.filter(a => T[a.id]).map(a => ({ a, min: Math.round(R[a.id]), pct: Math.round(R[a.id] / T[a.id] * 100) })).sort((x, y) => x.pct - y.pct) };
  }

  /* ── Informe de un grupo en un periodo ──
     o: {cat, linea, desde, hasta, hoy, ent, plan, partidos, jug, edad, propios} */
  const lunes = f => { const d = new Date(f + 'T12:00:00Z'); d.setUTCDate(d.getUTCDate() - (d.getUTCDay() + 6) % 7); return d.toISOString().slice(0, 10); }, r1 = n => Math.round(n * 10) / 10;
  function resumen(o) {
    const pl = o.plan || {}, jug = o.jug || [], base = V(o.ent).filter(e => e.fecha >= o.desde && e.fecha <= o.hasta && (o.cat == null || String(e.categoria) === String(o.cat) || e.categoria === 'todas')).sort((a, b) => a.fecha.localeCompare(b.fecha));
    const l = base.map(e => { const s = pl[e.id] || null, vino = Object.keys(e.asistencia || {}).length; return { e, s, vino, hecha: !!(s && s.hecha) || vino > 0, min: minDe(s, e) }; }), pas = l.filter(x => x.e.fecha <= o.hoy), hechas = l.filter(x => x.hecha), linea = o.linea || (hechas.map(x => x.s && x.s.linea).filter(Boolean).pop()) || 'desarrollo', L = LINEAS[linea], ninos = L.base === 'nino';
    const venc = l.filter(x => x.e.fecha < o.hoy), foc = {}; L.focos.forEach(f => { foc[f] = 0; }); hechas.forEach(x => { if (x.s) Object.entries(reparto(x.s, o.propios, ninos)).forEach(([f, m]) => { if (f in foc) foc[f] += m; }); });
    const tf = Object.values(foc).reduce((a, b) => a + b, 0), focos = L.focos.map(f => ({ id: f, min: Math.round(foc[f]), pct: tf ? Math.round(foc[f] / tf * 100) : 0 }));
    const ids = jug.map(a => a.id), con = hechas.filter(x => x.vino && ids.length), asis = con.length ? Math.round(con.reduce((t, x) => t + ids.filter(i => x.e.asistencia[i]).length, 0) / (con.length * ids.length) * 100) : null;
    const crit = CRIT[L.base].map(c => { const n = hechas.map(x => x.s && x.s.crit && +x.s.crit[c[0]]).filter(Boolean); return { id: c[0], t: c[1], d: c[2], foco: c[3], n: n.length, v: n.length ? r1(n.reduce((a, b) => a + b, 0) / n.length) : null }; });
    const sem = {}; hechas.forEach(x => { const k = lunes(x.e.fecha); sem[k] = sem[k] || { k, min: 0, carga: 0, n: 0, sin: 0 }; sem[k].min += x.min; sem[k].n++; if (x.s && x.s.esf) sem[k].carga += x.min * x.s.esf; else sem[k].sin++; });
    const esf = hechas.map(x => x.s && +x.s.esf).filter(Boolean), semanas = Object.values(sem).sort((a, b) => a.k.localeCompare(b.k)), rot = rotacion(V(o.partidos).filter(p => p.estado === 'finalizado' && p.fecha >= o.desde && p.fecha <= o.hasta && (o.cat == null || String(p.categoria) === String(o.cat))), jug, o.edad);
    const R = { linea, ninos, l, prog: l.length, pasadas: pas.length, hechas: hechas.length, sinCerrar: venc.filter(x => !x.hecha).length, sinPlan: hechas.filter(x => !x.s).length, cumple: venc.length ? Math.round(venc.filter(x => x.hecha).length / venc.length * 100) : null, min: hechas.reduce((t, x) => t + x.min, 0), asis, focos, tf: Math.round(tf), crit, esf: esf.length ? r1(esf.reduce((a, b) => a + b, 0) / esf.length) : null, semanas, rot };
    const cv = crit.filter(c => c.v); R.prom = cv.length ? r1(cv.reduce((t, c) => t + c.v, 0) / cv.length) : null; R.sug = sugerencias(R); return R;
  }
  /* Qué hacer con esos datos. Cada sugerencia: [tipo, título, texto, foco] */
  const conArt = f => (FOCOS[f].zona == null ? '' : 'la ') + FOCOS[f].t.toLowerCase();
  function sugerencias(R) {
    const s = [], conPlan = R.hechas - R.sinPlan;
    if (conPlan >= 3 && R.tf) { const m = R.focos.slice().sort((a, b) => a.pct - b.pct)[0], M = R.focos.slice().sort((a, b) => b.pct - a.pct)[0]; if (m.pct < 18) s.push(['foco', 'Dale más tiempo a ' + conArt(m.id), 'Solo tuvo el ' + m.pct + '% del trabajo. ' + conArt(M.id).replace(/^./, c => c.toUpperCase()) + ' tuvo el ' + M.pct + '%.', m.id]); }
    const b = R.crit.filter(c => c.v).sort((x, y) => x.v - y.v)[0]; if (b && b.v < 2.8) s.push(['crit', 'Refuerza: ' + b.t.toLowerCase(), 'Es lo más bajo del grupo, ' + String(b.v).replace('.', ',') + ' de 4. Hay ejercicios listos para trabajarlo.', b.foco]);
    if (R.ninos && R.rot.n) { const f = R.rot.l.filter(x => x.pct < 50).length; if (f) s.push(['rota', f + (f === 1 ? ' jugador está' : ' jugadores están') + ' por debajo del 50% de juego', 'El club garantiza al menos la mitad del partido en esta línea. Dales más minutos en la próxima convocatoria.']); }
    const S = R.semanas; if (S.length >= 3) { const u = S[S.length - 1], a = S.slice(-4, -1).filter(x => !x.sin && x.carga), p = a.length ? a.reduce((t, x) => t + x.carga, 0) / a.length : 0; if (p && !u.sin && u.carga > p * 1.5) s.push(['carga', 'La carga subió ' + Math.round((u.carga / p - 1) * 100) + '% esta semana', 'Baja el esfuerzo de la próxima sesión y vigila molestias.']); }
    if (R.asis != null && R.asis < 70) s.push(['asis', 'La asistencia está en ' + R.asis + '%', 'Habla con las familias de quienes más faltan.']);
    if (R.sinCerrar) s.push(['cerrar', R.sinCerrar + (R.sinCerrar === 1 ? ' sesión quedó' : ' sesiones quedaron') + ' sin cerrar', 'Pasa la asistencia y evalúa para que cuenten en el informe.']);
    return s;
  }
  /* Focos ordenados: primero lo que menos se ha trabajado */
  const ordenFocos = (linea, focos) => { const m = {}; (focos || []).forEach(f => { m[f.id] = f.min; }); return LINEAS[linea].focos.map((f, i) => [f, m[f] || 0, i]).sort((a, b) => a[1] - b[1] || a[2] - b[2]).map(x => x[0]); };
  /* Equipos parejos: reparte A, B y C en serpiente */
  function equipos(jug, niv, n) { const p = x => ({ A: 0, B: 1, C: 2 })[niv[x.id]] ?? 1, l = jug.slice().sort((a, b) => p(a) - p(b)), t = Array.from({ length: n }, () => []); l.forEach((x, i) => { const v = Math.floor(i / n), k = i % n; t[v % 2 ? n - 1 - k : k].push(x); }); return t; }

  return { FOCOS, ZONAS, HABIL, LINEAS, NIVELES, conArt, CRIT, ESCALA, ESFUERZO, EJ, PRIN, ejDe, sesionDe, escalar, durDe, lineaDe, critDe, reparto, minDe, minutos, rotacion, durPartido, resumen, ordenFocos, equipos, lunes };
});
