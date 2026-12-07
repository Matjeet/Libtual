import type { ReactNode } from "react";

type AcceptCheckboxProps = {
  id: string;
  error?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  onBlur: () => void;
  children: ReactNode;
};

// Casilla de aceptación con texto y enlace. Toda el área del texto es el control (mínimo 44 px de alto).
export function AcceptCheckbox({ id, error, checked, onChange, onBlur, children }: AcceptCheckboxProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="flex min-h-11 items-start gap-3 py-2 text-sm leading-6">
        <input
          id={id}
          name={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-error`}
          className="mt-1 size-5 shrink-0"
        />
        <span>{children}</span>
      </label>
      <p id={`${id}-error`} className="min-h-5 text-sm text-danger" aria-live="polite">
        {error}
      </p>
    </div>
  );
}
