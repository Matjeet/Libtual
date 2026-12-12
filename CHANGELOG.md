# Changelog

Aquí se anotan los cambios de cada versión de Libtual, de la más nueva a la más antigua.

El formato sigue [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/) y las versiones usan [versionado semántico](https://semver.org/lang/es/).

## [Sin publicar]

## [1.3.0] - 2026-12-11

### Agregado

- Ingreso y registro con Google ("Continuar con Google" en `/ingresar` y `/registro`). La primera vez se completa el perfil en `/completar-perfil` (nombre de usuario, país, fecha de nacimiento y los dos checks) antes de entrar a la app. Si alguien se había registrado con ese correo sin confirmarlo, esa cuenta se elimina.
- Quien ingresó con Google confirma la eliminación de su cuenta con un código de 6 dígitos que le llega al correo, porque no tiene contraseña. El modal muestra cuánto falta para que venza el código, igual que `/verificar-correo`.
- Recuperación de la contraseña desde `/ingresar` ("¿Olvidaste tu contraseña?"): Libtual envía un código de 6 dígitos al correo y, con el código correcto, se elige la contraseña nueva en `/nueva-contrasena`. Al guardarla se entra a `/inicio` y se cierran las sesiones abiertas en otros dispositivos. Si la cuenta solo usa Google, llega un correo que explica cómo ingresar. Si la cuenta nunca confirmó su correo, se elimina y hay que crearla de nuevo.
- Cambio de la contraseña desde el menú del perfil ("Cambiar contraseña", solo en cuentas con contraseña): Libtual envía un código al correo de la cuenta y, con el código correcto, el mismo modal pide la contraseña nueva. Al guardarla se cierran todas las sesiones y se vuelve a entrar a `/inicio`.
- Quien aceptó una versión anterior de los términos o de la privacidad ve al entrar un modal que dice qué documento cambió y debe aceptarlo para seguir usando su estantería.
- Los registros sin terminar se borran a los 7 días: con correo y contraseña, si no se confirma el correo; con Google, si no se completa el perfil (o en cuanto se pulsa "Usar otra cuenta").

### Cambiado

- Libtual ahora se presenta como tu estantería virtual en lugar de tu librería virtual: el título del sitio, la descripción, la imagen al compartir y los textos de la app hablan de "tu estantería".
- La portada dice en su título principal que Libtual es una estantería virtual, explica al bajar qué puedes hacer (registrar lecturas, escribir tu opinión y tus citas, ordenar tu estantería y decorar tu habitación) e incluye datos estructurados para los buscadores. Ya no promete ver las estanterías de otros lectores, que todavía no existe.
- En la portada, una flecha invita a bajar y, al hacer scroll, el inicio se desvanece con un efecto parallax mientras aparece lo que puedes hacer en Libtual, que se detiene centrado en la pantalla (en celulares queda arriba para leerlo completo). Con "reducir movimiento" activado no hay animaciones.
- La política de privacidad pasa a la versión 2.0: agrega a Google como proveedor y los datos que entrega, los códigos y la cookie para recuperar o cambiar la contraseña, y cuándo se borran las cuentas sin confirmar o sin terminar.
- Los términos pasan a la versión 1.1: hablan de "estantería", del ingreso con Google, de la recuperación y el cambio de la contraseña y del borrado de los registros sin terminar.

## [1.2.0] - 2026-12-07

### Agregado

- Página de términos y condiciones (`/terminos`), con reglas sobre mensajes de odio, uso de bots y neutralidad política y religiosa.
- Página de política de privacidad (`/privacidad`), según la Ley 1581 de 2012 de Colombia.
- Los términos y la privacidad muestran su versión y la fecha de su última actualización.
- El registro pide aceptar los términos y la política de privacidad, con un enlace a cada documento. Se guarda la versión aceptada de cada uno y la fecha.
- Pie de página para visitantes sin sesión, con el logo, el nombre, el copyright y los enlaces a los términos y la privacidad.
- Con sesión iniciada, un ícono de información legal en el header, a la derecha del perfil, con los mismos enlaces.
- Confirmación del correo al registrarse con correo y contraseña: Libtual envía un código de 6 dígitos que se escribe en `/verificar-correo`. Al confirmarlo se inicia la sesión. Si alguien ingresa sin haber confirmado, recibe un código nuevo.

### Cambiado

- El header queda fijo arriba al hacer scroll.

### Corregido

- Los días del calendario de fecha de nacimiento miden 44 px en celulares.
- En `/inicio`, el cuadro ovalado ya no se ve diminuto por la pizarra de filtros. La pizarra solo cuelga sobre los cuadros si el ovalado queda al menos tan ancho y tan alto como ella; si no hay espacio, va detrás de la bolsa.

## [1.1.0] - 2026-12-02

### Agregado

- Dominio propio: libtual.com.
- URL canónica y datos para compartir (Open Graph y X) en cada página pública.
- Imagen para compartir los enlaces de Libtual en redes.
- Sitemap, declarado en `robots.txt`.

## [1.0.1] - 2026-11-25

### Corregido

- En el formulario del libro, la etiqueta "Fuente de la descripción" ahora dice "Fuente del comentario".

## [1.0.0] - 2026-11-25

Primera versión pública.

### Agregado

- **Cuenta:** registro con correo, contraseña (con sus requisitos a la vista), nombre de usuario, país (lista con banderas y búsqueda) y fecha de nacimiento (calendario). Se valida la mayoría de edad según el país.
- **Ingreso** con correo y contraseña, y cierre de sesión.
- **Perfil:** menú en el header para ver el correo y el país, cambiar el nombre de usuario (verifica que esté libre), elegir el tema (predeterminado, claro u oscuro) y eliminar la cuenta con confirmación por contraseña.
- **Habitación** (`/inicio`): estantería de madera, bolsa de papel, mesa con portarretrato y dos cuadros. En pantallas pequeñas se recorre como carrusel de tres paneles (deslizar, arrastrar, flechas o teclado).
- **Mercado de arte:** al hacer clic en un cuadro se elige su imagen.
- **Crear un libro** desde la bolsa: título, autor, año, páginas, género, estado de lectura, colores, fuentes (30 en seis grupos), comentario de hasta 4000 caracteres y cita de hasta 300. Al firmarlo vuela a la estantería.
- **Libros en la estantería:** el lomo crece según las páginas y lleva un marcapáginas del color del estado (pendiente, leyendo, terminado). Al hacer clic se abre el libro; con la pluma se edita.
- **Ordenar la estantería** arrastrando los libros o con las flechas del teclado. La pizarra ordena por orden propio, más antiguos, más nuevos o recién actualizados, y filtra por género.
- **Eliminar un libro** arrastrándolo al bote de basura, con confirmación.
- **Sitio:** portada con la presentación de Libtual, fondo animado de libros, logo y favicon de estantería, modo oscuro, títulos y descripciones por página, `robots.txt` y página 404 en español.
- Diseño mobile-first de 320 a 1920 px, con áreas táctiles de 44 px y skeletons mientras carga el contenido.

## [0.1.0] - 2026-11-07

### Agregado

- Base del proyecto: portada con header, logo y botón.

[Sin publicar]: https://github.com/Matjeet/Libtual/compare/v1.3.0...develop
[1.3.0]: https://github.com/Matjeet/Libtual/compare/v1.2.0...v1.3.0
[1.2.0]: https://github.com/Matjeet/Libtual/compare/v1.1.0...v1.2.0
[1.1.0]: https://github.com/Matjeet/Libtual/compare/v1.0.1...v1.1.0
[1.0.1]: https://github.com/Matjeet/Libtual/compare/v1.0.0...v1.0.1
[1.0.0]: https://github.com/Matjeet/Libtual/compare/v0.1.0...v1.0.0
[0.1.0]: https://github.com/Matjeet/Libtual/releases/tag/v0.1.0
