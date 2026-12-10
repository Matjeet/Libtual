# Portada: H1, sección de funciones y datos estructurados

## Por qué

Google no muestra la portada para búsquedas como "estantería virtual" porque le da muy poco: un H1 que no dice qué es
Libtual ("Bienvenido a Libtual"), unas 97 palabras sin subtítulos y ningún dato estructurado. Además promete algo que
la app no hace ("comparte tu opinión con otros lectores", "descubre … en las estanterías de otros lectores"), y los
términos dicen que hoy cada estantería solo la ve su dueño.

## Objetivos

- El H1 dice "estantería virtual".
- Debajo del hero, una sección que explique las funciones con subtítulos que Google lea como temas.
- Datos estructurados: Libtual como aplicación web gratuita en español.
- Quitar la promesa de "otros lectores" de la portada, la descripción para buscadores y `/registro` hasta que exista.

**No objetivos:** páginas nuevas, preguntas frecuentes, cambios en los términos o la privacidad (van en el release).
**Anti-objetivo:** describir funciones que la app no tiene, o texto de relleno.

## Enfoques

- **A. Sección en la portada debajo del hero (elegido).** Todo el texto queda en la URL que Google ya conoce y que
  recibe el tráfico de la marca. Costo: la portada deja de caber en una pantalla.
- B. Página aparte (`/estanteria-virtual`). Una URL más para esa búsqueda, pero la portada sigue con poco texto y una
  página nueva sin enlaces tarda más en posicionar.
- C. Alargar el párrafo del hero. Solo caben 2 o 3 frases, sin subtítulos, y recarga la primera pantalla.

## Diseño

### Hero (misma disposición de hoy)

- Línea pequeña encima del H1, con la letra que alterna: "Bienvenid(o/a) a Libtual" (`<p>`, no encabezado).
- H1: **Tu estantería virtual de libros leídos y por leer**
- Párrafo: "Guarda los libros que has leído, los que estás leyendo y los que quieres leer, con tu opinión y tu cita
  favorita, en una habitación que decoras a tu gusto."
- Botón "Comenzar" y panel de marca sin cambios.

### Sección de funciones (al bajar)

Sobre una tarjeta sólida (`bg-card`, como `LegalTemplate`), porque el fondo animado no deja leer texto largo.
Mobile-first: una columna; desde `sm` o `md`, dos columnas.

- H2: **Qué puedes hacer en tu estantería virtual**
- H3 **Registra tus lecturas**: "Agrega cada libro con su título, autor, año, páginas y género, y márcalo como
  pendiente, leyendo o terminado. Así sabes siempre qué terminaste y qué sigue."
- H3 **Escribe tu opinión y tus citas**: "Guarda lo que pensaste de cada libro y la frase que no quieres olvidar. Tu
  comentario y tu cita quedan junto al libro, para releerlos cuando quieras."
- H3 **Ordena tu estantería a tu gusto**: "Elige los colores y las letras de cada libro, acomódalos a mano, ordénalos por fecha y fíltralos por género desde la pizarra de tu habitación."
- H3 **Decora tu habitación**: "Elige en el mercado de arte las imágenes de los cuadros que cuelgan en tus paredes y
  haz que tu habitación se sienta tuya."
- Cierre: "Libtual es gratis y funciona en el navegador de tu celular o de tu computador." y botón **Crear mi
  estantería** → `/registro`.

### Descripciones

- Portada (`HOME_DESCRIPTION`, 153 caracteres): "Libtual es tu estantería virtual gratuita: guarda los libros que
  leíste, los que estás leyendo y los que quieres leer, con tu opinión y tu cita favorita."
- `/registro`: "Crea tu cuenta en Libtual y arma tu estantería virtual: guarda tus libros, marca qué estás leyendo y
  escribe tu opinión de cada uno."

### Datos estructurados

Un `<script type="application/ld+json">` en `app/page.tsx`, como indica la guía de Next (`JSON.stringify` con `<`
reemplazado por `<`), con un `@graph`:

- `WebSite`: nombre Libtual, `url` `SITE_URL`, `inLanguage` "es".
- `WebApplication`: nombre Libtual, `url`, `description` (`HOME_DESCRIPTION`), `applicationCategory`
  "LifestyleApplication", `operatingSystem` "Web", `inLanguage` "es", `isAccessibleForFree` true y `offers` con precio
  0 en COP.

## Para quien lo construye

- Tamaños de letra, espacios y si los cuatro bloques llevan un ícono pequeño: a criterio, con los tokens de la paleta
  y sin colores nuevos. Sin íconos es válido.
- Revisión de responsive (`responsive-reviewer`) hasta APROBADO, de 320 a 1920 px, en claro y oscuro.
- Tests: el H1, los cuatro H3, el enlace "Crear mi estantería" a `/registro`, el JSON-LD (tipos y que no tenga `<`
  sin escapar) y que la portada ya no diga "otros lectores".
