import { Skeleton } from "@/components/atoms/Skeleton";

// Mismas medidas que VerifyEmailForm para que no salte el layout al terminar de cargar.
export function VerifyEmailFormSkeleton() {
  return (
    <div role="status" aria-busy="true" className="flex w-full max-w-sm flex-col gap-4">
      <span className="sr-only">Cargando formulario de confirmación del correo</span>
      {/* Mismo texto (invisible) con un correo de largo típico: corta las líneas igual que el real en cada ancho. El alto
          exacto depende del correo de cada usuario. */}
      <Skeleton className="w-full text-center text-transparent">
        Escribe el código de 6 dígitos que enviamos a <strong className="break-all font-semibold">nombre.apellido@correo.com</strong>.
      </Skeleton>
      <div className="flex flex-col gap-2">
        <div className="flex flex-col gap-1.5">
          <Skeleton className="h-5 w-44" />
          <div className="flex justify-center gap-1 sm:gap-2">
            {Array.from({ length: 6 }, (_, i) => (
              <Skeleton key={i} className="h-14 w-11 sm:w-12" />
            ))}
          </div>
          <div className="flex h-5 justify-center">
            <Skeleton className="w-40" />
          </div>
          <div className="h-5" />
        </div>
        <Skeleton className="h-11 w-full rounded-full" />
      </div>
      <div className="flex flex-col items-center">
        <Skeleton className="h-5 w-64 max-w-full" />
        <Skeleton className="h-11 w-44 rounded-full" />
        <div className="h-5" />
      </div>
    </div>
  );
}
