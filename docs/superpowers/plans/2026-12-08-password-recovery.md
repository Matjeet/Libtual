# Recuperación de contraseña: plan de implementación

> **Para agentes:** SUB-SKILL OBLIGATORIA: usa superpowers:subagent-driven-development (recomendada) o superpowers:executing-plans para implementar este plan tarea por tarea. Los pasos usan casillas (`- [ ]`) para seguir el avance.

**Objetivo:** recuperar la contraseña desde `/ingresar` con un código de 6 dígitos enviado al correo. Después se elige la contraseña nueva en `/nueva-contrasena` y se entra a `/inicio` con las demás sesiones cerradas.

**Arquitectura:** reutiliza el sistema propio de códigos (`email_otps` y Resend). Cada código guarda su propósito. Un código de recuperación validado deja un token aleatorio: su hash va en `email_otps.token_hash` y el token, en una cookie httpOnly. Esa cookie es el permiso para abrir `/nueva-contrasena`. Las búsquedas por correo y el cierre de sesiones son funciones SQL `security definer` que solo puede ejecutar `service_role`.

**Stack:** Next.js 16 (App Router, `cacheComponents`, server actions, `after()`), Supabase (supabase-js, Auth admin), Resend, Tailwind v4, Vitest y Testing Library.

**Diseño:** `docs/superpowers/specs/2026-12-08-password-recovery-design.md`. Léelo antes de cada tarea.

## Restricciones globales

- Este Next.js tiene cambios: antes de usar una API (`after`, `cookies`, `searchParams`, `redirect`), lee su guía en `node_modules/next/dist/docs/`.
- Node 26 y TypeScript 6.x (ya fijados en el proyecto).
- Los archivos existentes usan finales de línea CRLF: hay que conservarlos al editar.
- Los textos de la interfaz y de los correos van en español, con el tono de los que ya existen.
- Estilos mobile-first entre 320 y 1920 px, con áreas táctiles de 44 × 44 px y letra de 16 px o más en los inputs. Las páginas que cargan contenido muestran un skeleton (`Skeleton.tsx`, con `role="status"`, `aria-busy="true"` y un texto `sr-only`). Ver `AGENTS.md`.
- Después de cambiar estilos se corre el agente `.claude/agents/responsive-reviewer.md` hasta que responda APROBADO.
- Las migraciones van en `supabase/migrations/`, que git ignora: no se suben, y el dueño del proyecto las corre en el SQL Editor de Supabase.
- Nunca leer `.env` ni `.env.local`.
- Commits convencionales, uno por componente, **sin** líneas `Co-Authored-By`.
- `CODE_MINUTES = 15`, `MAX_ATTEMPTS = 5`, `RESEND_SECONDS = 60` (`src/lib/email-verification.ts`). No se cambian.
- El correo se normaliza con `.trim().toLowerCase()`, igual que en `login`.
- El correo nunca va en una URL.

## Puntos que más conviene revisar

1. **Correo con mayúsculas o espacios** (`" Ana@Correo.com "`): encuentra la misma cuenta. Se prueba en la Tarea 3.
2. **Pedir un código nuevo después de validar uno:** la cookie anterior deja de servir, porque `issueCode` limpia `token_hash`. Se prueba en la Tarea 1.
3. **Abrir `/nueva-contrasena` con la cookie vencida, o enviar el formulario dos veces:** redirige a `/ingresar` y no cambia nada. Se prueba en la Tarea 5.
4. **Entrar a `/nueva-contrasena` con la sesión iniciada:** el proxy redirige a `/inicio`. Se prueba en la Tarea 5.
5. **Una cuenta de Google con un código para eliminar la cuenta pendiente pide recuperar la contraseña:** el aviso no toca `email_otps`, así que su código sigue sirviendo. Se prueba en la Tarea 2.

---

### Tarea 1: el propósito de cada código y la migración

**Archivos:**
- Crear: `supabase/migrations/20261208000000_password_recovery.sql` (local, no se sube).
- Modificar: `src/lib/email-verification.ts`, `src/app/ingresar/actions.ts:44`, `src/app/registro/actions.ts:68`, `src/app/verificar-correo/actions.ts:37,65`, `src/lib/profile.ts:98,121`.
- Pruebas: `src/lib/email-verification.test.ts` y las pruebas que verifiquen los argumentos de esas llamadas (`src/app/*/actions.test.ts`, `src/lib/profile.test.ts`).

**Interfaces:**
- Produce:
  - `type CodePurpose = "verify" | "delete" | "recovery"`.
  - `issueCode(admin, userId: string, purpose: CodePurpose, now = new Date()): Promise<string | null>`.
  - `issueAndSendCode(admin, userId: string, email: string, purpose: CodePurpose): Promise<boolean>`.
  - `checkCode(admin, userId: string, input: string, purpose: CodePurpose, now = new Date()): Promise<CodeCheck>`.
  - `accountUsesGoogleEmail(): { subject: string; text: string; html: string }`.
- En la base de datos produce: la columna `email_otps.purpose`, la columna `email_otps.token_hash`, la tabla `recovery_notices` y las funciones `recovery_account(p_email text)` y `revoke_user_sessions(p_user uuid)`.

- [ ] **Paso 1: escribir la migración.** Una sola transacción (`begin; … commit;`), con comentarios en español, con el estilo de `20261206000000_email_otps.sql`:
  - `alter table public.email_otps add column purpose text not null default 'verify' check (purpose in ('verify','delete','recovery')), add column token_hash text unique;`
  - `create table public.recovery_notices (user_id uuid primary key references auth.users (id) on delete cascade, sent_at timestamptz not null);`. Lleva RLS activado y sin políticas, `revoke all … from anon, authenticated` y `grant select, insert, update, delete … to service_role`.
  - `recovery_account(p_email text) returns table (id uuid, has_password boolean, confirmed boolean)`, en `language sql`, `security definer` y `set search_path = ''`:
    - Busca en `auth.users` con `where lower(u.email) = lower(p_email)`.
    - `has_password` es `exists (select 1 from auth.identities i where i.user_id = u.id and i.provider = 'email')`.
    - `confirmed` es `u.email_confirmed_at is not null`.
  - `revoke_user_sessions(p_user uuid) returns void`: `delete from auth.sessions where user_id = p_user`. Los tokens de renovación se borran por cascada.
  - En ambas funciones: `revoke execute … from public, anon, authenticated` y `grant execute … to service_role`.
- [ ] **Paso 2: escribir las pruebas que fallan** en `email-verification.test.ts`. Agrega `purpose` y `token_hash` al tipo `Row` del falso `email_otps` y actualiza las llamadas existentes a la firma nueva. Pruebas nuevas:
  - `issueCode guarda el propósito`: `issueCode(admin, "u1", "recovery", NOW)` da `table.rows[0].purpose === "recovery"`.
  - `issueCode borra el permiso de un código anterior`: con `row({ token_hash: "abc" })`, después de `issueCode(...)` queda `table.rows[0].token_hash === null`.
  - `checkCode no acepta un código de otro propósito`: con `row({ purpose: "delete" })`, `checkCode(admin, "u1", "123456", "recovery", NOW)` da `"missing"`, y `attempts` sigue en `0`.
  - `issueAndSendCode usa el texto de recuperación`: con `"recovery"`, el `subject` que recibe `sendEmail` es `"Código para recuperar tu contraseña - Libtual"`.
  - `accountUsesGoogleEmail`: el `text` contiene `"usa Google para ingresar"` y `"libtual.com/ingresar"`.
- [ ] **Paso 3: correr las pruebas y ver que fallen.** `npx vitest run src/lib/email-verification.test.ts`: deben fallar las pruebas nuevas.
- [ ] **Paso 4: implementar.**
  - `issueCode` agrega `purpose` y `token_hash: null` al `upsert`.
  - `checkCode` lee `purpose` y, si no coincide, devuelve `"missing"` antes de mirar los intentos.
  - `EMAIL_TEXTS.recovery` lleva:
    - `subject`: "Código para recuperar tu contraseña - Libtual"
    - `title`: "Recupera tu contraseña"
    - `intro`: "Usa este código para elegir una contraseña nueva:"
    - `ignore`: "Si no pediste cambiar tu contraseña, ignora este correo: tu contraseña sigue igual."
  - `accountUsesGoogleEmail()` reutiliza el diseño HTML de `codeEmail`. Separa la plantilla en una función interna que reciba el título y el cuerpo. El correo no lleva bloque de código y dice:
    - Asunto: "Cómo ingresar a Libtual"
    - Título: "Tu cuenta usa Google"
    - Cuerpo: "Pediste recuperar tu contraseña, pero tu cuenta de Libtual usa Google para ingresar y no tiene contraseña. Entra en libtual.com/ingresar y elige *Continuar con Google*."
    - Aviso final: "Si no lo pediste tú, ignora este correo."
  - Actualizar los llamadores:
    - `"verify"`: `ingresar` (`continueVerification`), `registro`, y `verificar-correo` en `checkCode` y en el reenvío.
    - `"delete"`: `profile` en `sendDeleteCode` y en `deleteAccountWithCode`.
- [ ] **Paso 5: correr todo y ver que pase.** `npx vitest run` y `npx tsc --noEmit` sin errores.
- [ ] **Paso 6: commit.** `git add src/lib/email-verification.ts src/lib/email-verification.test.ts src/app src/lib/profile.ts src/lib/profile.test.ts` y luego `git commit -m "feat(email-verification): store what each code is for and add the recovery emails"`.

### Tarea 2: utilidades del servidor para la recuperación

**Archivos:**
- Crear: `src/lib/password-recovery.ts` (solo servidor, como `email-verification.ts`).
- Prueba: `src/lib/password-recovery.test.ts` (`// @vitest-environment node`).

**Interfaces:**
- Usa: `issueAndSendCode`, `resendWait`, `RESEND_SECONDS` y `accountUsesGoogleEmail` (Tarea 1), y `sendEmail`.
- Produce:
  - `type RecoveryAccount = { id: string; hasPassword: boolean; confirmed: boolean }`.
  - `findRecoveryAccount(admin, email: string): Promise<RecoveryAccount | null>`: llama a `admin.rpc("recovery_account", { p_email })`. Si hay error o no hay fila, devuelve `null`.
  - `sendRecovery(admin, email: string, now = new Date()): Promise<void>`: aplica los tres casos del diseño. Con contraseña, si `resendWait` da 0, llama a `issueAndSendCode(…, "recovery")`. Si solo usa Google, envía el aviso si `recovery_notices.sent_at` es anterior a `RESEND_SECONDS` y guarda `sent_at = now` con `upsert`. Si no hay cuenta, no hace nada. Nunca lanza errores.
  - `createRecoveryToken(admin, userId: string): Promise<string | null>`: genera `randomBytes(32)` en base64url, guarda su `sha256` en hexadecimal en `email_otps.token_hash` (`update … eq("user_id", userId)`) y devuelve el token, o `null` si hay error.
  - `recoveryUserFromToken(admin, token: string, now = new Date()): Promise<{ userId: string; email: string } | null>`: busca la fila por `token_hash = sha256(token)` con `purpose = 'recovery'` y `expires_at > now`. Después pide el correo con `admin.auth.admin.getUserById`.
  - `setRecoveryCookie(token: string, expiresAt: string)`, `getRecoveryToken(): Promise<string | null>` y `clearRecoveryCookie()`. La cookie se llama `libtual_recuperacion` y es httpOnly, con `sameSite: "lax"`, `secure` en producción, `path: "/"` y `expires` en `expiresAt`. `getRecoveryToken` solo acepta el formato base64url de 43 caracteres.
  - `revokeSessions(admin, userId: string): Promise<boolean>`: llama a `admin.rpc("revoke_user_sessions", { p_user })`.

- [ ] **Paso 1: escribir las pruebas que fallan**, con un `admin` falso que tenga `rpc`, `from("email_otps")` y `from("recovery_notices")`:
  - `con contraseña envía un código de recuperación`: espera `issueAndSendCode(admin, id, "ana@correo.com", "recovery")`.
  - `con contraseña respeta la espera`: con `resendWait` en 30, no llama a `issueAndSendCode`.
  - `solo Google envía el aviso sin tocar email_otps`: llama a `sendEmail` con el asunto del aviso, guarda en `recovery_notices` y no hace llamadas a `email_otps`.
  - `solo Google no repite el aviso antes de 60 s`: con `sent_at` 30 s antes de `now`, no llama a `sendEmail`.
  - `sin cuenta no hace nada`: no hay llamadas a `sendEmail` ni a `issueAndSendCode`.
  - `el token se guarda como hash y se recupera`: `createRecoveryToken` deja en `token_hash` un valor distinto del token, de 64 caracteres hexadecimales. Después, `recoveryUserFromToken(admin, token)` devuelve el `userId`.
  - `token vencido o de otro propósito`: `recoveryUserFromToken` da `null`.
- [ ] **Paso 2: correr y ver que fallen.** `npx vitest run src/lib/password-recovery.test.ts`.
- [ ] **Paso 3: implementar las firmas de arriba en `src/lib/password-recovery.ts`.** Usa `randomBytes` y `createHash` de `node:crypto` y `cookies` de `next/headers`.
- [ ] **Paso 4: correr y ver que pase.**
- [ ] **Paso 5: commit.** `git commit -m "feat(password-recovery): add the server helpers for codes, tokens and sessions"`.

### Tarea 3: acciones del modal (pedir y revisar el código)

**Archivos:**
- Crear: `src/app/ingresar/recovery-actions.ts` (`"use server"`).
- Prueba: `src/app/ingresar/recovery-actions.test.ts`.

**Interfaces:**
- Usa: todo lo de la Tarea 2, más `checkCode`, `codeExpiresAt` y `CODE_MINUTES` (Tarea 1) y `emailError` (`src/lib/registration.ts`).
- Produce:
  - `requestRecoveryCode(email: string): Promise<{ error?: string; expiresAt?: string }>`:
    - Normaliza el correo.
    - Si `emailError` devuelve un error, responde `{ error }`.
    - Si no, programa `after(() => sendRecovery(createAdminClient(), email))` y responde `{ expiresAt: now + CODE_MINUTES }` en ISO.
  - `verifyRecoveryCode(email: string, code: string): Promise<{ error?: string }>`:
    - Si el código no tiene 6 dígitos, responde `{ error: "Escribe los 6 dígitos del código." }`.
    - Ante cualquier otro fallo responde `{ error: RECOVERY_CODE_ERROR }`.
    - Si el código es correcto y la cuenta no está confirmada, borra el usuario con `deleteUser` y redirige con `redirect("/registro?aviso=sin-confirmar")`. Si el borrado falla, responde `{ error: "No pudimos revisar el código. Intenta de nuevo." }`.
    - Si el código es correcto y la cuenta está confirmada, crea el token, pone la cookie con `codeExpiresAt` y redirige con `redirect("/nueva-contrasena")`.
  - `RECOVERY_CODE_ERROR = "El código no es correcto o ya no sirve. Revísalo o pide uno nuevo."`: se exporta desde `src/lib/password-recovery.ts`, porque un archivo `"use server"` solo exporta funciones asíncronas.

- [ ] **Paso 1: escribir las pruebas que fallan.** Mockea `next/server` (`after` ejecuta la función en el acto), `next/navigation` (`redirect` lanza `NEXT_REDIRECT:<url>`, como en `verificar-correo/actions.test.ts`), `@/lib/password-recovery` y `@/lib/email-verification`.
  - `correo inválido`: `requestRecoveryCode("ana")` da `{ error: "El correo no es válido." }` o el texto que devuelva `emailError`, y no llama a `sendRecovery`.
  - `misma respuesta con o sin cuenta`: con cada uno de los tres casos, la respuesta solo tiene `expiresAt`, a 15 min ± 1 s.
  - `normaliza el correo`: `requestRecoveryCode(" Ana@Correo.com ")` llama a `sendRecovery` con `"ana@correo.com"`.
  - `un solo mensaje de error`: sin cuenta, solo Google, `wrong`, `expired`, `locked` y `missing` dan todos `{ error: RECOVERY_CODE_ERROR }`.
  - `cuenta sin confirmar con el código correcto`: llama a `deleteUser(id)` y lanza `NEXT_REDIRECT:/registro?aviso=sin-confirmar`.
  - `cuenta confirmada con el código correcto`: llama a `setRecoveryCookie(token, expiresAt)` y lanza `NEXT_REDIRECT:/nueva-contrasena`.
- [ ] **Paso 2: correr y ver que fallen.**
- [ ] **Paso 3: implementar.** Antes, confirma en `node_modules/next/dist/docs/` que `after` se importa de `next/server` y funciona en server actions.
- [ ] **Paso 4: correr y ver que pase.**
- [ ] **Paso 5: commit.** `git commit -m "feat(login): add the actions to request and check a password recovery code"`.

### Tarea 4: el modal "¿Olvidaste tu contraseña?"

**Archivos:**
- Crear: `src/components/organisms/PasswordRecovery.tsx` (`"use client"`).
- Modificar: `src/components/organisms/LoginForm.tsx`, para poner el enlace debajo del campo de contraseña.
- Prueba: `src/components/organisms/PasswordRecovery.test.tsx`.

**Interfaces:**
- Usa: `requestRecoveryCode` y `verifyRecoveryCode` (Tarea 3), `CodeInput`, `CodeTimer`, `useSecondsLeft`, `RESEND_SECONDS` (copiado como constante del cliente, `60`, porque el módulo es solo de servidor), `Button`, `Input` y `FormField`.
- Produce: `PasswordRecovery({ email }: { email: string })`. Es un botón con estilo de enlace, "¿Olvidaste tu contraseña?" (`min-h-11`), más el `<dialog>`.
- El modal toma de `DeleteAccount` el `<dialog>`, sus clases y el manejo del foco. Tiene dos pasos:
  - **`"email"`:** título "Recupera tu contraseña", texto "Escribe el correo de tu cuenta y te enviaremos un código.", un `Input` de tipo email con el valor que traiga `email`, y los botones "Cancelar" y "Enviar código".
  - **`"code"`:** título "Escribe el código", texto "Si hay una cuenta con **correo**, te enviamos un código de 6 dígitos.", `CodeInput`, `CodeTimer`, "Pide un código nuevo" y los botones "Cancelar" y "Continuar".
    - "Pide un código nuevo" queda deshabilitado los primeros 60 s, con el texto "Pide un código nuevo en 0:42". Esa espera se mide en el cliente, desde el momento del envío.
    - Cuando el código vence, el botón pasa a `secondary` y "Continuar" se deshabilita.

- [ ] **Paso 1: escribir las pruebas que fallan**, mockeando `@/app/ingresar/recovery-actions`:
  - `abre con el correo que se escribió en el login`: el input del modal trae el valor de `email`.
  - `envía el código y pasa al paso del código`: llama a `requestRecoveryCode` con el correo, y aparecen el `timer` y las seis casillas.
  - `correo inválido`: muestra el error que devuelve la acción y sigue en el paso del correo.
  - `no deja pedir otro código antes de 60 s`: el botón está deshabilitado y dice "Pide un código nuevo en". Con fake timers, a los 60 s queda habilitado.
  - `código incorrecto`: muestra el `error` que devuelve `verifyRecoveryCode`. Usa el texto literal en la prueba: importar `src/lib/password-recovery.ts` arrastraría `next/headers` al entorno jsdom.
  - `código vencido`: con `expiresAt` en el pasado, "Continuar" queda deshabilitado.
- [ ] **Paso 2: correr y ver que fallen.**
- [ ] **Paso 3: implementar** `PasswordRecovery` y montarlo en `LoginForm` con el correo que esté escrito en ese momento.
- [ ] **Paso 4: correr y ver que pase.** También `npx tsc --noEmit` y `npm run lint`.
- [ ] **Paso 5: revisión de responsive.** Corre `responsive-reviewer` sobre `/ingresar` con el modal abierto en sus dos pasos, entre 320 y 1920 px, hasta que responda APROBADO.
- [ ] **Paso 6: commit.** `git commit -m "feat(password-recovery): add the forgot password modal to the login"`.

### Tarea 5: la página `/nueva-contrasena`

**Archivos:**
- Crear:
  - `src/app/nueva-contrasena/page.tsx`
  - `src/app/nueva-contrasena/actions.ts`
  - `src/components/organisms/NewPasswordForm.tsx`
  - `src/components/organisms/NewPasswordFormSkeleton.tsx`
- Modificar:
  - `src/lib/registration.ts`: agregar `confirmPasswordError`.
  - `src/proxy.ts`: agregar `"/nueva-contrasena"` a `guestOnly`.
  - `src/app/robots.ts`: agregar `"/nueva-contrasena"` a `disallow` y actualizar su comentario.
- Pruebas: `src/app/nueva-contrasena/actions.test.ts`, `src/components/organisms/NewPasswordForm.test.tsx`, `src/lib/registration.test.ts` y la prueba del proxy, si existe. Si no existe, crear `src/proxy.test.ts`.

**Interfaces:**
- Usa: `getRecoveryToken`, `recoveryUserFromToken`, `clearRecoveryCookie` y `revokeSessions` (Tarea 2), `deleteCode`, `validateField` y `PasswordRules`.
- Produce:
  - `confirmPasswordError(password: string, confirm: string): string | undefined`. Si `confirm` está vacío, devuelve "Confirma tu contraseña.". Si no coincide con `password`, devuelve "Las contraseñas no coinciden.".
  - `type NewPasswordState = { error?: string; fieldErrors?: Partial<Record<"password" | "confirm", string>> }`.
  - `setNewPassword(_prev: NewPasswordState, formData: FormData): Promise<NewPasswordState>`, con los pasos 1 a 6 del diseño. Si no hay token o no sirve, hace `redirect("/ingresar")`. Si el inicio de sesión falla, hace `redirect("/ingresar?aviso=contrasena")`.
  - La página es `AuthTemplate` con el título "Elige una contraseña nueva". Dentro, un `Suspense` con `NewPasswordFormSkeleton`, y una sección asíncrona que valida el token o redirige a `/ingresar`. La página lleva `robots: { index: false, follow: false }`.
  - `NewPasswordForm()` usa `useActionState(setNewPassword)` y tiene:
    - "Contraseña nueva", con `PasswordRules` al enfocarla, igual que `RegisterForm`.
    - "Confirma la contraseña".
    - El botón "Cambiar contraseña", que mientras se envía dice "Guardando...".
    - Los dos inputs usan `autoComplete="new-password"`.

- [ ] **Paso 1: escribir las pruebas que fallan.**
  - `confirmPasswordError`: vacío, distintas e iguales.
  - `setNewPassword`:
    - Sin token redirige a `/ingresar`.
    - Con el token vencido (`recoveryUserFromToken` da `null`) redirige a `/ingresar`.
    - Con una contraseña débil devuelve `fieldErrors.password` y no llama a `updateUserById`.
    - Con contraseñas distintas devuelve `fieldErrors.confirm`.
    - En el caso que funciona, llama en este orden a `updateUserById(id, { password })`, `deleteCode`, `clearRecoveryCookie`, `revokeSessions(id)` y `signInWithPassword({ email, password })`, y redirige a `/inicio`.
    - Si `signInWithPassword` falla, redirige a `/ingresar?aviso=contrasena`.
    - Un segundo envío con el mismo token redirige a `/ingresar`, porque `recoveryUserFromToken` ya da `null`.
  - Proxy: con sesión, `/nueva-contrasena` redirige a `/inicio`.
  - `NewPasswordForm`: muestra los requisitos al enfocar el campo, el error de coincidencia al salir del campo de confirmación, y deshabilita el botón mientras haya errores.
- [ ] **Paso 2: correr y ver que fallen.**
- [ ] **Paso 3: implementar.** Sigue el patrón de `verificar-correo/page.tsx` y de `VerifyEmailForm`. El skeleton copia las medidas de `NewPasswordForm`.
- [ ] **Paso 4: correr y ver que pase.** También `npx tsc --noEmit`, `npm run lint` y `npm run build`.
- [ ] **Paso 5: revisión de responsive.** Corre `responsive-reviewer` sobre `/nueva-contrasena` y su skeleton hasta que responda APROBADO. Sin la cookie de recuperación, la página redirige a `/ingresar`: el revisor mide el formulario y el skeleton a partir del código o con una réplica, y lo anota en su reporte.
- [ ] **Paso 6: commits** (uno por componente):
  - `feat(registration): add the password confirmation check`
  - `feat(new-password): add the page to choose a new password`
  - `chore(robots): keep the new password page out of search engines`
  - Si el proxy queda en un commit aparte: `feat(proxy): keep the new password page for guests only`

### Tarea 6: avisos en `/ingresar` y `/registro`

**Archivos:**
- Modificar: `src/app/ingresar/page.tsx` y `src/app/registro/page.tsx`.
- Prueba: si no hay pruebas de página, una prueba del componente del aviso. Si no, se verifica en el navegador (ver el Paso 3).

**Interfaces:**
- Produce:
  - En `/ingresar`, con `?aviso=contrasena`: un aviso con `role="status"` que dice "Tu contraseña cambió. Ingresa con la nueva.". Se resuelve en el servidor dentro de un `Suspense`, igual que `GoogleSection`, para que el formulario no salte al hidratar. El fallback no debe mover el layout.
  - En `/registro`, con `?aviso=sin-confirmar`: un aviso que dice "Esa cuenta no estaba confirmada. Créala de nuevo.", con el mismo patrón.
  - Cualquier otro valor de `aviso` se ignora.

- [ ] **Paso 1: escribir las pruebas que fallan** del componente del aviso: con cada valor conocido muestra su texto, y con un valor desconocido no muestra nada.
- [ ] **Paso 2: implementar.**
- [ ] **Paso 3: verificar.** Corre las pruebas y abre `/ingresar?aviso=contrasena` y `/registro?aviso=sin-confirmar` en el navegador. Después, la revisión de responsive de las dos páginas, hasta que responda APROBADO.
- [ ] **Paso 4: commits.** `feat(login): show the notice after changing the password` y `feat(register): show the notice for a deleted unconfirmed account`.

### Tarea 7: textos legales y documentación

**Archivos:**
- Modificar:
  - `src/app/terminos/page.tsx`, sección 4: agregar el ítem "Si olvidas tu contraseña, puedes elegir una nueva con un código que te enviamos a tu correo."
  - `src/app/privacidad/page.tsx`, sección 2, "Códigos de confirmación": agregar el uso "para recuperar tu contraseña".
  - `CHANGELOG.md`, sección "Sin publicar":
    - **Agregado:** la recuperación de contraseña desde `/ingresar`.
    - **Cambiado:** los términos y la privacidad mencionan la recuperación.
  - `README.md`: si describe los flujos de autenticación o la migración, agregar la recuperación y la migración `20261208000000_password_recovery.sql`.
- No cambiar `TERMS_VERSION` ni `PRIVACY_VERSION`: la decisión de subir la versión es de la 1.3.0 y queda para el release.

- [ ] **Paso 1: editar los textos.**
- [ ] **Paso 2: verificar.** `npx vitest run` (las pruebas de las páginas legales, si las hay) y `npm run build`.
- [ ] **Paso 3: commits.** `docs(terms): mention password recovery`, `docs(privacy): list the password recovery code` y `docs(changelog): add password recovery`.

---

## Al terminar todas las tareas

- `npx vitest run`, `npx tsc --noEmit`, `npm run lint` y `npm run build` sin errores.
- Avisarle al dueño del proyecto que corra `supabase/migrations/20261208000000_password_recovery.sql` en el SQL Editor **antes** de probar. Sin esa migración, `checkCode` falla porque la columna `purpose` no existe, y eso rompe también la confirmación del correo y la eliminación de la cuenta.
- La prueba real la hace el dueño del proyecto con una cuenta de correo y contraseña: pedir el código, escribirlo, elegir la contraseña nueva y entrar a `/inicio`.
