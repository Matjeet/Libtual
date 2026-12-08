"use client";

import { useEffect, useState } from "react";

// Desde aquí (en segundos) el contador se pone en rojo.
const WARNING_SECONDS = 120;

function formatTime(seconds: number) {
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

// Segundos que le quedan a un código que vence en expiresAt (ISO); 0 si ya venció o no hay código.
export function useSecondsLeft(expiresAt: string | null) {
  const [now, setNow] = useState(() => Date.now());

  useEffect(() => {
    const timer = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, []);

  return expiresAt ? Math.max(0, Math.ceil((new Date(expiresAt).getTime() - now) / 1000)) : 0;
}

// Cuenta regresiva del código: en rojo los últimos 2 minutos y, al llegar a 0, avisa que venció.
export function CodeTimer({ id, secondsLeft }: { id: string; secondsLeft: number }) {
  return (
    <p id={id} className={`text-center text-sm ${secondsLeft <= WARNING_SECONDS ? "text-danger" : "text-foreground/80"}`}>
      {secondsLeft === 0 ? (
        <span role="alert">El código venció. Pide uno nuevo.</span>
      ) : (
        <>
          El código vence en <span role="timer" suppressHydrationWarning className="font-semibold tabular-nums">{formatTime(secondsLeft)}</span>
        </>
      )}
    </p>
  );
}
