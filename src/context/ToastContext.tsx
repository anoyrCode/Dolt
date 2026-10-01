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
  // One toast shows at a time (§31). A sticky error waits underneath a passing
  // message and comes back when it is gone, so it stays until it is resolved (§30).
  const [sticky, setSticky] = useState<Toast | null>(null);
  const [passing, setPassing] = useState<Toast | null>(null);
  const nextId = useRef(1);
  const toast = passing ?? sticky;

  const showToast = useCallback((options: ToastOptions) => {
    const id = nextId.current++;
    const next: Toast = { kind: "success", ...options, id };
    if (next.sticky) {
      setSticky(next);
      setPassing(null);
    } else {
      setPassing(next);
    }
    AccessibilityInfo.announceForAccessibility(options.message);
    return id;
  }, []);

  // Only hides the toast it names, so a late timer or a watcher clearing its
  // own error never removes a newer toast.
  const hideToast = useCallback((id: number) => {
    setPassing((current) => (current?.id === id ? null : current));
    setSticky((current) => (current?.id === id ? null : current));
  }, []);

  useEffect(() => {
    if (!passing) return;
    const timer = setTimeout(() => hideToast(passing.id), TOAST_DURATION_MS);
    return () => clearTimeout(timer);
  }, [passing, hideToast]);

  const value = useMemo(() => ({ toast, showToast, hideToast }), [toast, showToast, hideToast]);
  return <ToastContext.Provider value={value}>{children}</ToastContext.Provider>;
}
