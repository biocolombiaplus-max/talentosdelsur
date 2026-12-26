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
4. Entra a `app.html` y crea el superusuario (solo se puede una vez). Hazlo de inmediato.
5. En Configuración escribe precios, datos de pago, canchas, cédula del presidente y firma del director. Esos datos no van en el código, porque el repositorio es público.

## Adaptarla a otro club
Cambia `js/config.js` (nombre, contactos, categorías, perfiles, Firebase), `js/legal.js` (normas y convenios), `assets/` (escudo e íconos), los colores en `css/` y los textos fijos de `registro.html`, `app.html`, `index.html` y `manifest.json`. Cada club usa su propio proyecto de Firebase.
