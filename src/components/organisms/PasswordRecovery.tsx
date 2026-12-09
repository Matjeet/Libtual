"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { requestRecoveryCode, verifyRecoveryCode } from "@/app/ingresar/recovery-actions";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { CODE_LENGTH, CodeInput, EMPTY_CODE } from "@/components/molecules/CodeInput";
import { CodeTimer, useSecondsLeft } from "@/components/molecules/CodeTimer";
import { FormField } from "@/components/molecules/FormField";

// Igual que RESEND_SECONDS del servidor (src/lib/email-verification.ts, solo para el servidor).
const RESEND_SECONDS = 60;

// Enlace "¿Olvidaste tu contraseña?" y su modal. El modal va en un portal a <body>: el enlace está dentro del
// formulario del login y el modal tiene sus propios formularios, que no pueden ir anidados.
export function PasswordRecovery({ email }: { email: string }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="inline-flex min-h-11 items-center self-start text-sm font-medium text-foreground underline underline-offset-4"
      >
        ¿Olvidaste tu contraseña?
      </button>
      {open && createPortal(<RecoveryDialog initialEmail={email} onClosed={() => setOpen(false)} />, document.body)}
    </>
  );
}

type Step = "email" | "code";

// Se monta al abrir y se desmonta al cerrar: cada apertura empieza desde el paso del correo.
function RecoveryDialog({ initialEmail, onClosed }: { initialEmail: string; onClosed: () => void }) {
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState(initialEmail);
  const [digits, setDigits] = useState(EMPTY_CODE);
  // Vencimiento del código (ISO). El servidor siempre responde con uno, haya cuenta o no.
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const secondsLeft = useSecondsLeft(expiresAt);
  const expired = expiresAt !== null && secondsLeft === 0;
  // Desde cuándo se puede pedir otro código. La espera se mide aquí: el servidor no la anuncia.
  const [resendAt, setResendAt] = useState<string | null>(null);
  const resendLeft = useSecondsLeft(resendAt);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [sending, startSending] = useTransition();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const emailRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    dialogRef.current?.showModal();
    emailRef.current?.focus();
  }, []);

  const close = () => dialogRef.current?.close();

  function sendCode(again: boolean) {
    startSending(async () => {
      const result = await requestRecoveryCode(email);
      if (result.error) return setError(result.error);
      setStep("code");
      setDigits(EMPTY_CODE);
      setExpiresAt(result.expiresAt ?? null);
      setResendAt(new Date(Date.now() + RESEND_SECONDS * 1000).toISOString());
      setError(undefined);
      setNotice(again ? "Si hay una cuenta con ese correo, te enviamos un código nuevo." : undefined);
    });
  }

  // stopPropagation: los eventos de React cruzan el portal, y sin esto el envío llegaría también al formulario del login.
  function submitEmail(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    if (email.trim()) sendCode(false);
  }

  function submitCode(event: FormEvent) {
    event.preventDefault();
    event.stopPropagation();
    const code = digits.join("");
    if (code.length !== CODE_LENGTH || expired) return;
    // Con el código correcto la acción redirige (a /nueva-contrasena o a /registro); solo vuelve si hubo un error.
    startTransition(async () => {
      const result = await verifyRecoveryCode(email, code);
      setError(result.error);
      setNotice(undefined);
    });
  }

  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="recovery-dialog-title"
      onCancel={(event) => pending && event.preventDefault()}
      onClose={onClosed}
      // Hasta 375 px el modal ocupa todo el ancho con menos padding: así caben las seis casillas del código (6 × 44 px).
      // 2xl:[zoom:1.3]: el mismo zoom de <main> (MainTemplate). Por el portal el modal no está dentro de <main> y, sin
      // esto, desde 2xl se vería un 30 % más chico que la página y que los demás modales.
      className="m-auto w-full max-w-md rounded-2xl bg-card p-4 min-[375px]:w-[calc(100%-2rem)] min-[375px]:p-6 2xl:[zoom:1.3] text-foreground shadow-xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
    >
      {step === "email" && (
        <form onSubmit={submitEmail} noValidate>
          <h2 id="recovery-dialog-title" className="text-xl font-semibold">
            Recupera tu contraseña
          </h2>
          <p className="mt-2 text-foreground/80">Escribe el correo de tu cuenta y te enviaremos un código.</p>
          <div className="mt-4">
            <FormField id="recovery-email" label="Correo electrónico" error={error}>
              <Input
                ref={emailRef}
                id="recovery-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(event) => {
                  setEmail(event.target.value);
                  setError(undefined);
                }}
                aria-invalid={Boolean(error)}
                aria-describedby="recovery-email-error"
              />
            </FormField>
          </div>
          <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={close} disabled={sending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={!email.trim() || sending}>
              {sending ? "Enviando..." : "Enviar código"}
            </Button>
          </div>
        </form>
      )}

      {step === "code" && (
        <form onSubmit={submitCode} noValidate>
          <h2 id="recovery-dialog-title" className="text-xl font-semibold">
            Escribe el código
          </h2>
          <p className="mt-2 break-words text-foreground/80">
            Si hay una cuenta con <strong className="font-semibold text-foreground">{email.trim()}</strong>, te enviamos un código de 6
            dígitos.
          </p>
          <fieldset className="mt-4 flex flex-col gap-1.5">
            <legend className="sr-only">Código para recuperar la contraseña</legend>
            <CodeInput
              digits={digits}
              onChange={(next) => {
                setDigits(next);
                setError(undefined);
              }}
              invalid={Boolean(error)}
              describedBy="recovery-code-timer recovery-code-error"
              autoFocus
            />
            {expiresAt !== null && <CodeTimer id="recovery-code-timer" secondsLeft={secondsLeft} />}
            <p id="recovery-code-error" className={`min-h-5 text-center text-sm ${error ? "text-danger" : "text-foreground/80"}`} aria-live="polite">
              {error ?? notice}
            </p>
          </fieldset>
          <div className="flex justify-center">
            {/* Con el código vencido es la única acción posible: se resalta. */}
            <Button variant={expired ? "secondary" : "ghost"} onClick={() => sendCode(true)} disabled={resendLeft > 0 || pending || sending}>
              {sending ? "Enviando..." : resendLeft > 0 ? `Pide un código nuevo en ${Math.floor(resendLeft / 60)}:${String(resendLeft % 60).padStart(2, "0")}` : "Pide un código nuevo"}
            </Button>
          </div>
          <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
            <Button variant="ghost" onClick={close} disabled={pending}>
              Cancelar
            </Button>
            <Button type="submit" disabled={digits.join("").length !== CODE_LENGTH || expired || pending || sending}>
              {pending ? "Revisando..." : "Continuar"}
            </Button>
          </div>
        </form>
      )}
    </dialog>
  );
}
