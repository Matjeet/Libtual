"use client";

import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { Button } from "@/components/atoms/Button";
import { CODE_LENGTH, CodeInput, EMPTY_CODE } from "@/components/molecules/CodeInput";
import { CodeTimer, useSecondsLeft } from "@/components/molecules/CodeTimer";
import { NewPasswordForm } from "@/components/organisms/NewPasswordForm";
import { sendChangeCode, verifyChangeCode } from "@/lib/password-change";

// Igual que RESEND_SECONDS del servidor (src/lib/email-verification.ts, solo para el servidor).
const RESEND_SECONDS = 60;

type Step = "code" | "password";

// Botón "Cambiar contraseña" del perfil y su modal: código enviado al correo de la cuenta y, con el código correcto,
// la contraseña nueva. Al guardar, setNewPassword cierra todas las sesiones, vuelve a ingresar y lleva a /inicio.
export function ChangePassword({ email }: { email: string }) {
  const [step, setStep] = useState<Step>("code");
  const [digits, setDigits] = useState(EMPTY_CODE);
  // Vencimiento del código enviado (ISO), o null si todavía no hay uno.
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const secondsLeft = useSecondsLeft(expiresAt);
  const expired = expiresAt !== null && secondsLeft === 0;
  // Desde cuándo se puede pedir otro código (la espera la frena también el servidor).
  const [resendAt, setResendAt] = useState<string | null>(null);
  const resendLeft = useSecondsLeft(resendAt);
  const [error, setError] = useState<string>();
  const [notice, setNotice] = useState<string>();
  const [pending, startTransition] = useTransition();
  const [sending, startSending] = useTransition();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const passwordStepRef = useRef<HTMLDivElement>(null);

  const close = () => dialogRef.current?.close();

  // Al pasar al formulario, el botón enfocado (Continuar) desaparece: el foco va a la contraseña nueva.
  useEffect(() => {
    if (step === "password") passwordStepRef.current?.querySelector("input")?.focus();
  }, [step]);

  // El código se pide al pulsar (no en un efecto, que en desarrollo correría dos veces y chocaría con la espera).
  function sendCode(again: boolean) {
    startSending(async () => {
      const result = await sendChangeCode();
      if (result.expiresAt !== undefined) setExpiresAt(result.expiresAt);
      if (result.sent) setDigits(EMPTY_CODE);
      // Con un código enviado se esperan 60 s; si el servidor frenó el pedido, lo que él diga.
      const wait = result.sent ? RESEND_SECONDS : result.wait;
      if (wait) setResendAt(new Date(Date.now() + wait * 1000).toISOString());
      setError(result.error);
      setNotice(result.sent && again ? "Te enviamos un código nuevo." : undefined);
    });
  }

  function open() {
    setStep("code");
    setDigits(EMPTY_CODE);
    setExpiresAt(null);
    setResendAt(null);
    setError(undefined);
    setNotice(undefined);
    dialogRef.current?.showModal();
    sendCode(false);
  }

  function submitCode(event: FormEvent) {
    event.preventDefault();
    const code = digits.join("");
    if (code.length !== CODE_LENGTH || expired) return;
    startTransition(async () => {
      const result = await verifyChangeCode(code);
      if (result.ok) return setStep("password");
      setError(result.error);
      setNotice(undefined);
    });
  }

  const resendLabel = resendLeft > 0 ? `Pide un código nuevo en ${Math.floor(resendLeft / 60)}:${String(resendLeft % 60).padStart(2, "0")}` : "Pide un código nuevo";

  return (
    <>
      <Button variant="secondaryOutline" className="min-w-40" onClick={open}>
        Cambiar contraseña
      </Button>

      <dialog
        ref={dialogRef}
        aria-labelledby="change-password-title"
        onCancel={(event) => pending && event.preventDefault()}
        // Al cerrar se desmonta el formulario: lo escrito en él no queda en la página.
        onClose={() => setStep("code")}
        // Hasta 375 px el modal ocupa todo el ancho con menos padding: así caben las seis casillas del código (6 × 44 px).
        className="m-auto w-full max-w-md rounded-2xl bg-card p-4 min-[375px]:w-[calc(100%-2rem)] min-[375px]:p-6 text-foreground shadow-xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
      >
        <h2 id="change-password-title" className="text-xl font-semibold">
          Cambia tu contraseña
        </h2>

        {step === "code" && (
          <form onSubmit={submitCode} noValidate>
            {/* Solo se dice que se envió cuando hay un código; si el envío falló, el error lo explica abajo. */}
            {(sending || expiresAt !== null) && (
              <p className="mt-2 break-words text-foreground/80">
                {expiresAt === null ? "Te estamos enviando un código a " : "Te enviamos un código de 6 dígitos a "}
                <strong className="font-semibold text-foreground">{email}</strong>.
              </p>
            )}
            <fieldset className="mt-4 flex flex-col gap-1.5">
              <legend className="sr-only">Código para cambiar la contraseña</legend>
              <CodeInput
                digits={digits}
                onChange={(next) => {
                  setDigits(next);
                  setError(undefined);
                }}
                invalid={Boolean(error)}
                describedBy="change-code-timer change-code-error"
                autoFocus
              />
              {expiresAt !== null && <CodeTimer id="change-code-timer" secondsLeft={secondsLeft} />}
              <p id="change-code-error" className={`min-h-5 text-center text-sm ${error ? "text-danger" : "text-foreground/80"}`} aria-live="polite">
                {error ?? notice}
              </p>
            </fieldset>
            <div className="flex justify-center">
              {/* Con el código vencido es la única acción posible: se resalta. */}
              <Button variant={expired ? "secondary" : "ghost"} onClick={() => sendCode(true)} disabled={resendLeft > 0 || pending || sending}>
                {sending ? "Enviando..." : resendLabel}
              </Button>
            </div>
            <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              {/* También mientras se envía: si se cerrara y reabriera, la respuesta vieja pisaría a la nueva. */}
              <Button variant="ghost" onClick={close} disabled={pending || sending}>
                Cancelar
              </Button>
              <Button type="submit" disabled={digits.join("").length !== CODE_LENGTH || expiresAt === null || expired || pending || sending}>
                {pending ? "Revisando..." : "Continuar"}
              </Button>
            </div>
          </form>
        )}

        {step === "password" && (
          <div ref={passwordStepRef} className="mt-4">
            <NewPasswordForm onCancel={close} />
          </div>
        )}
      </dialog>
    </>
  );
}
