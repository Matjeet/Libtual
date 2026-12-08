"use client";

import { TriangleAlert } from "lucide-react";
import { useEffect, useRef, useState, useTransition, type FormEvent } from "react";
import { BrokenShelfIllustration } from "@/components/atoms/BrokenShelfIllustration";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { CODE_LENGTH, CodeInput, EMPTY_CODE } from "@/components/molecules/CodeInput";
import { CodeTimer, useSecondsLeft } from "@/components/molecules/CodeTimer";
import { FormField } from "@/components/molecules/FormField";
import { signOut } from "@/lib/auth";
import { deleteAccount, deleteAccountWithCode, sendDeleteCode } from "@/lib/profile";

type Step = "warning" | "password" | "code" | "farewell";

// Botón "Eliminar cuenta" y su modal en tres pasos: advertencia, confirmación y despedida. Se confirma con la
// contraseña o, si la cuenta no tiene (ingresó con Google), con un código que le llega al correo.
export function DeleteAccount({ withPassword = true }: { withPassword?: boolean }) {
  const [step, setStep] = useState<Step>("warning");
  const [password, setPassword] = useState("");
  const [digits, setDigits] = useState(EMPTY_CODE);
  // Vencimiento del código enviado (ISO), o null si todavía no hay uno.
  const [expiresAt, setExpiresAt] = useState<string | null>(null);
  const secondsLeft = useSecondsLeft(expiresAt);
  const expired = expiresAt !== null && secondsLeft === 0;
  const [error, setError] = useState<string>();
  // Aviso de que se envió un código nuevo.
  const [notice, setNotice] = useState<string>();
  const [pending, startTransition] = useTransition();
  // Aparte de pending, para no mostrar "Eliminando..." mientras se envía un código.
  const [sending, startSending] = useTransition();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const cancelRef = useRef<HTMLButtonElement>(null);
  const passwordRef = useRef<HTMLInputElement>(null);
  const homeRef = useRef<HTMLButtonElement>(null);

  // Cada paso enfoca su control principal; en la advertencia es Cancelar, la opción segura.
  useEffect(() => {
    if (step === "password") passwordRef.current?.focus();
    if (step === "farewell") homeRef.current?.focus();
  }, [step]);

  function open() {
    setStep("warning");
    setPassword("");
    setDigits(EMPTY_CODE);
    setExpiresAt(null);
    setError(undefined);
    setNotice(undefined);
    dialogRef.current?.showModal();
    cancelRef.current?.focus();
  }

  // Cierra la sesión de la cuenta ya eliminada y lleva a la página inicial (lo hace la server action).
  function goHome() {
    startTransition(() => signOut());
  }

  // Envía el código (el primero al pasar de la advertencia, o uno nuevo a pedido).
  function sendCode(again: boolean) {
    startSending(async () => {
      const result = await sendDeleteCode();
      setStep("code");
      setDigits(EMPTY_CODE);
      // Un código nuevo reinicia el contador.
      if (result.expiresAt !== undefined) setExpiresAt(result.expiresAt);
      setError(result.error);
      setNotice(result.sent && again ? "Te enviamos un código nuevo." : undefined);
    });
  }

  function submitCode(event: FormEvent) {
    event.preventDefault();
    const code = digits.join("");
    if (code.length !== CODE_LENGTH || expired) return;
    startTransition(async () => {
      const result = await deleteAccountWithCode(code);
      if (result.deleted) return setStep("farewell");
      setError(result.error);
      setNotice(undefined);
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    if (!password) return;
    startTransition(async () => {
      const result = await deleteAccount(password);
      if (result.deleted) return setStep("farewell");
      setError(result.error);
    });
  }

  return (
    <>
      <Button variant="danger" className="min-w-40" onClick={open}>
        Eliminar cuenta
      </Button>

      <dialog
        ref={dialogRef}
        aria-labelledby="delete-dialog-title"
        onCancel={(event) => pending && event.preventDefault()}
        onClose={() => step === "farewell" && goHome()}
        // Hasta 375 px el modal ocupa todo el ancho con menos padding: así caben las seis casillas del código (6 × 44 px).
        className="m-auto w-full max-w-md rounded-2xl bg-card p-4 min-[375px]:w-[calc(100%-2rem)] min-[375px]:p-6 text-foreground shadow-xl backdrop:bg-black/40 backdrop:backdrop-blur-sm"
      >
        {step === "warning" && (
          <>
            <h2 id="delete-dialog-title" className="text-xl font-semibold">
              ¿Eliminar tu cuenta?
            </h2>
            <p className="mt-3 flex gap-2 font-medium">
              <TriangleAlert aria-hidden="true" className="mt-0.5 size-5 shrink-0 text-danger" />
              Esta acción es irreversible. Una vez eliminada tu cuenta, todos sus datos se perderán definitivamente.
            </p>
            <div className="mt-6 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => (withPassword ? setStep("password") : sendCode(false))} disabled={sending}>
                {sending ? "Enviando código..." : "Continuar"}
              </Button>
              <Button ref={cancelRef} onClick={() => dialogRef.current?.close()}>
                Cancelar
              </Button>
            </div>
          </>
        )}

        {step === "password" && (
          <form onSubmit={submit} noValidate>
            <h2 id="delete-dialog-title" className="text-xl font-semibold">
              Confirma con tu contraseña
            </h2>
            <p className="mt-2 text-foreground/80">Para eliminar tu cuenta, escribe tu contraseña.</p>
            <div className="mt-4">
              <FormField id="delete-password" label="Contraseña" error={error}>
                <Input
                  ref={passwordRef}
                  id="delete-password"
                  type="password"
                  autoComplete="current-password"
                  value={password}
                  onChange={(event) => {
                    setPassword(event.target.value);
                    setError(undefined);
                  }}
                  aria-invalid={Boolean(error)}
                  aria-describedby="delete-password-error"
                />
              </FormField>
            </div>
            <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => dialogRef.current?.close()} disabled={pending}>
                Cancelar
              </Button>
              <Button type="submit" variant="destructive" disabled={!password || pending}>
                {pending ? "Eliminando..." : "Eliminar cuenta"}
              </Button>
            </div>
          </form>
        )}

        {step === "code" && (
          <form onSubmit={submitCode} noValidate>
            <h2 id="delete-dialog-title" className="text-xl font-semibold">
              Confirma con un código
            </h2>
            <p className="mt-2 text-foreground/80">Te enviamos un código de 6 dígitos a tu correo. Escríbelo para eliminar tu cuenta.</p>
            <fieldset className="mt-4 flex flex-col gap-1.5">
              <legend className="sr-only">Código para eliminar la cuenta</legend>
              <CodeInput
                digits={digits}
                onChange={(next) => {
                  setDigits(next);
                  setError(undefined);
                }}
                invalid={Boolean(error)}
                describedBy="delete-code-timer delete-code-error"
                autoFocus
              />
              {expiresAt !== null && <CodeTimer id="delete-code-timer" secondsLeft={secondsLeft} />}
              <p id="delete-code-error" className={`min-h-5 text-center text-sm ${error ? "text-danger" : "text-foreground/80"}`} aria-live="polite">
                {error ?? notice}
              </p>
            </fieldset>
            <div className="flex justify-center">
              {/* Con el código vencido es la única acción posible: se resalta. */}
              <Button variant={expired ? "secondary" : "ghost"} onClick={() => sendCode(true)} disabled={pending || sending}>
                {sending ? "Enviando..." : "Pide un código nuevo"}
              </Button>
            </div>
            <div className="mt-4 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
              <Button variant="ghost" onClick={() => dialogRef.current?.close()} disabled={pending}>
                Cancelar
              </Button>
              <Button type="submit" variant="destructive" disabled={digits.join("").length !== CODE_LENGTH || expired || pending || sending}>
                {pending ? "Eliminando..." : "Eliminar cuenta"}
              </Button>
            </div>
          </form>
        )}

        {step === "farewell" && (
          <div className="flex flex-col items-center text-center">
            <BrokenShelfIllustration className="h-36 w-[155px]" />
            <h2 id="delete-dialog-title" className="mt-4 text-xl font-semibold">
              Lamentamos que te vayas
            </h2>
            <p className="mt-2 text-foreground/80">Tu cuenta fue eliminada. Esperamos que pronto vuelvas a Libtual.</p>
            <Button ref={homeRef} className="mt-6" onClick={goHome} disabled={pending}>
              Ir al inicio
            </Button>
          </div>
        )}
      </dialog>
    </>
  );
}
