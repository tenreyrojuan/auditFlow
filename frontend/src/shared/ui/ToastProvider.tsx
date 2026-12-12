import { X } from 'lucide-react';
import {
  createContext,
  type ReactNode,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';

export type ToastTone = 'default' | 'danger';

export interface ToastOptions {
  tone?: ToastTone;
  title?: string;
  durationMs?: number;
}

interface ToastItem {
  id: string;
  message: string;
  title?: string;
  tone: ToastTone;
}

export interface ToastContextValue {
  show: (message: string, options?: ToastOptions) => void;
  dismiss: (id: string) => void;
}

const DEFAULT_TOAST_DURATION_MS = 5000;

const ToastContext = createContext<ToastContextValue | null>(null);

export interface ToastProviderProps {
  children: ReactNode;
}

export function ToastProvider({ children }: ToastProviderProps) {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const timersRef = useRef<Map<string, number>>(new Map());
  const counterRef = useRef(0);

  const dismiss = useCallback((id: string) => {
    const timerId = timersRef.current.get(id);
    if (timerId !== undefined) {
      window.clearTimeout(timerId);
      timersRef.current.delete(id);
    }
    setToasts((prev) => prev.filter((item) => item.id !== id));
  }, []);

  const show = useCallback(
    (message: string, options?: ToastOptions) => {
      counterRef.current += 1;
      const id = `toast-${counterRef.current}`;
      const tone: ToastTone = options?.tone ?? 'default';
      const durationMs = options?.durationMs ?? DEFAULT_TOAST_DURATION_MS;

      setToasts((prev) => [
        ...prev.slice(-3),
        {
          id,
          message,
          title: options?.title,
          tone,
        },
      ]);

      if (durationMs > 0) {
        const timerId = window.setTimeout(() => {
          timersRef.current.delete(id);
          setToasts((prev) => prev.filter((item) => item.id !== id));
        }, durationMs);
        timersRef.current.set(id, timerId);
      }
    },
    [],
  );

  useEffect(() => {
    const timers = timersRef.current;
    return () => {
      timers.forEach((timerId) => window.clearTimeout(timerId));
      timers.clear();
    };
  }, []);

  const contextValue = useMemo<ToastContextValue>(() => ({ show, dismiss }), [show, dismiss]);

  return (
    <ToastContext.Provider value={contextValue}>
      {children}
      <div
        aria-label="Notificaciones"
        className="pointer-events-none fixed right-5 bottom-5 z-50 flex w-full max-w-sm flex-col gap-2"
      >
        {toasts.map((toast) => {
          const isDanger = toast.tone === 'danger';
          return (
            <div
              key={toast.id}
              role={isDanger ? 'alert' : 'status'}
              aria-live={isDanger ? 'assertive' : 'polite'}
              className="pointer-events-auto relative flex items-start justify-between gap-3 overflow-hidden rounded-md border border-hairline-strong bg-surface py-3 pr-3 pl-4 shadow-[0_8px_24px_-8px_oklch(0.205_0.015_252/0.16)]"
            >
              <span
                aria-hidden="true"
                className={`absolute inset-y-0 left-0 w-[3px] ${
                  isDanger ? 'bg-status-danger-fg' : 'bg-brand'
                }`}
              />
              <div className="min-w-0 space-y-0.5 text-sm leading-snug text-ink">
                {toast.title && (
                  <p
                    className={`font-semibold ${
                      isDanger ? 'text-status-danger-fg' : 'text-ink'
                    }`}
                  >
                    {toast.title}
                  </p>
                )}
                <p className="break-words text-ink-muted">{toast.message}</p>
              </div>
              <button
                type="button"
                onClick={() => dismiss(toast.id)}
                aria-label="Cerrar notificación"
                className="-mr-1 -mt-0.5 inline-flex h-6 w-6 shrink-0 items-center justify-center rounded text-ink-subtle transition-colors hover:bg-surface-subtle hover:text-ink focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-accent/35"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast(): ToastContextValue {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error('useToast must be used within a ToastProvider');
  }
  return context;
}
