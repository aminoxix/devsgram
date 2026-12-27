import { useEffect, useRef } from "react";

/** A signal that aborts when the screen closes, for work that must not outlive it. */
export function useCloseSignal() {
  const controller = useRef<AbortController | null>(null);
  useEffect(() => {
    const current = new AbortController();
    controller.current = current;
    return () => current.abort();
  }, []);
  return () => controller.current?.signal;
}
