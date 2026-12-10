# Portada: flecha, parallax y detención en las funciones

## Por qué

Quien llega a la portada ve solo el hero, que ocupa toda la pantalla, y no se entera de que debajo se explica qué
puede hacer en Libtual. Una flecha lo invita a bajar, y la transición al bajar se siente cuidada en lugar de una página
larga.

## Objetivos

- Debajo del hero, una flecha que indique que se puede bajar.
- Al primer scroll, efecto parallax: el hero se aleja más lento que el scroll y se desvanece mientras entra la tarjeta de
  funciones.
- El scroll se detiene cuando la tarjeta queda centrada en la pantalla, **solo si cabe**. Si no cabe (celulares), el
  primer scroll la deja arriba y desde ahí se baja libremente.

**No objetivos:** cambiar los textos o la tarjeta, efectos en otras páginas, que Firefox tenga parallax.
**Anti-objetivos:** que el usuario quede atrapado sin poder leer la tarjeta completa o llegar al pie de página; mover la
pantalla a quien pidió reducir el movimiento.

## Enfoques

- **A. Solo CSS (elegido por mí; el usuario me dejó el cómo).** Parallax con animaciones ligadas al scroll
  (`animation-timeline: view()`), detención con `scroll-snap`. Sin JavaScript ni dependencias. En Firefox no hay
  parallax (todavía no soporta esas animaciones): se ve con scroll normal y la detención igual funciona.
- B. JavaScript con un listener de scroll que mueve el hero y la tarjeta. Funciona en todos los navegadores, pero es más
  código, corre en cada cuadro y puede verse a saltos en celulares lentos.
- C. Una librería de animación (por ejemplo, framer-motion). Agrega una dependencia para dos efectos.

## Diseño

- **Flecha:** un enlace a `#funciones` al pie de la primera pantalla, centrado debajo del hero (en el flujo, no
  superpuesto), con un ícono de flecha hacia abajo, área de 44 × 44 px y nombre accesible "Ver qué puedes hacer en
  Libtual". Rebota suave solo sin "reducir movimiento" (`motion-safe`). Al tocarla, el navegador baja hasta la tarjeta
  (con desplazamiento suave si no se pidió reducir movimiento).
- **Detención:** solo en la portada, `scroll-snap-type: y mandatory` en `<html>` (con `:has()` sobre una marca de la
  portada, en `globals.css`). Puntos de detención: el hero al inicio, la tarjeta en el centro y el pie de página al
  final, para que siempre se pueda llegar a él. Si la tarjeta es más alta que la pantalla, el navegador permite moverse
  libremente dentro de ella (comportamiento estándar de `scroll-snap` con áreas más grandes que la pantalla), así que el
  primer scroll la deja arriba y se lee completa. El padding del header que ya existe (`scroll-pt`) se respeta.
- **Ajustes tras la revisión de responsive:** la tarjeta va dentro de un contenedor que ocupa una pantalla bajo el
  header y la centra; ese contenedor se detiene al inicio (así queda centrada aunque debajo no haya espacio). Los
  puntos de detención van en elementos que no se animan (Chrome calcula la detención con la posición ya movida). En
  pantallas de menos de 640 px de alto, el panel de marca es más bajo para que la flecha quepa en la primera pantalla.
- **Parallax:** dentro de `@supports (animation-timeline: view())` y `prefers-reduced-motion: no-preference`:
  - el hero (y la flecha) se desplaza hacia abajo una fracción de lo que sube la página y baja su opacidad hasta 0
    mientras sale de la pantalla;
  - la tarjeta entra desde un poco más abajo y pasa de transparente a visible.
  Los valores exactos (cuánto se mueve y en qué tramo) se ajustan mirándolo en el navegador.
- **Reducir movimiento:** sin rebote, sin parallax y sin desplazamiento suave; la detención se mantiene.

## Para quien lo construye

- Probar en Chrome con 1024×768, 1280×600, 1920×1080 (zoom de 2xl) y 375×812: que la tarjeta quede centrada donde
  cabe, arriba y legible completa donde no, y que el pie de página siempre se alcance.
- Revisión de responsive hasta APROBADO.
- Tests: la flecha es un enlace a `#funciones` con su nombre accesible; la portada lleva la marca que activa la
  detención. Lo visual del scroll se verifica en el navegador, no en jsdom.
- Safari no se puede probar aquí: anotarlo como no verificado.
