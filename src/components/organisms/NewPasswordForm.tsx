"use client";

import { startTransition, useActionState, useEffect, useRef, useState, type FormEvent } from "react";
import { setNewPassword, type NewPasswordState } from "@/app/nueva-contrasena/actions";
import { Button } from "@/components/atoms/Button";
import { Input } from "@/components/atoms/Input";
import { FormField } from "@/components/molecules/FormField";
import { PasswordRules } from "@/components/molecules/PasswordRules";
import { confirmPasswordError, validateField } from "@/lib/registration";

type Field = "password" | "confirm";
type Values = Record<Field, string>;

const FIELDS = ["password", "confirm"] as const;

function clientErrors({ password, confirm }: Values): Partial<Values> {
  return { password: validateField("password", { password }), confirm: confirmPasswordError(password, confirm) };
}

// Contraseña nueva y su confirmación, al recuperar o cambiar la contraseña. Con éxito la server action lleva a /inicio.
// onCancel: dentro de un modal (cambiar la contraseña desde el perfil) agrega "Cancelar" y ocupa el ancho del modal.
export function NewPasswordForm({ onCancel }: { onCancel?: () => void } = {}) {
  const [state, formAction, pending] = useActionState<NewPasswordState, FormData>(setNewPassword, {});
  const [values, setValues] = useState<Values>({ password: "", confirm: "" });
  // Un campo muestra su error al salir de él, no mientras se escribe.
  const [touched, setTouched] = useState<Partial<Record<Field, boolean>>>({});
  const [passwordFocused, setPasswordFocused] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);

  // Los inputs no son controlados: si el usuario escribió antes de hidratar, el texto sigue en el DOM y se recupera aquí.
  useEffect(() => {
    const data = new FormData(formRef.current!);
    setValues(Object.fromEntries(FIELDS.map((field) => [field, String(data.get(field) ?? "")])) as Values);
  }, []);

  const errors = clientErrors(values);
  const isValid = !errors.password && !errors.confirm;
  // Después de salir del campo se muestra el error de aquí; antes, el del servidor (si respondió con uno).
  const errorFor = (field: Field) => (touched[field] ? errors[field] : pending ? undefined : state.fieldErrors?.[field]);

  const change = (field: Field) => (value: string) => setValues((current) => ({ ...current, [field]: value }));
  const touch = (field: Field) => () => setTouched((current) => ({ ...current, [field]: true }));

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!isValid) return setTouched({ password: true, confirm: true });
    const formData = new FormData(event.currentTarget);
    startTransition(() => formAction(formData));
  }

  const passwordError = passwordFocused ? undefined : errorFor("password");
  const confirmError = errorFor("confirm");

  return (
    <form ref={formRef} onSubmit={onSubmit} noValidate className={`flex w-full flex-col gap-2 ${onCancel ? "" : "max-w-sm"}`}>
      <FormField id="password" label="Contraseña nueva" error={passwordError}>
        <Input id="password" name="password" type="password" autoComplete="new-password" required maxLength={20}
          onChange={(event) => change("password")(event.target.value)}
          onFocus={() => setPasswordFocused(true)}
          onBlur={() => { setPasswordFocused(false); touch("password")(); }}
          aria-invalid={Boolean(passwordError)} aria-describedby={passwordFocused ? "password-rules password-error" : "password-error"} />
        {passwordFocused && <PasswordRules id="password-rules" password={values.password} />}
      </FormField>

      <FormField id="confirm" label="Confirma la contraseña" error={confirmError}>
        <Input id="confirm" name="confirm" type="password" autoComplete="new-password" required maxLength={20}
          onChange={(event) => change("confirm")(event.target.value)} onBlur={touch("confirm")}
          aria-invalid={Boolean(confirmError)} aria-describedby="confirm-error" />
      </FormField>

      {!pending && state.error && <p className="text-sm text-danger" role="alert">{state.error}</p>}

      {onCancel ? (
        // Como los demás modales: apilados en celular (la acción principal arriba) y en fila a la derecha desde sm.
        <div className="mt-2 flex flex-col-reverse gap-3 sm:flex-row sm:justify-end">
          <Button variant="ghost" onClick={onCancel} disabled={pending}>
            Cancelar
          </Button>
          <Button type="submit" disabled={!isValid || pending}>
            {pending ? "Guardando..." : "Cambiar contraseña"}
          </Button>
        </div>
      ) : (
        <Button type="submit" disabled={!isValid || pending} className="mt-2">
          {pending ? "Guardando..." : "Cambiar contraseña"}
        </Button>
      )}
    </form>
  );
}
