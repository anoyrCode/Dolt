import { createContext, useCallback, useEffect, useMemo, useRef, useState, type ReactNode } from "react";
import { AccessibilityInfo } from "react-native";

export type ToastKind = "success" | "error";

export interface ToastOptions {
  message: string;
  kind?: ToastKind;
  action?: { label: string; onPress: () => void };
  // Errors that need a decision stay until acted on (§30).
  sticky?: boolean;
}

export interface Toast extends ToastOptions {
  id: number;
}

export const TOAST_DURATION_MS = 2500;

export interface ToastContextValue {
  toast: Toast | null;
  showToast: (options: ToastOptions) => number;
  hideToast: (id: number) => void;
}

export const ToastContext = createContext<ToastContextValue | null>(null);

export function ToastProvider({ children }: { children: ReactNode }) {
  const [toast, setToast] = useState<Toast | null>(null);
  const nextId = useRef(1);

  const showToast = useCallback((options: ToastOptions) => {
    const id = nextId.current++;
    // One at a time: a new toast replaces whatever is showing (§31).
    setToast({ kind: "success", ...options, id });
    AccessibilityInfo.announceForAccessibility(options.message);
    return id;
  }, []);

  // Only hides the toast it names, so a late timer or a watcher clearing its
  // own error never removes a newer toast.
  const hideToast = useCallback((id: number) => {
    setToast((current) => (current?.id === id ? null : current));
  }, []);

  useEffect(() => {
    if (!toast || toast.sticky) return;
    const timer = setTimeout(() => hideToast(toast.id), TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [toast, hideToast]);

  const value = useMemo(() => ({ toast, showToast, hideToast }), [toast, showToast, hideToast]);
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}
