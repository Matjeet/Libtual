// Avisos que llegan por ?aviso= después de una redirección. El parámetro solo dice cuál mostrar: no lleva datos.
const NOTICES = {
  // Después de recuperar la contraseña, si no se pudo abrir la sesión nueva (/ingresar).
  contrasena: "Tu contraseña cambió. Ingresa con la nueva.",
  // Después de borrar una cuenta sin confirmar al recuperar su contraseña (/registro).
  "sin-confirmar": "Esa cuenta no estaba confirmada. Créala de nuevo.",
} as const;

// Muestra el aviso solo si value es el que acepta la página; cualquier otro valor se ignora.
export function AuthNotice({ value, accept }: { value?: string | string[]; accept: keyof typeof NOTICES }) {
  if (value !== accept) return null;
  return (
    <p role="status" className="w-full max-w-sm rounded-lg border border-success/40 bg-success/10 px-3 py-2 text-center text-sm text-foreground">
      {NOTICES[accept]}
    </p>
  );
}
