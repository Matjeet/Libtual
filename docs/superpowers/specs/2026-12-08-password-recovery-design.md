# Recuperación de contraseña: diseño

Fecha: 2026-12-08 · Rama: `feature/password-recovery` · Versión: 1.3.0

## Para qué

Hoy quien olvida su contraseña pierde la cuenta: no hay forma de recuperarla ni de cambiarla. Por eso, en la 1.2.0 los términos (sección 4) dejaron de decir "cambia tu contraseña". Esta función permite recuperar el acceso con un código que llega al correo.

## Objetivos

- Recuperar la contraseña desde `/ingresar` con un código de 6 dígitos enviado al correo.
- Funciona igual que los flujos de código que ya existen (confirmar el correo y eliminar la cuenta): mismo contador de 15 minutos, mismas casillas, misma espera de 60 segundos para pedir otro código, mismos correos de Resend.
- Al terminar, la persona entra a `/inicio` con su sesión iniciada y se cierran sus sesiones en otros dispositivos.

## Fuera de alcance

- Cambiar la contraseña desde el perfil (se hará en otro momento).
- Agregar una contraseña a una cuenta que solo usa Google.

## Lo que haría que fallara aunque funcione

- Revelar si un correo tiene cuenta, por la pantalla, el mensaje o el tiempo de respuesta.
- Que se pueda llegar a la página de la contraseña nueva sin haber escrito el código correcto, o con un código que se pidió para otra cosa (por ejemplo, eliminar la cuenta).
- Dejar abierta una sesión antes de que la persona haya elegido su contraseña nueva.
- Que una sesión robada siga abierta después de cambiar la contraseña.

## Decisiones tomadas

1. **Flujo en dos partes.**
   - En `/ingresar`, el enlace "¿Olvidaste tu contraseña?" abre un **modal**. Ahí se escribe el correo y después el código, con el contador de 15 minutos.
   - Con el código correcto se pasa a una **página aparte** con dos campos: "Contraseña nueva" y "Confirma la contraseña".
2. **Cuentas sin confirmar.** Una cuenta que nunca confirmó su correo pudo haberla creado otra persona con un correo ajeno. Su perfil y su aceptación legal no son del dueño del correo. Por eso, si alguien escribe el código correcto de una cuenta sin confirmar, **la cuenta se borra con todo lo suyo** y la persona va a `/registro` con el aviso "Esa cuenta no estaba confirmada. Créala de nuevo.". Es lo mismo que hace el ingreso con Google (`inheritsUnconfirmedAccount`). Al principio se había decidido confirmarla; se cambió después de la revisión del diseño.
3. **Al terminar** se entra a `/inicio` con la sesión iniciada y se cierran las demás sesiones.
4. **Enfoque A:** se usan los códigos propios de Libtual (`email_otps` y Resend), no la recuperación de Supabase.

## Enfoques considerados

- **A. Códigos propios de Libtual (elegido).**
  - Reutiliza `email_otps`, `issueAndSendCode`, `checkCode`, `CodeInput`, `CodeTimer` y la espera de 60 segundos.
  - Hay que agregar el propósito de cada código y un permiso temporal para la página de la contraseña nueva.
  - Tiene más código propio, pero todo se ve y se comporta igual que lo que ya existe.
- **B. Recuperación de Supabase** (`resetPasswordForEmail` con código, después `verifyOtp` de tipo `recovery`).
  - Hay menos código propio.
  - El correo vuelve a salir por el SMTP de Supabase, que se dejó en la 1.2.0: otro diseño y un límite bajo de envíos.
  - La duración del código es una sola para todo el proyecto.
  - Al validar el código la persona ya tiene la sesión abierta, sin haber elegido una contraseña nueva.
  - Le enviaría el código también a las cuentas que solo usan Google.
  - Descartado.
- **Mezcla de los dos.** Suma la complejidad de ambos. Descartado.

## Diseño

### Base de datos

Migración local en `supabase/migrations/` (se ejecuta a mano en el SQL Editor):

- `email_otps.purpose text not null default 'verify'`, con `check (purpose in ('verify','delete','recovery'))`. Las filas que ya existen quedan como `'verify'`.
- `email_otps.token_hash text unique`, nulo hasta que se valida un código de recuperación.
- Tabla `recovery_requests (user_id uuid primary key references auth.users on delete cascade, sent_at timestamptz not null, window_start timestamptz not null, sent_count smallint not null)`, con RLS y sin políticas, como `email_otps`. Guarda los pedidos de recuperación de cada cuenta: el último envío (espera de 60 segundos) y cuántos van en la ventana de 24 horas (tope de 10). Va aparte de `email_otps` para que el aviso a una cuenta que solo usa Google no reemplace un código para eliminar la cuenta que esa persona pudiera estar usando. *(Decisión de diseño; en la revisión final reemplazó a `recovery_notices`, que solo guardaba `sent_at`.)*
- Función `claim_recovery_request(p_user uuid, p_wait_seconds integer, p_daily_limit integer) returns boolean`, `security definer`, ejecutable solo por `service_role`. Revisa la espera y el tope y guarda el pedido en un solo paso, para que pedidos en paralelo no pasen todos.
- Función `use_code_attempt(p_user uuid, p_purpose text, p_max integer)`, `security definer`, ejecutable solo por `service_role`. Suma el intento y devuelve el código en un solo paso; `checkCode` la usa para todos los propósitos. Antes se leía y se sumaba aparte, y muchos intentos en paralelo contaban como uno solo. *(Revisión final.)*
- Función `recovery_account(p_email text) returns table (id uuid, has_password boolean, confirmed boolean)`, `security definer`, ejecutable solo por `service_role`. Busca en `auth.users` y no en `profiles`, para encontrar también a quien entró con Google y no completó el perfil. *(Decisión de diseño.)*
- Función `revoke_user_sessions(p_user uuid)`, `security definer`, ejecutable solo por `service_role`. Borra las filas del usuario en `auth.sessions`, y por cascada sus tokens de renovación. *(Decisión de diseño.)*

Sigue habiendo una sola fila por usuario: pedir un código nuevo, para lo que sea, reemplaza el anterior.

### Códigos (`src/lib/email-verification.ts`)

- `CodePurpose` suma `"recovery"`.
- `issueCode` guarda el propósito y deja `token_hash` en nulo: un código nuevo invalida cualquier permiso anterior.
- `checkCode` recibe el propósito esperado. Si la fila es de otro propósito, responde `"missing"` (no hay código para esto).
- Los llamadores de hoy pasan `"verify"` o `"delete"`.
- `EMAIL_TEXTS.recovery`:
  - Asunto: "Código para recuperar tu contraseña - Libtual".
  - Texto: "Si no pediste cambiar tu contraseña, ignora este correo: tu contraseña sigue igual".

### Paso 1: el correo (modal en `/ingresar`)

- Debajo del campo de contraseña de `LoginForm` va el enlace "¿Olvidaste tu contraseña?", de 44 px de alto. Abre el modal `PasswordRecovery`, con el mismo `<dialog>` y las mismas clases que `DeleteAccount`. Si en `/ingresar` ya se escribió un correo, el modal lo trae.
- Al enviar, la acción `requestRecoveryCode(email)`:
  - Valida el formato del correo con `emailError`.
  - Busca la cuenta. Hay tres casos:
    - **Tiene contraseña** (`providers` incluye `email`): respeta la espera de 60 segundos (`resendWait`) y envía el código con `issueAndSendCode(..., "recovery")`.
    - **Tope diario, para los dos casos con cuenta:** como mucho 10 pedidos atendidos por cuenta en 24 horas (`claim_recovery_request`). Con 5 intentos por código, son 50 códigos probados al día como máximo: adivinar uno de un millón es inviable, y nadie puede llenar el buzón de otra persona. Pasado el tope no se envía nada y la respuesta es la misma de siempre. *(Revisión final.)*
    - **Solo usa Google:** envía un correo sin código que dice "Tu cuenta de Libtual usa Google para ingresar. Usa *Continuar con Google* en libtual.com/ingresar". También respeta los 60 segundos, para no permitir que llenen ese buzón de correos.
    - **No existe:** no hace nada.
  - Siempre responde igual: pasa al paso del código. Solo cambia la respuesta cuando el formato del correo no es válido. **Un correo que no pudo salir no se informa**, porque solo puede fallar con una cuenta real y avisarlo la delataría. Quien no reciba el código puede pedir otro. *(Decisión de diseño.)*
  - **La espera de 60 segundos no se anuncia.** Si todavía no se puede enviar otro código, no se envía nada y se responde igual que siempre. El código anterior sigue valiendo. Para que nadie toque el botón por gusto, el modal deshabilita "Pide un código nuevo" durante 60 segundos y lo muestra con su propia cuenta regresiva.
  - **El tiempo de respuesta no debe delatar si la cuenta existe.** La búsqueda y el envío del correo se hacen después de responder, con `after()` de Next.js, que funciona en las server actions (ver `node_modules/next/dist/docs/`).

### Paso 2: el código (mismo modal)

- Muestra "Escribe el código de 6 dígitos que enviamos a **correo**", `CodeInput`, `CodeTimer` y "Pide un código nuevo" (resaltado cuando el código vence). Los botones son "Cancelar" y "Continuar".
- El contador siempre arranca en 15 minutos desde la respuesta del servidor, haya código real o no. Si no se reenvió por la espera de 60 segundos, el código vigente vence hasta un minuto antes de lo que muestra el contador. Se acepta esa diferencia para no revelar nada.
- `verifyRecoveryCode(email, code)`:
  - Busca la cuenta y revisa el código con `checkCode(..., "recovery")`. Se cuentan los intentos y el bloqueo a los 5 errores.
  - **Un solo mensaje para cualquier fallo**, sea cual sea la cuenta: código incorrecto, vencido, bloqueado, de otro propósito, correo sin cuenta o cuenta solo de Google. El mensaje es: "El código no es correcto o ya no sirve. Revísalo o pide uno nuevo.". Así nadie puede saber si la cuenta existe probando 5 códigos o esperando a que venza. El contador ya muestra el vencimiento en la pantalla. *(Decisión de diseño.)* El tiempo de respuesta puede variar un poco por las lecturas extra de una cuenta real. Se acepta, porque cada código admite 5 intentos y pedir otro tiene una espera de 60 segundos.
  - Si el código es correcto y **la cuenta no está confirmada** (`email_confirmed_at` nulo): borra el usuario con `admin.auth.admin.deleteUser`, que borra en cascada el perfil, los libros, los cuadros y el código. Después redirige a `/registro?aviso=sin-confirmar`, que muestra "Esa cuenta no estaba confirmada. Créala de nuevo.". El parámetro no lleva datos personales. Si no se puede borrar, se muestra el mensaje de error general y no pasa nada más.
  - Si el código es correcto y la cuenta está confirmada:
    - Genera un token aleatorio de 32 bytes y guarda su hash SHA-256 en `token_hash`.
    - Guarda el token en una cookie httpOnly `libtual_recuperacion` (`sameSite: lax`, `secure` en producción, `path: /`) que dura lo que le queda al código.
    - Redirige a `/nueva-contrasena`.
  - La fila del código no se borra en este paso.
- El correo nunca va en la URL. Viaja en el estado del modal y en el cuerpo de la acción.

### Paso 3: la contraseña nueva (`/nueva-contrasena`)

- La página lee la cookie, calcula el hash y busca una fila con ese `token_hash`, `purpose = 'recovery'` y que no haya vencido. Si no encuentra ninguna, redirige a `/ingresar`.
- El formulario `NewPasswordForm` tiene dos campos:
  - "Contraseña nueva", con `PasswordRules`, igual que el registro.
  - "Confirma la contraseña", con el error "Las contraseñas no coinciden.".
  - El botón es "Cambiar contraseña". Al cargar se muestra un skeleton (`NewPasswordFormSkeleton`).
- `setNewPassword`:
  1. Vuelve a validar el token en el servidor, que la contraseña cumpla las reglas del registro y que las dos coincidan.
  2. `admin.auth.admin.updateUserById(userId, { password })`. Aquí solo llegan cuentas confirmadas.
  3. Borra la fila del código y la cookie.
  4. **Cierra todas las sesiones de la cuenta** con `revoke_user_sessions`, pase lo que pase después.
  5. Inicia sesión con `signInWithPassword(email, password)`, que abre la única sesión nueva.
  6. Redirige a `/inicio`. Si el inicio de sesión falla, la contraseña ya cambió: redirige a `/ingresar` con el aviso "Tu contraseña cambió. Ingresa con la nueva.".

### Rutas

- `proxy.ts`: `/nueva-contrasena` es solo para visitantes. Con sesión, redirige a `/inicio`.
- `robots.ts`: agrega `/nueva-contrasena` a `disallow`.
- No va en el sitemap.

### Legal (revisión con la skill `pre-release-legal-check` antes del release)

- Términos, sección 4: agregar que, si olvidas tu contraseña, puedes recuperarla con un código que llega a tu correo.
- Privacidad, sección 2, "Códigos de confirmación": agregar el uso para recuperar la contraseña.
- La decisión de subir la versión de la privacidad sigue pendiente desde la parte de Google. Se toma una sola vez para toda la 1.3.0.

### Pruebas

- **Unitarias** (Vitest, como las de hoy):
  - El propósito en `checkCode` e `issueCode`.
  - Los tres casos de `requestRecoveryCode`: con contraseña, solo Google y sin cuenta. Los tres deben responder lo mismo.
  - `verifyRecoveryCode`: correcto, incorrecto, de otro propósito y bloqueado.
  - `verifyRecoveryCode` con una cuenta sin confirmar: la borra y redirige a `/registro`.
  - `setNewPassword`: sin token, token vencido, contraseñas distintas, contraseña débil y éxito con el cierre de las demás sesiones.
  - Los componentes del modal y del formulario.
- **Responsive:** revisión con `responsive-reviewer` del modal y de `/nueva-contrasena` hasta que responda APROBADO.

## Límite aceptado

Al cerrar las sesiones se borran sus tokens de renovación. Un token de acceso que ya se emitió sigue sirviendo hasta que vence, que en Supabase es 1 hora por defecto, porque la app lo revisa con `getClaims()`. Se acepta: cortarlo en el acto obligaría a cambiar cómo cada página revisa la sesión. *(Decisión de diseño.)*

## Lo que decide quien construye

- Los nombres exactos de los componentes y de las acciones, y en qué archivos van, siguiendo la estructura de hoy (`src/app/<ruta>/actions.ts`, `src/components/organisms`).
- Si el correo sin código para las cuentas de Google reutiliza el diseño HTML de `codeEmail` (separando la plantilla) o tiene su propia función.
- El texto exacto de los mensajes, que va en español, en el mismo tono de los que ya existen.
