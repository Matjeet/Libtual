"use client";

import { useEffect, useRef, type KeyboardEvent } from "react";
import { Input } from "@/components/atoms/Input";

export const CODE_LENGTH = 6;
export const EMPTY_CODE = Array<string>(CODE_LENGTH).fill("");

type CodeInputProps = {
  digits: string[];
  onChange: (digits: string[]) => void;
  invalid?: boolean;
  describedBy?: string;
  // Enfoca la primera casilla al montarse (por ejemplo, al abrir el paso de un modal).
  autoFocus?: boolean;
};

// Seis casillas de un dígito para un código de verificación. Escribir avanza a la siguiente, borrar en una vacía
// vuelve a la anterior y pegar el código completo llena todas.
export function CodeInput({ digits, onChange, invalid = false, describedBy, autoFocus = false }: CodeInputProps) {
  const inputs = useRef<(HTMLInputElement | null)[]>([]);

  // Si el usuario escribió antes de hidratar, los dígitos siguen en el DOM y se recuperan aquí.
  useEffect(() => {
    const typed = inputs.current.map((input) => input?.value.replace(/\D/g, "").slice(-1) ?? "");
    if (typed.some(Boolean)) onChange(typed);
    if (autoFocus) inputs.current[0]?.focus();
    // Solo al montarse.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Escribe desde la casilla index; si llegan varios dígitos (pegar o autocompletar), siguen en las casillas de al lado.
  function fill(index: number, value: string) {
    const typed = value.replace(/\D/g, "");
    const next = [...digits];
    if (!typed) next[index] = "";
    let last = index;
    for (const [offset, digit] of [...typed].slice(0, CODE_LENGTH - index).entries()) {
      last = index + offset;
      next[last] = digit;
    }
    onChange(next);
    if (typed) inputs.current[Math.min(last + 1, CODE_LENGTH - 1)]?.focus();
  }

  function onKeyDown(index: number, event: KeyboardEvent<HTMLInputElement>) {
    if (event.key === "Backspace" && !digits[index] && index > 0) {
      event.preventDefault();
      fill(index - 1, "");
      inputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowLeft" && index > 0) {
      event.preventDefault();
      inputs.current[index - 1]?.focus();
    } else if (event.key === "ArrowRight" && index < CODE_LENGTH - 1) {
      event.preventDefault();
      inputs.current[index + 1]?.focus();
    }
  }

  return (
    // 44 px de ancho por casilla: las seis caben en 320 px. El ancho va en un contenedor porque Input usa w-full.
    <div className="flex justify-center gap-1 sm:gap-2">
      {digits.map((digit, index) => (
        <div key={index} className="w-11 sm:w-12">
          <Input ref={(element) => { inputs.current[index] = element; }}
            value={digit} inputMode="numeric" autoComplete={index === 0 ? "one-time-code" : "off"}
            aria-label={`Dígito ${index + 1} de ${CODE_LENGTH}`}
            // Si el cursor quedó junto al dígito (sin seleccionarlo), llegan dos: el nuevo reemplaza al anterior.
            onChange={(event) => fill(index, digit && event.target.value.length === 2 ? event.target.value.replace(digit, "") : event.target.value)}
            onKeyDown={(event) => onKeyDown(index, event)}
            // Al entrar a una casilla se selecciona su dígito: escribir lo reemplaza.
            onFocus={(event) => event.target.select()}
            aria-invalid={invalid} aria-describedby={describedBy}
            className="h-14 px-0 text-center text-2xl font-semibold" />
        </div>
      ))}
    </div>
  );
}
