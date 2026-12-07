"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent, type KeyboardEvent } from "react";
import { resendCode, verifyEmail, type ResendState, type VerifyState } from "@/app/verificar-correo/actions";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";

const LENGTH = 6;
const EMPTY = Array<string>(LENGTH).fill("");
// Desde aquí (en segundos) el contador se pone en rojo.
const WARNING_SECONDS = 120;

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// expiresAt: vencimiento del código vigente (ISO), o null si no hay ninguno.
export function VerifyEmailForm({ email, expiresAt }: { email: string; expiresAt: string | null }) {
  const [state, verifyAction, verifying] = useActionState<VerifyState, FormData>(verifyEmail, {});
  const [resent, resendAction, resending] = useActionState<ResendState, FormData>(resendCode, {});
  const [digits, setDigits] = useState(EMPTY);
  // Respuesta del servidor que ya no aplica porque el usuario cambió el código después de recibirla.
  const [editedAfter, setEditedAfter] = useState<VerifyState | null>(null);
  const [now, setNow] = useState(() => Date.now());
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  // Un código nuevo reinicia el contador.
  const expiry = resent.expiresAt !== undefined ? resent.expiresAt : expiresAt;
  const secondsLeft = expiry ? Math.max(0, Math.ceil((new Date(expiry).getTime() - now) / 1000)) : 0;
  const expired = secondsLeft === 0;

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  // Si el usuario escribió antes de hidratar, los dígitos siguen en el DOM y se recuperan aquí.
  useEffect(() => setDigits(inputs.current.map((input) => input?.value.replace(/\D/g, "").slice(-1) ?? "")), []);

  const code = digits.join("");
  const error = verifying || editedAfter === state ? undefined : state.error;

  // Escribe desde la casilla index; si llegan varios dígitos (pegar o autocompletar), siguen en las casillas de al lado.
  function fill(index: number, value: string) {
    const typed = value.replace(/\D/g, "");
    const next = [...digits];
    if (!typed) next[index] = "";
    let last = index;
    for (const [offset, digit] of [...typed].slice(0, LENGTH - index).entries()) {
      last = index + offset;
      next[last] = digit;
    }
    setDigits(next);
    setEditedAfter(state);
    if (typed) inputs.current[Math.min(last + 1, LENGTH - 1)]?.focus();
  }

  function onKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      fill(index - 1, "");
      inputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < LENGTH - 1) {
      event.preventDefault();
      inputs.current[index + 1]?.focus();
    }
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (code.length !== LENGTH || expired) return;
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
          {/* 44 px de ancho por casilla: las seis caben en 320 px. El ancho va en un contenedor porque Input usa w-full. */}
          <div className="flex justify-center gap-1 sm:gap-2">
            {digits.map((digit, index) => (
              <div key={index} className="w-11 sm:w-12">
              <Input ref={(element) => { inputs.current[index] = element; }}
                value={digit} inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"}
                aria-label={`Dígito ${index + 1} de ${LENGTH}`}
                // Si el cursor quedó junto al dígito (sin seleccionarlo), llegan dos: el nuevo reemplaza al anterior.
                onChange={(event) => fill(index, digit && event.target.value.length === 2 ? event.target.value.replace(digit, "") : event.target.value)}
                onKeyDown={(event) => onKeyDown(index, event)}
                // Al entrar a una casilla se selecciona su dígito: escribir lo reemplaza.
                onFocus={(event) => event.target.select()}
                aria-invalid={Boolean(error)} aria-describedby="code-timer code-error"
                className="h-14 px-0 text-center text-2xl font-semibold" />
              </div>
            ))}
          </div>
          <p id="code-timer" className={`text-center text-sm ${secondsLeft <= WARNING_SECONDS ? "text-danger" : "text-foreground/80"}`}>
            {expired ? (
              <span role="alert">El código venció. Pide uno nuevo.</span>
            ) : (
              <>
                El código vence en <span role="timer" suppressHydrationWarning className="font-semibold tabular-nums">{formatTime(secondsLeft)}</span>
              </>
            )}
          </p>
          <p id="code-error" className="min-h-5 text-center text-sm text-danger" aria-live="polite">
            {error}
          </p>
        </fieldset>
        <Button type="submit" disabled={code.length !== LENGTH || expired || verifying}>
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
