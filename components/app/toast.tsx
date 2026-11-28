"use client";

import { createContext, useCallback, useContext, useRef, useState, type ReactNode } from "react";
import { Toast, type ToastTone } from "@/components/ds/Toast";

type ToastInput = { title?: string; message?: string; tone?: ToastTone };

const ToastContext = createContext<(t: ToastInput) => void>(() => {});

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<ToastInput | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const show = useCallback((t: ToastInput) => {
    clearTimeout(timer.current);
    setToast(t);
    timer.current = setTimeout(() => setToast(null), 4500);
  }, []);
  return (
    <ToastContext.Provider value={show}>
      {children}
      <div aria-live="polite" style={{ position: "fixed", left: 24, bottom: 24, right: 24, zIndex: 200, pointerEvents: "none", display: "flex" }}>
        {toast && (
          <div style={{ pointerEvents: "auto", maxWidth: "100%" }}>
            <Toast {...toast} onDismiss={() => setToast(null)} />
          </div>
        )}
      </div>
    </ToastContext.Provider>
  );
}

export const useToast = () => useContext(ToastContext);
