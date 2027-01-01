# Talentos del Sur · Plataforma del club

App web (PWA) para la escuela de fútbol: inscripción digital, atletas, deudas y pagos, documentos oficiales, torneos, partidos, entrenamientos y portal de la familia. No necesita compilación.

| Página | Para quién |
|---|---|
| `registro.html` | Familias: ficha técnica en 7 pasos con firma |
| `app.html` | Administración, coordinadores, entrenadores y familias |

## Versión de prueba
Mientras `FIREBASE` esté vacío en `js/config.js`, los datos son ficticios y quedan solo en el navegador. Se entra con `app.html?demo=admin` (también `super`, `deportivo`, `planificacion`, `entrenador`, `representante`).

## Ponerla en producción
1. **Publicación:** Vercel, en https://talentosdelsur.vercel.app/ (sitio estático, sin compilación). Si cambia el dominio, actualiza `urlPublica` en `js/config.js` y las etiquetas `og:` de los HTML.
2. **Firebase:** crea el proyecto, activa Authentication (correo y contraseña) y Realtime Database, y pega la configuración web en `js/config.js`.
3. **Reglas:** pega `database.rules.json` en Realtime Database → Reglas. Hazlo antes de compartir el formulario: protegen los datos de los menores.
4. Con la configuración ya publicada, entra a `app.html` y crea el superusuario (solo se puede una vez). Hazlo de inmediato.
5. En Configuración escribe precios, datos de pago, canchas, cédula del presidente y firma del director. Esos datos no van en el código, porque el repositorio es público.

## Cobros automáticos
`api/cobros.js` envía los cobros cada mañana (horario en `vercel.json`, en UTC). Las reglas y los textos están en `js/cobros-plan.js`. Requiere Firebase conectado y estas variables en Vercel → Settings → Environment Variables (después, volver a desplegar):

| Variable | Qué es |
|---|---|
| `FIREBASE_SERVICE_ACCOUNT` | JSON completo de la cuenta de servicio (Firebase → Configuración → Cuentas de servicio). Da acceso total a la base: nunca en el código. |
| `CRON_SECRET` | Texto largo y aleatorio; Vercel lo usa para llamar al envío |
| `SMTP_USER`, `SMTP_PASS` | Correo del club y su contraseña de aplicación de Google. Con otro proveedor, también `SMTP_HOST`, `SMTP_PORT`, `MAIL_FROM` |
| `WHATSAPP_TOKEN`, `WHATSAPP_PHONE_ID` | Opcional. WhatsApp Cloud API de Meta |

Plantilla de WhatsApp por aprobar en Meta, categoría Utilidad, idioma español (`es`), nombre `recordatorio_pago`:

> Hola, {{1}}. Le recordamos el pago de {{2}}. Total: {{3}}, {{4}}. Responda este mensaje para indicarle cómo pagar. Si ya pagó, envíenos la referencia. Talentos del Sur.

## Nutrición y crecimiento

- `js/oms.js`: valores L, M y S de la OMS (2006 hasta los 5 años, 2007 de 5 a 19). No se editan.
- `js/crecimiento.js`: cálculo del puntaje Z, clasificación, alertas y recomendaciones. No depende de la pantalla, se puede probar con Node.
- `js/nutricion.js`: panel del atleta, curvas, lista del cuerpo técnico y medición por grupo.
- Las mediciones se guardan en `nutricion/{atleta}/{AAAA-MM-DD}`. Las escriben super, administración, dirección deportiva y entrenadores. Cada familia solo lee las de sus hijos.
- Es una orientación, no un diagnóstico. Los textos de recomendaciones debe aprobarlos un nutricionista o pediatra antes de usarse con familias.

## Nómina

Solo la ven el superusuario y la administración. Cada persona llena su ficha en `equipo.html` y la administración la aprueba y le pone el pago mensual en USD. La nómina se revisa, se aprueba con la tasa BCV del día y se paga; cada pago genera un recibo numerado y un gasto en la caja.

- Las cuentas están en `js/nomina-calculo.js`, sin pantalla. Los porcentajes, topes y montos se cambian en Nómina, Ajustes.
- **El contador debe confirmar los valores antes del primer pago real.** El costo mensual incluye lo que conviene guardar para prestaciones, y el acumulado es un estimado sin intereses ni anticipos.
- Un pago ya aprobado no cambia aunque se cambien los ajustes o el salario.
- En Salarios y bonos se editan los sueldos, se aplican aumentos en grupo y se crean bonos o descuentos (monto fijo, porcentaje, días de salario o por cantidad) para todo el equipo, un cargo o personas. Viven en `nomina/conceptos` y la pantalla en `js/nomina-conceptos.js`.
- Un bono marcado como salarial suma para prestaciones, fin de año, vacaciones y aportes de ley. Lo debe confirmar el contador.

## Gastos

Registro por categoría con foto de la factura, gastos fijos con aviso, presupuesto e informe en PDF. Comparte los movimientos con la caja y con la nómina.

## Delegadas

El perfil Delegada de equipo es una representante que además convoca y arma la alineación de sus categorías. No lee las fichas: usa `plantel/`, un resumen con nombre, camiseta y posición que se actualiza solo cuando la administración abre la app.

## Plan de entrenamiento

Semana, sesión en cancha, ejercicios con pizarra animada, grupos A/B/C e informe por criterios. Contenido del Plan de Microciclo Integrado del club.

- `js/plan-datos.js`: líneas, semáforo táctico, sesiones tipo, ejercicios, criterios y cuentas del informe. Sin pantalla, se prueba con Node. Aquí se cambian los textos y las duraciones del método.
- `js/pizarra.js`: dibujo, animación y editor de ejercicios. `js/plan.js`, `js/plan-cancha.js` y `js/plan-mas.js`: pantallas.
- Todo se guarda en `plan/` (`sesiones`, `niveles`, `ejercicios`, `lineas`). Lo editan super, coordinadores y entrenadores; la administración lo ve; las familias y delegadas no tienen acceso.
- El reloj de la cancha se guarda en el teléfono (`tds_cancha`) hasta cerrar la sesión.

## Equipos, inventario y organigrama

- **Mi equipo** (`js/grupo-datos.js`, `js/grupo.js`): el trabajo de la delegada. Pasos del partido, aportes y gastos por partido, viajes, reuniones e informe a los padres. Datos en `grupos/{categoría}/{id}`; fotos de facturas en `gruposFotos`; las familias leen solo totales en `informesGrupo`. Este dinero no entra en la caja del club.
- **Inventario** (`js/inv-datos.js`, `js/inventario.js`): `inventario/items`, `movs` (entregas, daños, pérdidas) y `conteos`. Disponible = total - entregado - dañado - perdido. El entrenador retira y devuelve; las cantidades las cambian administración, coordinaciones y logística.
- **Organigrama** (`js/org-datos.js`, `js/organigrama.js`): `organigrama/{id}` con cargo, nivel y funciones. El superusuario crea desde ahí el usuario de cada persona (`uid` los vincula).
- En una base nueva, Inventario y Organigrama muestran un botón para cargar las listas del club.

## Informe mensual

Cada mes el entrenador valora a cada atleta con cinco toques y la app suma asistencia, partidos y crecimiento. El informe sale en PDF para WhatsApp y la familia lo ve en la app cuando se envía o se publica. Las cuentas están en `js/informe-calculo.js`. Para que un partido cuente como jugado hace falta la alineación o la planilla en vivo; con solo la convocatoria dice "Convocado".

## Cartas y firmas

Excusas para escuela, liceo o universidad, constancias, autorizaciones de viaje, normas, convenios y cartas libres. El club firma, la familia firma desde su teléfono y el PDF sale con las dos firmas. Desde un partido se crean las excusas de todos los convocados de una vez.

- En todos los recuadros se puede firmar con el dedo o subir una foto de la firma; la app quita el papel y las sombras.
- La administración puede guardar las firmas de dirección y presidencia y usarlas con un toque. En cada carta queda quién la puso.
- Es una firma electrónica simple, sin certificado. **La persona abogada del club debe confirmar qué documentos la aceptan.** La autorización de viaje es para dentro del país.
- Los textos están en `js/cartas-texto.js`.

## Adaptarla a otro club
Cambia `js/config.js` (nombre, contactos, categorías, perfiles, Firebase), `js/legal.js` (normas y convenios), `assets/` (escudo e íconos), los colores en `css/` y los textos fijos de `registro.html`, `app.html`, `index.html` y `manifest.json`. Cada club usa su propio proyecto de Firebase.

## Diseño y estructura de la plataforma

- `css/diseno.css` es la última capa de estilos y la que manda: verde para actuar, rojo solo para deuda y peligro, amarillo para avisar. Tipografías locales en `assets/fonts` (Archivo y Figtree, licencia OFL).
- `js/hoy.js` arma Inicio. `App.porResolver()` revisa cada módulo y devuelve lo que falta, con el botón que lo resuelve; `App.acciones()` son los accesos rápidos.
- `js/buscar.js` tiene el buscador (Ctrl K o la lupa) y la hoja "Más" del teléfono.
- El menú por secciones y los cuatro accesos de abajo por perfil están en `NAV` y `ABAJO`, en `js/app.js`.
- Ventanas (`UI.modal`): el botón atrás las cierra, no se cierran por accidente con datos escritos y no guardan sin conexión.
