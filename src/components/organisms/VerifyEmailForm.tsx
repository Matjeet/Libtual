"use client";

import { startTransition, useActionState, useState, type FormEvent } from "react";
import { resendCode, verifyEmail, type ResendState, type VerifyState } from "@/app/verificar-correo/actions";
import { Button } from "@/components/atoms/Button";
import { CODE_LENGTH, CodeInput, EMPTY_CODE } from "@/components/molecules/CodeInput";
import { CodeTimer, useSecondsLeft } from "@/components/molecules/CodeTimer";

// expiresAt: vencimiento del código vigente (ISO), o null si no hay ninguno.
export function VerifyEmailForm({ email, expiresAt }: { email: string; expiresAt: string | null }) {
  const [state, verifyAction, verifying] = useActionState<VerifyState, FormData>(verifyEmail, {});
  const [resent, resendAction, resending] = useActionState<ResendState, FormData>(resendCode, {});
  const [digits, setDigits] = useState(EMPTY_CODE);
  // Respuesta del servidor que ya no aplica porque el usuario cambió el código después de recibirla.
  const [editedAfter, setEditedAfter] = useState<VerifyState | null>(null);

  // Un código nuevo reinicia el contador.
  const expiry = resent.expiresAt !== undefined ? resent.expiresAt : expiresAt;
  const secondsLeft = useSecondsLeft(expiry);
  const expired = secondsLeft === 0;

  const code = digits.join("");
  const error = verifying || editedAfter === state ? undefined : state.error;

  function changeDigits(next: string[]) {
    setDigits(next);
    setEditedAfter(state);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (code.length !== CODE_LENGTH || expired) return;
    const formData = new FormData(event.currentTarget);
    startTransition(() => verifyAction(formData));
  }

  return (
    <div className="flex w-full max-w-sm flex-col gap-4">
      <p className="text-center text-foreground/80">
        Escribe el código de 6 dígitos que enviamos a <strong className="break-all font-semibold text-foreground">{email}</strong>.
      </p>

      <form onSubmit={onSubmit} noValidate className="flex flex-col gap-2">
        <fieldset className="flex flex-col gap-1.5">
          <legend className="mb-1.5 text-sm font-medium">Código de verificación</legend>
          <input type="hidden" name="code" value={code} />
          <CodeInput digits={digits} onChange={changeDigits} invalid={Boolean(error)} describedBy="code-timer code-error" />
          <CodeTimer id="code-timer" secondsLeft={secondsLeft} />
          <p id="code-error" className="min-h-5 text-center text-sm text-danger" aria-live="polite">
            {error}
          </p>
        </fieldset>
        <Button type="submit" disabled={code.length !== CODE_LENGTH || expired || verifying}>
          {verifying ? "Confirmando..." : "Confirmar correo"}
        </Button>
      </form>

      <form action={resendAction} className="flex flex-col items-center text-center">
        <p className="text-sm text-foreground/80">¿No te llegó? Revisa la carpeta de spam o</p>
        {/* Con el código vencido es la única acción posible: se resalta. */}
        <Button type="submit" variant={expired ? "secondary" : "ghost"} disabled={resending}>
          {resending ? "Enviando..." : "Pide un código nuevo"}
        </Button>
        <p className={`min-h-5 text-sm ${resent.error ? "text-danger" : "text-foreground/80"}`} aria-live="polite">
          {!resending && (resent.error ?? resent.message)}
        </p>
      </form>
    </div>
  );
}
