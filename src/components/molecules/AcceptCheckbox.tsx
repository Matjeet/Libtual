import type { ReactNode } from "react";

type AcceptCheckboxProps = {
  id: string;
  error?: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  onBlur: () => void;
  children: ReactNode;
  // En los modales el texto va a 16 px, como el resto de su contenido; en el registro, a 14 px como las etiquetas.
  large?: boolean;
};

// Casilla de aceptación con texto y enlace. Toda el área del texto es el control: cada renglón mide 44 px, así el enlace
// alcanza el área táctil sin crecer hacia el renglón de arriba cuando el texto ocupa dos líneas.
export function AcceptCheckbox({ id, error, checked, onChange, onBlur, children, large = false }: AcceptCheckboxProps) {
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className={`flex min-h-11 items-start gap-3 ${large ? "text-base" : "text-sm"}`}>
        <input
          id={id}
          name={id}
          type="checkbox"
          checked={checked}
          onChange={(event) => onChange(event.target.checked)}
          onBlur={onBlur}
          aria-invalid={Boolean(error)}
          aria-describedby={`${id}-error`}
          className="mt-3 size-5 shrink-0"
        />
        <span className="leading-11">{children}</span>
      </label>
      <p id={`${id}-error`} className="min-h-5 text-sm text-danger" aria-live="polite">
        {error}
      </p>
    </div>
  );
}
