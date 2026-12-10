# Cambiar la contraseña desde el perfil — plan de implementación

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Botón "Cambiar contraseña" en el perfil que confirma con un código y cambia la contraseña en un modal.

**Architecture:** Reutiliza la recuperación: código de propósito `recovery`, cookie de permiso creada al validar el
código y la acción `setNewPassword` para guardar. Dos server actions nuevas con sesión (`sendChangeCode`,
`verifyChangeCode`) y un organismo `ChangePassword` con el modal de dos pasos.

**Tech Stack:** Next.js 16 (server actions), React 19, Supabase, Vitest + Testing Library.

**Spec:** `docs/superpowers/specs/2026-12-08-change-password-design.md`

## Global Constraints

- Sin migración: el propósito en `email_otps` es `recovery`.
- Mobile-first de 320 a 1920 px, áreas táctiles de 44 px, inputs de 16 px; revisión de responsive hasta APROBADO.
- El modal usa las mismas clases que el de `DeleteAccount` (ancho, padding, título, botones).
- Mensajes en español, cortos, en tú.
- Conventional commits por componente, sin coautor.

## Review Focus

- Sesión vencida al pedir o al revisar el código: mensaje "Tu sesión terminó. Vuelve a ingresar.", nada se envía.
- Cuenta sin contraseña que llama la acción a mano: no se envía código.
- Límite de pedidos: dentro de los 60 s dice cuántos segundos faltan; con el tope del día, que intente mañana.
- Código vencido o con 5 intentos: el modal lo dice y deja pedir otro.
- Cerrar el modal y volver a abrirlo: empieza limpio en el paso del código.

---

### Task 1: Texto del correo para cambiar la contraseña

**Files:** Modify `src/lib/email-verification.ts`; Test `src/lib/email-verification.test.ts`

**Interfaces:**
- Produces: `type EmailText = CodePurpose | "change"`; `codeEmail(code: string, text: EmailText = "verify")`;
  `issueAndSendCode(admin, userId, email, purpose: CodePurpose, text: EmailText = purpose): Promise<boolean>`.

- [ ] Test `codeEmail("123456", "change")`: subject `"Código para cambiar tu contraseña - Libtual"`, el texto
  contiene `123456` y `"Usa este código para cambiar tu contraseña:"`. Test `issueAndSendCode(..., "recovery", "change")`
  guarda propósito `recovery` y envía el asunto de "change".
- [ ] Verlo fallar: `npx vitest run src/lib/email-verification.test.ts`.
- [ ] `EMAIL_TEXTS.change`: title `"Cambia tu contraseña"`, ignore
  `"Si no pediste cambiar tu contraseña, ignora este correo y considera cambiarla: alguien pudo entrar a tu cuenta."`.
- [ ] Verlo pasar y commit `feat(email-verification): add the change-password email text`.

### Task 2: Server actions para pedir y revisar el código

**Files:** Create `src/lib/password-change.ts` (`"use server"`); Test `src/lib/password-change.test.ts`

**Interfaces:**
- Consumes: `issueAndSendCode` (Task 1); `checkCode`, `codeExpiresAt`, `resendWait`, `RESEND_SECONDS`;
  `findRecoveryAccount`, `createRecoveryToken`, `setRecoveryCookie`, `RECOVERY_DAILY_LIMIT`.
- Produces: `sendChangeCode(): Promise<{ sent?: true; error?: string; expiresAt?: string }>`;
  `verifyChangeCode(code: string): Promise<{ ok?: true; error?: string }>`.

Tests (mockeando sesión, admin y librerías como `recovery-actions.test.ts`):
- [ ] `sendChangeCode` sin sesión → `{ error: "Tu sesión terminó. Vuelve a ingresar." }`, no llama al RPC.
- [ ] Cuenta sin contraseña → `{ error: "Tu cuenta no tiene contraseña." }`, no envía.
- [ ] RPC `claim_recovery_request` con `{ p_user, p_wait_seconds: 60, p_daily_limit: 10 }`; si devuelve `true` →
  `issueAndSendCode(admin, id, email, "recovery", "change")` y `{ sent: true, expiresAt }`.
- [ ] Si devuelve `false` y `resendWait` = 42 → `{ error: "Espera 42 segundos para pedir otro código.", expiresAt }`;
  si `resendWait` = 0 → `{ error: "Ya pediste muchos códigos hoy. Intenta de nuevo mañana." }`.
- [ ] Error del RPC o del envío → `{ error: "No pudimos enviar el código. Intenta de nuevo en un momento." }`.
- [ ] `verifyChangeCode("12a")` → `{ error: "Escribe los 6 dígitos del código." }`; sin sesión → error de sesión.
- [ ] `checkCode` (propósito `recovery`) wrong / expired / locked / missing / error → los mismos textos que
  `CODE_ERRORS` de `profile.ts`, salvo `error`: `"No pudimos revisar el código. Intenta de nuevo."`.
- [ ] `ok` → `createRecoveryToken`, `setRecoveryCookie(token, expiresAt)` y `{ ok: true }`; si falla el token o el
  vencimiento → el error general.
- [ ] Implementar, verlo pasar, commit `feat(change-password): add the actions to send and check the code`.

### Task 3: Formulario de contraseña nueva dentro de un modal

**Files:** Modify `src/components/organisms/NewPasswordForm.tsx`, `src/app/nueva-contrasena/actions.ts`;
Test `src/components/organisms/NewPasswordForm.test.tsx`

**Interfaces:** Produces `NewPasswordForm({ onCancel?: () => void })`.

- [ ] Test: con `onCancel` aparece "Cancelar" y lo llama; sin él no aparece. Verlo fallar.
- [ ] Con `onCancel`, los botones van en fila a la derecha desde `sm` y apilados en celular (como `DeleteAccount`),
  y el form ocupa el ancho del modal. Sin `onCancel`, la página queda igual.
- [ ] El log de `setNewPassword` dice "al cambiar su contraseña" (sirve para los dos flujos).
- [ ] Verlo pasar, commit `feat(new-password): let the form be cancelled inside a modal`.

### Task 4: Modal ChangePassword en el perfil

**Files:** Create `src/components/organisms/ChangePassword.tsx`; Test `src/components/organisms/ChangePassword.test.tsx`;
Modify `src/components/organisms/ProfileMenu.tsx` (+ su test)

**Interfaces:** Consumes `sendChangeCode`, `verifyChangeCode` (Task 2), `NewPasswordForm` (Task 3). Produces
`ChangePassword({ email }: { email: string })`.

- [ ] Tests: al pulsar "Cambiar contraseña" llama `sendChangeCode` y abre el modal en el código con el correo;
  muestra el error de la acción; con un código correcto pasa al formulario; un error de `verifyChangeCode` se
  muestra; "Pide un código nuevo" espera 60 s; al reabrir empieza en el código; ProfileMenu muestra el botón solo con
  `hasPassword`. Verlos fallar.
- [ ] Implementar con el paso del código de `DeleteAccount`/`PasswordRecovery` (`CodeInput`, `CodeTimer`,
  `useSecondsLeft`), título "Cambia tu contraseña", y el paso 2 con `<NewPasswordForm onCancel={close} />`.
- [ ] En `ProfileMenu`: `{profile.hasPassword && <ChangePassword email={profile.email} />}` antes de `DeleteAccount`.
- [ ] Verlos pasar, commits `feat(change-password): add the change-password modal` y
  `feat(profile-menu): show the change-password button`.
- [ ] Revisión de responsive hasta APROBADO.

### Task 5: Documentos

**Files:** `src/app/privacidad/page.tsx`, `src/app/terminos/page.tsx`, `CHANGELOG.md`, `README.md`

- [ ] Donde se mencionan los códigos para recuperar la contraseña, agregar "o cambiarla". CHANGELOG "Sin publicar",
  Agregado: cambiar la contraseña desde el perfil. README: la línea de funciones.
- [ ] `npx vitest run`, `npx tsc --noEmit`, `npm run lint`, `npm run build`; commit `docs: mention changing the password`.
